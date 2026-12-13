<?php

namespace App\Services\Billing\Fapshi;

use App\Models\FapshiPaiement;
use App\Models\User;
use App\Services\Billing\ActivationMobileMoney;
use App\Services\Billing\Delegues;
use App\Services\Center\Marque;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Paiement PrePla Plus par Fapshi (Orange Money ou MTN MoMo).
 *
 * Regles tirees de la doc Fapshi :
 * - pas d'idempotence chez Fapshi : on garde nous-memes un seul lien ouvert
 *   par apprenant, et on n'en recree pas apres un timeout sans chercher ;
 * - on ne croit jamais un webhook ni l'adresse de retour : seul verifier(),
 *   qui relit GET /payment-status, peut ouvrir l'acces ;
 * - un paiement n'ouvre l'acces qu'une fois : activer() le « reserve » par
 *   un UPDATE conditionnel (SUCCESSFUL -> ACTIVATION) dans la transaction,
 *   ce qui marche aussi sur SQLite, ou lockForUpdate ne fait rien.
 */
class PaiementsFapshi
{
    public const FORMULES = ['mensuel', 'annuel'];

    /** Un lien qui expire dans moins d'une heure n'est pas repropose. */
    private const MARGE_EXPIRATION_MINUTES = 60;

    /** Fapshi accepte 6 lectures de statut par minute et par transaction. */
    private const ECART_LECTURES_SECONDES = 12;

    /**
     * Le pire temps d'une creation : initiate-pay, puis, apres un timeout,
     * la recherche (un GET relance 2 fois), plus une marge. Le verrou anti
     * double clic dure au moins ce temps.
     */
    public static function dureeMaxCreation(): int
    {
        $appel = FapshiClient::CONNEXION_SECONDES + FapshiClient::timeout();

        return 4 * $appel + 10;
    }

    public function __construct(private FapshiClient $client) {}

    /**
     * Donne un lien de paiement a l'apprenant : le lien encore ouvert s'il en a
     * un pour la meme formule et le meme prix, sinon un nouveau.
     */
    public function demarrer(User $user, string $formule): FapshiPaiement
    {
        if (! in_array($formule, self::FORMULES, true)) {
            throw new InvalidArgumentException('Formule inconnue.');
        }
        if (app(Marque::class)->offrePrePlaMasquee($user)) {
            throw new InvalidArgumentException("L'offre PrePla Plus n'est pas proposee a ce compte.");
        }
        if (! FapshiClient::estConfigure()) {
            throw new FapshiException('Le paiement Fapshi n\'est pas configure.', 0);
        }

        // Contre le double clic : la deuxieme demande attend la premiere, puis
        // retrouve le lien qu'elle vient de creer. Le verrou dure plus longtemps
        // que la creation la plus lente, sinon une 2e demande creerait un 2e lien.
        return Cache::lock("fapshi:demarrer:{$user->id}", self::dureeMaxCreation())->block(5, function () use ($user, $formule) {
            // Une creation encore en cours (ou coupee net) : on n'en lance pas une autre.
            $enCreation = FapshiPaiement::where('user_id', $user->id)
                ->where('statut', 'en_cours')
                ->where('created_at', '>', now()->subSeconds(self::dureeMaxCreation()))
                ->exists();
            if ($enCreation) {
                throw new FapshiException('Un paiement est deja en cours de creation.', 0);
            }

            // Toujours le prix du serveur, jamais un montant venu du navigateur.
            $montant = (int) Delegues::prix($user)[$formule];
            if ($montant < 100) {
                // Minimum Fapshi : on refuse avant de creer quoi que ce soit.
                throw new InvalidArgumentException('Fapshi refuse les montants sous 100 XAF.');
            }

            // FAILED compte aussi : pendant 24 h, Fapshi laisse reessayer sur le
            // meme lien. On le ferme avant d'en creer un autre (sinon deux liens
            // payables, donc deux debits possibles).
            $ouverts = FapshiPaiement::where('user_id', $user->id)
                ->whereIn('statut', [...FapshiPaiement::OUVERTS, 'FAILED'])
                ->where('expire_le', '>', now())
                ->whereNull('activation_manuelle_id')
                ->latest('id')
                ->get();

            foreach ($ouverts as $ouvert) {
                if ($ouvert->statut !== 'FAILED' && $ouvert->formule === $formule && $ouvert->montant === $montant && filled($ouvert->lien)
                    && $ouvert->expire_le->gt(now()->addMinutes(self::MARGE_EXPIRATION_MINUTES))) {
                    return $ouvert;
                }
                $this->fermer($ouvert);
            }

            $paiement = FapshiPaiement::create([
                'user_id' => $user->id,
                'external_id' => 'tmp-'.Str::random(32),
                'formule' => $formule,
                'montant' => $montant,
                'statut' => 'en_cours',
                'expire_le' => now()->addDay(),
            ]);
            // Enregistre AVANT l'appel : c'est lui qui permet de retrouver la
            // transaction si la reponse de Fapshi se perd.
            $paiement->update(['external_id' => "pp-{$paiement->id}"]);

            try {
                $reponse = $this->client->initierPaiement(
                    $montant,
                    self::userId($user->id),
                    $paiement->external_id,
                    route('subscription.fapshi.retour', $paiement),
                    $user->email,
                    "PrePla Plus {$formule}",
                );
            } catch (ConnectionException $e) {
                // Pas de nouvel essai a l'aveugle : la transaction existe peut-etre.
                Log::warning('Fapshi : pas de reponse a initiate-pay, recherche de la transaction', ['paiement' => $paiement->id]);
                $this->retrouver($paiement);

                throw new FapshiException('Fapshi n\'a pas repondu a temps.', 0, $e);
            } catch (\Throwable $e) {
                $paiement->update(['statut' => 'ERREUR']);

                throw $e;
            }

            $paiement->update([
                'trans_id' => $reponse['transId'],
                'lien' => Str::limit($reponse['link'], 500, ''),
                'statut' => 'CREATED',
            ]);

            return $paiement;
        });
    }

