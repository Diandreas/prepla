<?php

namespace App\Services\Curriculum;

use App\Models\CurriculumSkeleton;
use App\Models\LearningPathNode;
use App\Models\Lesson;
use App\Models\User;
use App\Models\UserError;
use App\Services\AI\MistralService;
use App\Services\LevelAdvancementService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;

/**
 * Pilier 9: Just-In-Time lesson generator.
 *
 * Generates the next lesson based on:
 * - The current macro objective from the skeleton
 * - Recent categorized errors (Pillar 4)
 * - Previous lessons (continuity)
 * - User's current level
 */
class NextLessonGenerator
{
    public function __construct(
        protected MistralService $mistral,
        protected CurriculumPlannerService $planner,
        protected LevelAdvancementService $levels
    ) {}

    /**
     * Generate the next lesson for a user.
     * This is called JIT when the user clicks "Next Lesson".
     */
    public function generate(User $user, bool $lockHeld = false): ?Lesson
    {
        // Le verrou est celui de la pre-generation (NextLessonPrefetcher) : un seul
        // chemin a la fois ecrit la lecon d'un apprenant. Sans lui, un clic sur
        // « Lecon suivante » pendant la pre-generation payait un second appel a
        // l'IA et creait une seconde lecon pour le meme objectif.
        if ($lockHeld) {
            return $this->generateUnlocked($user);
        }

        $key = NextLessonPrefetcher::lockKey($user->id);
        $deadline = microtime(true) + (float) config('prepla.generation.attente_verrou_lecon', 8);
        $pauseUs = (int) config('prepla.generation.pause_verrou_lecon_ms', 250) * 1000;

        while (! Cache::add($key, now()->timestamp, NextLessonPrefetcher::LOCK_SECONDS)) {
            // Une autre requete ecrit la lecon : on attend qu'elle ait fini, puis on
            // relit ce qu'elle a cree au lieu d'en generer une seconde.
            if (microtime(true) >= $deadline) {
                return $this->lessonAlreadyWritten($user);
            }
            usleep(max(1000, $pauseUs));
        }

        try {
            return $this->generateUnlocked($user);
        } finally {
            Cache::forget($key);
        }
    }

    /**
     * La lecon deja ecrite pour l'objectif courant, sans rien generer.
     */
    public function lessonAlreadyWritten(User $user): ?Lesson
    {
        $skeleton = CurriculumSkeleton::where('user_id', $user->id)->first();
        if (! $skeleton) {
            return null;
        }

        return Lesson::where('user_id', $user->id)
            ->where('skeleton_objective_index', $skeleton->current_objective_index)
            ->latest('id')
            ->first();
    }

