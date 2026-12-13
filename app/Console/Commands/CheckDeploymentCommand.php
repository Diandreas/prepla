<?php

namespace App\Console\Commands;

use App\Models\FapshiPaiement;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;

/**
 * Contrôle d'après-déploiement.
 *
 * Le .env n'est pas versionné et une restauration du VPS l'a déjà effacé deux fois :
 * le site répondait 200 pendant que le tuteur, la voix et les prix étaient muets. Une
 * page servie ne prouve rien. Cette commande dit ce qui manque, tout de suite, au lieu
 * de laisser un apprenant le découvrir.
 */
class CheckDeploymentCommand extends Command
{
    protected $signature = 'prepla:check';

    protected $description = "Vérifie qu'un déploiement est réellement fonctionnel (clés, base, assets, droits).";

    /** Sans ces réglages, le produit ne rend pas le service promis. */
    private const REQUIRED = [
        'services.mistral.api_key' => 'MISTRAL_API_KEY — tuteur IA, génération de leçons et d\'exercices',
        'services.deepgram.api_key' => 'DEEPGRAM_API_KEY — synthèse vocale et transcription orale',
        'services.stripe.prices.monthly' => 'STRIPE_PRICE_MONTHLY — prix mensuel affiché',
        'services.stripe.prices.annual' => 'STRIPE_PRICE_ANNUAL — prix annuel affiché',
    ];

    public function handle(): int
    {
        $problems = [];

        foreach (self::REQUIRED as $key => $why) {
            if (blank(config($key))) {
                $problems[] = "Réglage absent : {$why}";
            }
        }

        if (app()->environment('production') && config('app.debug')) {
            $problems[] = 'APP_DEBUG est actif en production : une erreur exposerait le code et les réglages.';
        }

        try {
            DB::connection()->getPdo();
        } catch (\Throwable $e) {
            $problems[] = 'Base de données injoignable : ' . $e->getMessage();
        }

        $manifest = public_path('build/manifest.json');
        if (!File::exists($manifest)) {
            $problems[] = 'Aucun manifeste Vite dans public/build : le navigateur servira les anciens bundles.';
        }

        // Les audios d'exercice passent par ce lien ; nginx tourne avec
        // disable_symlinks if_not_owner, donc un lien absent ou mal possédé les rend
        // introuvables, en silence.
        if (!File::exists(public_path('storage'))) {
            $problems[] = 'Le lien public/storage est absent : les audios des exercices renverront 404.';
        }

        foreach (['storage/logs', 'storage/framework', 'bootstrap/cache'] as $path) {
            if (!is_writable(base_path($path))) {
                $problems[] = "Dossier non inscriptible : {$path}";
            }
        }

        foreach ($this->avertissementsFapshi() as $avertissement) {
            $this->warn('Attention : ' . $avertissement);
        }

        if ($problems === []) {
            $this->info('Déploiement vérifié : clés, base, assets et droits en place.');

            return self::SUCCESS;
        }

        $this->error(count($problems) . ' problème(s) détecté(s) :');
        foreach ($problems as $problem) {
            $this->line('  - ' . $problem);
        }

        return self::FAILURE;
    }

    /**
     * Fapshi est facultatif (le paiement WhatsApp reste) : on avertit sans
     * faire echouer le controle.
     */
    private function avertissementsFapshi(): array
    {
        $avertissements = [];
        $env = (string) config('services.fapshi.env');
        $cle = (string) config('services.fapshi.api_key');
        $actif = filled(config('services.fapshi.api_user')) && $cle !== '';

        if (! in_array($env, ['sandbox', 'live'], true)) {
            $avertissements[] = "FAPSHI_ENV vaut « {$env} » : seules les valeurs sandbox et live sont comprises.";
        }
        if (! $actif) {
            return $avertissements;
        }

        if (blank(config('services.fapshi.webhook_secret'))) {
            $avertissements[] = 'FAPSHI_WEBHOOK_SECRET est vide : le webhook Fapshi sera refusé en production (les paiements ne s\'ouvriront qu\'au passage de fapshi:verifier).';
        }
        // Convention des SDK Fapshi : FAK_TEST_... = sandbox, FAK_... = live.
        if ($env === 'live' && str_starts_with($cle, 'FAK_TEST_')) {
            $avertissements[] = 'FAPSHI_ENV=live mais FAPSHI_API_KEY ressemble à une clé de test (FAK_TEST_...).';
        }
        if ($env === 'sandbox' && str_starts_with($cle, 'FAK_') && ! str_starts_with($cle, 'FAK_TEST_')) {
            $avertissements[] = 'FAPSHI_ENV=sandbox mais FAPSHI_API_KEY ressemble à une clé live : aucun vrai paiement ne passera.';
        }
        if (app()->environment('production') && ! str_starts_with((string) config('app.url'), 'https://')) {
            $avertissements[] = 'APP_URL n\'est pas en https : le webhook et le retour Fapshi doivent passer en HTTPS.';
        }

        // Paiements recus mais non conformes : l'acces n'est pas ouvert, l'equipe tranche.
        try {
            if (Schema::hasTable('fapshi_paiements')) {
                $aVerifier = FapshiPaiement::whereNull('activation_manuelle_id')->where('note', 'like', 'a_verifier%')->count();
                if ($aVerifier > 0) {
                    $avertissements[] = "{$aVerifier} paiement(s) Fapshi reçu(s) mais à vérifier à la main (colonne note de fapshi_paiements, voir docs/paiement-fapshi.md).";
                }
            }
        } catch (\Throwable) {
            // Base injoignable : deja signale plus haut.
        }

        return $avertissements;
    }
}
