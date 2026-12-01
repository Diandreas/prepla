<?php

namespace App\Console\Commands;

use App\Models\Delegue;
use App\Services\Billing\KitDelegue;
use Illuminate\Console\Command;

/**
 * Cree un delegue (ou reprend celui qui a deja ce code) et sort son kit :
 * lien, prix, message WhatsApp et adresse de la page qui fabrique l'image de
 * statut et la video.
 *
 *   php artisan delegue:kit DAV --nom="David"
 */
class KitDuDelegue extends Command
{
    protected $signature = 'delegue:kit {code : 3 a 20 lettres ou chiffres}
        {--nom= : nom du delegue, obligatoire pour un nouveau code}
        {--telephone=}
        {--salle= : sa salle, son ecole ou sa ville}
        {--taux=20 : sa commission, en %}
        {--reduction=10 : la reduction de ses etudiants, en %}
        {--prix= : prix fixe du mois avec son code, en FCFA (ex. 6500)}
        {--prix-barre= : prix affiche barre a cote (ex. 7500)}';

    protected $description = "Cree un delegue avec son code promo et affiche son kit (lien, message, image et video).";

    public function handle(): int
    {
        $code = Delegue::normaliser($this->argument('code'));
        if (! $code) {
            $this->error('Le code : 3 a 20 lettres ou chiffres, sans espace.');

            return self::FAILURE;
        }

        $delegue = Delegue::where('code', $code)->first();
        if ($delegue) {
            $prix = array_filter([
                'prix_mensuel' => $this->option('prix') ? (int) $this->option('prix') : null,
                'prix_barre' => $this->option('prix-barre') ? (int) $this->option('prix-barre') : null,
            ]);
            if ($prix) {
                $delegue->update($prix);
                $this->info("Le code {$code} existe deja ({$delegue->nom}) : prix mis a jour.");
            } else {
                $this->line("Le code {$code} existe deja ({$delegue->nom}) : rien n'est modifie.");
            }
        } else {
            if (! $this->option('nom')) {
                $this->error('Nouveau code : donne son nom avec --nom="Prenom Nom".');

                return self::FAILURE;
            }
            $taux = (int) $this->option('taux');
            $reduction = (int) $this->option('reduction');
            if ($taux < 0 || $taux > 100 || $reduction < 0 || $reduction > 90) {
                $this->error('Le taux va de 0 a 100, la reduction de 0 a 90.');

                return self::FAILURE;
            }
            $delegue = Delegue::create([
                'nom' => $this->option('nom'),
                'telephone' => $this->option('telephone'),
                'salle' => $this->option('salle'),
                'code' => $code,
                'taux' => $taux,
                'reduction' => $reduction,
                'actif' => true,
                'prix_mensuel' => $this->option('prix') ? (int) $this->option('prix') : null,
                'prix_barre' => $this->option('prix-barre') ? (int) $this->option('prix-barre') : null,
            ]);
            $this->info("Delegue {$delegue->nom} cree, code {$code} ({$taux} % de commission, {$reduction} % de reduction).");
        }

        $kit = KitDelegue::pour($delegue);
        $this->newLine();
        $this->line('Lien      : '.$kit['lien']);
        $this->line('QR code   : '.$kit['lien_qr']);
        $this->line('Prix      : '.number_format($kit['prix_reduit'], 0, ',', ' ').' FCFA le mois au lieu de '.number_format($kit['prix_normal'], 0, ',', ' ').' FCFA');
        $this->line('Image et video : '.route('admin.delegues.kit', $delegue));
        $this->newLine();
        $this->line('Message a envoyer :');
        $this->line($kit['message']);

        if (! $delegue->actif) {
            $this->warn('Attention : ce code est desactive, le lien ne donne pas la reduction.');
        }

        return self::SUCCESS;
    }
}