    private function generateUnlocked(User $user): ?Lesson
    {
        $profile = $user->profile?->load('targetExam.language');
        if (! $profile || ! $profile->targetExam) {
            return null;
        }

        $skeleton = CurriculumSkeleton::where('user_id', $user->id)->first();
        if (! $skeleton) {
            return null;
        }

        $currentObjective = $skeleton->currentObjective();

        if (! $currentObjective || $skeleton->isComplete()) {
            // Parcours termine. Avant, on s'arretait la : plus d'objectif courant, donc
            // plus aucune lecon a ouvrir, et un niveau de profil fige depuis le test
            // d'entree. L'apprenant qui allait au bout tombait sur une impasse. On le
            // promeut si c'est merite et on lui ecrit l'etape suivante.
            if ($this->planner->extendForNextLevel($user, $this->levels)) {
                $skeleton = $skeleton->fresh();
                $currentObjective = $skeleton->currentObjective();
            }
        }

        // Un examen de palier n'est pas une lecon : ce controle venait AVANT le
        // prolongement, or tout parcours se termine par son examen. Des qu'il etait
        // reussi, l'objectif courant restait cet examen termine et le prolongement
        // n'etait jamais atteint : l'apprenant tombait sur « Impossible de generer la
        // prochaine lecon » pour toujours. Place ici, le controle ne refuse plus que
        // les examens qui restent VRAIMENT a passer.
        if ($currentObjective['is_level_exam'] ?? false) {
            return null;
        }

        if (! $currentObjective) {
            return null;
        }

        // Check if there's already an unconsumed lesson for this objective.
        // Exception : un brouillon est un contenu de secours ecrit pendant une panne de
        // l'IA. Le resservir tel quel enfermait l'apprenant dans une lecon vide, sans
        // quiz donc sans moyen d'avancer — on retente la generation a la place.
        $existingLesson = Lesson::where('user_id', $user->id)
            ->where('skeleton_objective_index', $skeleton->current_objective_index)
            ->first();

        if ($existingLesson && $existingLesson->concept !== ($currentObjective['concept'] ?? null)) {
            $existingLesson = null;
        }
        if ($existingLesson && $existingLesson->status !== 'draft'
            && app(\App\Services\Content\LessonQuizQuality::class)->valid($existingLesson->comprehension_quiz ?? [])) {
            return $existingLesson;
        }

        // Gather context for the prompt
        $context = $this->gatherContext($user, $skeleton);

        // Determine if this should be a consolidation lesson
        $isConsolidation = $skeleton->consecutive_failures >= 2 || ($currentObjective['is_remedial'] ?? false);
        $status = $isConsolidation ? 'consolidation' : 'published';

        // Generate via Mistral
        $lessonData = $this->generateWithMistral($user, $context, $currentObjective, $isConsolidation);

        if (! $lessonData) {
            return $existingLesson;
        }

        // Contenu de secours : il reste un brouillon, jamais une lecon definitive.
        if (($lessonData['is_fallback'] ?? false) === true) {
            $status = 'draft';

            if ($existingLesson) {
                // Keep the previous explanation intact if regeneration is unavailable.
                if ($existingLesson->status !== 'draft') return $existingLesson;
                // L'IA est toujours indisponible : le brouillon reste, mais son texte
                // d'attente est remis à jour (les plus anciens datent d'avant ce garde-fou).
                $existingLesson->update([
                    'theory_markdown' => $lessonData['theory_markdown'] ?? '',
                    'status' => 'draft',
                ]);

                return $existingLesson->fresh();
            }
        }

        // Un brouillon deja en base est complete sur place : meme URL, meme noeud.
        if ($existingLesson) {
            $existingLesson->update([
                'title' => $lessonData['title'] ?? $currentObjective['title'],
                'concept' => $currentObjective['concept'] ?? null,
                'theory_markdown' => $lessonData['theory_markdown'] ?? '',
                'key_takeaways' => $lessonData['key_takeaways'] ?? [],
                'key_vocabulary' => $lessonData['key_vocabulary'] ?? [],
                'common_mistakes' => $lessonData['common_mistakes'] ?? [],
                'comprehension_quiz' => $lessonData['comprehension_quiz'] ?? [],
                'based_on_errors' => $context['recent_errors'] ?? [],
                'status' => $status,
                'generated_at' => now(),
            ]);

            $existingLesson->node?->update([
                'title' => $lessonData['title'] ?? $currentObjective['title'],
                'description' => $lessonData['concept'] ?? '',
            ]);

            return $existingLesson->fresh();
        }

        // Create a LearningPathNode dynamically for this lesson
        $node = LearningPathNode::create([
            'exam_id' => $profile->target_exam_id,
            'chapter_name' => $currentObjective['title'] ?? 'Lesson',
            'chapter_order' => $skeleton->current_objective_index,
            'sort_order' => 0,
            'title' => $lessonData['title'] ?? $currentObjective['title'],
            'description' => $lessonData['concept'] ?? '',
            'icon' => $this->getIconForConcept($currentObjective['concept'] ?? ''),
            'skill_type' => $this->getSkillTypeFromConcept($currentObjective['concept'] ?? ''),
            // Le niveau de l'objectif, pas celui du profil : ce dernier ne bouge pas
            // pendant le parcours et bloquait toute la pratique au niveau d'entrée.
            'level' => $skeleton->levelForObjective($skeleton->current_objective_index, $profile->current_level),
            'xp_reward' => 30,
            'node_type' => 'lesson',
            'exercises_count' => 3,
        ]);

        // Create the lesson
        $lesson = Lesson::create([
            'user_id' => $user->id,
            'node_id' => $node->id,
            'skeleton_objective_index' => $skeleton->current_objective_index,
            'title' => $lessonData['title'] ?? $currentObjective['title'],
            'concept' => $currentObjective['concept'] ?? null,
            'theory_markdown' => $lessonData['theory_markdown'] ?? '',
            'key_takeaways' => $lessonData['key_takeaways'] ?? [],
            'key_vocabulary' => $lessonData['key_vocabulary'] ?? [],
            'common_mistakes' => $lessonData['common_mistakes'] ?? [],
            'comprehension_quiz' => $lessonData['comprehension_quiz'] ?? [],
            'based_on_errors' => $context['recent_errors'] ?? [],
            'status' => $status,
            'generated_at' => now(),
        ]);

        return $lesson;
    }