    /**
     * Relit le statut chez Fapshi et ouvre l'acces si le paiement est reussi
     * et conforme. Seul chemin qui active. Ne leve pas d'exception sur une
     * erreur de l'API ni de l'activation : l'etat connu est renvoye tel quel.
     *
     * $forcer (webhook) : lit meme si une lecture a eu lieu il y a moins de
     * 12 s. Fapshi n'envoie le webhook qu'une fois : on ne peut pas l'ignorer.
     * Une lecture de plus reste sous la limite de 6 par minute.
     */
    public function verifier(FapshiPaiement $paiement, bool $forcer = false): FapshiPaiement
    {
        if (blank($paiement->trans_id) || $paiement->activation_manuelle_id !== null) {
            return $paiement;
        }
        $cle = "fapshi:statut:{$paiement->trans_id}";
        if ($forcer) {
            Cache::put($cle, 1, self::ECART_LECTURES_SECONDES);
        } elseif (! Cache::add($cle, 1, self::ECART_LECTURES_SECONDES)) {
            return $paiement->refresh();
        }

        try {
            $transaction = $this->client->statut($paiement->trans_id);
        } catch (FapshiException $e) {
            // 400/404 : transaction inconnue, ce n'est PAS un echec de paiement.
            Log::warning('Fapshi : statut illisible', ['paiement' => $paiement->id, 'http' => $e->statutHttp(), 'message' => $e->getMessage()]);

            return $paiement;
        }

        $this->enregistrer($paiement, $transaction);

        if ($paiement->statut === 'SUCCESSFUL') {
            try {
                $this->activer($paiement, $transaction);
            } catch (\Throwable $e) {
                // Rien n'est ecrit (transaction annulee) : fapshi:verifier reessaiera.
                Log::error('Fapshi : activation impossible', ['paiement' => $paiement->id, 'message' => $e->getMessage()]);
            }
        }

        return $paiement->refresh();
    }

    /** Le lien ouvert que l'apprenant peut reprendre, s'il y en a un. */
    public function enAttente(User $user): ?FapshiPaiement
    {
        return FapshiPaiement::where('user_id', $user->id)
            ->whereIn('statut', FapshiPaiement::OUVERTS)
            ->whereNotNull('lien')
            ->whereNull('activation_manuelle_id')
            ->where('expire_le', '>', now()->addMinutes(self::MARGE_EXPIRATION_MINUTES))
            ->latest('id')
            ->first();
    }

    /**
     * Apres un timeout (ou une erreur ancienne) : cherche la transaction par
     * son external_id dans les transactions de l'apprenant. Trouvee, on garde
     * son transId ; absente, on la laisse en ERREUR (un nouvel essai creera
     * un nouvel external_id).
     */
    public function retrouver(FapshiPaiement $paiement): bool
    {
        try {
            $transactions = $this->client->transactionsDe(self::userId($paiement->user_id));
        } catch (\Throwable $e) {
            Log::warning('Fapshi : recherche de transaction impossible', ['paiement' => $paiement->id, 'message' => $e->getMessage()]);
            $paiement->update(['statut' => 'ERREUR']);

            return false;
        }

        foreach ($transactions as $transaction) {
            if (($transaction['externalId'] ?? null) === $paiement->external_id && filled($transaction['transId'] ?? null)) {
                $paiement->trans_id = (string) $transaction['transId'];
                $this->enregistrer($paiement, $transaction);
                if ($paiement->statut === 'SUCCESSFUL') {
                    $this->verifier($paiement);
                }

                return true;
            }
        }

        $paiement->update(['statut' => 'ERREUR']);

        return false;
    }

