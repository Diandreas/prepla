<?php

namespace App\Http\Controllers;

use App\Models\Exam;
use App\Models\ExamBlueprint;
use App\Models\ExamSection;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\MockExam;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use App\Support\Traduction;

class PracticeController extends Controller
{
    protected \App\Services\ExerciseScoringService $scoringService;
    protected \App\Services\StreakService $streakService;

    public function __construct(
        \App\Services\ExerciseScoringService $scoringService,
        \App\Services\StreakService $streakService
    ) {
        $this->scoringService = $scoringService;
        $this->streakService = $streakService;
    }

    /**
     * Le centre de l'eleve, quand il s'entraine avec le parcours PrePla par
     * defaut. Null pour l'apprenant libre et le personnel (rien ne change pour
     * eux) ; le centre en « Parcours créé par le centre » ferme deja cette page
     * (ContenuProposeAuxEleves).
     */
    private function centreDeLEleve(?\App\Models\User $user): ?\App\Models\LanguageCenter
    {
        if (! $user) {
            return null;
        }

        return $this->memo($user, 'centre', function () use ($user) {
            $centre = app(\App\Services\Center\ParcoursEleveDeCentre::class)->centre($user);

            return $centre && ! $centre->reserveSesElevesASonContenu() ? $centre : null;
        });
    }

    /** Sa classe actuelle : la plus recente du centre courant. */
    private function classeDeLEleve(?\App\Models\User $user): ?\App\Models\Classroom
    {
        $centre = $this->centreDeLEleve($user);
        if (! $centre) {
            return null;
        }

        return $this->memo($user, 'classe', fn () => app(\App\Services\Center\ParcoursEleveDeCentre::class)
            ->classeActuelle($user, $centre));
    }

    /**
     * Lu une fois par requete, range dans la requete elle-meme : le controleur,
     * lui, peut servir plusieurs requetes (la route garde son instance).
     */
    private function memo(\App\Models\User $user, string $cle, \Closure $lire): mixed
    {
        $attributs = request()->attributes;
        $nom = "pratique.{$user->id}.{$cle}";
        if (! $attributs->has($nom)) {
            $attributs->set($nom, $lire());
        }

        return $attributs->get($nom);
    }

    /**
     * L'examen ou s'entraine l'eleve d'un centre : celui de sa classe, sinon
     * celui du centre par defaut, s'il est retenu par le centre. Null pour
     * l'apprenant libre.
     */
    private function examenPratique(?\App\Models\User $user): ?Exam
    {
        $centre = $this->centreDeLEleve($user);
        if (! $centre) {
            return null;
        }

        return $this->memo($user, 'examen', fn () => app(\App\Services\Center\ParcoursEleveDeCentre::class)
            ->examenDEntrainement($user, $centre, $this->classeDeLEleve($user)));
    }

    /**
     * Son niveau d'entrainement. L'eleve d'un centre : celui de sa classe, relu a
     * chaque requete (l'enseignant peut le changer). Sinon, celui de son profil.
     */
    private function niveauPratique(?\App\Models\User $user): ?string
    {
        $niveau = app(\App\Services\Center\ParcoursEleveDeCentre::class)
            ->niveauDEntrainement($this->classeDeLEleve($user));

        return $niveau ?? $user?->profile?->current_level;
    }

    // (startNodeSession supprime : aucune route ne l'appelait depuis que
    //  NodeStartController sert les seances de noeud. Sa requete de secours ne
    //  filtrait ni les centres, ni les lecons, ni les epreuves blanches.)

    public function skill(string $skill)
    {
        abort_unless(in_array($skill, ['speaking', 'listening'], true), 404);
        $examId = $this->examenPratique(auth()->user())?->id ?? auth()->user()->profile?->target_exam_id;
        if ($skill === 'speaking' && ($exam = Exam::find($examId))) {
            app(\App\Services\Content\OralStarter::class)->ensure($exam, $this->niveauPratique(auth()->user()) ?? 'A1');
        }
        $section = ExamSection::where('exam_id', $examId)->where('skill_type', $skill)
            ->whereHas('exerciseTypes')->first();
        return $section
            ? redirect()->route('practice.section', [$examId, $section])
            : redirect()->route('practice.index')->with('error', Traduction::t('Cette compétence n’est pas encore disponible pour ton objectif.'));
    }