    /**
     * Gather all context for the prompt.
     */
    private function gatherContext(User $user, CurriculumSkeleton $skeleton): array
    {
        // Recent categorized errors
        $recentErrors = UserError::where('user_id', $user->id)
            ->where('mastered', false)
            ->whereNotNull('error_category')
            ->where('error_category', '!=', 'session_mistake')
            ->when($skeleton->currentObjective()['is_remedial'] ?? false,
                fn ($q) => $q->where('error_category', $skeleton->currentObjective()['concept']))
            ->orderByDesc('created_at')
            ->limit(10)
            ->get()
            ->map(fn ($e) => [
                'category' => $e->error_category,
                'subcategory' => $e->subcategory,
                'question' => $e->question_text,
                'user_answer' => $e->user_answer,
                'correct_answer' => $e->correct_answer,
            ])
            ->toArray();

        // Previous lesson titles (continuity)
        $previousLessons = Lesson::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(5)
            ->pluck('title')
            ->toArray();

        // Completed objectives
        $completedObjectives = collect($skeleton->objectives)
            ->filter(fn ($o) => ($o['status'] ?? '') === 'done')
            ->pluck('title')
            ->toArray();

        return [
            'recent_errors' => $recentErrors,
            'previous_lessons' => $previousLessons,
            'completed_objectives' => $completedObjectives,
            'level' => $skeleton->levelForObjective($skeleton->current_objective_index, $user->profile->current_level),
            // Sa place dans le parcours : la lecon 30 sur 35 ne s'ecrit pas comme la
            // premiere (voir PalierDeDifficulte::consigneDeLecon).
            'position' => (int) $skeleton->current_objective_index,
            'total' => count($skeleton->objectives ?? []),
            'native_language' => $user->profile->native_language ?? 'Français',
            'language' => $user->profile->targetExam->language->name ?? 'English',
            'exam_name' => $user->profile->targetExam->name ?? 'Language Exam',
            // Cle du cache : deux examens ne partagent pas leurs lecons.
            'exam_slug' => $user->profile->targetExam->slug ?? null,
        ];
    }

    /**
     * Le dossier du cache des lecons pour ce contexte.
     *
     * La cle ne portait que la langue, la langue maternelle et le niveau : un
     * apprenant TCF et un apprenant DELF recevaient la meme lecon, ecrite pour
     * l'examen du premier venu (le prompt nomme l'examen), et la lecon de debut de
     * niveau resservait en fin de niveau. On y ajoute l'examen vise et la tranche.
     */
    public static function dossierDuCache(array $context): string
    {
        $langKey = strtolower($context['language'] ?? 'english');
        $nativeKey = strtolower(preg_replace('/[^a-z]/i', '', $context['native_language'] ?? ''));
        $level = strtolower($context['level'] ?? 'a1');
        $examen = preg_replace('/[^a-z0-9_-]/', '', strtolower((string) ($context['exam_slug'] ?? ''))) ?: 'sans-examen';
        $tranche = \App\Services\Content\PalierDeDifficulte::trancheDeLecon(
            (int) ($context['position'] ?? 0), (int) ($context['total'] ?? 0)
        );

        return storage_path("app/lessons/v2-progression/{$langKey}_via_{$nativeKey}/{$examen}/{$level}/{$tranche}");
    }

