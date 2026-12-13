<?php

namespace App\Services;

use App\Models\UserError;
use App\Services\AI\MistralService;
use App\Services\Content\ErreursDeRedaction;
use App\Support\Traduction;
use Illuminate\Support\Facades\Log;

/**
 * La révision d'une faute d'ÉCRIT (ou d'oral transcrit).
 *
 * Avant, une faute de rédaction se révisait comme une question fermée : on
 * montrait un extrait coupé au milieu des mots, puis on demandait de RETAPER le
 * fragment corrigé, comparé à l'identique. L'apprenant ne savait pas ce qu'on
 * attendait de lui (le fragment ? la phrase ?), toute autre formulation juste
 * était comptée fausse, et il réapprenait une chaîne de caractères au lieu d'une
 * règle.
 *
 * Ici, on fait ce que ferait un professeur sur une copie :
 *  1. on remontre la PHRASE, avec la partie fautive repérée et le nom de la
 *     difficulté en clair (« Accord », « Article »…) ;
 *  2. l'apprenant CORRIGE la phrase, dans un champ déjà rempli avec sa version :
 *     il modifie, il ne retape pas tout ;
 *  3. le serveur juge avec tolérance : la correction attendue (espaces,
 *     apostrophes, ponctuation finale et majuscules ignorés), une phrase restée
 *     telle quelle ou qui garde la faute est fausse ; pour une autre formulation,
 *     l'IA tranche si elle est configurée, sinon l'apprenant s'évalue lui-même,
 *     honnêtement, après avoir vu la correction ;
 *  4. on montre la correction, l'explication, et une règle courte à retenir.
 *
 * La phrase attendue reste côté serveur jusqu'à la réponse.
 */
class RevisionDEcrit
{
    /** Les types d'exercice qui produisent un texte libre, et non une réponse fermée. */
    public const SLUGS_PRODUCTION = [
        'writing-corrector', 'speaking-evaluation',
        'essay', 'essay-editor', 'short-writing', 'letter-writing', 'letter-email-writing',
    ];

    /** La difficulté en clair, pour l'apprenant. */
    public const LIBELLES = [
        'grammar' => 'Grammaire',
        'tense' => 'Temps du verbe',
        'agreement' => 'Accord',
        'word-order' => 'Ordre des mots',
        'article' => 'Article',
        'preposition' => 'Préposition',
        'modal' => 'Verbe modal',
        'pronoun' => 'Pronom',
        'case' => 'Déclinaison',
        'verb-form' => 'Forme du verbe',
        'conjugation' => 'Conjugaison',
        'negation' => 'Négation',
        'subordination' => 'Phrase complexe',
        'vocabulary' => 'Vocabulaire',
        'lexical' => 'Choix du mot',
        'register' => 'Registre',
        'collocation' => 'Mots qui vont ensemble',
        'range' => 'Variété des mots',
        'word-formation' => 'Formation du mot',
        'false-friend' => 'Faux ami',
        'spelling' => 'Orthographe',
        'accent' => 'Accent',
        'capitalisation' => 'Majuscule',
        'typo' => 'Faute de frappe',
        'punctuation' => 'Ponctuation',
        'coherence' => 'Cohérence',
        'connectors' => 'Mots de liaison',
        'structure' => 'Organisation du texte',
        'reference' => 'Reprise (il, ce, celui…)',
        'relevance' => 'Hors sujet',
        'writing' => 'Expression écrite',
        'speaking' => 'Oral',
        'fluency' => 'Fluidité',
        'completeness' => 'Réponse incomplète',
        'interaction' => 'Interaction',
    ];