    public function index()
    {
        $user = auth()->user();

        // L'eleve d'un centre s'entraine sur l'examen de SA CLASSE, pas sur celui
        // de son profil : si l'enseignant change la classe, la page suit.
        if ($examen = $this->examenPratique($user)) {
            return $this->examDashboard($examen);
        }

        $profile = $user->profile?->load('targetExam.language');
        $targetExam = $profile?->targetExam;
        // Et jamais un examen que son centre n'a pas retenu.
        if ($targetExam && ($centre = $this->centreDeLEleve($user))
            && ! Exam::proposables($centre)->whereKey($targetExam->id)->exists()) {
            $targetExam = null;
        }

        // Si l'utilisateur a un examen cible, on l'affiche directement lui, sans les autres.
        if ($targetExam) {
            return $this->examDashboard($targetExam);
        }

        // Sinon, on liste tous les examens (cas rare après onboarding)
        // Meme regle que partout ailleurs : langues travaillees, et examens retenus
        // par le centre de l'eleve s'il en a choisi.
        $exams = Exam::proposables($user->center())->with('language')->get();
        return Inertia::render('practice/index', [
            'exams' => $exams,
            'targetExamId' => null,
        ]);
    }

    public function examDashboard(Exam $exam): Response|\Illuminate\Http\RedirectResponse
    {
        // Masquer un examen des listes ne suffit pas : son adresse restait
        // ouverte. Sept langues ne sont pas travaillees et leurs examens n'ont
        // qu'un squelette generique — on ne les sert pas non plus en direct.
        abort_unless($exam->language?->is_active, 404);

        // L'eleve d'un centre : seulement les examens retenus par son centre.
        $centre = $this->centreDeLEleve(auth()->user());
        if ($centre && ! Exam::proposables($centre)->whereKey($exam->id)->exists()) {
            $examen = $this->examenPratique(auth()->user());

            return $examen && $examen->id !== $exam->id
                ? redirect()->route('practice.exam', $examen->id)
                : abort(404);
        }

        $exam->load(['language', 'sections' => fn ($q) => $q->where('slug', '!=', 'level-assessment')->with('exerciseTypes')]);

        $user = auth()->user();
        $niveau = $this->niveauPratique($user) ?: 'A1';

        // LES MODULES DE SON NIVEAU, pas tous ceux de l'examen. Les sections sont
        // partagees entre les niveaux — une ligne par examen et par slug — et la
        // page les affichait toutes, avec la duree du dernier niveau enregistre.
        // Un candidat telc A1 voyait donc les Sprachbausteine, qui n'existent pas
        // a son niveau, et « Horen und Schreiben », qui n'existe qu'au C2 : six
        // modules et 305 minutes au lieu de quatre et 80. Au DELF, il voyait les
        // deux epreuves combinees du DALF C2 a cote des quatre epreuves normales.
        $plan = ExamBlueprint::where('exam_id', $exam->id)->where('level', $niveau)->first();
        $duNiveau = collect($plan?->sections_config ?? [])->filter(fn ($m) => ! empty($m['slug']))->keyBy('slug');

        if ($duNiveau->isNotEmpty()) {
            $exam->setRelation('sections', $exam->sections
                ->filter(fn ($section) => $duNiveau->has($section->slug))
                // Les durees et le nombre de taches sont ceux du niveau, pas ceux
                // de la derniere section ecrite en base.
                ->each(function ($section) use ($duNiveau) {
                    $module = $duNiveau->get($section->slug);
                    $section->time_limit = $module['time_limit'] ?? $section->time_limit;
                    $section->task_count = $module['task_count'] ?? null;
                    $section->name = $module['name'] ?? $section->name;
                    $section->description = $module['description'] ?? $section->description;
                })
                // Dans l'ordre de l'epreuve, pas dans l'ordre alphabetique.
                ->sortBy(fn ($section) => array_search($section->slug, $duNiveau->keys()->all(), true))
                ->values());
        }
        $sectionProgress = [];
        foreach ($exam->sections as $section) {
            $totalAttempts = $user->exerciseAttempts()
                ->whereHas('exercise', fn ($q) => $q->whereHas('exerciseType', fn ($q2) => $q2->where('section_id', $section->id)))
                ->count();
            $sectionProgress[$section->id] = $totalAttempts;
        }

        // LA STRUCTURE OFFICIELLE, partie par partie. L'apprenant revise sous les
        // noms de son examen — « Leseverstehen, Teil 1 » — et non sous nos noms
        // de formats internes. Les configurations la decrivaient deja, le plan du
        // niveau la portait, et personne ne la lisait.
        $structure = app(\App\Services\Content\StructureOfficielle::class);
        $parties = $structure->parties($exam, $niveau);
        $pedagogiques = $structure->typesPedagogiques($exam, $niveau);
        $prochain = app(\App\Services\Content\ProchainExercice::class)->pour($user, $exam, $niveau);

        return Inertia::render('practice/exam-dashboard', [
            'exam' => $exam,
            'sectionProgress' => $sectionProgress,
            // Les parties de l'epreuve, dans l'ordre, avec ce qu'il faut pour
            // ouvrir l'entrainement de chacune.
            // CE QU'ON FAIT MAINTENANT, et pourquoi. Une grille de formats ne
            // dit a personne par ou commencer ; une action unique, motivee, si.
            'prochain' => [
                'pourquoi' => $prochain['pourquoi'],
                'format' => empty($prochain['aleatoire']) ? $prochain['type']?->only('slug', 'component_key', 'name') : null,
            ],
            'examParts' => $parties,
            // D'OU VIENT CE QU'ON AFFIRME. L'ecran annonce « detail officiel »
            // sur chaque partie verifiee ; dire quel document l'atteste, et
            // quand il a ete lu, separe une reference d'une affirmation.
            'attestation' => $structure->attestation($exam, $niveau),
            // Les types qui ne reproduisent AUCUNE partie de l'epreuve : utiles
            // pour progresser, mais il faut le dire plutot que de les melanger
            // aux parties officielles.
            'pedagogicalTypeIds' => $pedagogiques,
            // La duree officielle du niveau, quand l'examen en decrit une : la
            // somme des modules affiches ne la donne pas toujours, l'examen
            // pouvant annoncer un temps commun a deux modules.
            'levelDuration' => $plan?->total_duration_minutes,
            'levelIsOfficial' => $duNiveau->isNotEmpty(),
            'learnerLevel' => $niveau,
            'canSimulate' => ! in_array($niveau, ['A0', 'A1', 'A2'], true)
                || MockExam::catalogue()->where('is_published', true)->whereHas('exercises')
                    ->whereHas('blueprint', fn ($q) => $q->where('exam_id', $exam->id)->where('level', $niveau))->exists(),
        ]);
    }

