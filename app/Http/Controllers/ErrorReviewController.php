<?php

namespace App\Http\Controllers;

use App\Models\ExerciseType;
use App\Models\UserError;
use App\Services\Content\ErreursDeRedaction;
use App\Services\AI\ExerciseGeneratorService;
use App\Services\ErrorReviewItems;
use App\Services\ErrorSpacedRepetitionService;
use App\Services\RevisionDEcrit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use App\Support\Traduction;

class ErrorReviewController extends Controller
{
    protected ErrorSpacedRepetitionService $sm2;

    public function __construct(ErrorSpacedRepetitionService $sm2)
    {
        $this->sm2 = $sm2;
    }

    // GET /errors - list unmastered errors
    public function index(Request $request)
    {
        $user = $request->user();

        // Only CONCEPT errors are listed here (grammar/vocab/writing…) — they're the
        // ones the learner can actually re-practise. Comprehension errors (reading/
        // listening on a one-off passage) can't be re-posed, so they feed the
        // diagnostic stats below but never appear as practisable items.
        // Les erreurs maitrisees restent listees (apres les autres) : c'est la
        // seulement que leur bonne reponse est reaffichee.
        $errors = UserError::concept($user->id, true)
            ->orderBy('mastered')
            ->orderByDesc('created_at')
            ->paginate(20);
        // Normalise field names for the frontend (reviewed_count → review_count,
        // question_text → prompt) and expose the pedagogical family.
        $errors->getCollection()->transform(function ($e) {
            $ecrit = RevisionDEcrit::estProduction($e);

            return [
                'id' => $e->id,
                'skill_type' => $e->skill_type,
                // « ecrit » : une faute de redaction ou d'oral, revisee en corrigeant
                // la phrase ; « question » : une question fermee, reposee.
                'kind' => $ecrit ? 'ecrit' : 'question',
                'prompt' => $ecrit ? RevisionDEcrit::phrase($e) : $e->question_text,
                'user_answer' => $e->user_answer,
                'category_label' => RevisionDEcrit::libelleDe($e),
                // Plus de reponse attendue ici : la page de revision la reposerait avec
                // la solution deja dans le navigateur. La correction vient apres la reponse.
                'explanation' => $e->explanation,
                // Une erreur maitrisee n'a plus de rappel a gacher : on remontre la solution.
                'correct_answer' => $e->mastered ? $e->correct_answer : null,
                'mastered' => $e->mastered,
                'review_count' => $e->reviewed_count ?? 0,
                'next_review_at' => $e->next_review_at,
                'created_at' => $e->created_at,
                'family' => UserError::classifyFamily($e->exercise_type_slug, $e->skill_type),
            ];
        });

        // Les tuiles cliquables ne comptent que ce qui est REELLEMENT rejouable. Elles
        // comptaient toutes les erreurs : une tuile « Lecture 12 » menait a une
        // revision toujours vide, puisqu'une question de comprehension ne peut pas
        // etre reposee sans son texte d'origine.
        $errorsBySkill = UserError::concept($user->id)
            ->selectRaw('skill_type, count(*) as count')
            ->groupBy('skill_type')
            ->pluck('count', 'skill_type');

        // Les erreurs de comprehension restent affichees, mais comme bilan : elles
        // disent a l'apprenant ou il bute, sans promettre une revision impossible.
        // Les fautes d'oral transcrit se revisent desormais : elles ne sont plus
        // comptees ici comme un simple bilan.
        $comprehensionBySkill = UserError::where('user_id', $user->id)
            ->where('mastered', false)
            ->whereIn('skill_type', ['reading', 'listening', 'speaking'])
            ->where(fn ($q) => $q->whereNull('exercise_type_slug')->orWhereNotIn('exercise_type_slug', UserError::CONCEPT_SLUGS))
            ->selectRaw('skill_type, count(*) as count')
            ->groupBy('skill_type')
            ->pluck('count', 'skill_type');

        // Pilier 4: Error category stats
        $errorsByCategory = UserError::categoryStats($user->id);

        // Pilier 3: Due errors count — meme perimetre que la seance de revision,
        // sinon le bouton « Reviser (N dues) » est un cul-de-sac.
        $dueForReviewCount = UserError::conceptDue($user->id)->count();

        // Les deux portes de la revision : l'ecrit (corriger ses phrases) et les
        // questions (grammaire, vocabulaire…), avec ce qui est du aujourd'hui.
        $groupes = [];
        foreach (['ecrit' => true, 'questions' => false] as $cle => $ecrit) {
            $groupes[$cle] = [
                'total' => UserError::concept($user->id)->production($ecrit)->count(),
                'due' => UserError::conceptDue($user->id)->production($ecrit)->count(),
            ];
        }

        return Inertia::render('errors/index', [
            'errors' => $errors,
            'groups' => $groupes,
            'errorsBySkill' => $errorsBySkill,
            'comprehensionBySkill' => $comprehensionBySkill,
            'errorsByCategory' => $errorsByCategory,
            'dueForReviewCount' => $dueForReviewCount,
        ]);
    }

