<?php

namespace App\Http\Controllers;

use App\Models\CurriculumSkeleton;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\LearningPathNode;
use App\Models\Lesson;
use App\Models\UserError;
use App\Models\UserLearningProgress;
use App\Services\AI\ExerciseGeneratorService;
use App\Services\AI\TtsAudioGenerator;
use App\Services\Content\StarterPracticeLibrary;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use App\Support\Traduction;

class NodeStartController extends Controller
{
    /**
     * Lance une session d'apprentissage pour un nœud spécifique (Le "Set de 3").
     * Cette version implémente la vision "Duolingo" : session rapide de 3 exercices.
     */
    public function __invoke(LearningPathNode $node, ExerciseGeneratorService $generator, TtsAudioGenerator $ttsAudio, StarterPracticeLibrary $library): Response|RedirectResponse
    {
        $user = auth()->user();
        $preferences = $user->profile?->learning_preferences ?? [];
        $canSpeak = $preferences['speaking_enabled'] ?? true;
        $canListen = $preferences['audio_enabled'] ?? true;
        $compatible = static fn ($exercise) => ($canSpeak || (! in_array($exercise->exerciseType?->skill_type, ['speaking'], true)
            && ! in_array($exercise->exerciseType?->component_key, ['listen-repeat', 'speaking-recorder', 'oral-debate', 'negotiation', 'speaking-elicitation'], true)))
            && ($canListen || ($exercise->exerciseType?->skill_type !== 'listening' && $exercise->exerciseType?->component_key !== 'dictation'));
        $ownLesson = Lesson::where('node_id', $node->id)->where('user_id', $user->id)->first();
        $ownSkeleton = CurriculumSkeleton::where('user_id', $user->id)->first();
        $isRemedial = $ownLesson && ($ownSkeleton?->objectives[$ownLesson->skeleton_objective_index]['is_remedial'] ?? false);
        abort_if(! $ownLesson && Lesson::where('node_id', $node->id)->exists(), 403);
        if ($isRemedial && ($ownSkeleton->objectives[$ownLesson->skeleton_objective_index]['status'] ?? '') !== 'current_practice') {
            return redirect()->route('lessons.show', $ownLesson)->with('error', Traduction::t('Valide le quiz de reprise avant de pratiquer.'));
        }
        if ($node->node_type === 'level_exam') {
            $skeleton = CurriculumSkeleton::where('user_id', $user->id)->where('exam_id', $node->exam_id)->first();
            $pending = $skeleton?->pendingLevelExam();
            if (! $pending || ($pending['level'] ?? null) !== $node->level
                || $user->profile?->target_exam_id !== $node->exam_id) {
                return redirect()->route('dashboard')->with('error', Traduction::t('Termine tes reprises avant de repasser cet examen.'));
            }
        }

        // 1. Vérifier/Récupérer la progression pour ce nœud
        $progress = UserLearningProgress::firstOrCreate(
            ['user_id' => $user->id, 'node_id' => $node->id],
            [
                'status' => 'available',
                'exercises_required' => 3,
                'exercises_done' => 0,
            ]
        );

        // 2. Récupérer 3 exercices (Priorité aux statiques liés au nœud)
        $exercises = Exercise::where('node_id', $node->id)
            ->with(['exerciseType', 'exam.language'])
            ->orderBy('order_in_node')
            ->get()->filter($compatible)->take(3)->values();

        // Un examen de palier est ecrit d'avance et ne se complete pas : y ajouter des
        // exercices generiques ou generes le transformerait en seance ordinaire.
        $isLevelExam = $node->node_type === 'level_exam';
        if ($isLevelExam && $exercises->count() !== 3) {
            return redirect()->route('level.exam', $node->level);
        }

        // 3. Fallback générique : SAUTÉ pour les nodes de type 'lesson' car les exercices
        // génériques pris au hasard sont rarement alignés avec le concept de la leçon
        // (ex: leçon "Simple Present" + exercice générique sur Madrid = aucun rapport).
        // Pour les nodes de pratique générale (non-lesson) le fallback reste utile.
        $isLessonNode = $node->node_type === 'lesson';
        if ($exercises->count() < 3 && ! $isLessonNode && ! $isLevelExam) {
            $generic = $this->genericExercises($node, $node->level, 3 - $exercises->count(), $exercises->pluck('id')->all());

            $exercises = $exercises->concat($generic->filter($compatible));
        }

        // DES LE A0, UNE ECOUTE PAR SEANCE. Les exercices deja ecrits (ceux du
        // noeud, puis ceux du vivier) sortaient souvent tous en lecture : un
        // debutant pouvait finir des seances entieres sans entendre la langue.
        if ($canListen && ! $isLevelExam && ! $isRemedial && $exercises->isNotEmpty()) {
            $exercises = $this->avecUneEcoute($exercises, $node, $compatible);
        }

        // 4. Génération IA si toujours pas assez d'exercices
        // On ne génère QUE si le nœud n'a jamais eu d'exercices générés (évite de reconsommer des tokens)
        $alreadyGenerated = Exercise::where('node_id', $node->id)->where('is_ai_generated', true)->exists();

        if ($exercises->count() < 3 && (! $alreadyGenerated || ! $canSpeak || ! $canListen) && ! $isLevelExam) {
            $node->loadMissing('exam.language');

            // Variety: a quick session of 3 exercises should mix SKILLS, not just
            // reading/grammar. We deliberately compose: 1 listening + 1 reading/grammar
            // + 1 of either (with an occasional speaking turn) so a learner actually
            // meets listening and speaking exercises across their journey.
            // Components kept short enough for a quick session (no essays here).
            // Types "courts" piochés pour une session rapide de nœud. Inclut les
            // nouveaux types (picture-mcq, listen-repeat, complete-the-words,
            // build-a-sentence, oraux interactifs) → ils profitent AUSSI aux parcours
            // déjà commencés, car chaque session génère à la demande.
            $shortComponents = ['mcq', 'true-false-ng', 'gap-fill', 'matching', 'sentence-completion', 'short-answer', 'ordering', 'word-formation', 'multiple-matching', 'open-cloze', 'note-completion', 'dictation', 'speaking-recorder', 'picture-mcq', 'listen-repeat', 'complete-the-words', 'build-a-sentence', 'oral-debate', 'negotiation', 'speaking-elicitation'];

            // Components qui marchent vraiment en ÉCOUTE : on répond À l'oreille sur
            // un audio (texte caché). On EXCLUT matching (associer des termes écrits =
            // ce n'est pas de l'écoute) et les types texte-only.
            $listeningComponents = ['mcq', 'true-false-ng', 'note-completion', 'dictation', 'short-answer', 'picture-mcq', 'listen-choose-response', 'listen-repeat'];

            // skill_type is a direct column on exercise_types (not via section), and
            // the types aren't scoped by exam_id — so we filter on the column directly.
            // Un debutant ecoute des formats ou l'on repond sans ecrire de phrase :
            // choisir, vrai/faux, image, repeter, dictee courte.
            $isBeginner = in_array($node->level, ['A0', 'A1', 'A2'], true);
            $ecoutesDebutant = ['mcq', 'true-false-ng', 'picture-mcq', 'listen-choose-response', 'listen-repeat', 'dictation'];

            $pickBySkill = function (array $skills, array $excludeIds = []) use ($shortComponents, $listeningComponents, $ecoutesDebutant, $isBeginner, $canSpeak, $canListen) {
                $skills = array_values(array_filter($skills, fn ($skill) => ($canSpeak || $skill !== 'speaking') && ($canListen || $skill !== 'listening')));
                if (! $skills) {
                    $skills = ['grammar', 'reading'];
                }
                // En listening pur, restreindre aux composants adaptés à l'écoute.
                $pool = ($skills === ['listening']) ? ($isBeginner ? $ecoutesDebutant : $listeningComponents) : $shortComponents;

                return ExerciseType::whereIn('component_key', $pool)
                    ->when(! $canSpeak, fn ($q) => $q->whereNotIn('component_key', ['listen-repeat', 'speaking-recorder', 'oral-debate', 'negotiation', 'speaking-elicitation']))
                    ->when(! $canListen, fn ($q) => $q->where('component_key', '!=', 'dictation'))
                    ->whereIn('skill_type', $skills)
                    ->whereNotIn('id', $excludeIds)
                    ->inRandomOrder()
                    ->first();
            };

            // The exercise-type pool is hugely skewed toward reading (≈65 reading vs
            // ≈4 grammar), so a naive inRandomOrder() over ['reading','grammar'] almost
            // never picks grammar → every session became reading comprehension, never
            // the concept being taught (the "trop de compréhension de texte" complaint).
            // For a LESSON node we therefore prioritise grammar/applied practice that
            // tests the concept, and use reading only as a fallback. General-practice
            // nodes keep the broader reading-led mix.
            $picked = collect();

            // Speaking turns (role-play, oral-debate...) are entirely IN THE TARGET
            // LANGUAGE — the examiner's lines, the scenario, everything. A beginner
            // (A0/A1/A2) can't parse that yet, so speaking must be rare for them.
            // From B1 up, the learner can actually follow it, so keep the usual mix.
            $speakingOdds = $isBeginner ? 8 : 3; // beginner: ~1/8 · intermediate+: ~1/3

            if ($isRemedial) {
                // Remediation must practise the missed concept, not drift to an
                // unrelated listening/speaking activity or another exam's rubric.
                $picked = ExerciseType::whereHas('section', fn ($q) => $q->where('exam_id', $node->exam_id))
                    ->where('skill_type', 'grammar')
                    ->whereIn('component_key', ['mcq', 'gap-fill', 'sentence-completion'])
                    ->inRandomOrder()->limit(3)->get();
            } elseif ($isLessonNode) {
                // 1) a concept exercise (grammar) — the heart of a lesson practice.
                $concept = $pickBySkill(['grammar'])
                    ?? $pickBySkill(['reading']); // fallback if no grammar type exists
                if ($concept) {
                    $picked->push($concept);
                }
                // 2) a second concept exercise, different component if possible.
                $sentenceType = ExerciseType::where('component_key', 'build-a-sentence')
                    ->whereHas('section', fn ($q) => $q->where('exam_id', $node->exam_id))->first();
                if ($concept2 = $sentenceType ?? $pickBySkill(['grammar', 'reading'], $picked->pluck('id')->all())) {
                    $picked->push($concept2);
                }
                // 3) round it out with a different skill so the session isn't monotone:
                //    a listening turn, or occasionally a speaking turn (rarer for beginners).
                //    Un debutant a TOUJOURS son ecoute : c'est elle qui lui fait entendre
                //    la langue des le A0 ; l'oral en langue cible lui reste trop dur.
                $thirdSkills = (! $isBeginner && random_int(1, $speakingOdds) === 1) ? ['speaking'] : ['listening'];
                if ($third = $pickBySkill($thirdSkills, $picked->pluck('id')->all())
                    ?? ($thirdSkills === ['listening'] ? null : $pickBySkill(['listening'], $picked->pluck('id')->all()))) {
                    $picked->push($third);
                }
            } else {
                // General practice: mix skills broadly.
                // 1) one listening exercise
                if ($listening = $pickBySkill(['listening'])) {
                    $picked->push($listening);
                }
                // 2) one reading/grammar exercise
                if ($reading = $pickBySkill(['reading', 'grammar'], $picked->pluck('id')->all())) {
                    $picked->push($reading);
                }
                // 3) round it out: occasionally a speaking turn (rarer for beginners), else any skill
                $thirdSkills = random_int(1, $speakingOdds) === 1
                    ? ['speaking']
                    : ['reading', 'grammar', 'listening'];
                if ($third = $pickBySkill($thirdSkills, $picked->pluck('id')->all())) {
                    $picked->push($third);
                }
            }

            $variedTypes = $picked->shuffle()->values();

            // Fallback: never leave the session empty.
            if ($variedTypes->isEmpty()) {
                $variedTypes = ExerciseType::whereIn('component_key', $shortComponents)
                    ->when(! $canSpeak, fn ($q) => $q->where('skill_type', '!=', 'speaking')->whereNotIn('component_key', ['listen-repeat', 'speaking-recorder', 'oral-debate', 'negotiation', 'speaking-elicitation']))
                    ->when(! $canListen, fn ($q) => $q->where('skill_type', '!=', 'listening')->where('component_key', '!=', 'dictation'))
                    ->inRandomOrder()->limit(3)->get();
            }

            // Lesson context: ground the generated exercises in what's being taught so
            // they actually test the concept instead of producing random reading
            // comprehension. Prefer an associated Lesson; otherwise fall back to the
            // node's own title — it IS the learning objective in this curriculum
            // (e.g. "Einfache Vorstellungsgespräche führen"). Without any context the
            // generator drifts to generic passages unrelated to the node.
            $lesson = $ownLesson;
            if ($lesson) {
                $lessonContext = [
                    'title' => $lesson->title,
                    'concept' => $lesson->concept ?: $node->title,
                    'native_language' => $user->profile?->native_language ?? 'Français',
                    'key_vocabulary' => collect($lesson->key_vocabulary ?? [])->pluck('word')->filter(fn ($word) => is_string($word) && mb_strlen($word) <= 100)->take(5)->values()->all(),
                ];
            } else {
                $lessonContext = [
                    'title' => $node->title,
                    'concept' => $node->title,
                    'native_language' => $user->profile?->native_language ?? 'Français',
                ];
            }

            // Spaced repetition (SM2): before generating a fresh random set, check
            // whether the learner has a concept mistake DUE for review. Previously
            // NodeStartController never consulted UserError at all — the SM2 queue
            // only surfaced via the separate, opt-in "Review Center" page — so a
            // recurring mistake never resurfaced in the everyday "Set of 3" flow.
            // Re-using the existing lessonContext channel (not a new mechanism) to
            // steer ONE of the generated exercises onto that concept.
            $dueError = UserError::dueForReview($user->id)
                ->whereNotIn('skill_type', ['reading', 'listening'])
                ->where(function ($q) {
                    $q->whereIn('exercise_type_slug', UserError::CONCEPT_SLUGS)
                        ->orWhereIn('skill_type', ['grammar', 'vocabulary', 'use-of-english', 'writing']);
                })
                ->first();
            $reviewLessonContext = $dueError && ! $isRemedial ? array_merge($lessonContext, [
                'title' => $lessonContext['title'],
                'concept' => $dueError->error_category ?: $lessonContext['concept'],
            ]) : null;

            if ($variedTypes->isNotEmpty()) {
                $needed = 3 - $exercises->count();
                $generated = collect();
                for ($i = 0; $i < $needed; $i++) {
                    $exerciseType = $variedTypes[$i % $variedTypes->count()];
                    // Steer the FIRST generated exercise of the set onto the due
                    // review concept, if any — the rest keep testing the node's
                    // own concept as before.
                    $contextForThis = ($i === 0 && $reviewLessonContext) ? $reviewLessonContext : $lessonContext;
                    try {
                        $ex = $generator->generate($exerciseType, $node->exam, $node->level, $contextForThis);
                        $ex->update(['node_id' => $node->id, 'order_in_node' => (Exercise::where('node_id', $node->id)->max('order_in_node') ?? 0) + 1, 'lesson_id' => $lesson?->id]);
                        $ex->load(['exerciseType', 'exam.language']);
                        $generated->push($ex);
                    } catch (\Throwable $e) {
                        // One type failed → try the next instead of aborting the whole set.
                        Log::error('NodeStart: exercise generation failed', ['error' => $e->getMessage()]);

                        continue;
                    }
                }
                $exercises = $exercises->concat($generated);
            }
        } elseif ($exercises->count() < 3 && $alreadyGenerated) {
            // Récupérer les exercices déjà générés pour ce nœud (node_id attaché)
            $existing = Exercise::where('node_id', $node->id)
                ->with(['exerciseType', 'exam.language'])
                ->orderBy('order_in_node')
                ->get();
            $exercises = $existing->filter($compatible)->take(3)->values();
        }

        // 4-bis. Pré-générer l'audio TTS des exercices d'ÉCOUTE avant d'afficher le
        // player, pour que le son soit prêt instantanément (plus de latence au clic
        // sur "Écouter"). Idempotent : ignore les questions qui ont déjà un audio_url.
        if ($canListen) {
            $this->pregenerateListeningAudio($exercises, $ttsAudio);
        }

        // 4-ter. Dernier recours : l'IA est indisponible (quota épuisé, panne) et le
        // nœud n'a aucun exercice statique. Un exercice générique du même examen vaut
        // mieux qu'un parcours bloqué : c'est exactement ce qui coinçait les nouveaux
        // comptes, dont tous les nœuds sont de type 'lesson' et sautaient donc le
        // repêchage de l'étape 3.
        if ($exercises->isEmpty() && ! $isLevelExam && ! $isRemedial) {
            $exercises = $this->genericExercises($node, $node->level)->filter($compatible)->values();

            if ($exercises->isEmpty()) {
                // Aucun exercice à ce niveau : on élargit avant d'abandonner.
                $exercises = $this->genericExercises($node, null)->filter($compatible)->values();
            }
        }

        // 4-quinquies. Dernier filet : la bibliothèque sans IA. Elle n'était branchée
        // que sur la pratique libre, jamais sur le parcours — or c'est le parcours que
        // suivent les apprenants. Quand l'IA ne répond plus et que la base ne contient
        // encore aucun exercice pour cet examen, le parcours s'arrêtait net.
        if ($exercises->isEmpty() && ! $isLevelExam && ! $isRemedial) {
            $starter = $this->starterExercise($node, $library);
            if ($starter) {
                $exercises = collect([$starter->load(['exerciseType', 'exam.language'])]);
            }
        }

        // 4-sexies. Garde-fou : si la génération a totalement échoué (aucun exercice
        // réel), ne PAS afficher le player avec du contenu bidon → retour propre.
        if ($exercises->isEmpty()) {
            return redirect()->route('dashboard')
                ->with('error', Traduction::t('La génération des exercices a échoué. Réessaie dans un instant.'));
        }

        // 5. Mettre à jour le statut du nœud
        if ($progress->status === 'available') {
            $progress->update(['status' => 'in_progress']);
        }

        // 6-pre. Du contenu casse atteignait les apprenants : une consigne « completez
        // les notes » sans aucune case vide, une lettre attendue hors des choix. On
        // retire ces questions avant de servir la seance, et l'exercice entier s'il
        // n'en reste aucune — mieux vaut deux exercices que trois dont un impossible.
        $exercises = $exercises->map(function ($exercise) {
            $answerable = $exercise->answerableQuestions();

            if (count($answerable) !== count($exercise->questions ?? [])) {
                // Sans setRawAttributes, l'ecriture serait persistee : on ne modifie
                // que ce qui part a l'ecran, le contenu d'origine reste reparable.
                $exercise->setRelation('exerciseType', $exercise->exerciseType);
                $exercise->questions = $answerable;
                $exercise->syncOriginalAttribute('questions');
            }

            return $exercise;
        })->filter(fn ($exercise) => count($exercise->questions ?? []) > 0)->values();

        if ($exercises->isEmpty()) {
            return redirect()->route('dashboard')
                ->with('error', Traduction::t('Les exercices de cette etape etaient inutilisables. Reessaie dans un instant.'));
        }

        // Le chrono de chaque exercice, tire du temps officiel de l'epreuve.
        $exercises->each(function ($exercise) {
            $exercise->loadMissing('exerciseType.section');
            $exercise->setAttribute('chrono', \App\Support\TempsReglementaire::pour($exercise));
        });

        // 6. Rendre la vue du "Player" (Moteur d'exercices)
        return Inertia::render('exercises/player', [
            'sessionToken' => $this->jetonDeSeance($user->id),
            'node' => $node->load('exam.language'),
            'exercises' => $exercises,
            'progress' => $progress,
        ]);
    }

