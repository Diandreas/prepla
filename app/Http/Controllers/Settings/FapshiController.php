<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\FapshiPaiement;
use App\Services\Billing\Fapshi\FapshiClient;
use App\Services\Billing\Fapshi\PaiementsFapshi;
use App\Services\Center\Marque;
use App\Support\Traduction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Payer PrePla Plus par Orange Money ou MTN MoMo via la page securisee Fapshi.
 */
class FapshiController extends Controller
{
    private static function erreurDemarrage(): string
    {
        return Traduction::t('Le paiement n\'a pas pu démarrer. Réessaie dans un instant, ou paie par WhatsApp juste en dessous.');
    }

    public function demarrer(Request $request, PaiementsFapshi $paiements): Response
    {
        // Seule la formule compte : le montant est toujours calcule par le serveur.
        $donnees = $request->validate(['formule' => ['required', 'string', 'in:mensuel,annuel']]);
        $user = $request->user();

        if (app(Marque::class)->offrePrePlaMasquee($user)) {
            return redirect()->route('dashboard');
        }
        if (! FapshiClient::estConfigure()) {
            return back()->with('error', self::erreurDemarrage());
        }

        try {
            $paiement = $paiements->demarrer($user, $donnees['formule']);
        } catch (\Throwable $e) {
            Log::error('Fapshi : demarrage du paiement impossible', ['user_id' => $user->id, 'message' => $e->getMessage()]);

            return back()->with('error', self::erreurDemarrage());
        }

        if (blank($paiement->lien)) {
            return back()->with('error', self::erreurDemarrage());
        }

        // Redirection vers un autre site depuis une requete Inertia.
        return Inertia::location($paiement->lien);
    }

    /**
     * Fapshi renvoie l'apprenant ici apres le paiement. On ne lit PAS les
     * parametres ajoutes a l'adresse : on redemande le statut a Fapshi.
     */
    public function retour(Request $request, FapshiPaiement $paiement, PaiementsFapshi $paiements): RedirectResponse
    {
        abort_unless($paiement->user_id === $request->user()->id, 404);

        // verifier() relit la ligne en base meme sans appeler Fapshi : le webhook
        // a peut-etre ouvert l'acces pendant cette requete.
        $paiement = $paiements->verifier($paiement);
        $redirection = redirect()->route('subscription.index');

        // L'etat du paiement pour l'ecran de retour (attente, reussi, echec...).
        // Reussi sans note : l'activation est en cours ailleurs, l'ecran se
        // remet a jour tout seul ('attente'). Avec une note : verification a la main.
        $etat = match (true) {
            $paiement->activation_manuelle_id !== null => 'reussi',
            $paiement->statut === 'SUCCESSFUL' && filled($paiement->note) => 'verification',
            $paiement->statut === 'FAILED' => 'echec',
            $paiement->statut === 'EXPIRED' => 'expire',
            default => 'attente',
        };
        $redirection->with('fapshi_retour', ['etat' => $etat, 'paiement' => $paiement->id, 'formule' => $paiement->formule]);

        if ($etat === 'reussi') {
            $fin = $request->user()->fresh()->premium_until?->translatedFormat('d F Y');

            return $redirection->with('success', Traduction::t('C\'est payé ! PrePla Plus est ouvert jusqu\'au {fin}.', ['fin' => $fin]));
        }

        return match ($etat) {
            'verification' => $redirection->with('error', Traduction::t('Ton paiement est bien reçu. On le vérifie à la main : ton accès s\'ouvre très vite. Si rien ne bouge, écris-nous sur WhatsApp.')),
            'echec' => $redirection->with('error', Traduction::t('Le paiement n\'a pas abouti. Vérifie ton solde puis réessaie.')),
            'expire' => $redirection->with('error', Traduction::t('Ce lien a expiré, relance le paiement.')),
            default => $redirection->with('error', Traduction::t('Ton paiement est en cours de confirmation. Recharge la page dans une minute.')),
        };
    }
}