    /**
     * Generate lesson content via Mistral.
     */
    private function generateWithMistral(User $user, array $context, array $objective, bool $isConsolidation): ?array
    {
        $langKey = strtolower($context['language']);
        $nativeKey = strtolower(preg_replace('/[^a-z]/i', '', $context['native_language']));
        $level = strtolower($context['level']);
        $concept = str_replace('.', '_', $objective['concept'] ?? 'general');
        $hasErrors = ! empty($context['recent_errors']);

        // HYBRID CACHING LOGIC
        // Cache key includes native_language so a French speaker doesn't get an English-explained lesson
        if (! $isConsolidation && ! $hasErrors) {
            $cachePath = self::dossierDuCache($context)."/{$concept}.json";

            if (File::exists($cachePath)) {
                $cachedJson = File::get($cachePath);
                $decodedCache = json_decode($cachedJson, true);
                if ($decodedCache && isset($decodedCache['theory_markdown'])
                    && app(\App\Services\Content\LessonQuizQuality::class)->valid($decodedCache['comprehension_quiz'] ?? [])) {
                    $decodedCache['comprehension_quiz'] = app(\App\Services\Content\LessonQuizQuality::class)->normalize($decodedCache['comprehension_quiz']);
                    return $decodedCache;
                }
            }
        }

        $errorsText = '';
        if (! empty($context['recent_errors'])) {
            $errorsText = "The student's 5 most recent errors:\n";
            foreach (array_slice($context['recent_errors'], 0, 5) as $e) {
                $errorsText .= "- [{$e['category']}] Question: {$e['question']} | Student said: {$e['user_answer']} | Correct: {$e['correct_answer']}\n";
            }
        }

        $previousText = ! empty($context['previous_lessons'])
            ? 'Previous lessons: '.implode(', ', $context['previous_lessons'])
            : "This is the student's first lesson.";

        $consolidationInstructions = $isConsolidation
            ? "\n\nIMPORTANT: This is a CONSOLIDATION lesson. The student has failed exercises on this concept 2+ times. You must:\n- Explain the concept differently than before (use more examples, simpler language)\n- Focus on the specific errors listed above\n- Add extra practice on the weak points\n- Be more encouraging and provide more scaffolding"
            : '';

        // CEFR-tiered language policy for explanations:
        //   A0/A1/A2 → explanations 100% in NATIVE language (target language only in examples)
        //   B1/B2    → explanations 70% native, 30% target
        //   C1/C2    → explanations primarily in target language
        $upperLevel = strtoupper($context['level']);
        $isBeginner = in_array($upperLevel, ['A0', 'A1', 'A2'], true);
        $isIntermediate = in_array($upperLevel, ['B1', 'B2'], true);

        if ($isBeginner) {
            $languagePolicy = "CRITICAL: The student is a beginner ({$upperLevel}) and DOES NOT SPEAK {$context['language']} fluently. ".
                "Write ALL explanations, instructions, headings, key points, takeaways, common mistakes, AND quiz questions ENTIRELY in {$context['native_language']}. ".
                "Only the {$context['language']} example words/phrases themselves should be in {$context['language']}, and they MUST be followed by their {$context['native_language']} translation. ".
                "Example format for vocabulary: \"**hello** (en {$context['language']}) = bonjour (en {$context['native_language']})\". ".
                "DO NOT write paragraphs in {$context['language']}. A beginner cannot read them.";
            // Une instance « tout en langue cible » garde les titres dans la langue de l'examen.
            $titleLang = \App\Support\MarqueInstance::toutEnLangueCible() ? $context['language'] : $context['native_language'];
            $quizLang = $context['native_language'];
        } elseif ($isIntermediate) {
            $languagePolicy = "The student is intermediate ({$upperLevel}). Write explanations 70% in {$context['native_language']} and 30% in {$context['language']}. ".
                "Provide translations for key terms. Quiz questions in {$context['language']} with native-language instructions.";
            $titleLang = $context['language'];
            $quizLang = $context['language'];
        } else {
            $languagePolicy = "The student is advanced ({$upperLevel}). Write the lesson primarily in {$context['language']}, with {$context['native_language']} translations only for rare/technical terms.";
            $titleLang = $context['language'];
            $quizLang = $context['language'];
        }

        // Plus exigeante a mesure que l'apprenant avance dans le niveau.
        $progression = \App\Services\Content\PalierDeDifficulte::consigneDeLecon(
            (int) ($context['position'] ?? 0), (int) ($context['total'] ?? 0), $upperLevel
        );

        // Le descripteur CECRL de reference (config/cecrl.php), pour que la lecon
        // vise ce qu'un apprenant de ce niveau sait vraiment faire.
        $descripteurCecrl = trim(\App\Support\Cecrl::consigneIa($upperLevel));

        $prompt = <<<PROMPT
You are a {$context['language']} teacher for a {$context['level']} student whose native language is {$context['native_language']}.
{$descripteurCecrl}
The student is preparing for: {$context['exam_name']}.

Current learning objective: {$objective['title']}
Concept: {$objective['concept']}

{$languagePolicy}{$progression}

{$errorsText}
{$previousText}
{$consolidationInstructions}

Generate a complete lesson in JSON format:
{
  "title": "Lesson title in {$titleLang}",
  "concept": "Brief concept description",
  "theory_markdown": "Full lesson content in Markdown (500-800 words). Follow the language policy above. Structure:\n  - 3 to 5 H2 sections separated by '## Section Title' — each section short enough to fit on one mobile screen (≈150 words max per section)\n  - Clear pedagogical explanation of the rule/concept\n  - 5+ practical examples in {$context['language']} with {$context['native_language']} translations\n  - Use **bold** for key terms\n  - Tables for grammar rules or vocabulary when appropriate. IMPORTANT: no blank lines between table rows.\n  - End with a short 'Récap' / 'Summary' section",
  "key_takeaways": ["3 takeaways following the language policy"],
  "key_vocabulary": [
    {"word": "useful word or short expression in {$context['language']}", "translation": "meaning in {$context['native_language']}", "example": "short natural sentence actually used in this lesson", "definition": "brief meaning in {$context['language']}"}
  ],
  "common_mistakes": [
    {"mistake": "description (following language policy)", "correction": "correct form", "tip": "how to remember (in {$context['native_language']} for beginners)"}
  ],
  "comprehension_quiz": [
    {
      "question": "Question text in {$quizLang}",
      "options": ["Full text of option 1", "Full text of option 2", "Full text of option 3", "Full text of option 4"],
      "correct_answer": "The full text of the correct option — must match ONE of the options above EXACTLY, character for character (not a letter like 'B')",
      "explanation": "Why that option is correct (in {$context['native_language']} for beginners)"
    }
  ]
}

Generate exactly 4 progressive comprehension quiz questions grounded in this lesson:
1. type "mcq": four plausible distinct options testing meaning in context (not an unrelated obvious distractor).
2. type "recall": fill one missing word, options [], correct_answer is the missing word.
3. type "sentence-order": options [], words contains every word of a short sentence in SHUFFLED order, correct_answer is the full sentence.
4. type "recall": correct an incorrect sentence using the rule taught, options [], correct_answer is the corrected sentence.
Every item needs question and a short explanatory correction. For open responses provide accepted_answers for genuinely equivalent variants.
Always include the explicit type. Never put word tiles in options. A sentence-order question must include its subject and exactly the words required by its answer, with no missing or extra occurrences. Never print JSON markers such as [] in the question. Do not repeat choices inside the question text.
Explain rules with accurate boundaries, not absolutes. Verify that each model sentence is natural and each correction is grounded in the lesson. For languages without spaces, choose recall rather than inventing whitespace-based word tiles.
Keep vocabulary and sentence length suitable for the learner's level. Do not give away the answer in the instruction.
Include 3 to 5 key_vocabulary entries at {$context['level']} level. These MUST appear
in the lesson examples and support the learning objective, not random dictionary words.
Keep each explanatory section short; avoid repeating the same rule in several sections.
PROMPT;

        $messages = [
            [
                'role' => 'system',
                'content' => 'You are an expert language teacher who creates engaging, clear, and pedagogically sound lessons. Always respond in valid JSON format ONLY.',
            ],
            ['role' => 'user', 'content' => $prompt],
        ];

        $quality = app(\App\Services\Content\LessonQuizQuality::class);
        $decoded = null;
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $response = $this->mistral->chat($messages);
            $candidate = $response ? json_decode($response, true) : null;
            // Une question defectueuse est retiree, la lecon reste : tout rejeter
            // pour une seule question laissait l'apprenant devant « Leçon pas
            // encore rédigée », a chaque nouvel essai.
            $valides = is_array($candidate) && is_array($candidate['comprehension_quiz'] ?? null)
                ? $quality->questionsValides($candidate['comprehension_quiz'])
                : [];
            if (is_array($candidate) && ! empty($candidate['theory_markdown']) && count($valides) >= 1) {
                $candidate['comprehension_quiz'] = $valides;
                $decoded = $candidate;
                break;
            }
            \Illuminate\Support\Facades\Log::warning('Lecon rejetee a la verification', [
                'user_id' => $user->id, 'essai' => $attempt + 1,
                'json' => is_array($candidate), 'questions_valides' => count($valides),
                'questions' => is_array($candidate['comprehension_quiz'] ?? null) ? count($candidate['comprehension_quiz']) : 0,
            ]);
            $messages[] = ['role' => 'user', 'content' => 'The lesson failed structural validation. Rewrite the complete JSON: explicit quiz types, selectable correct MCQ answers, complete sentence word banks and nonempty open answers.'];
        }
        if (! $decoded) return $this->getDefaultLesson($objective, $context);