    /**
     * La partie de l'epreuve que ce lien designe, s'il en designe une.
     *
     * Le numero vient de la page « Pratiquer », qui liste les parties dans
     * l'ordre de l'examen. On verifie qu'elle correspond bien au type demande :
     * un numero invente ne doit pas faire passer une partie pour une autre.
     */
    /**
     * Le nombre d'items d'un exercice, au sens de l'epreuve.
     *
     * Un item n'est pas toujours une question : pour les formats a champs
     * multiples — notes, formulaire, tableau — ce sont les TROUS, additionnes
     * sur toutes les questions.
     */
    private function itemsDe(Exercise $exercice, \App\Models\ExerciseType $type): int
    {
        $questions = is_array($exercice->questions) ? $exercice->questions : [];

        $multi = \App\Services\Content\ExerciseSchemaRegistry::familyFor((string) $type->component_key)
            === \App\Services\Content\ExerciseSchemaRegistry::FAMILY_MULTI;

        if (! $multi) {
            return count($questions);
        }

        $trous = 0;
        foreach ($questions as $q) {
            if (is_array($q['correct_answers'] ?? null)) {
                $trous += count($q['correct_answers']);
            }
        }

        return $trous;
    }

    private function partieDemandee(Exam $exam, \App\Models\ExerciseType $exerciseType, string $niveau): ?array
    {
        $numero = request()->integer('partie');
        if ($numero < 1) {
            return null;
        }

        return collect(app(\App\Services\Content\StructureOfficielle::class)->parties($exam, $niveau))
            ->first(fn ($partie) => $partie['exercise_type_id'] === $exerciseType->id
                && (int) ($partie['part'] ?? 0) === $numero);
    }

    /**
     * « Continuer » : le prochain exercice, choisi pour l'apprenant.
     *
     * La pratique libre presentait une grille de formats, et `drillByType`
     * tirait au hasard dans le vivier du format choisi : on pouvait rater dix
     * fois le meme accord sans que le onzieme exercice en sache rien. C'est
     * pourtant le mode de celui qui travaille SEUL, donc de celui qui n'a
     * personne pour lui dire quoi reprendre.
     *
     * Le choix vise desormais ce qui resiste, et la raison suit l'apprenant
     * jusqu'a l'exercice : « on reprend les accords, tu as bute dessus il y a
     * trois jours » vaut mieux que « un exercice ».
     */
    public function continuer(Exam $exam, \App\Services\Content\ProchainExercice $choix,
        \App\Services\AI\ExerciseGeneratorService $generator)
    {
        abort_unless($exam->language?->is_active, 404);

        $user = auth()->user();
        $niveau = $this->niveauPratique($user) ?: 'A1';
        // Plus exigeant a mesure qu'il reussit, dans son niveau.
        $palier = app(\App\Services\Content\PalierDeDifficulte::class)->pour($user, $niveau);
        $propose = $choix->pour($user, $exam, $niveau, $palier);

        if (! $propose['type']) {
            return redirect()->route('practice.exam', $exam->id)->with('error', $propose['pourquoi']);
        }

        $exercice = $propose['exercice'];

        if (! $exercice) {
            try {
                $exam->loadMissing('language');
                // La faiblesse visee accompagne la demande : un exercice ecrit
                // pour l'occasion doit porter SUR CE QUI RESISTE, sinon le choix
                // n'aurait servi a rien.
                $exercice = $generator->generate($propose['type'], $exam, $niveau, null, null, $propose['categorie'], null, $palier);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Continuer : generation impossible', ['error' => $e->getMessage()]);
            }
        }

        // Dernier recours : refaire un exercice connu du bon format plutot que
        // de renvoyer l'apprenant sur un echec.
        $exercice = $exercice ?: Exercise::where('exam_id', $exam->id)
            ->where('exercise_type_id', $propose['type']->id)
            ->where('difficulty', $niveau)
            ->whereNull('center_id')->whereNull('lesson_id')
            ->whereNull('node_id')->whereNull('mock_exam_id')
            ->expliqueDansLaLangueDe(Exercise::langueDExplicationDe(auth()->user()))
            ->meilleurDAbord($niveau, $palier)->first();

        if (! $exercice) {
            return redirect()->route('practice.exam', $exam->id)
                ->with('error', Traduction::t('Impossible de préparer un exercice pour le moment. Réessaie dans un instant.'));
        }

        return redirect()->route('exercise.show', $exercice->id)->with('pourquoi', $propose['pourquoi']);
    }