    /**
     * Une règle courte à retenir, par difficulté. Générale à dessein : la
     * précision vient de l'explication de la faute elle-même.
     */
    private const REGLES = [
        'agreement' => 'Le verbe prend la forme de son sujet (singulier ou pluriel). L’adjectif prend le genre et le nombre du nom.',
        'tense' => 'Choisis le temps selon le moment de l’action (passé, présent, futur) et garde-le dans toute la phrase.',
        'article' => 'L’article suit le nom : vérifie s’il est masculin, féminin ou pluriel.',
        'preposition' => 'Une préposition va souvent avec un verbe ou un lieu précis : apprends-les ensemble.',
        'word-order' => 'Chaque langue a son ordre des mots : vérifie où se placent le sujet, le verbe et les compléments.',
        'conjugation' => 'La terminaison du verbe dépend de la personne (je, tu, il…) et du temps.',
        'verb-form' => 'Vérifie la forme du verbe : infinitif, participe ou verbe conjugué selon ce qui le précède.',
        'modal' => 'Après un verbe modal, le second verbe se met en général à l’infinitif.',
        'pronoun' => 'Le pronom remplace un nom déjà cité : il prend son genre et son nombre.',
        'case' => 'La terminaison du mot dépend de son rôle dans la phrase (sujet, complément…).',
        'negation' => 'Vérifie que la négation est complète et bien placée autour du verbe.',
        'subordination' => 'Dans une phrase complexe, vérifie le mot qui relie les deux parties et la place du verbe.',
        'lexical' => 'Le mot existe mais ne convient pas ici : apprends-le avec un exemple d’usage.',
        'collocation' => 'Certains mots vont ensemble : apprends l’expression entière, pas mot à mot.',
        'register' => 'Adapte tes mots à la personne : formel pour un inconnu, familier pour un ami.',
        'range' => 'Varie tes mots : un synonyme précis vaut mieux qu’un mot répété.',
        'word-formation' => 'Vérifie la fin du mot : elle change selon qu’il s’agit d’un nom, d’un adjectif ou d’un verbe.',
        'false-friend' => 'Ce mot ressemble à un mot d’une autre langue mais n’a pas le même sens.',
        'accent' => 'L’accent fait partie du mot : sans lui, le mot est mal écrit.',
        'capitalisation' => 'Majuscule en début de phrase et pour les noms propres.',
        'typo' => 'Relis-toi lettre par lettre avant d’envoyer.',
        'spelling' => 'Un mot n’a qu’une seule orthographe juste : relis-le lettre par lettre.',
        'punctuation' => 'La ponctuation découpe tes idées : un point à la fin de la phrase, une virgule pour séparer.',
        'connectors' => 'Les mots de liaison (mais, donc, parce que…) montrent le lien entre tes idées.',
        'coherence' => 'Chaque phrase doit suivre logiquement la précédente.',
        'structure' => 'Organise ton texte : une idée par paragraphe, dans un ordre logique.',
        'reference' => 'Le mot qui reprend (il, ce, celui-ci…) doit renvoyer clairement à un nom déjà cité.',
        'grammar' => 'Relis la phrase en entier : chaque mot doit s’accorder avec ceux qui l’entourent.',
        'vocabulary' => 'Choisis le mot le plus précis pour ce que tu veux dire.',
        'speaking' => 'À l’oral aussi, la phrase doit être complète et correcte.',
    ];

    public function __construct(private MistralService $mistral) {}

    /** Une faute venue d'une production libre (rédaction, prise de parole). */
    public static function estProduction(UserError $error): bool
    {
        if (in_array($error->exercise_type_slug, self::SLUGS_PRODUCTION, true)) {
            return true;
        }

        return $error->exercise_id === null
            && preg_match('/^(redaction|oral)-/', (string) $error->question_id) === 1;
    }

    /**
     * Le libellé dans la langue de l'interface de l'apprenant ; en français
     * ($traduit = false) pour ce qui part à l'IA.
     */
    public static function libelle(?string $code, bool $traduit = true): ?string
    {
        if (! $code || ! isset(self::LIBELLES[$code])) {
            return null;
        }

        return $traduit ? Traduction::t(self::LIBELLES[$code]) : self::LIBELLES[$code];
    }

    /** La difficulté la plus précise connue, en clair. */
    public static function libelleDe(UserError $error, bool $traduit = true): ?string
    {
        return self::libelle($error->subcategory, $traduit) ?? self::libelle($error->error_category, $traduit);
    }

