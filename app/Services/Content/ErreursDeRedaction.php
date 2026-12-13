<?php

namespace App\Services\Content;

use App\Models\User;
use App\Models\UserError;
use App\Services\AI\CorrectionsDeProduction;
use App\Services\ErrorSpacedRepetitionService;

/**
 * Retient ce qu'une production corrigée — rédaction ou prise de parole — vient
 * d'apprendre sur l'apprenant.
 *
 * Un enseignant qui lit une copie et y voit un vocabulaire pauvre met du
 * vocabulaire au programme de la semaine suivante. L'application, elle,
 * affichait la correction puis l'oubliait : rien n'était enregistré, donc ni
 * le centre de révision ni le parcours n'en savaient quoi que ce soit. On
 * pouvait faire la même faute d'accord dans dix rédactions de suite sans que
 * rien ne change.
 *
 * Chaque correction devient donc une erreur mémorisée, avec sa catégorie ET sa
 * sous-catégorie — « grammaire » ne dit rien à un centre, « verbe en deuxième
 * position » lui dit quoi travailler. Elle rejoint la machinerie qui existe
 * déjà : la révision espacée, les reprises du parcours, et le suivi du centre.
 *
 * C'est à l'écrit et à l'oral longs que les faiblesses profondes se révèlent :
 * un QCM dit qu'une réponse est fausse, une rédaction dit pourquoi.
 */
class ErreursDeRedaction
{
    /**
     * Les catégories que le reste de l'application sait traiter, et pour chacune
     * les sous-catégories admises. Une étiquette inconnue est ramenée à sa
     * famille plutôt que d'introduire un concept que le parcours ne saurait pas
     * reprendre.
     */
    public const TAXONOMIE = [
        'grammar' => ['tense', 'agreement', 'word-order', 'article', 'preposition', 'modal', 'pronoun', 'case', 'verb-form', 'conjugation', 'negation', 'subordination'],
        'vocabulary' => ['lexical', 'register', 'collocation', 'range', 'word-formation', 'false-friend'],
        'spelling' => ['accent', 'capitalisation', 'typo'],
        'punctuation' => [],
        'coherence' => ['connectors', 'structure', 'reference', 'relevance'],
        'writing' => [],
        // Seulement pour l'oral : ce qui se lit dans une transcription.
        'speaking' => ['fluency', 'completeness', 'interaction'],
    ];

    /** Au-delà, ce n'est plus une correction mais une réécriture : on ne noie pas le centre de révision. */
    private const MAXIMUM = 12;

    public function __construct(private ErrorSpacedRepetitionService $sm2) {}

    /**
     * Mémorise les corrections d'une production.
     *
     * @param  array<int, array<string, mixed>>  $corrections  {original, corrected, category[, subcategory], explanation}
     * @param  string  $competence  « writing » ou « speaking »
     * @return list<string>  les catégories retenues, pour la remédiation
     */
    public function memoriser(User $user, array $corrections, ?string $texteSoumis = null, string $competence = 'writing'): array
    {
        $oral = $competence === 'speaking';
        $categories = [];

        // Les corrections viennent de l'IA : un champ rendu en objet faisait
        // tomber l'enregistrement de toute la copie.
        foreach (array_slice(CorrectionsDeProduction::nettoyer($corrections), 0, self::MAXIMUM) as $correction) {
            $faute = $correction['original'];
            $juste = $correction['corrected'];

            // Une correction qui ne change rien n'apprend rien à personne.
            if ($faute === $juste) {
                continue;
            }

            [$categorie, $sousCategorie] = $this->classer(
                $correction['category'] ?? null,
                $correction['subcategory'] ?? null,
                $oral,
            );
            $categories[] = $categorie;

            // La clé identifie la faute, pas la production : refaire la même
            // faute demain réveille l'erreur existante au lieu d'en créer une
            // seconde, et la révision espacée repart de son intervalle.
            $cle = ($oral ? 'oral-' : 'redaction-').$categorie.'-'.substr(md5(mb_strtolower($faute)), 0, 10);

            $erreur = UserError::updateOrCreate(
                ['user_id' => $user->id, 'exercise_id' => null, 'question_id' => $cle],
                [
                    'question_text' => self::enonce($faute, $texteSoumis, $oral),
                    'user_answer' => $faute,
                    'correct_answer' => $juste,
                    'explanation' => $correction['explanation'] ?: null,
                    'skill_type' => $oral ? 'speaking' : 'writing',
                    'exercise_type_slug' => $oral ? 'speaking-evaluation' : 'writing-corrector',
                    'error_category' => $categorie,
                    'subcategory' => $sousCategorie,
                    'mastered' => false,
                ]
            );

            if ($erreur->wasRecentlyCreated) {
                $this->sm2->initializeForNewError($erreur);
            }
        }

        return array_values(array_unique($categories));
    }

    /**
     * La catégorie annoncée par l'IA, ramenée à celles que l'application sait
     * reprendre. L'IA écrit souvent « grammar.word-order » d'un seul tenant :
     * on sépare la famille de la sous-catégorie.
     *
     * @return array{0: string, 1: string|null}
     */
    private function classer(?string $annoncee, ?string $sousAnnoncee, bool $oral): array
    {
        $propre = mb_strtolower(trim((string) $annoncee));
        [$famille, $sous] = array_pad(explode('.', $propre, 2), 2, null);
        $sous = $sous ?? (mb_strtolower(trim((string) $sousAnnoncee)) ?: null);

        $admise = array_key_exists((string) $famille, self::TAXONOMIE) && ($famille !== 'speaking' || $oral);
        if (! $admise) {
            return [$oral ? 'speaking' : 'writing', null];
        }

        $sous = $sous !== null && in_array($sous, self::TAXONOMIE[$famille], true) ? $sous : null;

        return [$famille, $sous];
    }