    /**
     * Un exercice de la bibliothèque statique pour cet examen, s'il en existe un.
     *
     * Elle ne couvre que la compréhension écrite : on prend le premier type de lecture
     * de l'examen qu'elle sache servir. Mieux vaut une lecture de niveau honnêtement
     * annoncé qu'un parcours interrompu.
     */
    private function starterExercise(LearningPathNode $node, StarterPracticeLibrary $library): ?Exercise
    {
        $level = $node->level ?? auth()->user()?->profile?->current_level ?? 'A1';

        $types = ExerciseType::whereHas('section', fn ($query) => $query->where('exam_id', $node->exam_id))
            ->where('skill_type', 'reading')
            ->whereIn('slug', ['mcq', 'gap-fill', 'matching'])
            ->with('section')
            ->get();

        foreach ($types as $type) {
            try {
                $exercise = $library->ensure($node->exam, $type, $level);
            } catch (\Throwable $e) {
                Log::warning('NodeStart: starter library unusable', ['error' => $e->getMessage()]);

                continue;
            }
            if ($exercise) {
                return $exercise;
            }
        }

        return null;
    }

    /**
     * Le vivier libre : meme examen, jamais un exercice de centre, de lecon,
     * d'epreuve blanche ou d'un AUTRE noeud.
     *
     * Le noeud n'etait pas filtre : un exercice ecrit pour le concept d'un autre
     * noeud (« Begrussungen ») arrivait dans une seance qui n'en parlait pas.
     * Le meilleur contenu passe d'abord (voir Exercise::scopeMeilleurDAbord).
     */
    /**
     * Garantit au moins un exercice d'ecoute dans la seance, si l'examen en a un
     * pret a ce niveau : il remplace le dernier exercice qui n'en est pas un.
     * Rien ne change quand aucune ecoute n'existe encore (elle sera generee).
     */
    private function avecUneEcoute($exercises, LearningPathNode $node, callable $compatible)
    {
        $estEcoute = static fn ($e) => ($e->exerciseType?->skill_type === 'listening') || $e->exerciseType?->component_key === 'dictation';
        if ($exercises->contains($estEcoute)) {
            return $exercises;
        }

        $ecoute = Exercise::where('exam_id', $node->exam_id)
            ->where('difficulty', $node->level === 'A0' ? 'A1' : $node->level)
            ->whereNull('center_id')->whereNull('lesson_id')->whereNull('mock_exam_id')
            ->whereNotIn('id', $exercises->pluck('id')->all())
            ->whereHas('exerciseType', fn ($q) => $q->where('skill_type', 'listening'))
            ->expliqueDansLaLangueDe(Exercise::langueDExplicationDe(auth()->user()))
            ->with(['exerciseType', 'exam.language'])
            ->inRandomOrder()
            ->get()
            ->filter($compatible)
            ->first();

        if (! $ecoute) {
            return $exercises;
        }

        return $exercises->count() >= 3
            ? $exercises->slice(0, $exercises->count() - 1)->push($ecoute)->values()
            : $exercises->push($ecoute)->values();
    }