    public static function regleDe(UserError $error): ?string
    {
        foreach ([$error->subcategory, $error->error_category] as $code) {
            if ($code && isset(self::REGLES[$code])) {
                return Traduction::t(self::REGLES[$code]);
            }
        }

        return null;
    }

    /**
     * La phrase où se trouve la faute, extraite de l'énoncé mémorisé
     * (« Dans ta rédaction : « …phrase… » »). Les anciennes erreurs n'ont
     * qu'un extrait coupé : on retire les points de suspension et les mots
     * tronqués aux bords, sans jamais perdre la faute.
     */
    public static function phrase(UserError $error): string
    {
        $faute = trim((string) $error->user_answer);
        $texte = (string) $error->question_text;

        if (preg_match('/«\s*(.+)\s*»\s*$/us', $texte, $m)) {
            $texte = $m[1];
        } elseif (preg_match('/^Dans ta (rédaction|réponse orale)\s*:\s*/u', $texte)) {
            $texte = preg_replace('/^Dans ta (rédaction|réponse orale)\s*:\s*/u', '', $texte);
        }

        $texte = trim($texte);
        $coupeDebut = str_starts_with($texte, '…') || str_starts_with($texte, '...');
        $coupeFin = str_ends_with($texte, '…') || str_ends_with($texte, '...');
        $texte = trim(preg_replace('/^(…|\.\.\.)|(…|\.\.\.)$/u', '', $texte));

        // La faute est un mot entier : « a » n'est pas le « a » de « have ».
        $positions = ErreursDeRedaction::positionsDuMot($texte, $faute);
        if ($positions === []) {
            return $faute !== '' ? $faute : $texte;
        }
        // Une ancienne erreur ou la faute revient plusieurs fois dans l'extrait :
        // on ne sait pas laquelle est la bonne, on montre l'extrait sans le couper.
        if (count($positions) > 1) {
            return ($coupeDebut ? '…' : '').$texte.($coupeFin ? '…' : '');
        }

        // Un extrait ancien commence et finit souvent au milieu d'un mot ou d'une
        // autre phrase : on garde la phrase qui contient la faute.
        $position = $positions[0];
        $avant = mb_substr($texte, 0, $position);
        $apres = mb_substr($texte, $position + mb_strlen($faute));

        // Sans debut de phrase visible, on garde les points de suspension :
        // mieux vaut un extrait honnete qu'un mot coupe pris pour un vrai mot.
        if (preg_match('/^.*[.!?]\s+/us', $avant, $d)) {
            $avant = mb_substr($avant, mb_strlen($d[0]));
        } elseif ($coupeDebut) {
            $avant = '…'.$avant;
        }

        if (preg_match('/^[^.!?]*[.!?]/u', $apres, $f)) {
            $apres = $f[0];
        } elseif ($coupeFin) {
            $apres .= '…';
        }

        return trim($avant.mb_substr($texte, $position, mb_strlen($faute)).$apres);
    }

    /**
     * La phrase corrigée attendue : la faute remplacée par sa correction.
     * Vide si l'erreur n'a pas de correction connue, ou si la faute revient
     * plusieurs fois dans la phrase (on ne sait pas laquelle corriger).
     */
    public static function phraseAttendue(UserError $error, string $phrase): string
    {
        $faute = trim((string) $error->user_answer);
        $juste = trim((string) $error->correct_answer);
        if ($juste === '') {
            return '';
        }
        $positions = ErreursDeRedaction::positionsDuMot($phrase, $faute);
        if ($positions === []) {
            return $juste;
        }
        // La faute revient plusieurs fois : remplacer la première au hasard
        // enseignerait une correction fausse. Pas de phrase attendue sûre :
        // l'apprenant corrige, voit la correction, et s'évalue.
        if (count($positions) > 1) {
            return '';
        }
        $position = $positions[0];

        return mb_substr($phrase, 0, $position).$juste.mb_substr($phrase, $position + mb_strlen($faute));
    }

