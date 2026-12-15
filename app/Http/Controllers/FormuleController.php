<?php

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureExerciseQuota;
use App\Services\Billing\Delegues;
use App\Services\Billing\Fapshi\FapshiClient;
use App\Services\Billing\OffrePrePla;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * « Choisis ta formule » : Premium ou gratuit, avec ce que chacun donne.
 *
 * Montree a la fin de l'onboarding, et chaque fois qu'une limite gratuite est
 * atteinte (exercices du jour, epreuve blanche, correction IA, outils IA), avec
 * la raison en tete. Seulement pour l'apprenant independant de PrePla
 * (OffrePrePla::concerne) : un membre de centre ou une marque blanche n'y
 * arrive jamais.
 */
class FormuleController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if (! OffrePrePla::concerne($user)) {
            session()->reflash();

            return redirect()->route('dashboard');
        }

        if ($user->hasPremiumAccess()) {
            return redirect()->route('dashboard');
        }

        $raison = $request->query('raison');

        return Inertia::render('formule', [
            'raison' => in_array($raison, OffrePrePla::RAISONS, true) ? $raison : 'tableau',
            'prix' => Delegues::prix($user),
            'prixPlein' => Delegues::prixBarres($user),
            'code' => ($d = Delegues::delegueActif($user)) ? ['code' => $d->code, 'reduction' => $d->reduction] : null,
            'fapshi' => FapshiClient::estConfigure(),
            'carte' => filled(config('cashier.key')) && filled(config('cashier.secret'))
                && filled(config('services.stripe.prices.monthly')) && filled(config('services.stripe.prices.annual')),
            'gratuit' => [
                'exercicesParJour' => EnsureExerciseQuota::DAILY_FREE_LIMIT,
                'epreuves' => OffrePrePla::offert(OffrePrePla::EPREUVE),
                'corrections' => OffrePrePla::offert(OffrePrePla::CORRECTION),
                'outils' => OffrePrePla::offert(OffrePrePla::OUTIL),
            ],
            'examen' => $user->profile?->targetExam?->name,
        ]);
    }
}
