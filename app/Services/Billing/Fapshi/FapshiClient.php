<?php

namespace App\Services\Billing\Fapshi;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;

/**
 * Appels a l'API Fapshi (https://docs.fapshi.com). Les cles partent dans les
 * en-tetes apiuser et apikey, jamais dans les logs.
 *
 * Fapshi n'a pas de cle d'idempotence : un POST rejoue cree une DEUXIEME
 * transaction. Les POST ne sont donc jamais relances automatiquement.
 */
class FapshiClient
{
    private const IDENTIFIANT = '/^[A-Za-z0-9_-]{1,100}$/';

    /** Delai max pour joindre Fapshi, en secondes (avant le timeout de reponse). */
    public const CONNEXION_SECONDES = 5;

    /** Delai max d'un appel, en secondes (FAPSHI_TIMEOUT, 20 par defaut). */
    public static function timeout(): int
    {
        return max(1, (int) config('services.fapshi.timeout', 20));
    }

    public static function estConfigure(): bool
    {
        return filled(config('services.fapshi.api_user')) && filled(config('services.fapshi.api_key'));
    }

    /**
     * Cree un lien de paiement (page hebergee par Fapshi, Orange Money et MTN).
     * Une ConnectionException (timeout) remonte telle quelle : l'appelant doit
     * chercher la transaction avec transactionsDe() au lieu de rejouer.
     *
     * @return array{link: string, transId: string, dateInitiated?: string}
     */
    public function initierPaiement(int $montant, string $userId, string $externalId, string $redirectUrl, ?string $email, string $message): array
    {
        if ($montant < 100) {
            throw new InvalidArgumentException('Fapshi refuse les montants sous 100 XAF.');
        }
        $this->identifiant($userId);
        $this->identifiant($externalId);

        $corps = array_filter([
            'amount' => $montant,
            'userId' => $userId,
            'externalId' => $externalId,
            'redirectUrl' => $redirectUrl,
            'email' => $email,
            'message' => $message,
        ], fn ($v) => $v !== null && $v !== '');

        $reponse = $this->http()->post('/initiate-pay', $corps);
        $donnees = $this->verifierReponse($reponse, 'initiate-pay');

        if (blank($donnees['link'] ?? null) || blank($donnees['transId'] ?? null)) {
            throw new FapshiException('Reponse Fapshi incomplete (lien ou transId absent).', $reponse->status());
        }

        return $donnees;
    }

    /** L'objet Transaction a jour. Un 400 ou 404 veut dire « transaction inconnue ». */
    public function statut(string $transId): array
    {
        $this->identifiant($transId);

        return $this->get("/payment-status/{$transId}", 'payment-status');
    }

    /** Toutes les transactions envoyees avec ce userId (reconciliation apres un timeout). */
    public function transactionsDe(string $userId): array
    {
        $this->identifiant($userId);
        $donnees = $this->get("/transaction/{$userId}", 'transaction');

        return array_is_list($donnees) ? $donnees : [];
    }

    /** Expire un lien de paiement. Un lien deja expire compte comme reussi. */
    public function expirer(string $transId): array
    {
        $this->identifiant($transId);

        try {
            $reponse = $this->http()->post('/expire-pay', ['transId' => $transId]);
        } catch (ConnectionException $e) {
            throw new FapshiException('Fapshi injoignable : '.$e->getMessage(), 0, $e);
        }

        if ($reponse->status() === 400 && str_contains(strtolower((string) $reponse->json('message')), 'already expired')) {
            return ['transId' => $transId, 'status' => 'EXPIRED'];
        }

        return $this->verifierReponse($reponse, 'expire-pay');
    }

    /** GET sans corps (Fapshi refuse un GET avec body). Relance legere sur 429 ou coupure reseau. */
    private function get(string $chemin, string $nom): array
    {
        try {
            $reponse = $this->http()
                ->retry(2, 500, function (\Throwable $e) {
                    return $e instanceof ConnectionException
                        || ($e instanceof RequestException && $e->response->status() === 429);
                }, throw: false)
                ->get($chemin);
        } catch (ConnectionException $e) {
            throw new FapshiException('Fapshi injoignable : '.$e->getMessage(), 0, $e);
        }

        return $this->verifierReponse($reponse, $nom);
    }

    private function http(): PendingRequest
    {
        $requete = Http::baseUrl((string) config('services.fapshi.base_url'))
            ->withHeaders([
                'apiuser' => (string) config('services.fapshi.api_user'),
                'apikey' => (string) config('services.fapshi.api_key'),
            ])
            ->acceptJson()
            ->asJson()
            ->connectTimeout(self::CONNEXION_SECONDES)
            ->timeout(self::timeout());

        if (filled($ca = config('services.http.ca_bundle'))) {
            $requete = $requete->withOptions(['verify' => $ca]);
        }

        return $requete;
    }

    private function verifierReponse(Response $reponse, string $nom): array
    {
        if ($reponse->successful()) {
            return (array) $reponse->json();
        }

        $message = (string) ($reponse->json('message') ?? 'Erreur Fapshi');
        // Jamais les en-tetes : ils portent la cle.
        Log::warning('Fapshi : appel refuse', ['appel' => $nom, 'http' => $reponse->status(), 'message' => $message]);

        throw new FapshiException($message, $reponse->status());
    }

    private function identifiant(string $valeur): void
    {
        if (! preg_match(self::IDENTIFIANT, $valeur)) {
            throw new InvalidArgumentException('Identifiant Fapshi invalide.');
        }
    }
}