    /**
     * "Pratiquer par type" : ouvre un exercice de ce type au niveau de l'apprenant.
     * Bouton "Autre exercice" rappelle cette route pour en obtenir un différent.
     *
     * L'ordre importe. On servait d'abord n'importe quel exercice existant du bon
     * niveau : dès qu'il y en avait un, il revenait à chaque clic — le vivier ne
     * grandissait plus, la génération n'était plus jamais appelée, et « Autre
     * exercice » ramenait les mêmes cinq questions indéfiniment. Refaire ce qu'on
     * connaît déjà n'apprend rien.
     *
     * On cherche donc d'abord ce que l'apprenant n'a pas encore fait — y compris la
     * série préparée, qui ne coûte aucun appel —, puis on génère du neuf, et on ne
     * rejoue un exercice déjà vu qu'en dernier ressort. La bibliothèque sans IA garde
     * ainsi son rôle : du contenu gratuit et immédiat tant qu'il reste inédit, un
     * plancher quand le fournisseur ne répond plus, jamais un substitut à la variété.
     */
    public function drillByType(Exam $exam, \App\Models\ExerciseType $exerciseType, \App\Services\AI\ExerciseGeneratorService $generator, \App\Services\Content\StarterPracticeLibrary $library, \App\Services\Content\ExerciseTypeSuitability $pertinence)
    {
        $user = auth()->user();
        $difficulty = $this->niveauPratique($user) ?? 'B1';
        // Plus exigeant a mesure qu'il reussit, dans son niveau.
        $palier = app(\App\Services\Content\PalierDeDifficulte::class)->pour($user, $difficulty);
        $exerciseType->loadMissing('section');
        abort_unless($exerciseType->section?->exam_id === $exam->id, 404);

        // La galerie filtre deja, mais ce lien s'atteint aussi directement (favori,
        // ancienne adresse) : sans ce controle, un apprenant A1 recevait « decrivez
        // l'evolution du chomage en 150 mots ».
        if ($raison = $pertinence->raison($exerciseType, $difficulty)) {
            return redirect()->route('practice.section', [$exam->id, $exerciseType->section_id])
                ->with('error', $raison);
        }

        $partieDemandee = $this->partieDemandee($exam, $exerciseType, $difficulty);

        $pool = fn () => Exercise::where('exam_id', $exam->id)
            ->where('exercise_type_id', $exerciseType->id)
            ->where('difficulty', $difficulty)
            ->whereNull('center_id')
            ->whereNull('lesson_id')
            ->whereNull('node_id')
            ->whereNull('mock_exam_id')
            // Pas d'exercice explique dans la langue d'un autre apprenant.
            ->expliqueDansLaLangueDe(Exercise::langueDExplicationDe($user));

        // Le vivier ne distinguait pas les parties. Plusieurs parties d'un meme
        // module partagent souvent le meme format de reponse — au Goethe B1, le
        // Lesen Teil 1 et le Teil 4 sont tous deux en vrai-faux — et celui qui
        // demandait le Teil 4 recevait le Teil 1 sans qu'un mot le signale. Les
        // exercices ecrits a la main portent desormais leur partie : on la
        // respecte quand elle est demandee.
        $deLaPartie = function ($requete) use ($partieDemandee) {
            $numero = $partieDemandee['part'] ?? null;

            return $numero
                ? $requete->whereJsonContains('content->exam_part', (int) $numero)
                : $requete;
        };

        $alreadyDone = \App\Models\UserExerciseAttempt::where('user_id', $user->id)->pluck('exercise_id');

        // LE BON NOMBRE D'ITEMS D'ABORD. Des exercices produits avant que le
        // nombre officiel ne soit impose restent en base : un QCM de trois
        // questions la ou l'epreuve en compte six. On ne les supprime pas —
        // des apprenants les ont faits, et leur historique y renvoie — mais on
        // ne les sert qu'a defaut. Un exercice deja vu au bon format vaut mieux
        // qu'un exercice neuf au mauvais.
        $structure = app(\App\Services\Content\StructureOfficielle::class);
        $itemsAttendus = $structure->itemsAttendus($exam, $difficulty, $exerciseType);

        $conformes = function ($candidats) use ($itemsAttendus, $exerciseType) {
            if ($itemsAttendus === []) {
                return $candidats;
            }
            $gardes = $candidats->filter(
                fn ($e) => in_array($this->itemsDe($e, $exerciseType), $itemsAttendus, true),
            );

            return $gardes->isNotEmpty() ? $gardes : $candidats;
        };

        // LA SERIE PREPAREE DANS LE VIVIER, pour un debutant. Jusqu'au A2, elle
        // passe avant les exercices generes (voir Exercise::scopeMeilleurDAbord) ;
        // encore faut-il qu'elle existe en base. Elle n'y entrait qu'une fois
        // tout le vivier fait, donc jamais a temps pour etre servie d'abord.
        if (in_array($difficulty, ['A0', 'A1', 'A2'], true)) {
            try {
                $library->ensure($exam, $exerciseType, $difficulty);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('drillByType: serie preparee inutilisable', ['error' => $e->getMessage()]);
            }
        }

        // Le meilleur contenu d'abord, au hasard dans chaque groupe : l'ordre
        // de la requete est garde par le filtre des exercices conformes.
        $inedits = $pool()->whereNotIn('id', $alreadyDone)->meilleurDAbord($difficulty, $palier);

        // 1. Un exercice de la bonne partie, au bon format, qu'il n'a pas fait.
        $exercise = $conformes($deLaPartie(clone $inedits)->get())->first();

        // 1 bis. Rien pour cette partie precise : le reste du format fait l'affaire,
        //        plutot que de renvoyer l'apprenant sans rien.
        if (! $exercise && ($partieDemandee['part'] ?? null)) {
            $exercise = $conformes($inedits->get())->first();
        }

        // 2. La série préparée, tant qu'elle lui est inédite : gratuite et immédiate,
        //    même quand le fournisseur d'IA n'a plus de quota.
        if (!$exercise) {
            $starter = $library->ensure($exam, $exerciseType, $difficulty);
            if ($starter && !$alreadyDone->contains($starter->id)) {
                $exercise = $starter;
            }
        }

        // 3. Tout a été fait : c'est le moment de produire du neuf.
        if (!$exercise) {
            try {
                $exam->loadMissing('language');
                // LA PARTIE DE L'EPREUVE, quand le lien la nomme. Plusieurs
                // parties d'un module partagent souvent le meme format de
                // reponse — au telc, les trois Horverstehen sont en vrai/faux —
                // et l'apprenant recevait pour « Teil 2 » un exercice
                // indistinguable du « Teil 1 ».
                $exercise = $generator->generate($exerciseType, $exam, $difficulty, null, $partieDemandee, null, null, $palier);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('drillByType generation failed, falling back', ['error' => $e->getMessage()]);
            }
        }

        // 4. Rien de neuf nulle part : mieux vaut refaire un exercice connu que
        //    renvoyer l'apprenant sur un message d'échec.
        $exercise ??= $pool()->meilleurDAbord($difficulty)->first();

        if (!$exercise) {
            return redirect()->route('practice.exam', $exam->id)
                ->with('error', Traduction::t('Impossible de préparer un exercice de ce type pour le moment. Réessaie.'));
        }

        return redirect()->route('exercise.show', $exercise->id);
    }

