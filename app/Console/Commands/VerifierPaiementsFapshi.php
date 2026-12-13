<?php

namespace App\Console\Commands;

use App\Models\FapshiPaiement;
use App\Services\Billing\Fapshi\FapshiClient;
use App\Services\Billing\Fapshi\PaiementsFapshi;
use Illuminate\Console\Command;

/**
 * Rattrapage des paiements Fapshi : Fapshi n'envoie chaque webhook qu'une
 * fois. Planifiee toutes les 10 minutes (routes/console.php).
 */
class VerifierPaiementsFapshi extends Command
{
    protected $signature = 'fapshi:verifier';

    protected $description = 'Relit chez Fapshi les paiements en attente, active ceux qui sont payes et expire les vieux liens.';

    public function handle(PaiementsFapshi $paiements): int
    {
        if (! FapshiClient::estConfigure()) {
            $this->line('Fapshi non configure : rien a verifier.');

            return self::SUCCESS;
        }

        $actives = 0;
        $expires = 0;

        // 1. Liens ouverts : on relit le statut (verifier() respecte la limite de Fapshi).
        FapshiPaiement::whereIn('statut', FapshiPaiement::OUVERTS)
            ->whereNotNull('trans_id')
            ->whereNull('activation_manuelle_id')
            ->orderBy('id')
            ->chunkById(50, function ($lot) use ($paiements, &$actives, &$expires) {
                foreach ($lot as $paiement) {
                    $paiement = $paiements->verifier($paiement);
                    if ($paiement->activation_manuelle_id !== null) {
                        $actives++;
                    } elseif (in_array($paiement->statut, FapshiPaiement::OUVERTS, true) && $paiement->expire_le->isPast()) {
                        // Plus de 24 h sans paiement : le lien est mort chez Fapshi aussi.
                        $paiement->update(['statut' => 'EXPIRED']);
                        $expires++;
                    }
                }
            });

        // 2. Paiements reussis mais pas encore actives (verification interrompue).
        FapshiPaiement::where('statut', 'SUCCESSFUL')
            ->whereNull('activation_manuelle_id')
            ->whereNull('note')
            ->whereNotNull('trans_id')
            ->each(function (FapshiPaiement $paiement) use ($paiements, &$actives) {
                if ($paiements->verifier($paiement)->activation_manuelle_id !== null) {
                    $actives++;
                }
            });

        // 3. Erreurs de plus d'une heure sans transId : la transaction a peut-etre
        //    ete creee malgre le timeout, on la cherche par son external_id.
        $retrouves = 0;
        FapshiPaiement::where('statut', 'ERREUR')
            ->whereNull('trans_id')
            ->where('created_at', '<', now()->subHour())
            ->where('created_at', '>', now()->subDays(2))
            ->each(function (FapshiPaiement $paiement) use ($paiements, &$retrouves) {
                if ($paiements->retrouver($paiement)) {
                    $retrouves++;
                }
            });

        $this->info("Fapshi : {$actives} acces ouvert(s), {$expires} lien(s) expire(s), {$retrouves} transaction(s) retrouvee(s).");

        return self::SUCCESS;
    }
}
