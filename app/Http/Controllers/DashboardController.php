<?php

namespace App\Http\Controllers;

use App\Models\CurriculumSkeleton;
use App\Models\LearningPathNode;
use App\Models\Lesson;
use App\Models\UserError;
use App\Models\UserExerciseAttempt;
use App\Models\UserLearningProgress;
use App\Services\Center\ParcoursEleveDeCentre;
use App\Services\LearningJourneyService;
use App\Services\LevelAdvancementService;
use App\Services\PersonalLexiconService;
use App\Support\Traduction;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $user = auth()->user();
        $profile = $user->profile?->load('targetExam.language');
        $examId = $profile?->target_exam_id;

        $chapters = [];
        $totalNodes = 0;
        $completedNodes = 0;

        // Check if user has the new curriculum skeleton (Pilier 9)
        $skeleton = CurriculumSkeleton::where('user_id', $user->id)->first();
        $hasCurriculum = $skeleton !== null;

        // Curriculum data
        $curriculumData = null;
        $nextLesson = null;
        $errorDiagnostic = [];

        if ($hasCurriculum) {
            // Les parcours d'avant portaient tous leurs objectifs sans niveau : on les
            // fige au premier passage, sinon la pratique reste bloquée en A1.
            $skeleton->ensureObjectiveLevels($profile?->current_level ?? 'A1');
            // Un examen clot chaque palier : sans lui, on enchainait les niveaux sans
            // jamais verifier que le precedent tenait.
            $skeleton->ensureLevelExams();
            $pendingExam = $skeleton->pendingLevelExam();

            // New adaptive system
            $currentObjective = $skeleton->currentObjective();
            $objectives = $skeleton->objectives ?? [];
            $doneCount = collect($objectives)->filter(fn ($o) => ($o['status'] ?? '') === 'done')->count();
            $practiceDoneCount = collect($objectives)->filter(fn ($o) => ($o['status'] ?? '') === 'current_practice')->count();
            $totalCount = count($objectives);

            // The journey is complete when every objective is done — used to show a
            // "goal reached" screen + maintenance mode instead of endless generation.
            $journeyComplete = $totalCount > 0 && $doneCount === $totalCount;

            $curriculumData = [
                'current_objective' => $currentObjective,
                'current_index' => $skeleton->current_objective_index,
                'total_objectives' => $totalCount,
                'progress_percent' => $totalCount > 0 ? (int) round((($doneCount + $practiceDoneCount) / $totalCount) * 100) : 0,
                'consecutive_failures' => $skeleton->consecutive_failures,
                'journey_complete' => $journeyComplete,
                'target_level' => $profile?->target_score ?? null,
            ];

            // Get the most recent lesson
            $nextLesson = Lesson::where('user_id', $user->id)
                ->orderByDesc('created_at')
                ->first();

            // Error diagnostics (Pilier 4)
            $errorDiagnostic = UserError::categoryStats($user->id);

            $totalNodes = $totalCount * 2; // Each objective is 2 nodes (Lesson + Practice)
            $completedNodes = $doneCount * 2 + $practiceDoneCount; // each current_practice = lesson done (1 node)

            // Fetch explicitly related lessons
            $userLessons = Lesson::where('user_id', $user->id)
                ->whereNotNull('skeleton_objective_index')
                ->get()
                ->keyBy('skeleton_objective_index');

            // Practice nodes the user has actually started/finished, so a practice
            // that was attempted but not yet mastered shows 'attempted' instead of
            // staying 'À faire' forever.
            $practiceProgressByNode = UserLearningProgress::where('user_id', $user->id)
                ->whereIn('status', ['in_progress', 'completed'])
                ->pluck('status', 'node_id');

            // --- PILOT 9: GENERATE ROADMAP FROM CURRICULUM SKELETON ---
            $chapterIndex = 1;
            // Group by 3 objectives per "chapter" visually
            $groupedObjectives = collect($objectives)->chunk(3);

            foreach ($groupedObjectives as $chunkIndex => $objChunk) {
                $nodes = [];
                foreach ($objChunk as $i => $objective) {
                    // chunk() preserves the original keys; $i already is the objective index.
                    $globalIndex = $i;

                    $lessonStatus = 'locked';
                    $practiceStatus = 'locked';

                    $objStatus = $objective['status'] ?? 'pending';

                    if ($objStatus === 'done') {
                        $lessonStatus = 'completed';
                        $practiceStatus = 'completed';
                    } elseif ($objStatus === 'current_practice') {
                        $lessonStatus = 'completed';
                        $practiceStatus = 'available';
                    } elseif ($objStatus === 'current') {
                        $lessonStatus = 'available';
                        // Une leçon restée en brouillon (service de rédaction indisponible)
                        // n'a ni contenu ni quiz : la garder verrouillante arrêtait net le
                        // parcours d'un nouveau compte. On ouvre la pratique à la place.
                        $practiceStatus = ($userLessons->get($globalIndex)?->status === 'draft') ? 'available' : 'locked';
                    }

                    // Try to link the exact lesson if already generated/started
                    $relatedLesson = $userLessons->get($globalIndex);
                    if ($relatedLesson && $relatedLesson->concept !== ($objective['concept'] ?? null)) {
                        $relatedLesson = null;
                    }
                    $lessonUrl = $relatedLesson
                        ? route('lessons.show', $relatedLesson->id)
                        : route('lessons.next');

                    // Un examen de palier n'a ni lecon ni pratique : c'est une epreuve,
                    // affichee comme un seul noeud au bout de son niveau.
                    if (($objective['is_level_exam'] ?? false) === true) {
                        $examLevel = $objective['level'] ?? 'A1';
                        $examStatus = ($objective['status'] ?? 'pending') === 'done'
                            ? 'completed'
                            : (($pendingExam['index'] ?? null) === $globalIndex ? 'available' : 'locked');

                        $nodes[] = [
                            'id' => 'x_'.$globalIndex,
                            'title' => Traduction::t('Examen {niveau}', ['niveau' => $examLevel]),
                            'description' => Traduction::t('Consolide tout le niveau {niveau}', ['niveau' => $examLevel]),
                            'icon' => 'trophy',
                            'skill_type' => 'exam',
                            'level' => $examLevel,
                            'status' => $examStatus,
                            'xp_reward' => 60,
                            'type' => 'level_exam',
                            'action_url' => route('level.exam', $examLevel),
                        ];

                        continue;
                    }

                    // Le niveau d'un objectif commande la difficulté des exercices générés.
                    // Écrit en dur à 'A1', il faisait traverser tout le parcours — jusqu'aux
                    // objectifs de fluidité avancée — avec des exercices de débutant.
                    $objectiveLevel = $skeleton->levelForObjective($globalIndex, $profile?->current_level);

                    // Make sure a LearningPathNode exists for this objective for the Practice session
                    $nodeEntity = $relatedLesson?->node ?? LearningPathNode::firstOrCreate(
                        ['exam_id' => $examId, 'title' => $objective['title']],
                        [
                            'chapter_name' => 'Étape '.$chapterIndex,
                            'chapter_order' => $chapterIndex,
                            'sort_order' => $globalIndex,
                            'description' => $objective['concept'],
                            'node_type' => 'lesson',
                            'skill_type' => 'grammar',
                            'xp_reward' => 30,
                            'level' => $objectiveLevel,
                        ]
                    );

                    // Les nœuds créés avant ce correctif sont tous restés en 'A1'.
                    if ($nodeEntity->level !== $objectiveLevel) {
                        $nodeEntity->update(['level' => $objectiveLevel]);
                    }

                    // Nœud Théorique (Leçon)
                    $nodes[] = [
                        'id' => 'l_'.$globalIndex,
                        'title' => Traduction::t('Théorie'),
                        'description' => $objective['title'],
                        'icon' => 'book',
                        'skill_type' => 'theory',
                        'level' => $objectiveLevel,
                        'status' => $lessonStatus,
                        'xp_reward' => 10,
                        'type' => 'lesson', // New property for UI mapping
                        'action_url' => $lessonUrl,
                    ];

                    // If the practice is available but already attempted (started or
                    // completed a session) without mastering it yet, mark it as such
                    // so the UI can show "déjà fait / à améliorer" rather than "À faire".
                    if ($practiceStatus === 'available' && isset($practiceProgressByNode[$nodeEntity->id])) {
                        $practiceStatus = 'attempted';
                    }

                    // Nœud Pratique (Exercice)
                    $nodes[] = [
                        'id' => 'p_'.$globalIndex,
                        'title' => Traduction::t('Pratique'),
                        'description' => Traduction::t('Exercices: {titre}', ['titre' => $objective['title']]),
                        'icon' => 'target',
                        'skill_type' => 'practice',
                        'level' => $objectiveLevel,
                        'status' => $practiceStatus,
                        'xp_reward' => 30,
                        'type' => 'practice',
                        'action_url' => route('node.start', $nodeEntity->id),
                    ];
                }

                $chapters[] = [
                    'name' => Traduction::t('Module {n}', ['n' => $chapterIndex]),
                    'order' => $chapterIndex,
                    'nodes' => $nodes,
                ];
                $chapterIndex++;
            }
        } elseif ($examId) {
            // Legacy roadmap system (kept for backwards compatibility)
            $userProgress = UserLearningProgress::where('user_id', $user->id)
                ->with(['node' => function ($q) use ($examId) {
                    $q->where('exam_id', $examId);
                }])
                ->get()
                ->filter(fn ($p) => $p->node !== null) // Sécurité si un nœud a été supprimé
                ->sortBy(function ($p) {
                    return $p->node->chapter_order * 1000 + $p->node->sort_order;
                });

            if (! $hasCurriculum) {
                $totalNodes = $userProgress->count();
                $completedNodes = $userProgress->where('status', 'completed')->count();
            }

            // 2. Grouper par chapitre
            $chapters = $userProgress->groupBy(function ($p) {
                return $p->node->chapter_name ?? Traduction::t('Introduction');
            })->map(function ($items, $name) {
                return [
                    'name' => $name,
                    'order' => $items->first()->node->chapter_order ?? 1,
                    'nodes' => $items->map(function ($p) {
                        return [
                            'id' => $p->node->id,
                            'title' => $p->node->title,
                            'description' => $p->node->description,
                            'icon' => $p->node->icon,
                            'skill_type' => $p->node->skill_type,
                            'level' => $p->node->level,
                            'status' => $p->status,
                            'scheduled_for' => $p->scheduled_for,
                            'xp_reward' => $p->node->xp_reward,
                        ];
                    })->values(),
                ];
            })->values()->sortBy('order')->values()->toArray();
        }

        // Due errors count (Pilier 3: SM-2) — meme perimetre que la seance de
        // revision. Il comptait toutes les erreurs dues, comprehension incluse :
        // le badge promettait des revisions qui n'existaient pas.
        $dueErrorsCount = UserError::conceptDue($user->id)->count();

        // CE QU'IL A FAIT AUJOURD'HUI. Rien, nulle part, ne le disait : il
        // terminait sa seance et retrouvait le meme ecran qu'avant. On lit les
        // tentatives du jour, qui portent deja la duree et la reussite.
        $duJour = \App\Models\UserExerciseAttempt::where('user_id', $user->id)
            ->whereDate('created_at', today())->get();

        // Eleve d'un centre en « devoirs seulement » : pas de parcours personnel
        // PrePla a l'accueil, seulement le travail donne par son centre.
        $eleveDeCentre = app(ParcoursEleveDeCentre::class);
        $centreSeul = $eleveDeCentre->contenuReserveAuCentre($user);

        // Ne pas proposer le programme personnel à la place des devoirs du centre.
        $writing = $examId && ! $eleveDeCentre->appartenance($user)
            ? \App\Models\ExamSection::where('exam_id', $examId)->where('skill_type', 'writing')
                ->where('slug', '!=', 'level-assessment')->whereHas('exerciseTypes')->first()
            : null;

        return Inertia::render('dashboard', [
            'writingUrl' => $writing ? route('practice.section', [$examId, $writing]) : null,
            'aujourdhui' => [
                'exercices' => $duJour->count(),
                'minutes' => (int) round($duJour->sum('time_spent') / 60),
                // Sans tentative, pas de moyenne : on ne montre pas « 0 % » a
                // quelqu'un qui n'a simplement pas encore commence.
                'reussite' => $duJour->isEmpty() ? null : (int) round($duJour->avg('accuracy_percent')),
            ],
            'profile' => $profile,
            'chapters' => $centreSeul ? [] : $chapters,
            'stats' => [
                'total_nodes' => $totalNodes,
                'completed_nodes' => $completedNodes,
                'progress_percent' => $totalNodes > 0 ? round(($completedNodes / $totalNodes) * 100) : 0,
            ],
            // New curriculum data (Pilier 9)
            'curriculum' => $centreSeul ? null : $curriculumData,
            'nextLesson' => $centreSeul ? null : $nextLesson,
            'errorDiagnostic' => $errorDiagnostic,
            // Ce qui est acquis au niveau, et ce qui manque pour monter.
            'bilanNiveau' => ($examId && ! $centreSeul && $profile?->current_level && $profile->current_level !== 'TEST')
                ? app(LevelAdvancementService::class)->bilanDuNiveau($user->id, (int) $examId, $profile->current_level)
                : null,
            'dueErrorsCount' => $dueErrorsCount,
            'nextAction' => app(LearningJourneyService::class)->nextAction($user),
            'wordReviewCount' => app(PersonalLexiconService::class)->due($user)->count(),
            // B2B: when the learner belongs to a center, their assignments take
            // priority over the personal AI journey.
            'centerMode' => $eleveDeCentre->appartenance($user) !== null,
            'centerAssignments' => $this->centerAssignments($user),
            'contenuCentre' => $centreSeul,
        ]);
    }

    /**
     * Les devoirs publies de l'eleve dans son centre courant, avec sa propre
     * progression, l'echeance la plus proche d'abord (ParcoursEleveDeCentre).
     *
     * @return array<int, array<string, mixed>>
     */
    private function centerAssignments($user): array
    {
        return app(ParcoursEleveDeCentre::class)->devoirs($user)->all();
    }
}