    public function sectionDrills(Exam $exam, ExamSection $section, \App\Services\Content\StarterPracticeLibrary $library, \App\Services\Content\ExerciseTypeSuitability $pertinence): Response
    {
        abort_unless($section->exam_id === $exam->id, 404);
        $section->load('exerciseTypes');
        $exam->load('language');
        $learnerLevel = $this->niveauPratique(auth()->user()) ?? 'A1';
        $beginner = in_array($learnerLevel, ['A0', 'A1', 'A2'], true);

        // Lesquels de ces formats sont une PARTIE de l'epreuve, et sous quel nom.
        // Melanges aux autres, ils laissaient croire au candidat qu'il
        // s'entrainait au format alors qu'il travaillait un exercice
        // pedagogique — utile pour progresser, mais absent de l'examen.
        $parties = collect(app(\App\Services\Content\StructureOfficielle::class)->parties($exam, $learnerLevel))
            ->filter(fn ($partie) => $partie['section_slug'] === $section->slug && $partie['exercise_type_id'])
            ->keyBy('exercise_type_id');

        // Le nom et la duree du NIVEAU, pas ceux de la ligne partagee. Les
        // sections valent pour tous les niveaux d'un examen, et la page affichait
        // donc le dernier nom enregistre : un candidat B2 lisait « Lesen » et
        // « 80 min » la ou telc annonce « Leseverstehen » et 90 minutes.
        $duNiveau = collect(ExamBlueprint::where('exam_id', $exam->id)->where('level', $learnerLevel)->first()?->sections_config ?? [])
            ->firstWhere('slug', $section->slug);
        if ($duNiveau) {
            $section->name = $duNiveau['name'] ?? $section->name;
            $section->time_limit = $duNiveau['time_limit'] ?? $section->time_limit;
            $section->description = $duNiveau['description'] ?? $section->description;
        }

        // Galerie : les TYPES d'exercices de cette compétence. Cliquer un type →
        // drillByType (un exo au niveau du profil, biblio d'abord sinon généré).
        $exerciseTypes = $section->exerciseTypes
            // Une seule regle, partagee avec le lien direct : on ne propose pas un
            // format qui demande un niveau que l'apprenant n'a pas, ni un exercice
            // visuel qu'on ne saurait pas illustrer.
            ->filter(fn ($t) => $pertinence->convient($t, $learnerLevel))
            ->when($beginner && in_array($section->skill_type, ['listening', 'speaking'], true), fn ($types) => $types->filter(fn ($type) => in_array($type->component_key, ['mcq', 'gap-fill', 'matching', 'sentence-completion', 'short-answer', 'dictation', 'listen-repeat', 'speaking-recorder', 'build-a-sentence'], true))
                ->reject(fn ($type) => $section->skill_type === 'listening' && $type->component_key === 'matching')
                ->sortByDesc(fn ($type) => $type->slug === 'guided-introduction')
                ->unique('component_key')->take(3))
            ->unique('id')
            ->map(fn ($t) => [
                'id' => $t->id,
                'name' => $beginner ? (['mcq' => Traduction::t('Choisir la bonne réponse'), 'gap-fill' => Traduction::t('Compléter les mots'), 'sentence-completion' => Traduction::t('Compléter une phrase'), 'speaking-recorder' => Traduction::t('Répondre à voix haute'), 'listen-repeat' => Traduction::t('Écouter et répéter'), 'matching' => Traduction::t('Associer les mots'), 'short-answer' => Traduction::t('Répondre en quelques mots'), 'dictation' => Traduction::t('Écrire ce que tu entends'), 'build-a-sentence' => Traduction::t('Construire une phrase')][$t->component_key] ?? $t->name) : $t->name,
                'skill_type' => $t->skill_type,
                'component_key' => $t->component_key,
                'starter_available' => $library->template($exam, $t, $this->niveauPratique(auth()->user()) ?? 'B1') !== null,
                // Le nom officiel de la partie quand ce format en est une, null sinon.
                'exam_part_name' => $parties->get($t->id)['name'] ?? null,
                'exam_part_task' => $parties->get($t->id)['task'] ?? null,
                'exam_part_source' => $parties->get($t->id)['source'] ?? null,
            ])
            // Les parties de l'epreuve d'abord, dans leur ordre : c'est ce que le
            // candidat vient chercher.
            ->sortBy(fn ($t) => $parties->has($t['id'])
                ? $parties->keys()->search($t['id'])
                : 1000)
            ->values();

        return Inertia::render('practice/section-drills', [
            'exam' => $exam,
            'section' => $section,
            'exerciseTypes' => $exerciseTypes,
            'learnerLevel' => $learnerLevel,
        ]);
    }

