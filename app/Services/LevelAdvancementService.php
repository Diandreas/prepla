<?php

namespace App\Services;

use App\Models\CurriculumSkeleton;
use App\Models\Exam;
use App\Models\LevelAssessment;
use App\Models\UserExerciseAttempt;
use App\Models\UserProfile;
use App\Support\Traduction;

class LevelAdvancementService
{
    private const CEFR_ORDER = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

    /** Précision moyenne exigée sur les dernières séances pour monter d'un cran. */
    public const ADVANCE_THRESHOLD = 70;

    /** Séances de compréhension (lecture, écoute, grammaire...) exigées au niveau. */
    public const MIN_RECEPTION = 5;

    /** Productions écrites, et orales, exigées au niveau courant. */
    public const MIN_PRODUCTION = 2;

    /**
     * Moyenne exigée sur chaque production. Plus basse que la réception : une
     * rédaction notée 60 % au bon niveau est déjà une vraie réussite.
     */
    public const PRODUCTION_THRESHOLD = 60;

    /**
     * Monte l'apprenant d'un niveau quand il a bouclé tout son niveau courant.
     *
     * Jusqu'ici, rien n'appelait ce service : la table des évaluations est restée
     * vide depuis l'ouverture, et personne n'a jamais changé de niveau après son
     * test de positionnement. Un apprenant pouvait finir un parcours entier, des
     * pronoms de base à la fluidité avancée, en restant marqué A1.
     *
     * Règle retenue : tous les objectifs de son niveau sont terminés, et le
     * bilan du niveau (voir bilanDuNiveau) est complet : la compréhension tient
     * la moyenne, ET l'écrit ET l'oral ont été pratiqués au niveau avec un seuil
     * minimal. Une simple moyenne laissait monter quelqu'un qui n'avait jamais
     * écrit ni parlé à ce niveau.
     *
     * Attention : aucune route n'appelle cette méthode. La promotion réelle
     * passe par l'examen de palier (assessAfterBossNode) et, pour le A0, par
     * promouvoirGrandDebutant à chaque séance enregistrée.
     */
    public function assessAfterObjective(int $userId, CurriculumSkeleton $skeleton): ?string
    {
        $profile = UserProfile::where('user_id', $userId)->first();
        if (!$profile) {
            return null;
        }

        $currentLevel = $profile->current_level ?? 'A1';
        $nextLevel = $this->getNextLevel($currentLevel);
        if (!$nextLevel) {
            return null; // déjà au sommet de l'échelle
        }

        // Un grand débutant (A0) n'a aucun objectif marqué A0 : son parcours
        // commence au A1. Il restait donc A0 pour toujours. Il passe A1 dès que
        // sa compréhension tient sur les exercices A1 qu'il fait.
        if ($currentLevel === 'A0') {
            return $this->promouvoirGrandDebutant($userId, $skeleton->exam_id);
        }

        $objectives = $skeleton->objectives ?? [];
        $foundAtLevel = false;

        foreach ($objectives as $index => $objective) {
            if ($skeleton->levelForObjective($index, $currentLevel) !== $currentLevel) {
                continue;
            }

            $foundAtLevel = true;
            if (($objective['status'] ?? 'pending') !== 'done') {
                return null; // il reste du travail à ce niveau
            }
        }

        if (!$foundAtLevel) {
            return null;
        }

        $bilan = $this->bilanDuNiveau($userId, $skeleton->exam_id, $currentLevel);
        if (!$bilan['pret']) {
            return null;
        }

        return $this->promouvoir($profile, $skeleton->exam_id, $currentLevel, $nextLevel, $bilan);
    }

    /**
     * Un grand débutant (A0) passe A1 dès que sa compréhension tient sur les
     * exercices A1 qu'il fait. Appelé à chaque séance enregistrée : aucun
     * objectif ni examen de palier n'est marqué A0, sans cela il restait A0.
     */
    public function promouvoirGrandDebutant(int $userId, int $examId): ?string
    {
        $profile = UserProfile::where('user_id', $userId)->first();
        if (!$profile || $profile->current_level !== 'A0') {
            return null;
        }

        $bilan = $this->bilanDuNiveau($userId, $examId, 'A0');
        if (!$bilan['pret']) {
            return null;
        }

        return $this->promouvoir($profile, $examId, 'A0', 'A1', $bilan);
    }

    /**
     * L'examen de palier d'un niveau ne promeut que l'apprenant de ce niveau.
     * Seule exception : l'examen A1 réussi par un A0, puisqu'il n'existe pas
     * d'examen A0 et que son parcours commence au A1.
     */
    public static function examenPromeut(?string $niveauApprenant, ?string $niveauExamen): bool
    {
        if ($niveauApprenant === null || $niveauExamen === null) {
            return false;
        }

        return $niveauApprenant === $niveauExamen
            || ($niveauApprenant === 'A0' && $niveauExamen === 'A1');
    }