    // GET /errors/practice - personalized error review session.
    // Only CONCEPT errors are re-practised here (grammar/vocab/writing…): re-testing
    // a comprehension question would just make the learner memorise that one passage.
    //   ?type=ecrit      les fautes de redaction et d'oral : corriger sa phrase ;
    //   ?type=questions  les questions fermees : y repondre de nouveau.
    public function practice(Request $request, ErrorReviewItems $items, RevisionDEcrit $ecrit)
    {
        $user = $request->user();
        $skillType = $request->query('skill');
        $type = in_array($request->query('type'), ['ecrit', 'questions'], true) ? $request->query('type') : null;

        $filtrer = fn ($q) => $q
            ->when($skillType, fn ($q) => $q->where('skill_type', $skillType))
            ->when($type, fn ($q) => $q->production($type === 'ecrit'));

        // Pilier 3: SM-2 due errors first, then recent unmastered — concept only.
        // Comprehension errors (reading/listening on a passage) are excluded: they
        // can't be re-posed without the original text.
        $dueErrors = $filtrer(UserError::conceptDue($user->id))->limit(10)->get();

        if ($dueErrors->isEmpty()) {
            // Le repli prend TOUT, y compris les fautes d'ecrit sans correction
            // connue : l'apprenant les corrige quand meme, puis s'evalue.
            $dueErrors = $filtrer(UserError::concept($user->id))
                ->orderByDesc('created_at')
                ->limit(10)
                ->get();
        }

        return Inertia::render('errors/practice', [
            'type' => $type,
            // La reponse attendue ne part PAS au navigateur : le serveur corrige
            // dans submitReview.
            'errors' => $dueErrors->map(function ($e) use ($items, $ecrit, $user) {
                $commun = [
                    'id' => $e->id,
                    'skill_type' => $e->skill_type,
                    'category_label' => RevisionDEcrit::libelleDe($e),
                    'user_answer' => $e->user_answer,
                    'mastered' => $e->mastered,
                    'review_count' => $e->reviewed_count,
                    'created_at' => $e->created_at,
                ];

                if (RevisionDEcrit::estProduction($e)) {
                    // Une faute d'ecrit : la phrase a corriger, la partie fautive
                    // reperee. La phrase corrigee reste en session.
                    $pose = $ecrit->poser($e);
                    $items->poserPhrase($e, $pose);

                    return $commun + [
                        'kind' => 'ecrit',
                        'source' => $e->skill_type === 'speaking' || $e->exercise_type_slug === 'speaking-evaluation' ? 'oral' : 'ecrit',
                        'sentence' => $pose['phrase'],
                        'fault' => $pose['fragment'],
                        // Sans correction connue, l'apprenant corrige puis s'evalue.
                        'has_correction' => $pose['attendue'] !== '',
                        // Une reponse ecrite entiere (sans phrase d'origine) : on rappelle la consigne.
                        'instruction' => ! str_starts_with((string) $e->question_text, 'Dans ta ') && $pose['phrase'] === $pose['fragment']
                            ? $e->question_text
                            : null,
                        'prompt' => $pose['phrase'],
                        'options' => [],
                        'variant' => false,
                        'recall' => true,
                        'explanation' => null,
                    ];
                }

                $item = $items->pose($e, $user);

                return $commun + [
                    'kind' => 'question',
                    'prompt' => $item['prompt'],
                    'options' => $item['options'],
                    'variant' => $item['variant'],
                    'recall' => true,
                    'explanation' => null,
                ];
            })->values(),
        ]);
    }