    /**
     * Ferme un lien (autre formule, autre prix, presque expire, ou echoue).
     * EXPIRED seulement si Fapshi l'a confirme : sinon le lien reste payable,
     * on garde son statut et fapshi:verifier continue de le relire.
     */
    public function fermer(FapshiPaiement $paiement): bool
    {
        if (filled($paiement->trans_id)) {
            try {
                $this->client->expirer($paiement->trans_id);
            } catch (\Throwable $e) {
                Log::info('Fapshi : expiration du lien impossible', ['paiement' => $paiement->id, 'message' => $e->getMessage()]);

                return false;
            }
        }
        // status EXPIRED dans payload : confirme par Fapshi, plus rien a relire.
        $paiement->update([
            'statut' => 'EXPIRED',
            'payload' => array_merge($paiement->payload ?? [], ['status' => 'EXPIRED']),
        ]);

        return true;
    }

    /** Vrai si Fapshi a dit lui-meme que ce lien est expire (lecture ou expire-pay). */
    public static function expirationConfirmee(FapshiPaiement $paiement): bool
    {
        return $paiement->statut === 'EXPIRED' && strtoupper((string) ($paiement->payload['status'] ?? '')) === 'EXPIRED';
    }

    public static function userId(int $id): string
    {
        return "u{$id}";
    }

    /** "orange money" -> fapshi-orange, "mobile money" (MTN) -> fapshi-mtn. */
    public static function moyen(?string $medium): string
    {
        return match (strtolower(trim((string) $medium))) {
            'orange money' => 'fapshi-orange',
            'mobile money' => 'fapshi-mtn',
            default => 'fapshi',
        };
    }

    private function enregistrer(FapshiPaiement $paiement, array $transaction): void
    {
        $statut = strtoupper((string) ($transaction['status'] ?? ''));
        if (in_array($statut, [...FapshiPaiement::OUVERTS, ...FapshiPaiement::FINAUX], true)) {
            $paiement->statut = $statut;
        }

        $paiement->fill([
            'medium' => isset($transaction['medium']) ? Str::limit((string) $transaction['medium'], 20, '') : $paiement->medium,
            'revenu' => isset($transaction['revenue']) ? (int) $transaction['revenue'] : $paiement->revenu,
            'financial_trans_id' => isset($transaction['financialTransId']) ? Str::limit((string) $transaction['financialTransId'], 100, '') : $paiement->financial_trans_id,
            // Sans nom ni e-mail du payeur : on garde ce qui sert a verifier.
            'payload' => array_intersect_key($transaction, array_flip([
                'transId', 'status', 'medium', 'serviceName', 'transType', 'amount', 'revenue',
                'externalId', 'userId', 'financialTransId', 'dateInitiated', 'dateConfirmed',
            ])),
            'verifie_le' => now(),
        ])->save();
    }

    private function activer(FapshiPaiement $paiement, array $transaction): void
    {
        DB::transaction(function () use ($paiement, $transaction) {
            $verrou = FapshiPaiement::lockForUpdate()->find($paiement->id);
            if (! $verrou || $verrou->activation_manuelle_id !== null) {
                return;
            }

            $ecarts = array_filter([
                'transId' => ($transaction['transId'] ?? null) !== $verrou->trans_id,
                'montant' => (int) ($transaction['amount'] ?? -1) !== $verrou->montant,
                'userId' => ($transaction['userId'] ?? null) !== self::userId($verrou->user_id),
                'externalId' => ($transaction['externalId'] ?? null) !== $verrou->external_id,
            ]);

            if ($ecarts !== []) {
                Log::critical('Fapshi : paiement reussi mais non conforme, acces NON ouvert', [
                    'paiement' => $verrou->id,
                    'ecarts' => array_keys($ecarts),
                    'montant_attendu' => $verrou->montant,
                    'montant_recu' => $transaction['amount'] ?? null,
                ]);
                $verrou->update(['note' => 'a_verifier : '.implode(', ', array_keys($ecarts))]);

                return;
            }

            // Reserve le paiement : un seul processus peut faire passer la ligne
            // de SUCCESSFUL a ACTIVATION. Un 2e (webhook, retour, commande) voit
            // 0 ligne modifiee, ou attend puis voit activation_manuelle_id rempli.
            $reserve = FapshiPaiement::whereKey($verrou->id)
                ->where('statut', 'SUCCESSFUL')
                ->whereNull('activation_manuelle_id')
                ->update(['statut' => 'ACTIVATION']);
            if ($reserve !== 1) {
                return;
            }

            $activation = app(ActivationMobileMoney::class)->activer(
                $verrou->user,
                null,
                $verrou->formule,
                null,
                self::moyen($verrou->medium),
                $verrou->montant,
                $verrou->trans_id,
            );

            FapshiPaiement::whereKey($verrou->id)->update(['statut' => 'SUCCESSFUL', 'activation_manuelle_id' => $activation->id]);
        });
    }
}
