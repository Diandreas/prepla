<?php

namespace App\Console\Commands;

use App\Models\FapshiPaiement;
use App\Services\Billing\Fapshi\FapshiClient;
use App\Services\Billing\Fapshi\PaiementsFapshi;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

/**
 * Rattrapage des paiements Fapshi : Fapshi n'envoie chaque webhook qu'une
 * fois. Planifiee toutes les 10 minutes (routes/console.php).
 */
class VerifierPaiementsFapshi extends Command
{
    protected $signature = 'fapshi:verifier';

    protected $description = 'Relit chez Fapshi les paiements en attente, active ceux qui sont payes et expire les vieux liens.';

    /** Un lien vit 24 h chez Fapshi : on ne le dit expire qu'apres cette marge. */
    private const MARGE_EXPIRATION_HEURES = 26;

    /** Au-dela, on arrete de relire un paiement. */
    private const FENETRE_HEURES = 48;

    public function handle(PaiementsFapshi $paiements): int
    {
        if (! FapshiClient::estConfigure()) {
            $this->line('Fapshi non configure : rien a verifier.');

            return self::SUCCESS;
        }

        $actives = 0;
        $expires = 0;
        $debut = now()->startOfSecond();

        // 1. Tous les liens recents pas encore actives, quel que soit leur statut
        //    local : un FAILED peut encore etre paye (Fapshi laisse reessayer
        //    24 h), et un EXPIRED pose sans accord de Fapshi peut l'etre aussi.
        FapshiPaiement::whereIn('statut', [...FapshiPaiement::OUVERTS, 'FAILED', 'EXPIRED'])
            ->whereNotNull('trans_id')
            ->whereNull('activation_manuelle_id')
            ->where('created_at', '>', now()->subHours(self::FENETRE_HEURES))
            ->orderBy('id')
            ->chunkById(50, function ($lot) use ($paiements, $debut, &$actives, &$expires) {
                foreach ($lot as $paiement) {
                    if (PaiementsFapshi::expirationConfirmee($paiement)) {
                        continue;
                    }
                    $this->traiter($paiement, function () use ($paiement, $paiements, $debut, &$actives, &$expires) {
                        $paiement = $paiements->verifier($paiement);
                        $lu = $paiement->verifie_le !== null && $paiement->verifie_le->gte($debut);

                        if ($paiement->activation_manuelle_id !== null) {
                            $actives++;
                        } elseif ($lu && in_array($paiement->statut, FapshiPaiement::OUVERTS, true)
                            && $paiement->created_at->lt(now()->subHours(self::MARGE_EXPIRATION_HEURES))) {
                            // Lecture reussie, et plus de 26 h : le lien est mort chez Fapshi aussi.
                            $paiement->update(['statut' => 'EXPIRED']);
                            $expires++;
                        }
                    });
                }
            });

        // 2. Paiements reussis mais pas encore actives (verification interrompue).
        FapshiPaiement::where('statut', 'SUCCESSFUL')
            ->whereNull('activation_manuelle_id')
            ->whereNull('note')
            ->whereNotNull('trans_id')
            ->each(function (FapshiPaiement $paiement) use ($paiements, &$actives) {
                $this->traiter($paiement, function () use ($paiement, $paiements, &$actives) {
                    if ($paiements->verifier($paiement)->activation_manuelle_id !== null) {
                        $actives++;
                    }
                });
            });

        // 3. Erreurs, ou creations coupees net (en_cours), de plus d'une heure
        //    sans transId : la transaction a peut-etre ete creee malgre tout, on
        //    la cherche par son external_id.
        $retrouves = 0;
        FapshiPaiement::whereIn('statut', ['ERREUR', 'en_cours'])
            ->whereNull('trans_id')
            ->where('created_at', '<', now()->subHour())
            ->where('created_at', '>', now()->subDays(2))
            ->each(function (FapshiPaiement $paiement) use ($paiements, &$retrouves) {
                $this->traiter($paiement, function () use ($paiement, $paiements, &$retrouves) {
                    if ($paiements->retrouver($paiement)) {
                        $retrouves++;
                    }
                });
            });

        $this->info("Fapshi : {$actives} acces ouvert(s), {$expires} lien(s) expire(s), {$retrouves} transaction(s) retrouvee(s).");

        // 4. Paiements reussis mais non conformes : l'equipe doit trancher.
        $aVerifier = FapshiPaiement::whereNull('activation_manuelle_id')->where('note', 'like', 'a_verifier%')->pluck('id');
        if ($aVerifier->isNotEmpty()) {
            $this->warn("Attention : {$aVerifier->count()} paiement(s) Fapshi recu(s) mais a verifier a la main (fapshi_paiements.id : {$aVerifier->implode(', ')}).");
        }

        return self::SUCCESS;
    }

    /** Un paiement qui plante ne doit pas bloquer les suivants. */
    private function traiter(FapshiPaiement $paiement, callable $traitement): void
    {
        try {
            $traitement();
        } catch (\Throwable $e) {
            Log::error('Fapshi : rattrapage impossible pour ce paiement', ['paiement' => $paiement->id, 'message' => $e->getMessage()]);
        }
    }
}