    /**
     * Ce qui est posé à l'apprenant, SANS la correction. Le reste (la phrase
     * attendue) part en session, pour la correction.
     *
     * Une phrase a souvent plusieurs fautes : l'apprenant qui corrige aussi
     * les autres ne doit pas etre compte faux. On accepte donc aussi la phrase
     * attendue ou ses AUTRES fautes connues (memorisees pour lui) sont corrigees.
     *
     * @return array{phrase: string, fragment: string, attendue: string, variantes: list<string>, complete: string}
     */
    public function poser(UserError $error): array
    {
        $phrase = self::phrase($error);
        $attendue = self::phraseAttendue($error, $phrase);

        $variantes = [];
        if ($attendue !== '') {
            $autres = UserError::where('user_id', $error->user_id)
                ->where('id', '!=', $error->id)
                ->production()
                ->whereNotNull('correct_answer')->where('correct_answer', '!=', '')
                ->latest()->limit(50)->get()
                ->filter(fn (UserError $autre) => trim((string) $autre->user_answer) !== ''
                    && count(ErreursDeRedaction::positionsDuMot($attendue, (string) $autre->user_answer)) === 1)
                ->take(5);

            $toutes = $attendue;
            foreach ($autres as $autre) {
                $variantes[] = self::phraseAttendue($autre, $attendue);
                $toutes = self::phraseAttendue($autre, $toutes);
            }
            if ($autres->count() > 1) {
                $variantes[] = $toutes;
            }
        }
        // La correction montree corrige TOUTES les fautes connues de la phrase :
        // en laisser une dans « la correction » l'aurait fait passer pour juste.
        $complete = $attendue !== '' ? ($toutes ?? $attendue) : '';

        return [
            'phrase' => $phrase,
            'fragment' => trim((string) $error->user_answer),
            'attendue' => $attendue,
            'variantes' => array_values(array_unique($variantes)),
            'complete' => $complete,
        ];
    }

    /**
     * Juge la phrase corrigée par l'apprenant.
     *
     * @param  array{phrase: string, fragment: string, attendue: string, variantes?: list<string>}  $pose
     * @return array{verdict: 'juste'|'faux'|'a_juger', source: string, pourquoi: ?string}
     */
    public function juger(UserError $error, array $pose, string $reponse): array
    {
        $donne = self::comparable($reponse);
        $attendue = self::comparable($pose['attendue']);
        $fautive = self::comparable($pose['phrase']);
        $fragment = self::comparable($pose['fragment']);

        if ($donne === '') {
            return ['verdict' => 'faux', 'source' => 'vide', 'pourquoi' => null];
        }
        // Pas de correction connue : seul l'apprenant peut dire s'il savait.
        if ($attendue === '') {
            return ['verdict' => 'a_juger', 'source' => 'sans-correction', 'pourquoi' => null];
        }
        if ($donne === $attendue) {
            return ['verdict' => 'juste', 'source' => 'attendue', 'pourquoi' => null];
        }
        foreach ($pose['variantes'] ?? [] as $variante) {
            if ($donne === self::comparable((string) $variante)) {
                return ['verdict' => 'juste', 'source' => 'attendue', 'pourquoi' => Traduction::t('Tu as même corrigé les autres fautes de la phrase.')];
            }
        }
        if ($donne === $fautive) {
            return ['verdict' => 'faux', 'source' => 'inchangee', 'pourquoi' => Traduction::t('Tu n’as rien changé à la phrase.')];
        }
        // La partie fautive est toujours là, telle quelle : la faute n'est pas corrigée.
        if ($fragment !== '' && self::contientMot($donne, $fragment) && ! self::contientMot($attendue, $fragment)) {
            return ['verdict' => 'faux', 'source' => 'faute-restante', 'pourquoi' => Traduction::t('La partie soulignée n’a pas été corrigée.')];
        }

        // Une autre formulation : peut-être juste. L'IA tranche si elle est là.
        $avis = $this->avisIa($error, $pose, $reponse);
        if ($avis !== null) {
            return ['verdict' => $avis['correcte'] ? 'juste' : 'faux', 'source' => 'ia', 'pourquoi' => $avis['pourquoi']];
        }

        return ['verdict' => 'a_juger', 'source' => 'sans-ia', 'pourquoi' => null];
    }