    private function promouvoir(UserProfile $profile, int $examId, string $currentLevel, string $nextLevel, array $bilan): string
    {
        LevelAssessment::create([
            'user_id' => $profile->user_id,
            'exam_id' => $examId,
            'assessed_level' => $nextLevel,
            'previous_level' => $currentLevel,
            'assessment_type' => 'curriculum',
            'score_details' => [
                'average_accuracy' => $bilan['reception']['moyenne'],
                'threshold' => self::ADVANCE_THRESHOLD,
                'sessions_considered' => $bilan['reception']['seances'],
                'writing' => $bilan['ecrit'],
                'speaking' => $bilan['oral'],
            ],
            'assessed_at' => now(),
        ]);

        $profile->update(['current_level' => $nextLevel]);

        return $nextLevel;
    }

    /**
     * Ce que l'apprenant a montré à son niveau, compétence par compétence, et
     * ce qui lui manque encore pour monter (phrases prêtes à afficher).
     *
     * Seules comptent les séances faites à ce niveau et sur cet examen : les
     * exercices d'un niveau inférieur (repêchage du parcours, espace hors ligne)
     * tiraient la moyenne vers le haut et faisaient monter sur du plus facile.
     *
     * @return array{pret: bool, reception: array, ecrit: array, oral: array, manques: list<string>}
     */
    public function bilanDuNiveau(int $userId, int $examId, string $level): array
    {
        // Le A0 travaille sur des exercices A1 (il n'en existe pas en A0) ; seule
        // sa compréhension est exigée pour passer A1.
        $grandDebutant = $level === 'A0';
        $niveauExercices = $grandDebutant ? 'A1' : $level;

        $seances = UserExerciseAttempt::query()
            ->where('user_exercise_attempts.user_id', $userId)
            ->join('exercises', 'exercises.id', '=', 'user_exercise_attempts.exercise_id')
            ->leftJoin('exercise_types', 'exercise_types.id', '=', 'exercises.exercise_type_id')
            ->where('exercises.difficulty', $niveauExercices)
            ->where('exercises.exam_id', $examId)
            ->orderByDesc('user_exercise_attempts.created_at')
            ->orderByDesc('user_exercise_attempts.id')
            ->get(['user_exercise_attempts.accuracy_percent', 'exercise_types.skill_type']);

        // Lecture, ecoute, grammaire, vocabulaire : tout ce qui n'est pas une
        // production compte comme de la reception.
        $parFamille = $seances->groupBy(fn ($s) => match ($s->skill_type) {
            'writing' => 'ecrit',
            'speaking' => 'oral',
            default => 'reception',
        });

        $resume = function (string $famille, int $minimum, int $seuil, int $fenetre) use ($parFamille): array {
            $notes = ($parFamille[$famille] ?? collect())->take($fenetre)->pluck('accuracy_percent');
            $moyenne = $notes->isEmpty() ? null : round((float) $notes->avg(), 1);

            return [
                'seances' => $notes->count(),
                'moyenne' => $moyenne,
                'minimum' => $minimum,
                'seuil' => $seuil,
                'ok' => $notes->count() >= $minimum && $moyenne !== null && $moyenne >= $seuil,
            ];
        };

        $reception = $resume('reception', self::MIN_RECEPTION, self::ADVANCE_THRESHOLD, 20);
        $ecrit = $resume('ecrit', self::MIN_PRODUCTION, self::PRODUCTION_THRESHOLD, 10);
        $oral = $resume('oral', self::MIN_PRODUCTION, self::PRODUCTION_THRESHOLD, 10);

        // Détail affiché à l'apprenant : lecture et écoute séparées (la règle de
        // passage, elle, les additionne dans la compréhension).
        $detail = function (array $familles, int $fenetre) use ($seances): array {
            $notes = $seances->filter(fn ($s) => in_array($s->skill_type, $familles, true))
                ->take($fenetre)->pluck('accuracy_percent');

            return [
                'seances' => $notes->count(),
                'moyenne' => $notes->isEmpty() ? null : round((float) $notes->avg(), 1),
            ];
        };
        $competences = [
            'lecture' => $detail(['reading', 'grammar', 'mixed'], 20) + ['exige' => true],
            'ecoute' => $detail(['listening'], 20) + ['exige' => true],
            'ecrit' => ['seances' => $ecrit['seances'], 'moyenne' => $ecrit['moyenne'], 'exige' => !$grandDebutant],
            'oral' => ['seances' => $oral['seances'], 'moyenne' => $oral['moyenne'], 'exige' => !$grandDebutant],
        ];

        $manques = [];
        $parties = [[$reception, 'reception']];
        if (!$grandDebutant) {
            $parties[] = [$ecrit, 'ecrit'];
            $parties[] = [$oral, 'oral'];
        }
        foreach ($parties as [$partie, $famille]) {
            if ($partie['ok']) {
                continue;
            }
            $vars = ['n' => $partie['minimum'] - $partie['seances'], 'niveau' => $niveauExercices,
                'minimum' => $partie['minimum'], 'moyenne' => $partie['moyenne'], 'seuil' => $partie['seuil']];
            if ($partie['seances'] < $partie['minimum']) {
                $manques[] = match ([$famille, $vars['n'] === 1]) {
                    ['reception', true] => Traduction::t('Encore 1 exercice de compréhension au niveau {niveau} (minimum {minimum}).', $vars),
                    ['reception', false] => Traduction::t('Encore {n} exercices de compréhension au niveau {niveau} (minimum {minimum}).', $vars),
                    ['ecrit', true] => Traduction::t('Encore 1 production écrite au niveau {niveau} (minimum {minimum}).', $vars),
                    ['ecrit', false] => Traduction::t('Encore {n} productions écrites au niveau {niveau} (minimum {minimum}).', $vars),
                    ['oral', true] => Traduction::t('Encore 1 production orale au niveau {niveau} (minimum {minimum}).', $vars),
                    ['oral', false] => Traduction::t('Encore {n} productions orales au niveau {niveau} (minimum {minimum}).', $vars),
                };
            } else {
                $manques[] = match ($famille) {
                    'reception' => Traduction::t('Tes exercices de compréhension au niveau {niveau} sont à {moyenne} % en moyenne : il faut {seuil} %.', $vars),
                    'ecrit' => Traduction::t('Tes productions écrites au niveau {niveau} sont à {moyenne} % en moyenne : il faut {seuil} %.', $vars),
                    'oral' => Traduction::t('Tes productions orales au niveau {niveau} sont à {moyenne} % en moyenne : il faut {seuil} %.', $vars),
                };
            }
        }

        return [
            // Hors A0, « pret » veut dire « prêt pour l'examen de niveau » : c'est
            // l'examen, et lui seul, qui fait monter (voir assessAfterBossNode).
            'pret' => $manques === [],
            'regle' => $grandDebutant ? 'comprehension' : 'examen',
            'examen_seuil' => self::ADVANCE_THRESHOLD,
            'niveau' => $level,
            'niveau_suivant' => $this->getNextLevel($level),
            'competences' => $competences,
            'reception' => $reception,
            'ecrit' => $ecrit,
            'oral' => $oral,
            'manques' => $manques,
        ];
    }

