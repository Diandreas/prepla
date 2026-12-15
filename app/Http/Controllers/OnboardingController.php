<?php

namespace App\Http\Controllers;

use App\Models\Exam;
use App\Models\Language;
use App\Models\LearningPathNode;
use App\Models\UserLearningProgress;
use App\Models\UserProfile;
use App\Services\AI\PlacementTestService;
use App\Services\AI\RoadmapGeneratorService;
use App\Services\Curriculum\CurriculumPlannerService;
use App\Support\Traduction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class OnboardingController extends Controller
{
    public function __construct(
        protected PlacementTestService $placementTest,
        protected RoadmapGeneratorService $roadmapGenerator,
        protected CurriculumPlannerService $curriculumPlanner
    ) {
    }

    // ─── Étape 1 : Langue maternelle ────────────────────────────────────────

    public function nativeLanguage(Request $request): Response
    {
        $profile = auth()->user()->profile;

        return Inertia::render('onboarding/native-language', [
            'currentNativeLanguage' => $profile?->native_language,
            // Renvoye ici par storeExam : la langue maternelle cochee est celle
            // de l'examen choisi. On le dit, et on laisse corriger.
            'langueDeLExamen' => $request->boolean('verifier') ? $profile?->targetExam?->language?->name : null,
        ]);
    }

    public function storeNativeLanguage(Request $request)
    {
        $validated = $request->validate([
            'native_language' => 'required|string|max:50',
        ]);

        $profile = UserProfile::firstOrNew(['user_id' => $request->user()->id]);
        $profile->native_language = $validated['native_language'];

        // L'interface restait en français même après avoir déclaré l'anglais comme
        // langue maternelle : personne ne la déduisait de ce choix. On ne touche pas
        // à un réglage que l'apprenant aurait déjà fixé lui-même.
        if (!$profile->interface_language) {
            $profile->interface_language = \App\Support\LanguesInterface::maternelle($profile);
        }

        $profile->save();

        // L'eleve d'un centre s'arrete la : son examen et son niveau viennent de sa
        // classe, et sa prochaine mission de ses devoirs.
        if (app(\App\Services\Center\ParcoursEleveDeCentre::class)->appartenance($request->user())) {
            return redirect()->route('dashboard');
        }

        // Retour de la verification : l'examen est deja choisi, on ne le redemande
        // pas. Confirmer la meme langue reste permis, sans boucle.
        if ($request->boolean('verifier') && $profile->target_exam_id) {
            return redirect()->route('onboarding.goal');
        }

        return redirect()->route('onboarding.exam');
    }

    // ─── Étape 2 : Choix de l'examen ────────────────────────────────────────

    public function examSelect(): Response
    {
        // L'eleve d'un centre ne choisit que parmi les examens que son centre
        // propose ; une langue sans examen retenu disparait de la liste.
        $centre = auth()->user()?->center();
        $retenus = $centre?->examensRetenus();

        $slugs = \App\Support\MarqueInstance::examens();

        $languages = Language::where('is_active', true)
            ->with(['exams' => function ($q) use ($retenus, $slugs) {
                if ($retenus !== null) {
                    $q->whereIn('exams.id', $retenus);
                }
                // L'instance (marque blanche) ne propose que ses examens.
                if ($slugs !== []) {
                    $q->whereIn('exams.slug', $slugs);
                }
            }])
            ->get();

        if ($retenus !== null || $slugs !== []) {
            $languages = $languages->filter(fn (Language $l) => $l->exams->isNotEmpty())->values();
        }

        return Inertia::render('onboarding/exam-select', [
            'languages' => $languages,
        ]);
    }

    public function storeExam(Request $request)
    {
        $validated = $request->validate([
            'exam_id' => ['required', 'exists:exams,id', new \App\Rules\ExamenDuCentre($request->user()->center())],
            // « Je ne sais pas quel examen passer » : l'eleve a donne sa raison
            // et l'ecran lui a conseille cet examen.
            'raison' => ['nullable', 'in:etudes,travail,pays,progresser'],
        ]);

        $profile = UserProfile::updateOrCreate(
            ['user_id' => $request->user()->id],
            ['target_exam_id' => $validated['exam_id']]
        );

        $preferences = $profile->learning_preferences ?? [];
        if (! empty($validated['raison'])) {
            $preferences['raison_apprentissage'] = $validated['raison'];
            $preferences['examen_conseille'] = true;
        } else {
            unset($preferences['examen_conseille']);
        }
        if ($preferences !== ($profile->learning_preferences ?? [])) {
            $profile->update(['learning_preferences' => $preferences]);
        }

        // Langue maternelle = langue de l'examen : presque toujours une erreur de
        // saisie (des francophones ont coche « English » avant de choisir le
        // TOEFL). Leurs lecons traduisaient alors le vocabulaire dans une autre
        // langue, l'espagnol. On redemande une fois, sans bloquer.
        $examLanguage = \App\Models\Exam::with('language')->find($validated['exam_id'])?->language?->name;
        if ($examLanguage && $profile->native_language
            && mb_strtolower($examLanguage) === mb_strtolower($profile->native_language)) {
            return redirect()->route('onboarding.native-language', ['verifier' => 1]);
        }

        return redirect()->route('onboarding.goal');
    }

    public function goalSetting(): Response
    {
        $profile = auth()->user()->profile;
        $exam = $profile?->targetExam;

        return Inertia::render('onboarding/goal-setting', [
            // La fiche CECRL de reference : le nom et ce que sait faire chaque niveau.
            'cecrl' => \App\Support\Cecrl::fiche(),
            'exam' => $exam?->load('language'),
            'profile' => $profile,
            // LES NIVEAUX QUE CET EXAMEN PROPOSE VRAIMENT. Proposer le C2 a un
            // candidat TestDaF n'aurait pas de sens, et s'arreter au B1 pour
            // tous privait de choix ceux qui visent le B2 ou le C1 — c'est-a-dire
            // la plupart de ceux qui preparent un examen.
            'niveauxProposes' => $exam
                ? \App\Models\ExamBlueprint::where('exam_id', $exam->id)
                    ->whereNotNull('level')->pluck('level')->unique()
                    ->sortBy(fn ($n) => array_search($n, ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], true))
                    ->values()->all()
                : [],
        ]);
    }

    public function storeGoal(Request $request)
    {
        $validated = $request->validate([
            'target_score' => 'nullable|integer|min:0',
            'exam_date' => 'nullable|date|after:today',
            'current_level' => 'nullable|string|in:A0,A1,A2,B1,B2,C1,C2,TEST',
        ]);

        // Champs facultatifs : une requête qui en omet un ne doit pas casser
        // l'inscription (validate() ne renvoie que les clés effectivement envoyées).
        $targetScore = $validated['target_score'] ?? null;
        $examDate = $validated['exam_date'] ?? null;
        $level = $validated['current_level'] ?? null;

        $request->user()->profile->update([
            'target_score' => $targetScore,
            'exam_date' => $examDate,
            'current_level' => $level === 'TEST' ? null : $level,
            'level_source' => $level && $level !== 'TEST' ? 'declared' : null,
        ]);

        if ($level && $level !== 'TEST') {
            return redirect()->route('onboarding.result');
        }

        return redirect()->route('onboarding.placement');
    }

    public function placementTest(): Response|\Illuminate\Http\RedirectResponse
    {
        $profile = auth()->user()->profile;
        $exam = $profile?->targetExam?->load('language');

        if (!$exam) {
            return redirect()->route('onboarding.exam');
        }

        $language = $exam->language;

        // On ne fait PAS passer un test dans une autre langue que celle visee.
        // Quand l'appel a l'IA echoue, le test de secours prend le relais ; il
        // n'existe que pour les langues servies. Pour toute autre, mieux vaut
        // demander son niveau a l'apprenant que lui en attribuer un faux.
        if (! $this->placementTest->estServable($language->name)) {
            return redirect()->route('onboarding.goal')->with(
                'error',
                Traduction::t('Le test de niveau n\'est pas encore disponible en {langue}. Choisis ton niveau toi-même : tu pourras le corriger plus tard.', ['langue' => $language->name])
            );
        }

        $nativeLanguage = $profile->native_language ?? 'Français';
        $cacheKey = "placement_v3_{$exam->id}_{$profile->user_id}";

        $testData = Cache::remember($cacheKey, 1800, function () use ($language, $exam, $nativeLanguage) {
            return $this->placementTest->generateFullTest(
                $language->name,
                $language->native_name ?? $language->name,
                $exam->name,
                $nativeLanguage
            );
        });

        return Inertia::render('onboarding/placement-test', [
            'exam'     => $exam,
            'sectionA' => $testData['section_a'],
            'sectionB' => $testData['section_b'],
            'sectionC' => $testData['section_c'],
        ]);
    }

    public function submitPlacement(Request $request)
    {
        $validated = $request->validate([
            'answers'         => 'required|array',
            'questions'       => 'required|string',
            'essay_text'      => 'nullable|string|max:6000',
            'essay_time_used' => 'nullable|integer|min:0',
        ]);

        $questions = json_decode($validated['questions'], true) ?? [];

        $level = $this->placementTest->evaluateFullLevel(
            $questions,
            $validated['answers'],
            $validated['essay_text'] ?? ''
        );

        $request->user()->profile->update(['current_level' => $level, 'level_source' => 'tested']);

        Cache::put("placement_answers_{$request->user()->id}", [
            'questions'  => $validated['questions'],
            'answers'    => $validated['answers'],
            'essay_text' => $validated['essay_text'] ?? '',
            'level'      => $level,
        ], 3600);

        return redirect()->route('onboarding.result');
    }

    public function result(): Response
    {
        $user = auth()->user();
        $profile = $user->profile->load('targetExam.language');
        $exam = $profile->targetExam;

        // The personalized program is generated by an AI call that can take several
        // seconds. We render the result page INSTANTLY and let it fetch the program
        // asynchronously (see programData) behind a loader, so the onboarding never
        // appears frozen. If it's already cached we pass it straight through to skip
        // the extra round-trip.
        $cacheKey = "study_program_{$user->id}_{$profile->current_level}";
        $program = Cache::get($cacheKey);

        return Inertia::render('onboarding/result', [
            'profile' => $profile->append([]),
            'exam'    => $exam ? [
                'id'     => $exam->id,
                'name'   => $exam->name,
                'levels' => $exam->levels ?? [],
                'language' => [
                    'name'        => $exam->language?->name,
                    'native_name' => $exam->language?->native_name,
                    'flag'        => $exam->language?->flag,
                ],
            ] : null,
            'program' => $program, // null on first visit → fetched client-side
        ]);
    }

    /**
     * GET /onboarding/program — async JSON: generate (and cache) the AI study
     * program. Called by the result page behind a loader so the page itself is
     * instant. A0 means complete beginner.
     */
    public function programData(): \Illuminate\Http\JsonResponse
    {
        $user = auth()->user();
        $profile = $user->profile->load('targetExam.language');
        $exam = $profile->targetExam;

        $cacheKey = "study_program_{$user->id}_{$profile->current_level}";

        $program = Cache::remember($cacheKey, 86400, function () use ($user, $profile, $exam) {
            return $this->placementTest->generateProgram(
                $exam?->language?->name ?? 'English',
                $exam?->name ?? 'Language Exam',
                $profile->current_level ?? 'B1',
                $profile->target_score,
                $profile->exam_date?->format('Y-m-d'),
                $user->name
            );
        });

        return response()->json(['program' => $program]);
    }

    public function complete(Request $request)
    {
        $profile = $request->user()->profile->load('targetExam.language');
        $exam = $profile->targetExam;

        if ($exam) {
            $startLevel = $profile->current_level === 'A0' ? 'A1' : ($profile->current_level ?? 'A1');

            // Pilier 9: Use CurriculumPlannerService to build an adaptive skeleton
            // instead of the deterministic roadmap.
            // Both the skeleton build and the legacy fallback are AI calls that can be
            // slow or fail. We must NEVER let an exception here block the redirect to
            // the dashboard — otherwise "Voir mon parcours" appears to do nothing.
            try {
                $this->curriculumPlanner->buildSkeleton(
                    $request->user(),
                    $exam,
                    $startLevel
                );
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Curriculum skeleton generation failed, falling back to legacy roadmap', [
                    'error' => $e->getMessage(),
                ]);

                // Fallback: generate legacy roadmap if skeleton generation fails.
                // Guarded so a second failure still lets the user reach the dashboard.
                try {
                    $this->roadmapGenerator->generateForUser(
                        $request->user(),
                        $exam,
                        $startLevel,
                        $profile->exam_date
                    );
                } catch (\Throwable $e2) {
                    \Illuminate\Support\Facades\Log::error('Legacy roadmap fallback also failed; proceeding to dashboard', [
                        'error' => $e2->getMessage(),
                    ]);
                }
            }
        }

        $profile->update([
            'onboarding_completed_at' => now(),
        ]);

        // Clear caches
        Cache::forget("placement_questions_{$profile->target_exam_id}_{$request->user()->id}");
        Cache::forget("placement_v3_{$profile->target_exam_id}_{$request->user()->id}");
        Cache::forget("placement_answers_{$request->user()->id}");

        // L'apprenant independant de PrePla choisit sa formule tout de suite,
        // programme en main : Premium, ou gratuit en sachant ce qu'il limite.
        if (\App\Services\Billing\OffrePrePla::limite($request->user())) {
            return redirect()->route('formule', ['raison' => 'bienvenue']);
        }

        return redirect()->route('dashboard');
    }
}