        // SAVE CACHE: If this was a standard lesson generation, save it to the static library
        if (! $isConsolidation && ! $hasErrors) {
            $cacheDir = self::dossierDuCache($context);
            if (! File::exists($cacheDir)) {
                File::makeDirectory($cacheDir, 0755, true);
            }
            $cachePath = "{$cacheDir}/{$concept}.json";
            File::put($cachePath, json_encode($decoded, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        }

        return $decoded;
    }

    /**
     * Fallback default lesson if Mistral fails.
     */
    private function getDefaultLesson(array $objective, array $context): array
    {
        return [
            'title' => $objective['title'] ?? 'Leçon',
            'concept' => $objective['concept'] ?? 'general',
            'theory_markdown' => "# {$objective['title']}\n\nLe cours n'est pas encore écrit. Dès que le service de rédaction répond, cette page se remplit toute seule : relance la génération quand tu veux.\n\nEn attendant, les exercices de cette étape restent accessibles depuis ton parcours.",
            'key_takeaways' => [],
            'common_mistakes' => [],
            'comprehension_quiz' => [],
            // Contenu de secours : generate() le garde en brouillon et retentera
            // la generation au prochain passage, une fois l'IA revenue.
            'is_fallback' => true,
        ];
    }

    /**
     * Get a skill icon based on the concept taxonomy.
     */
    private function getIconForConcept(string $concept): string
    {
        if (str_starts_with($concept, 'grammar')) {
            return '📝';
        }
        if (str_starts_with($concept, 'vocabulary')) {
            return '📚';
        }
        if (str_starts_with($concept, 'reading')) {
            return '📖';
        }
        if (str_starts_with($concept, 'writing')) {
            return '✍️';
        }
        if (str_starts_with($concept, 'listening')) {
            return '👂';
        }
        if (str_starts_with($concept, 'speaking')) {
            return '🗣️';
        }

        return '📘';
    }

    /**
     * Map concept taxonomy to skill_type.
     */
    private function getSkillTypeFromConcept(string $concept): string
    {
        $prefix = explode('.', $concept)[0] ?? 'grammar';
        $mapping = [
            'grammar' => 'grammar',
            'vocabulary' => 'vocabulary',
            'reading' => 'reading',
            'writing' => 'writing',
            'listening' => 'listening',
            'speaking' => 'speaking',
            'exam' => 'reading',
        ];

        return $mapping[$prefix] ?? 'grammar';
    }
}