    /**
     * De quoi reconnaître la faute au moment de la revoir.
     *
     * Sans un bout de phrase autour, le centre de révision afficherait « leur »
     * tout seul, et l'apprenant ne saurait pas de quoi on parle. On garde la
     * PHRASE entière qui contient la faute : un extrait coupé à 40 caractères
     * tombait au milieu des mots, et la révision demande maintenant de corriger
     * la phrase, pas un fragment.
     */
    public static function enonce(string $faute, ?string $texte, bool $oral = false): string
    {
        $ou = $oral ? 'Dans ta réponse orale' : 'Dans ta rédaction';

        if (! $texte) {
            return $ou.' : « '.$faute.' »';
        }

        // La faute est cherchée comme un mot entier : « a » ne doit pas être pris
        // dans « have ».
        $positions = self::positionsDuMot($texte, $faute);
        if ($positions === []) {
            return $ou.' : « '.$faute.' »';
        }
        // Elle revient plusieurs fois : on ne sait pas laquelle l'IA a corrigée.
        // On garde un extrait qui montre au moins deux de ces endroits — la
        // révision n'y devine alors aucune phrase attendue (« Ich wohne im
        // Berlin ») et passe à l'auto-évaluation, mais l'apprenant a le contexte.
        if (count($positions) > 1) {
            return $ou.' : « '.self::extraitAmbigu($texte, $faute, $positions[0], $positions[1]).' »';
        }
        $position = $positions[0];

        $avant = mb_substr($texte, 0, $position);
        $apres = mb_substr($texte, $position + mb_strlen($faute));
        // Debut de phrase : apres le dernier point, ou un saut de ligne.
        $debutPhrase = preg_match('/^(.*[.!?\n])\s*/us', $avant, $d) ? mb_strlen($d[0]) : 0;
        // Fin de phrase : le premier point qui suit, inclus.
        $finPhrase = preg_match('/^[^.!?\n]*[.!?]?/u', $apres, $f) ? mb_strlen($f[0]) : mb_strlen($apres);

        $phrase = trim(mb_substr($avant, $debutPhrase).mb_substr($texte, $position, mb_strlen($faute)).mb_substr($apres, 0, $finPhrase));

        // Une « phrase » sans ponctuation peut faire tout le texte : on revient alors à un extrait.
        if (mb_strlen($phrase) > 240) {
            $debut = max(0, $position - 60);
            $extrait = trim(mb_substr($texte, $debut, mb_strlen($faute) + 120));

            return $ou.' : « '.($debut > 0 ? '…' : '').$extrait.'… »';
        }

        return $ou.' : « '.$phrase.' »';
    }

    /**
     * Le passage qui va de la phrase de la première occurrence de la faute à
     * celle de la deuxième. Trop long, il est resserré autour de chacune, sans
     * jamais en perdre une : l'extrait doit rester ambigu pour la révision.
     */
    private static function extraitAmbigu(string $texte, string $faute, int $premiere, int $deuxieme): string
    {
        $longueur = mb_strlen($faute);
        $avant = mb_substr($texte, 0, $premiere);
        $debut = preg_match('/^(.*[.!?\n])\s*/us', $avant, $d) ? mb_strlen($d[0]) : 0;
        $apres = mb_substr($texte, $deuxieme + $longueur);
        $fin = $deuxieme + $longueur + (preg_match('/^[^.!?\n]*[.!?]?/u', $apres, $f) ? mb_strlen($f[0]) : mb_strlen($apres));

        $passage = trim(mb_substr($texte, $debut, $fin - $debut));
        if (mb_strlen($passage) <= 240) {
            return $passage;
        }

        // Un bout autour de chaque occurrence, relié par « … ».
        $autour = function (int $position) use ($texte, $longueur): array {
            return [max(0, $position - 50), min(mb_strlen($texte), $position + $longueur + 50)];
        };
        [$d1, $f1] = $autour($premiere);
        [$d2, $f2] = $autour($deuxieme);
        if ($d2 <= $f1) {
            return ($d1 > 0 ? '…' : '').trim(mb_substr($texte, $d1, $f2 - $d1)).($f2 < mb_strlen($texte) ? '…' : '');
        }

        return ($d1 > 0 ? '…' : '').trim(mb_substr($texte, $d1, $f1 - $d1)).' … '.trim(mb_substr($texte, $d2, $f2 - $d2)).($f2 < mb_strlen($texte) ? '…' : '');
    }

    /**
     * Les positions (en caractères) où `$faute` apparaît comme un mot ou un
     * groupe de mots entier, sans tenir compte des majuscules. Une faute qui
     * commence ou finit par une ponctuation n'exige pas de limite de mot de ce
     * côté-là.
     *
     * @return list<int>
     */
    public static function positionsDuMot(string $texte, string $faute): array
    {
        $faute = trim($faute);
        if ($faute === '' || $texte === '') {
            return [];
        }
        $avant = preg_match('/^[\p{L}\p{N}]/u', $faute) ? '(?<![\p{L}\p{N}])' : '';
        $apres = preg_match('/[\p{L}\p{N}]$/u', $faute) ? '(?![\p{L}\p{N}])' : '';
        if (! preg_match_all('/'.$avant.preg_quote($faute, '/').$apres.'/iu', $texte, $m, PREG_OFFSET_CAPTURE)) {
            return [];
        }

        return array_map(fn (array $trouve) => mb_strlen(substr($texte, 0, $trouve[1])), $m[0]);
    }
}