    // (generateSection supprime : aucun ecran ne l'appelait, et la route
    //  generait trois exercices par l'IA a chaque appel, hors quota gratuit.)

    public function simulate(Exam $exam, Request $request): Response|\Illuminate\Http\RedirectResponse
    {
        $level = $this->niveauPratique($request->user()) ?? 'A1';
        $cefrLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
        $allowedLevels = array_slice($cefrLevels, 0, (array_search($level, $cefrLevels, true) ?: 0) + 1);
        $isBeginner = in_array($level, ['A0', 'A1', 'A2'], true);

        // Les epreuves blanches etaient ecrites a la main, presque toutes sans niveau :
        // un debutant etait renvoye sans rien. On en compose une a son niveau avec ce
        // qui existe deja, et on ne refuse que s'il n'y a vraiment pas de quoi.
        if ($isBeginner && ! MockExam::catalogue()->where('is_published', true)->whereHas('exercises')
            ->whereHas('blueprint', fn ($q) => $q->where('exam_id', $exam->id)->where('level', $level))->exists()) {
            $composee = app(\App\Services\Content\MockExamComposer::class)->pour($exam, $level);

            if (! $composee) {
                return redirect()->route('practice.exam', $exam)
                    ->with('error', Traduction::t('À ton niveau {niveau}, commence par une compétence ou une séance de ton parcours. L’examen complet viendra plus tard.', ['niveau' => $level]));
            }
        }
        $exam->load(['language', 'sections' => fn ($q) => $q->where('slug', '!=', 'level-assessment')->with('exerciseTypes')]);

        // Try to load a specific mock exam, or pick a random one for this exam
        $mockExamId = $request->query('mock_exam_id');

        $mockExam = MockExam::catalogue()->whereHas('blueprint', fn ($q) => $q->where('exam_id', $exam->id))
            ->whereHas('blueprint', fn ($q) => $q->where(fn ($levels) => $levels->whereNull('level')->orWhereIn('level', $allowedLevels)))
            ->when($isBeginner, fn ($q) => $q->whereHas('blueprint', fn ($blueprint) => $blueprint->where('level', $level))->whereHas('exercises'))
            ->where('is_published', true)
            ->when($mockExamId, fn ($q) => $q->whereKey($mockExamId), fn ($q) => $q->inRandomOrder())
            ->first();

        if ($isBeginner && ! $mockExam) {
            return redirect()->route('practice.exam', $exam)->with('error', Traduction::t('Choisis une épreuve préparée à ton niveau, ou continue ton parcours.'));
        }

        $totalTime = $mockExam?->blueprint?->total_duration_minutes
            ?? $exam->sections->sum(fn ($s) => $s->time_limit ?? 30);

        if ($mockExam) {
            // Load ALL exercises belonging to this mock exam, ordered by section
            $orderedExercises = Exercise::where('mock_exam_id', $mockExam->id)
                ->with('exerciseType')
                ->get()
                ->sortBy(fn ($ex) => $ex->exam_section_id);
        } else {
            // Fallback: pick random exercises per type (legacy behavior)
            $orderedExercises = collect();
            foreach ($exam->sections as $section) {
                foreach ($section->exerciseTypes as $type) {
                    $exercises = Exercise::where('exam_id', $exam->id)
                        ->whereIn('difficulty', $allowedLevels)
                        ->where('exercise_type_id', $type->id)
                        // General starter practice, private center or lesson content and
                        // other mock exams never join an open simulation.
                        ->whereNull('catalog_key')
                        ->whereNull('center_id')
                        ->whereNull('lesson_id')
                        ->whereNull('mock_exam_id')
                        ->with('exerciseType')
                        ->inRandomOrder()
                        ->limit(2)
                        ->get();
                    $orderedExercises = $orderedExercises->concat($exercises);
                }
            }
        }

        // List available mock exams for this exam (for the selector UI)
        $availableMockExams = MockExam::catalogue()->whereHas('blueprint', fn ($q) => $q->where('exam_id', $exam->id))
            ->whereHas('blueprint', fn ($q) => $q->where(fn ($levels) => $levels->whereNull('level')->orWhereIn('level', $allowedLevels)))
            ->when($isBeginner, fn ($q) => $q->whereHas('blueprint', fn ($blueprint) => $blueprint->where('level', $level))->whereHas('exercises'))
            ->where('is_published', true)
            ->withCount('exercises')
            ->get(['id', 'title', 'description']);

        // The submission is scored once, against exactly the set served here.
        $key = $this->simulationKey($request->user(), $exam);
        \Illuminate\Support\Facades\Cache::put($key, $orderedExercises->pluck('id')->values()->all(), now()->addHours(6));
        \Illuminate\Support\Facades\Cache::forget("{$key}:result");

        return Inertia::render('practice/exam-simulator', [
            'exam' => $exam,
            'exercises' => $orderedExercises->values(),
            'totalExamsTime' => $totalTime,
            'mockExam' => $mockExam,
            'availableMockExams' => $availableMockExams,
        ]);
    }