    private function genericExercises(LearningPathNode $node, ?string $level, int $limit = 3, array $excludeIds = [])
    {
        return Exercise::where('exam_id', $node->exam_id)
            ->when($level !== null, fn ($query) => $query->where('difficulty', $level))
            ->whereNull('center_id')
            ->whereNull('lesson_id')
            ->whereNull('mock_exam_id')
            ->whereNull('node_id')
            // Pas d'exercice explique dans la langue d'un autre apprenant.
            ->expliqueDansLaLangueDe(Exercise::langueDExplicationDe(auth()->user()))
            ->whereNotIn('id', $excludeIds)
            ->with(['exerciseType', 'exam.language'])
            // Plus exigeant a mesure qu'il reussit, dans son niveau.
            ->meilleurDAbord($level ?? $node->level, auth()->user() && ($level ?? $node->level)
                ? app(\App\Services\Content\PalierDeDifficulte::class)->pour(auth()->user(), $level ?? $node->level)
                : null)
            ->limit($limit)
            ->get();
    }

    /**
     * Pre-generate Deepgram TTS for listening exercises and store audio_url on each
     * question, so the player plays it instantly instead of calling TTS at click time.
     */
    private function pregenerateListeningAudio($exercises, TtsAudioGenerator $ttsAudio): void
    {
        foreach ($exercises as $exercise) {
            if (($exercise->exerciseType->skill_type ?? null) !== 'listening') {
                continue;
            }
            $questions = $exercise->questions ?? [];
            $language = strtolower($exercise->exam?->language?->slug ?? 'english');
            $modified = false;

            // Content-level audio (audio_text/passage on the exercise itself) — the
            // player reads content.audio_url first; without this only per-question
            // audio was pre-built and the passage still hit live TTS at click time.
            $content = $exercise->content ?? [];
            if (is_array($content) && (! $this->audioAvailable($content['audio_url'] ?? null)
                || $this->dialogueAUneSeuleVoix($content['audio_url'] ?? null, $content['audio_text'] ?? $content['passage'] ?? null))) {
                $contentText = $content['audio_text'] ?? $content['passage'] ?? null;
                if (is_string($contentText) && trim($contentText) !== '') {
                    try {
                        $url = $ttsAudio->generate(trim($contentText), $ttsAudio->defaultVoiceFor($language));
                        if ($url) {
                            $content['audio_url'] = $url;
                            $exercise->content = $content;
                            $modified = true;
                        } elseif (! empty($content['audio_url'])) {
                            // A dead link only adds a failed download before the live fallback.
                            unset($content['audio_url']);
                            $exercise->content = $content;
                            $modified = true;
                        }
                    } catch (\Throwable $e) {
                        Log::warning('Listening pre-gen TTS failed (content)', ['error' => $e->getMessage()]);
                    }
                }
            }

            foreach ($questions as $idx => $question) {
                if ($this->audioAvailable($question['audio_url'] ?? null)) {
                    continue; // generated and still on disk
                }
                // Un son qui ne dit que la question ne merite pas de piste : au
                // service, la question recoit le passage (Exercise::answerableQuestions)
                // et le lecteur joue la piste du passage, preparee ci-dessus.
                if (is_array($question) && $exercise->sonDeLaQuestionTropPauvre($question)) {
                    continue;
                }
                try {
                    $url = $ttsAudio->generateForQuestion($question, $language);
                    if ($url) {
                        $questions[$idx]['audio_url'] = $url;
                        $modified = true;
                    } elseif (! empty($question['audio_url'])) {
                        // A dead link only adds a failed download before the live fallback.
                        unset($questions[$idx]['audio_url']);
                        $modified = true;
                    }
                } catch (\Throwable $e) {
                    Log::warning('Listening pre-gen TTS failed', ['error' => $e->getMessage()]);
                }
            }
            if ($modified) {
                $exercise->questions = $questions;
                $exercise->save();
            }
        }
    }

    /**
     * Un dialogue synthetise avant les voix par locuteur : une seule voix lisait
     * tout, etiquettes « A: » / « B: » comprises. Seuls nos propres fichiers de
     * synthese (tts/…) sont refaits, jamais un son depose par un centre.
     */
    private function dialogueAUneSeuleVoix(mixed $url, mixed $texte): bool
    {
        if (! is_string($url) || ! is_string($texte)
            || (! str_contains($url, '/storage/tts/') && ! str_contains($url, '/storage/exercise-audio/'))) {
            return false;
        }
        if (str_contains($url, '/tts/dg-dialogue-') || str_contains($url, '/tts/el-')) {
            return false;
        }

        return app(\App\Services\TTS\RepartitionDesVoix::class)->repartir($texte, 'en') !== null;
    }

    /** A stored audio link is only worth keeping while its file is still on the public disk. */
    private function audioAvailable(mixed $url): bool
    {
        if (! is_string($url) || $url === '') {
            return false;
        }

        $path = parse_url($url, PHP_URL_PATH) ?: $url;
        if (! str_starts_with($path, '/storage/')) {
            return true; // external link: nothing to check locally
        }

        return Storage::disk('public')->exists(substr($path, strlen('/storage/')));
    }
}
