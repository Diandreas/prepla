<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Exercise extends Model
{
    use HasFactory;

    protected $fillable = [
        'exercise_type_id',
        'exam_id',
        'center_id',
        'creator_id',
        'lesson_id',
        'mock_exam_id',
        'exam_section_id',
        // node_id/order_in_node absents d'ici = update() silencieusement ignoré →
        // les exercices générés n'étaient jamais rattachés à leur nœud, et chaque
        // ouverture de session relançait la génération IA complète.
        'node_id',
        'order_in_node',
        'content',
        'questions',
        'difficulty',
        'xp_reward',
        'is_ai_generated',
        'catalog_key',
        'center_status',
        'copied_from_id',
    ];

    /** Statuts d'un exercice du centre dans sa banque de sujets. */
    public const STATUT_BROUILLON = 'brouillon';

    public const STATUT_VALIDE = 'valide';

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'questions' => 'array',
            'is_ai_generated' => 'boolean',
        ];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Lesson::class);
    }

    public function exerciseType(): BelongsTo
    {
        return $this->belongsTo(ExerciseType::class);
    }

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    public function mockExam(): BelongsTo
    {
        return $this->belongsTo(MockExam::class);
    }

    public function examSection(): BelongsTo
    {
        return $this->belongsTo(ExamSection::class);
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(UserExerciseAttempt::class);
    }

    public function center(): BelongsTo
    {
        return $this->belongsTo(LanguageCenter::class, 'center_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }
    /**
     * Types juges par l'IA : une question ouverte n'a pas de reponse attendue, et
     * c'est normal. La meme liste que app/Services/ExerciseScoringService.php et
     * resources/js/lib/scoring.js.
     */
    public const AI_EVALUATED_TYPES = [
        'essay', 'essay-editor', 'speaking', 'writing', 'short-writing',
        'graph-description', 'academic-discussion', 'speaking-recorder',
        'role-play', 'synthesis', 'integrated-task',
        'guided-rewrite', 'text-continuation', 'synthesis-essay',
        'oral-debate', 'negotiation', 'speaking-elicitation', 'listen-repeat',
        // « Ecriture guidee » manquait : la question etait ecartee comme impossible
        // a repondre, donc la redaction etait notee zero quoi que l'eleve ecrive.
        'guided-writing',
    ];

    /**
     * Le texte d'un choix de QCM, quelle que soit la forme rendue par l'IA.
     *
     * Le generateur rend parfois les choix sous forme d'objets
     * (`[{"text": "Ja"}, ...]`) au lieu de chaines. L'ecran savait deja les lire
     * (coerceOption) ; la correction, non : elle passait le choix brut a une
     * comparaison typee `?string` et levait une TypeError — 500 a l'envoi de la
     * seance, tout le travail perdu — et la reponse attendue retombait sur la
     * lettre nue, « Bonne reponse : A ».
     *
     * Regle identique dans resources/js/lib/scoring.js (optionText) : les deux
     * correcteurs doivent lire un choix de la meme facon.
     */
    public static function optionText(mixed $option): string
    {
        if (is_bool($option)) {
            return $option ? '1' : '';
        }

        if (is_scalar($option)) {
            return (string) $option;
        }

        if (is_array($option)) {
            foreach (['text', 'label', 'value'] as $cle) {
                if (is_scalar($option[$cle] ?? null)) {
                    return self::optionText($option[$cle]);
                }
            }

            foreach ($option as $valeur) {
                if (is_scalar($valeur)) {
                    return self::optionText($valeur);
                }
            }
        }

        return '';
    }

    /**
     * La liste des choix d'un QCM, remise a plat, quelle que soit la forme rendue.
     *
     * Releve sur les donnees de production : un exercice porte
     * `options: [{A: "...", B: "...", C: "...", D: "..."}, {A: ...}, {A: ...}, {A: ...}]`
     * — la carte lettree entiere, repetee autant de fois qu'il y a de choix. Lu choix
     * par choix, chacun rendait sa PREMIERE valeur : l'apprenant voyait quatre fois la
     * meme reponse, et « Bonne reponse » affichait le choix A quelle que soit la lettre
     * attendue. On remet donc la carte a plat, dans l'ordre des lettres.
     *
     * Regle identique dans resources/js/lib/scoring.js (optionList) et utilisee par
     * normalizeOptions pour l'affichage.
     *
     * @return list<string>
     */
    public static function optionList(mixed $options): array
    {
        if (! is_array($options) || $options === []) {
            return [];
        }

        // Carte lettree posee directement : {A: "...", B: "..."}.
        if (self::estCarteLettree($options)) {
            return self::valeursTriees($options);
        }

        // Carte lettree glissee DANS la liste, parfois repetee a chaque rang.
        foreach ($options as $element) {
            if (self::estCarteLettree($element)) {
                return self::valeursTriees($element);
            }

            break; // on ne juge que le premier rang
        }

        return array_map(
            fn ($option) => self::optionText($option),
            array_values($options)
        );
    }

    /** Une carte dont toutes les cles sont des lettres seules : {A: …, B: …}. */
    private static function estCarteLettree(mixed $valeur): bool
    {
        if (! is_array($valeur) || count($valeur) < 2 || array_is_list($valeur)) {
            return false;
        }

        foreach (array_keys($valeur) as $cle) {
            if (! is_string($cle) || ! preg_match('/^[A-Za-z]$/', $cle)) {
                return false;
            }
        }

        return true;
    }

    /** @return list<string> */
    private static function valeursTriees(array $carte): array
    {
        $cles = array_keys($carte);
        sort($cles, SORT_NATURAL | SORT_FLAG_CASE);

        return array_map(fn ($cle) => self::optionText($carte[$cle]), $cles);
    }

    /**
     * Les formats qui font ecouter quelque chose meme quand leur competence
     * declaree n'est pas « listening ».
     */
    public const FORMATS_SONORES = [
        'dictation', 'listen-repeat', 'listen-choose-response', 'integrated-task',
    ];

    /** Cet exercice fait-il ecouter un enregistrement ? */
    public function estUneEcoute(): bool
    {
        return $this->exerciseType?->skill_type === 'listening'
            || in_array($this->exerciseType?->component_key, self::FORMATS_SONORES, true);
    }

    /**
     * Le texte que l'apprenant doit ENTENDRE pour cette question.
     *
     * Le generateur range le passage parle tantot dans la question, tantot dans
     * le contenu de l'exercice : sous « audio_text », et parfois sous « passage »
     * quand il a cru ecrire une epreuve de lecture. Le lecteur ne regardait que
     * la question. Resultat sur les donnees reelles : 41 epreuves d'ecoute
     * sortaient MUETTES alors que leur texte existait — invisible, puisqu'un
     * passage n'est jamais affiche a l'ecran pour une epreuve d'ecoute.
     */
    public function texteParle(array $question = []): string
    {
        foreach (['audio_text', 'audio_script'] as $cle) {
            $valeur = $question[$cle] ?? null;
            if (is_string($valeur) && trim($valeur) !== '') {
                return trim($valeur);
            }
        }

        $contenu = is_array($this->content) ? $this->content : [];
        foreach (['audio_text', 'transcript', 'script', 'dialogue', 'passage', 'text'] as $cle) {
            $valeur = $contenu[$cle] ?? null;
            if (is_string($valeur) && trim($valeur) !== '') {
                return trim($valeur);
            }
        }

        return '';
    }

    /**
     * Une question a laquelle un apprenant peut reellement repondre.
     *
     * Du contenu casse atteignait les apprenants : une consigne « completez les
     * notes » dont aucune case n'etait vide (donc rien a remplir), une lettre
     * attendue hors de la liste des choix (donc comptee fausse quoi qu'on reponde),
     * des reponses attendues sans aucun champ pour les saisir. Releve sur les
     * donnees reelles : 14 questions sur 1224.
     */
    public static function questionIsAnswerable(array $question, ?string $fallbackType = null): bool
    {
        $type = $question['type'] ?? $fallbackType ?? '';

        // Un exercice visuel sans visuel demande de decrire quelque chose d'absent :
        // le composant affichait « Aucun graphique disponible » sous une consigne qui
        // disait « decrivez le graphique ». On l'ecarte plutot que de le servir.
        if (in_array($type, ['graph-description', 'diagram-labeling'], true)
            && ! \App\Services\Content\ImagePromptLibrary::questionIllustrable($question)) {
            return false;
        }

        // Une question ouverte est jugee par l'IA : pas de reponse attendue a trouver.
        if (in_array($type, self::AI_EVALUATED_TYPES, true)) {
            return true;
        }

        $fields = $question['notes'] ?? $question['fields'] ?? null;
        $map = $question['correct_answers'] ?? null;

        // Les champs ne s'appellent pas « notes » partout : associations (statements
        // + texts), etiquetage de schema (labels) et organigramme (steps) portaient
        // les leurs sous un autre nom. Faute de les reconnaitre, ces trois familles
        // etaient jugees impossibles a repondre A 100 %, et les quatre chemins qui
        // filtrent jetaient l'exercice entier sans un mot.
        foreach (['statements', 'labels', 'steps'] as $forme) {
            if (is_array($question[$forme] ?? null) && $question[$forme] !== []) {
                return true;
            }
        }

        if (is_array($fields)) {
            foreach ($fields as $field) {
                if (is_array($field) && ($field['value'] ?? null) === '') {
                    return true; // au moins une case a remplir
                }
            }

            return false;
        }

        // Une carte de reponses attendues suffit : pour un tableau ou un formulaire,
        // les champs peuvent venir du contenu de l'exercice et non de la question.
        // Verifie sur la batterie de reference : exiger une structure ici rejetait
        // des questions parfaitement jouables.
        if (is_array($map) && $map !== []) {
            return true;
        }

        if (is_array($question['correct_order'] ?? null)) {
            return true;
        }

        $expected = $question['correct_answer'] ?? null;

        // Un ensemble de reponses (choix multiples, associations) est un tableau.
        if (is_array($expected)) {
            return $expected !== [];
        }

        if (! is_scalar($expected) || trim((string) $expected) === '') {
            return false;
        }

        // Une lettre attendue doit designer un choix qui existe.
        $options = $question['options'] ?? null;
        $letter = strtoupper(trim((string) $expected));
        if (is_array($options) && preg_match('/^[A-Z]$/', $letter)) {
            $rank = ord($letter) - ord('A');

            return $rank >= 0 && $rank < count($options);
        }

        return true;
    }

    /**
     * Les formats d'ecoute dont la piste est, par construction, une phrase
     * courte propre a chaque question : une dictee, une phrase a repeter, une
     * replique a laquelle repondre. Leur son n'a pas a reprendre le passage.
     */
    private const ECOUTES_A_PHRASE_COURTE = ['dictation', 'listen-repeat', 'listen-choose-response'];

    /**
     * Le son de cette question ne dit-il que la question, au lieu du passage ?
     *
     * Releve en production (audit du 2026-11-04) : une vingtaine d'ecoutes du
     * vivier libre portaient un « audio_text » qui reprenait la question, ou
     * qui ne faisait qu'une phrase, alors que le passage a comprendre etait
     * dans le contenu. Le lecteur jouait ce son-la et masquait le passage :
     * le texte a comprendre n'etait jamais entendu (#464, Goethe A1 : le son
     * disait « Was macht Anna im Park? »).
     *
     * Vrai quand l'exercice est une ecoute avec un passage, et que le texte
     * parle de la question est vide, egal a la question, ou fait moins du
     * tiers du passage.
     */
    public function sonDeLaQuestionTropPauvre(array $question): bool
    {
        if (! $this->estUneEcoute()
            || in_array($this->exerciseType?->component_key, self::ECOUTES_A_PHRASE_COURTE, true)) {
            return false;
        }

        $passage = is_array($this->content) ? ($this->content['passage'] ?? null) : null;
        if (! is_string($passage) || trim($passage) === '') {
            return false;
        }

        $son = $question['audio_text'] ?? null;
        $son = is_string($son) ? trim($son) : '';
        if ($son === '') {
            return true;
        }

        $aPlat = fn (string $texte) => trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', mb_strtolower($texte)));
        $enonce = is_string($question['text'] ?? null) ? $question['text'] : '';
        if ($enonce !== '' && $aPlat($son) === $aPlat($enonce)) {
            return true;
        }

        return self::nombreDeMots($son) * 3 < self::nombreDeMots($passage);
    }

    /**
     * Le nombre de mots d'un texte, lettres et chiffres compris, toutes langues.
     * str_word_count ne connait que l'ASCII : « déjà » y comptait pour deux mots,
     * et « été » pour un seul « t ». \p{M} garde un accent tape separement.
     */
    public static function nombreDeMots(string $texte): int
    {
        // Le chinois s'ecrit sans espace : une phrase entiere comptait pour UN
        // mot. Un mot chinois fait en moyenne 1,5 caractere ; les caracteres
        // sont comptes a part, le reste du texte comme avant.
        $hanzi = preg_match_all('/\p{Han}/u', $texte);
        if ($hanzi > 0) {
            $texte = preg_replace('/\p{Han}+/u', ' ', $texte);
        }

        return preg_match_all('/[\p{L}\p{M}\p{N}]+(?:[\'’-][\p{L}\p{M}\p{N}]+)*/u', $texte)
            + (int) round($hanzi / 1.5);
    }

    /**
     * Le vivier, son meilleur contenu d'abord, au hasard a l'interieur de
     * chaque groupe.
     *
     * Le tirage etait purement aleatoire : les epreuves verifiees et la serie
     * preparee — expliquees, relues — avaient les memes chances que les
     * exercices generes, alors que le commentaire de BibliothequeEpreuvesVerifiees
     * promettait qu'elles « passent avant toute generation ». Les comptes
     * gratuits n'en avaient fait que 3 en 90 jours.
     *
     * L'ordre : epreuve verifiee, puis serie preparee, puis ancien exercice
     * ecrit a la main, puis exercice genere. Sauf a partir du B1 : les textes
     * de la serie preparee y sont PLUS COURTS que ceux de l'IA (98 mots en
     * moyenne au B1 contre 106, 131 au B2 ; une epreuve verifiee B1 en compte
     * environ 200). Elle passe donc apres l'IA a partir du B1, et reste avant
     * elle jusqu'au A2, ou elle est relue et suffisamment longue pour le niveau.
     */
    public function scopeMeilleurDAbord(\Illuminate\Database\Eloquent\Builder $query, ?string $niveau = null, ?int $palier = null): \Illuminate\Database\Eloquent\Builder
    {
        $grammaire = $query->getQuery()->getGrammar();
        $source = $grammaire->wrap($this->qualifyColumn('content').'->source');
        $parIa = $grammaire->wrap($this->qualifyColumn('is_ai_generated'));

        $debutant = $niveau === null || in_array($niveau, ['A0', 'A1', 'A2'], true);
        [$serie, $manuel, $ia] = $debutant ? [1, 2, 3] : [3, 1, 2];

        // LA DIFFICULTE DANS LE NIVEAU (voir PalierDeDifficulte). Les epreuves
        // verifiees restent en tete ; ensuite, l'exercice le plus proche du palier
        // de l'apprenant passe avant les autres. Le palier d'un exercice est celui
        // qu'il porte, sinon celui que disent les resultats de tous ceux qui l'ont
        // fait : reussi par presque tous, il est facile ; souvent rate, il est dur.
        if ($palier !== null) {
            $sonPalier = $grammaire->wrap($this->qualifyColumn('content').'->palier');
            $id = $grammaire->wrap($this->qualifyColumn('id'));
            $reussite = "(SELECT AVG(a.accuracy_percent) FROM user_exercise_attempts a WHERE a.exercise_id = {$id})";
            $query->orderByRaw("CASE WHEN {$source} = ? THEN 0 ELSE 1 END", ['epreuve-verifiee'])
                ->orderByRaw(
                    "ABS(COALESCE({$sonPalier}, CASE WHEN {$reussite} IS NULL THEN 2"
                    ." WHEN {$reussite} >= 80 THEN 1 WHEN {$reussite} >= 55 THEN 2 ELSE 3 END) - ?)",
                    [$palier]
                );
        }

        return $query
            ->orderByRaw(
                "CASE WHEN {$source} = ? THEN 0 WHEN {$source} = ? THEN {$serie}"
                ." WHEN COALESCE({$parIa}, 0) = 0 THEN {$manuel} ELSE {$ia} END",
                ['epreuve-verifiee', 'starter-library']
            )
            ->inRandomOrder();
    }

    /**
     * Le vivier libre, sans les exercices expliques dans la langue d'un AUTRE
     * apprenant.
     *
     * De A0 a A2, le generateur explique dans la langue maternelle de celui
     * qui a declenche la generation, et l'exercice entre dans le vivier
     * partage avec `content.explanation_language`. Rien ne le lisait : un
     * francophone pouvait recevoir un exercice explique en espagnol. On garde
     * ce qui n'en dit rien (series preparees, epreuves verifiees, anciens
     * exercices), ce qui est explique dans la langue de cet apprenant, et
     * tout ce qui est au-dela du A2, ou l'on explique dans la langue de
     * l'examen pour tout le monde.
     */
    public function scopeExpliqueDansLaLangueDe(\Illuminate\Database\Eloquent\Builder $query, ?string $langue): \Illuminate\Database\Eloquent\Builder
    {
        $langue = is_string($langue) && trim($langue) !== '' ? trim($langue) : 'Français';
        $colonne = $this->qualifyColumn('content').'->explanation_language';

        return $query->where(fn ($q) => $q
            ->whereNull($colonne)
            ->orWhere($colonne, $langue)
            ->orWhereNotIn($this->qualifyColumn('difficulty'), ['A0', 'A1', 'A2']));
    }

    /** La langue dans laquelle expliquer a cet apprenant, comme le generateur la choisit. */
    public static function langueDExplicationDe(?User $user): string
    {
        $langue = $user?->profile?->native_language;

        return is_string($langue) && trim($langue) !== '' ? trim($langue) : 'Français';
    }

    /** Les questions de cet exercice auxquelles on peut repondre, renumerotees. */
    public function answerableQuestions(): array
    {
        $fallback = $this->exerciseType?->component_key;
        $ecoute = $this->estUneEcoute();

        $jouables = array_values(array_filter(
            $this->questions ?? [],
            function ($question) use ($fallback, $ecoute) {
                if (! is_array($question) || ! self::questionIsAnswerable($question, $fallback)) {
                    return false;
                }

                // Une epreuve d'ecoute sans le moindre son demande de comprendre un
                // enregistrement qui n'existe pas : l'apprenant voyait les questions
                // et n'entendait rien, sans meme un bouton a presser. On l'ecarte
                // plutot que de la servir, ici comme a la composition d'un sujet.
                if ($ecoute && empty($question['audio_url']) && $this->texteParle($question) === '') {
                    return false;
                }

                return true;
            }
        ));

        if (! $ecoute) {
            return $jouables;
        }

        // LE PASSAGE A ENTENDRE, pas la question. Quand le son d'une question ne
        // dit que la question, on lui donne le passage a dire, et on retire sa
        // piste : elle a ete fabriquee a partir de ce texte trop pauvre. Le
        // lecteur retombe alors sur la piste du passage, ou sur la synthese
        // vocale du passage, en attendant que la piste soit refaite.
        //
        // Sauf quand la question n'avait AUCUN texte parle : sa piste, si elle
        // en a une, a ete fabriquee a partir du passage (prepla:fabriquer-medias
        // et prepla:sonoriser-ecoutes lisent texteParle(), qui retombe sur le
        // contenu). La retirer rendait muettes des ecoutes verifiees, et l'essai
        // sans compte, qui n'a pas de synthese vocale, les fermait.
        $passage = is_array($this->content) ? trim((string) ($this->content['passage'] ?? '')) : '';

        return array_map(function (array $question) use ($passage) {
            if ($this->sonDeLaQuestionTropPauvre($question)) {
                $ecrit = is_string($question['audio_text'] ?? null) ? trim($question['audio_text']) : '';
                $question['audio_text'] = $passage;
                if ($ecrit !== '') {
                    unset($question['audio_url']);
                }
            }

            return $question;
        }, $jouables);
    }

    /**
     * Cle posee dans content par prepla:nettoyer-vivier pour RETIRER un exercice
     * du service sans le supprimer : les tentatives des apprenants gardent leur
     * exercice, et la sauvegarde de la commande permet de revenir en arriere.
     */
    public const CLE_RETRAIT = 'retire';

    /** Nom du scope global qui ecarte les exercices retires. */
    public const SCOPE_EN_SERVICE = 'en-service';

    /**
     * Un exercice retire n'est plus TIRE, mais on le retrouve quand on le designe.
     *
     * Le vivier est interroge a une dizaine d'endroits (entrainement, parcours,
     * prochain exercice, essai sans compte, disponibilites, composition des
     * epreuves blanches) : un scope a appeler a la main en oublierait toujours
     * un, et le retrait ne retirerait rien. Le filtre est donc global.
     *
     * Il ne s'applique PAS quand la requete designe l'exercice par son numero
     * (find, adresse /exercise/{id}, seance en cours par whereIn('id'), tentative
     * ->exercise) ni quand elle part d'une tentative (whereHas('exercise')) :
     * l'historique, la revision des erreurs et le calcul du niveau gardent ainsi
     * tout le travail deja fait sur un exercice retire.
     */
    protected static function booted(): void
    {
        static::addGlobalScope(self::SCOPE_EN_SERVICE, function (\Illuminate\Database\Eloquent\Builder $query) {
            if (! self::designeParSonNumero($query)) {
                $query->whereNull($query->getModel()->qualifyColumn('content').'->'.self::CLE_RETRAIT);
            }
        });
    }

    /** La requete vise-t-elle des exercices precis, par leur numero ? */
    private static function designeParSonNumero(\Illuminate\Database\Eloquent\Builder $query): bool
    {
        $modele = $query->getModel();
        $cles = [$modele->getKeyName(), $modele->getQualifiedKeyName()];

        foreach ($query->getQuery()->wheres as $where) {
            $type = $where['type'] ?? null;
            $parNumero = match ($type) {
                'Basic' => in_array($where['column'] ?? null, $cles, true) && ($where['operator'] ?? null) === '=',
                'In', 'InRaw' => in_array($where['column'] ?? null, $cles, true),
                // whereHas depuis une tentative : exercises.id = tentative.exercise_id.
                'Column' => in_array($where['first'] ?? null, $cles, true) || in_array($where['second'] ?? null, $cles, true),
                default => false,
            };
            if ($parNumero) {
                return true;
            }
        }

        return false;
    }

    /**
     * Les exercices encore en service. Le scope global le fait deja ; ce scope
     * le dit explicitement la ou on le lit.
     */
    public function scopeEnService($query)
    {
        return $query->whereNull($this->qualifyColumn('content').'->'.self::CLE_RETRAIT);
    }

    /**
     * Les exercices qu'un eleve peut recevoir : un brouillon du centre reste
     * dans le createur, ni devoir, ni parcours, ni examen blanc.
     */
    public function scopeHorsBrouillon($query)
    {
        $col = $this->qualifyColumn('center_status');

        return $query->where(fn ($q) => $q->whereNull($col)->orWhere($col, '!=', self::STATUT_BROUILLON));
    }

    public function estBrouillon(): bool
    {
        return $this->center_status === self::STATUT_BROUILLON;
    }

    /** Tous les exercices, retires compris : pour prepla:nettoyer-vivier et ses tests. */
    public function scopeAvecLesRetires($query)
    {
        return $query->withoutGlobalScope(self::SCOPE_EN_SERVICE);
    }
}
