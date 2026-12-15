<?php

namespace App\Services\Billing;

use App\Models\User;
use App\Models\UserExerciseAttempt;
use App\Support\MarqueInstance;
use Illuminate\Support\Facades\DB;

/**
 * L'offre PrePla pour l'apprenant independant : gratuit limite, ou Premium.
 *
 * Avant elle, rien ne faisait sentir la limite : sept jours illimites a
 * l'inscription, puis un compteur cache sur telephone. Aucun des 76 apprenants
 * gratuits n'avait paye. Desormais, la formule se choisit a la fin de
 * l'onboarding, et le gratuit voit ce qu'il lui reste : 3 exercices par jour,
 * et quelques essais des fonctions qui coutent (epreuve blanche, correction IA
 * de l'ecrit et de l'oral, outils IA) avant de devoir payer.
 *
 * Jamais pour un membre d'un centre (eleve, enseignant, responsable : son centre
 * decide de son acces) ni sur une instance en marque blanche (FSZ, Ascona...) :
 * ce qu'on donne aux centres ne change pas.
 */
final class OffrePrePla
{
    public const EPREUVE = 'epreuve';

    public const CORRECTION = 'correction';

    public const OUTIL = 'outil';

    /** Les raisons qui menent a la page « Choisis ta formule ». */
    public const RAISONS = ['bienvenue', 'quota', self::EPREUVE, self::CORRECTION, self::OUTIL, 'tableau'];

    /** Les competences dont les exercices sont corriges par l'IA. */
    public const COMPETENCES_IA = ['writing', 'speaking'];

    /** L'apprenant releve-t-il de l'offre PrePla ? */
    public static function concerne(?User $user): bool
    {
        return $user !== null
            && ! MarqueInstance::personnalisee()
            && ! $user->isSuperAdmin()
            && ! $user->centers()->exists();
    }

    /** Releve de l'offre et n'a pas d'acces Premium : les limites s'appliquent. */
    public static function limite(?User $user): bool
    {
        return self::concerne($user) && ! $user->hasPremiumAccess();
    }

    /** Ce que la fonction offre en tout, d'apres config/prepla.php. */
    public static function offert(string $fonction): int
    {
        return match ($fonction) {
            self::EPREUVE => (int) config('prepla.offre.epreuves_offertes', 1),
            self::CORRECTION => (int) config('prepla.offre.corrections_ia_offertes', 3),
            self::OUTIL => (int) config('prepla.offre.outils_ia_offerts', 5),
        };
    }

    public static function utilise(User $user, string $fonction): int
    {
        // Les corrections IA se comptent sur les tentatives deja enregistrees :
        // pas de compteur a part qui pourrait diverger de la realite.
        if ($fonction === self::CORRECTION) {
            return UserExerciseAttempt::query()
                ->where('user_exercise_attempts.user_id', $user->id)
                ->join('exercises', 'exercises.id', '=', 'user_exercise_attempts.exercise_id')
                ->join('exercise_types', 'exercise_types.id', '=', 'exercises.exercise_type_id')
                ->whereIn('exercise_types.skill_type', self::COMPETENCES_IA)
                ->count();
        }

        return DB::table('usages_offerts')
            ->where('user_id', $user->id)
            ->where('fonction', $fonction)
            ->count();
    }

    public static function restant(User $user, string $fonction): int
    {
        return max(0, self::offert($fonction) - self::utilise($user, $fonction));
    }

    /** Vrai quand l'apprenant limite a epuise ses essais de cette fonction. */
    public static function bloque(?User $user, string $fonction): bool
    {
        return self::limite($user) && self::restant($user, $fonction) <= 0;
    }

    /** Note une utilisation offerte (epreuve blanche, outil IA). */
    public static function noter(?User $user, string $fonction): void
    {
        if (! self::limite($user) || $fonction === self::CORRECTION) {
            return;
        }

        DB::table('usages_offerts')->insert([
            'user_id' => $user->id,
            'fonction' => $fonction,
            'created_at' => now(),
        ]);
    }

    /**
     * Ce que le front recoit (donnee partagee « offre ») : null pour qui n'est
     * pas limite, sinon ce qu'il lui reste, pour l'afficher partout.
     *
     * @return array<string, int>|null
     */
    public static function pourFront(?User $user): ?array
    {
        if (! self::limite($user)) {
            return null;
        }

        $parJour = \App\Http\Middleware\EnsureExerciseQuota::DAILY_FREE_LIMIT;
        $faitsAujourdhui = UserExerciseAttempt::where('user_id', $user->id)
            ->where('created_at', '>=', now()->startOfDay())
            ->count();

        return [
            'exercicesParJour' => $parJour,
            'exercicesRestants' => max(0, $parJour - $faitsAujourdhui),
            'epreuvesRestantes' => self::restant($user, self::EPREUVE),
            'correctionsRestantes' => self::restant($user, self::CORRECTION),
            'outilsRestants' => self::restant($user, self::OUTIL),
        ];
    }
}
