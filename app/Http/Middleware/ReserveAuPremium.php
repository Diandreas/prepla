<?php

namespace App\Http\Middleware;

use App\Services\Billing\OffrePrePla;
use App\Support\Traduction;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Une fonction Premium (epreuve blanche, outils IA) une fois les essais offerts
 * epuises : l'apprenant gratuit de PrePla part sur « Choisis ta formule », qui
 * lui dit pourquoi. Les centres et les marques blanches ne sont jamais arretes
 * (OffrePrePla::limite).
 *
 * Usage : ->middleware(ReserveAuPremium::class.':outil')
 */
class ReserveAuPremium
{
    public function handle(Request $request, Closure $next, string $fonction): Response
    {
        if (! OffrePrePla::bloque($request->user(), $fonction)) {
            return $next($request);
        }

        $adresse = route('formule', ['raison' => $fonction]);

        // Les outils IA appellent en fetch : une reponse JSON que l'ecran affiche.
        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'error' => Traduction::t('Tes essais gratuits de cette fonction sont utilisés. Passe au Premium pour continuer.'),
                'formule' => $adresse,
            ], 402);
        }

        return redirect()->to($adresse);
    }
}