    /**
     * POST /errors/{error}/similar — un exercice NEUF sur le concept raté.
     *
     * La révision reposait la question mot pour mot : l'apprenant réapprenait une
     * phrase, pas une règle. Il pouvait la refaire juste sans avoir compris, et rater
     * la même difficulté ailleurs. On génère donc un exercice du même type sur le même
     * concept, pour qu'il rencontre la difficulté autrement.
     */
    public function similar(Request $request, UserError $error, ExerciseGeneratorService $generator, ErrorReviewItems $items)
    {
        abort_unless($error->user_id === $request->user()->id, 403);

        $profile = $request->user()->profile;
        $exam = $profile?->targetExam;

        if (!$exam) {
            return response()->json(['message' => Traduction::t('Choisis d\'abord l\'examen que tu prépares.')], 422);
        }

        // Même type d'exercice que l'erreur d'origine ; à défaut, un texte à trou, qui
        // convient à presque tous les concepts de grammaire et de vocabulaire.
        $type = ExerciseType::where('slug', $error->exercise_type_slug)->first()
            ?? ExerciseType::where('component_key', 'gap-fill')->first()
            ?? ExerciseType::where('component_key', 'mcq')->first();

        if (!$type) {
            return response()->json(['message' => Traduction::t('Aucun type d\'exercice n\'est disponible.')], 422);
        }

        $concept = $error->error_category ?: ($error->skill_type ?: 'grammar');
        // Pour une faute d'ecrit, la difficulte precise (« accord », « article »…)
        // dit au generateur quelle regle travailler.
        if ($error->subcategory) {
            $concept .= ' — '.$error->subcategory;
        }

        // Une génération par erreur et par heure : cliquer en boucle ne doit pas vider
        // le quota du fournisseur.
        $cacheKey = "error-similar:{$error->id}:" . now()->format('YmdH');

        try {
            $question = Cache::remember($cacheKey, now()->addHour(), function () use ($generator, $type, $exam, $profile, $error, $concept) {
                $exercise = $generator->generate($type, $exam, $profile->current_level ?? 'A1', [
                    'title' => $concept,
                    'concept' => $concept,
                    'native_language' => $profile->native_language ?? 'Français',
                    // On donne la question ratée pour que la nouvelle porte sur la même
                    // difficulté sans être la même phrase.
                    'previous_mistake' => $error->question_text,
                ]);

                $first = collect($exercise->questions ?? [])->first();
                if (!is_array($first)) {
                    return null;
                }

                return [
                    'exercise_id' => $exercise->id,
                    'type' => $first['type'] ?? $type->component_key,
                    'prompt' => $first['text'] ?? $first['prompt'] ?? $first['statement'] ?? '',
                    // Les choix sont LUS, pas filtres : les jeter recalculait les
                    // positions et la lettre attendue designait alors un autre choix.
                    'options' => \App\Models\Exercise::optionList($first['options'] ?? []),
                    'correct_answer' => is_scalar($first['correct_answer'] ?? null) ? (string) $first['correct_answer'] : '',
                    'explanation' => is_string($first['explanation'] ?? null) ? $first['explanation'] : '',
                ];
            });
        } catch (\Throwable $e) {
            Log::warning('Exercice similaire : génération impossible', ['error_id' => $error->id, 'message' => $e->getMessage()]);
            $question = null;
        }

        if (!$question || $question['prompt'] === '' || $question['correct_answer'] === '') {
            Cache::forget($cacheKey); // un échec ne doit pas être resservi une heure durant

            return response()->json([
                'message' => Traduction::t('Aucun exercice n\'a pu être écrit pour l\'instant. Réessaie dans quelques minutes.'),
            ], 503);
        }

        // La reponse attendue reste cote serveur, comme pour la revision : elle
        // partait au navigateur avant que l'apprenant ne reponde.
        $items->retenirSimilaire($error, $question['correct_answer'], $question['options'], $question['explanation']);

        return response()->json(['question' => [
            'type' => $question['type'],
            'prompt' => $question['prompt'],
            'options' => $question['options'],
        ]]);
    }

