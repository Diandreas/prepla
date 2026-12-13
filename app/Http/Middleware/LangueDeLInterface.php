<?php

namespace App\Http\Middleware;

use App\Support\LanguesInterface;
use App\Support\Traduction;
use Carbon\Carbon;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Met le serveur dans la langue de l'interface de l'apprenant connecte : ses
 * messages (Traduction::t) et ses dates (Carbon) suivent le choix de l'en-tete.
 * Un visiteur reste en francais.
 */
class LangueDeLInterface
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user !== null) {
            $profil = $user->profile;
            $langue = LanguesInterface::active($profil);
            Traduction::utiliser($langue, LanguesInterface::maternelle($profil));
            Carbon::setLocale($langue);
        } else {
            Traduction::utiliser('fr');
        }

        try {
            return $next($request);
        } finally {
            // Les tests et les workers enchainent les requetes dans le meme processus.
            Traduction::utiliser('fr');
            Carbon::setLocale('fr');
        }
    }
}