    public function submitSimulation(Request $request, Exam $exam)
    {
        $validated = $request->validate([
            'answers_by_exercise' => 'required_without:answers|array',
            'answers' => 'required_without:answers_by_exercise|array',
            'time_spent' => 'required|integer|min:0',
        ]);

        $user = $request->user();
        $key = $this->simulationKey($user, $exam);
        $lock = \Illuminate\Support\Facades\Cache::lock("{$key}:submit", 120);
        if (!$lock->block(20)) {
            return redirect()->route('dashboard')
                ->with('error', Traduction::t('Ton examen blanc est encore en cours de correction. Consulte tes résultats dans un instant.'));
        }

        try {
            $servedIds = \Illuminate\Support\Facades\Cache::pull($key);
            if (!is_array($servedIds) || $servedIds === []) {
                // A repeated POST receives the summary of the submission already recorded.
                if ($summary = \Illuminate\Support\Facades\Cache::get("{$key}:result")) {
                    return redirect()->route('dashboard')->with('success', $summary);
                }

                return redirect()->route('practice.simulate', $exam)
                    ->with('error', Traduction::t('Cette simulation a expiré. Lance un nouvel examen blanc.'));
            }

            $answersByExercise = $validated['answers_by_exercise'] ?? null;
            $totalXp = 0;
            $totalAccuracy = 0;
            $exerciseCount = 0;
            $untouchedCount = 0;

            $exercises = Exercise::whereIn('id', $servedIds)
                ->with(['exerciseType', 'exam.language'])
                ->get();

            foreach ($exercises as $exercise) {
                // Exercises may reuse question ids (q1, q2…), so answers stay grouped per exercise.
                $sourceAnswers = $answersByExercise === null
                    ? $validated['answers']
                    : ($answersByExercise[$exercise->id] ?? []);

                $exerciseAnswers = [];
                foreach ($exercise->questions as $index => $question) {
                    $qId = $question['id'] ?? (string) $index;
                    if (is_array($sourceAnswers) && isset($sourceAnswers[$qId])) {
                        $exerciseAnswers[$qId] = $sourceAnswers[$qId];
                    }
                }

                // Une partie laissée entièrement vide était écartée du calcul : la
                // moyenne ne portait que sur ce que l'apprenant avait bien voulu
                // traiter. Un examen blanc à moitié rempli annonçait « 95 % » — le
                // contraire de ce qu'on attend d'une épreuve d'entraînement, qui sert
                // justement à savoir où l'on en est. On la compte comme non traitée.
                if ($exerciseAnswers === []) {
                    $untouchedCount++;
                    continue;
                }

                $result = $this->scoringService->score($exercise, $exerciseAnswers);

                \App\Models\UserExerciseAttempt::create([
                    'user_id' => $user->id,
                    'exercise_id' => $exercise->id,
                    'answers' => $exerciseAnswers,
                    'score' => $result['score'],
                    'accuracy_percent' => $result['accuracy'],
                    'time_spent' => 0, // Split time is hard to track perfectly here
                    'xp_earned' => $result['xp'],
                    'feedback' => $result['feedback'],
                ]);

                $totalXp += $result['xp'];
                $totalAccuracy += $result['accuracy'];
                $exerciseCount++;
            }

            if ($exerciseCount === 0) {
                return redirect()->route('practice.simulate', $exam)
                    ->with('error', Traduction::t('Aucune réponse de cet examen blanc n’a pu être associée aux questions servies. Lance un nouvel essai.'));
            }

            if ($user->profile) {
                $user->profile->increment('xp_total', $totalXp);
            }

            // Un grand debutant (A0) qui ne fait que des examens blancs restait A0 :
            // seules les seances et l'entrainement verifiaient son passage en A1.
            if ($user->profile?->fresh()?->current_level === 'A0') {
                app(\App\Services\LevelAdvancementService::class)->promouvoirGrandDebutant($user->id, (int) $exam->id);
            }

            $avgAccuracy = round($totalAccuracy / $exerciseCount);
            $summary = Traduction::t('Examen blanc terminé ! Précision moyenne : {precision}% (+{xp} XP)', ['precision' => $avgAccuracy, 'xp' => $totalXp]);

            if ($untouchedCount > 0) {
                // Le chiffre qui compte pour une épreuve : les parties non traitées
                // valent zéro, comme le jour de l'examen.
                $servedCount = $exerciseCount + $untouchedCount;
                $examAccuracy = round($totalAccuracy / $servedCount);
                $variables = ['precision' => $examAccuracy, 'vides' => $untouchedCount, 'servies' => $servedCount, 'traitees' => $avgAccuracy, 'xp' => $totalXp];
                $summary = $untouchedCount === 1
                    ? Traduction::t('Examen blanc terminé. Sur l\'ensemble de l\'épreuve : {precision}% — {vides} partie sur {servies} est restée vide. Sur les parties traitées seules : {traitees}% (+{xp} XP)', $variables)
                    : Traduction::t('Examen blanc terminé. Sur l\'ensemble de l\'épreuve : {precision}% — {vides} parties sur {servies} sont restées vides. Sur les parties traitées seules : {traitees}% (+{xp} XP)', $variables);
            }
            \Illuminate\Support\Facades\Cache::put("{$key}:result", $summary, now()->addMinutes(10));
            // L'epreuve blanche offerte au gratuit est consommee a la remise.
            \App\Services\Billing\OffrePrePla::noter($user, \App\Services\Billing\OffrePrePla::EPREUVE);

            return redirect()->route('dashboard')->with('success', $summary);
        } finally {
            $lock->release();
        }
    }

    private function simulationKey(\App\Models\User $user, Exam $exam): string
    {
        return "practice-simulation:{$user->id}:{$exam->id}";
    }
}