    // POST /errors/{error}/similar/check - corrige l'exercice similaire pose.
    public function checkSimilar(Request $request, UserError $error, ErrorReviewItems $items)
    {
        abort_unless($error->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'answer' => 'required|string|max:1000',
        ]);

        $pose = $items->consommerSimilaire($error);
        if ($pose === null) {
            return response()->json(['message' => Traduction::t('Cet exercice a deja ete corrige. Demande-en un autre.')], 409);
        }

        return response()->json([
            'correct' => ErrorReviewItems::estJuste($validated['answer'], $pose['expected']),
            'correct_answer' => $pose['expected'],
            'explanation' => $pose['explanation'],
        ]);
    }

    // POST /errors/{error}/review - mark as reviewed with SM-2
    public function submitReview(Request $request, UserError $error, ErrorReviewItems $items, RevisionDEcrit $ecrit)
    {
        // Sans cette garde, n'importe quel compte pouvait déclarer révisée l'erreur
        // d'un autre apprenant, en énumérant les identifiants : l'algorithme repoussait
        // la prochaine révision, voire marquait l'erreur acquise, et elle cessait de
        // revenir chez la personne concernée. Les pages de lecture des résultats
        // vérifiaient déjà le propriétaire ; ce point d'écriture ne le faisait pas.
        abort_unless($error->user_id === $request->user()->id, 403);

        // La page envoie la REPONSE, plus un « juste/faux » qu'elle calculait
        // elle-meme : c'est le serveur qui corrige, contre la question vraiment posee.
        // « abandon » : « Je ne sais pas » — la correction est montree, comptee ratee.
        $validated = $request->validate([
            'answer' => 'required_without:abandon|nullable|string|max:2000',
            'abandon' => 'sometimes|accepted',
        ]);
        $abandon = (bool) ($validated['abandon'] ?? false);
        $reponse = (string) ($validated['answer'] ?? '');

        // Une seule correction par question posee : sinon une premiere reponse
        // quelconque renvoyait la solution, et la seconde, juste, comptait.
        $pose = $items->consommer($error);
        if ($pose === null) {
            return response()->json(['message' => Traduction::t('Cette question a deja ete corrigee. Recharge la question pour la refaire.')], 409);
        }

        if (($pose['mode'] ?? null) === 'phrase') {
            return $this->corrigerPhrase($error, $pose, $reponse, $abandon, $items, $ecrit);
        }

        $attendu = $items->attendu($error, $pose);
        if (trim($attendu['expected']) === '') {
            return response()->json(['message' => Traduction::t('Cette erreur n\'a pas de reponse a retrouver.')], 422);
        }

        $juste = ! $abandon && ErrorReviewItems::estJuste($reponse, $attendu['expected']);

        // Pilier 3: Use SM-2 scheduling instead of simple counter
        $this->sm2->schedule($error, $juste);

        return response()->json([
            'success' => true,
            'correct' => $juste,
            'verdict' => $juste ? 'juste' : 'faux',
            'correct_answer' => $attendu['expected'],
            'explanation' => $attendu['explanation'],
            'rule' => RevisionDEcrit::regleDe($error),
            'needs_self_assessment' => false,
            'mastered' => $error->mastered,
            'next_review_at' => $error->next_review_at?->format('Y-m-d H:i'),
            'interval_days' => $error->interval_days,
        ]);
    }

    /**
     * Une faute d'ecrit : l'apprenant a corrige la phrase. Juste ou faux quand le
     * serveur (ou l'IA) peut trancher ; sinon on montre la correction et
     * l'apprenant dit lui-meme s'il l'avait — c'est cette reponse qui planifie.
     */
    private function corrigerPhrase(UserError $error, array $pose, string $reponse, bool $abandon, ErrorReviewItems $items, RevisionDEcrit $ecrit)
    {
        $jugement = $abandon
            ? ['verdict' => 'faux', 'source' => 'abandon', 'pourquoi' => null]
            : $ecrit->juger($error, $pose, $reponse);

        $aJuger = $jugement['verdict'] === 'a_juger';
        if ($aJuger) {
            $items->attendreAutoEvaluation($error);
        } else {
            $this->sm2->schedule($error, $jugement['verdict'] === 'juste');
        }

        $attendue = (string) (($pose['complete'] ?? '') !== '' ? $pose['complete'] : ($pose['attendue'] ?? ''));
        // Pas de phrase corrigée sûre (faute repérée plusieurs fois) : on montre
        // au moins la partie corrigée, avec ce qu'elle remplace.
        if ($attendue === '') {
            $attendue = trim((string) $error->correct_answer);
            $faute = trim((string) $error->user_answer);
            if ($attendue !== '' && $faute !== '' && count(ErreursDeRedaction::positionsDuMot((string) ($pose['phrase'] ?? ''), $faute)) > 1) {
                $attendue = $faute.' → '.$attendue;
            }
        }

        return response()->json([
            'success' => true,
            'correct' => $aJuger ? null : $jugement['verdict'] === 'juste',
            'verdict' => $jugement['verdict'],
            'source' => $jugement['source'],
            'why' => $jugement['pourquoi'],
            'correct_answer' => $attendue,
            // La partie corrigee, pour la reperer dans la phrase.
            'correct_fragment' => trim((string) $error->correct_answer),
            'explanation' => $error->explanation,
            'rule' => RevisionDEcrit::regleDe($error),
            'needs_self_assessment' => $aJuger,
            'mastered' => $error->mastered,
            'next_review_at' => $aJuger ? null : $error->next_review_at?->format('Y-m-d H:i'),
            'interval_days' => $aJuger ? null : $error->interval_days,
        ]);
    }

    /**
     * POST /errors/{error}/self-assessment — « Je l'avais » / « Je ne l'avais pas ».
     *
     * Seulement apres une correction montree sans verdict, une fois : on ne peut
     * pas se declarer juste sans avoir rien envoye, ni le refaire pour remonter.
     */
    public function selfAssess(Request $request, UserError $error, ErrorReviewItems $items)
    {
        abort_unless($error->user_id === $request->user()->id, 403);

        $validated = $request->validate(['knew' => 'required|boolean']);

        if (! $items->consommerAutoEvaluation($error)) {
            return response()->json(['message' => Traduction::t('Rien a evaluer pour cette erreur. Recharge la question pour la refaire.')], 409);
        }

        $this->sm2->schedule($error, (bool) $validated['knew']);

        return response()->json([
            'success' => true,
            'correct' => (bool) $validated['knew'],
            'mastered' => $error->mastered,
            'next_review_at' => $error->next_review_at?->format('Y-m-d H:i'),
            'interval_days' => $error->interval_days,
        ]);
    }
}