    /**
     * Seule vraie règle de passage hors A0 : l'examen de fin de palier réussi
     * à ADVANCE_THRESHOLD au moins. $examLevel est le niveau de cet examen ;
     * un A0 qui réussit l'examen A1 a validé le A1 et passe donc A2.
     */
    public function assessAfterBossNode(int $userId, int $examId, float $score, ?string $examLevel = null): ?string
    {
        $profile = UserProfile::where('user_id', $userId)->first();
        if (!$profile) {
            return null;
        }

        $currentLevel = $profile->current_level ?? 'A1';
        $threshold = self::ADVANCE_THRESHOLD;

        if ($score < $threshold) {
            return null;
        }

        if ($examLevel !== null && !self::examenPromeut($currentLevel, $examLevel)) {
            return null;
        }

        $nextLevel = $this->getNextLevel($examLevel ?? $currentLevel);
        if (!$nextLevel) {
            return null; // Already at C2
        }

        // Record assessment
        LevelAssessment::create([
            'user_id' => $userId,
            'exam_id' => $examId,
            'assessed_level' => $nextLevel,
            'previous_level' => $currentLevel,
            'assessment_type' => 'boss_test',
            'score_details' => ['score' => $score, 'threshold' => $threshold],
            'assessed_at' => now(),
        ]);

        // Update user profile
        $profile->update(['current_level' => $nextLevel]);

        return $nextLevel;
    }

    public function shouldSuggestAssessment(int $userId, int $examId): bool
    {
        $recentAttempts = UserExerciseAttempt::where('user_id', $userId)
            ->orderByDesc('created_at')
            ->limit(30)
            ->pluck('accuracy_percent');

        if ($recentAttempts->count() < 10) {
            return false;
        }

        return $recentAttempts->avg() >= 85;
    }

    private function getNextLevel(string $current): ?string
    {
        $index = array_search($current, self::CEFR_ORDER);
        if ($index === false || $index >= count(self::CEFR_ORDER) - 1) {
            return null;
        }
        return self::CEFR_ORDER[$index + 1];
    }
}