    /**
     * Forme de comparaison tolérante : majuscules, apostrophes et guillemets
     * typographiques, espaces (insécables compris) et ponctuation finale ignorés.
     */
    public static function comparable(string $texte): string
    {
        if (class_exists(\Normalizer::class)) {
            $texte = \Normalizer::normalize($texte, \Normalizer::FORM_C) ?: $texte;
        }
        $texte = str_replace(['’', '‘', '`', '´', 'ʼ'], "'", $texte);
        $texte = str_replace(['«', '»', '“', '”', '„'], '"', $texte);
        $texte = preg_replace('/[\x{00A0}\x{202F}\x{2009}\s]+/u', ' ', $texte) ?? $texte;
        $texte = mb_strtolower(trim($texte));
        // Espaces avant la ponctuation (typographie française ou non) et autour de l'apostrophe.
        $texte = preg_replace('/\s+([,.;:!?)])/u', '$1', $texte) ?? $texte;
        $texte = preg_replace("/\s*'\s*/u", "'", $texte) ?? $texte;
        $texte = preg_replace('/\(\s+/u', '(', $texte) ?? $texte;
        $texte = trim($texte, " \"");
        // Ponctuation finale et points de suspension : sans importance pour la faute.
        $texte = preg_replace('/[\s.!?;:,…]+$/u', '', $texte) ?? $texte;
        $texte = preg_replace('/^[\s…]+|^\.\.\./u', '', $texte) ?? $texte;

        return trim($texte);
    }

    private static function contientMot(string $texte, string $fragment): bool
    {
        return preg_match('/(?<![\p{L}\p{N}])'.preg_quote($fragment, '/').'(?![\p{L}\p{N}])/u', $texte) === 1;
    }

    /**
     * Un avis court de l'IA : la phrase est-elle correcte, et pourquoi.
     * Null si l'IA n'est pas configurée ou ne répond pas proprement : la page
     * passe alors à l'auto-évaluation, jamais à un faux « faux ».
     *
     * @return array{correcte: bool, pourquoi: ?string}|null
     */
    private function avisIa(UserError $error, array $pose, string $reponse): ?array
    {
        if (trim((string) config('services.mistral.api_key')) === '') {
            return null;
        }

        $consigne = <<<'TXT'
Tu es professeur de langue. Un apprenant revoit une faute faite dans un texte. On lui a montré sa phrase, avec la partie fautive, et il a écrit sa version corrigée.
Dis si sa version est CORRECTE : la faute est corrigée, la phrase est grammaticalement juste, et le sens est conservé. Une autre formulation que la correction proposée est acceptée si elle est juste. N'exige pas une ponctuation ou des majuscules parfaites.
Réponds en JSON uniquement : {"correcte": true ou false, "pourquoi": "une phrase courte en français simple, en tutoyant l'apprenant (25 mots maximum)"}.
TXT;

        $donnees = json_encode([
            'phrase_de_l_apprenant' => $pose['phrase'],
            'partie_fautive' => $pose['fragment'],
            'correction_proposee' => $pose['attendue'],
            'difficulte' => self::libelleDe($error, false),
            'explication' => $error->explanation,
            'version_corrigee_par_l_apprenant' => mb_substr($reponse, 0, 1000),
        ], JSON_UNESCAPED_UNICODE);

        try {
            $brut = $this->mistral->chat([
                ['role' => 'system', 'content' => $consigne],
                ['role' => 'user', 'content' => $donnees],
            ]);
        } catch (\Throwable $e) {
            Log::warning('Révision d’écrit : avis IA impossible', ['error_id' => $error->id, 'message' => $e->getMessage()]);

            return null;
        }

        $avis = is_string($brut) ? json_decode($brut, true) : null;
        if (! is_array($avis) || ! is_bool($avis['correcte'] ?? null)) {
            return null;
        }
        $pourquoi = is_string($avis['pourquoi'] ?? null) ? trim(mb_substr($avis['pourquoi'], 0, 300)) : '';

        return ['correcte' => $avis['correcte'], 'pourquoi' => $pourquoi !== '' ? $pourquoi : null];
    }
}
