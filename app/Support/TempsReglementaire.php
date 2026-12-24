<?php

namespace App\Support;

use App\Models\Exercise;

/**
 * Le chrono d'un exercice, tire du temps officiel de l'epreuve.
 *
 * Les retours des centres : certains exercices n'avaient aucun chrono (on pouvait
 * passer la journee sur une question), d'autres un chrono fixe si court que le
 * temps etait ecoule avant d'avoir fini de LIRE le texte. On part donc du temps
 * reglementaire de la partie d'examen (exam_sections.time_limit, en minutes, pour
 * question_count questions) et on garantit toujours le temps de lire le texte.
 */
class TempsReglementaire
{
    /** Vitesse de lecture d'un apprenant dans une langue etrangere (mots par minute). */
    public const MOTS_PAR_MINUTE = 90;

    /** Debit d'un enregistrement d'examen, pauses comprises (mots par minute). */
    public const MOTS_PARLES_PAR_MINUTE = 130;

    /** Sans temps officiel connu, selon le format (secondes par question). */
    private const PAR_DEFAUT = [
        'ecriture' => 600,
        'oral' => 300,
        'long' => 180,
        'autre' => 75,
    ];

    private const ECRITURE = ['essay-editor', 'short-writing', 'graph-description', 'academic-discussion', 'synthesis', 'integrated-task', 'guided-writing'];

    private const ORAL = ['speaking-recorder', 'role-play', 'listen-repeat'];

    private const LONGS = ['gapped-text', 'insert-text', 'table-completion', 'flow-chart-completion', 'summary-completion', 'form-completion', 'diagram-labeling', 'multiple-matching', 'complete-the-words'];

    /**
     * @return array{lecture: int, par_question: int, total: int, officiel: bool}
     *   lecture : secondes pour lire le texte, ajoutees a la premiere question ;
     *   par_question : secondes pour chaque question ;
     *   total : le temps de tout l'exercice ;
     *   officiel : vrai quand le temps vient de l'epreuve reelle.
     */
    public static function pour(Exercise $exercise): array
    {
        $questions = is_array($exercise->questions) ? count($exercise->questions) : 0;
        $questions = max(1, $questions);
        $composant = (string) ($exercise->exerciseType?->component_key ?? '');

        $section = $exercise->exerciseType?->section;
        $minutes = (int) ($section?->time_limit ?? 0);
        $nombre = (int) ($section?->question_count ?? 0);
        $officiel = $minutes > 0 && $nombre > 0;

        $parQuestion = $officiel
            ? (int) round($minutes * 60 / $nombre)
            : self::PAR_DEFAUT[self::famille($composant)];

        // Un temps officiel par question tres serre (ex. 60 questions en 60 min)
        // reste raisonnable pour un exercice isole.
        $parQuestion = max(45, min($parQuestion, 1800));

        // Un tableau ou un formulaire est UNE question a plusieurs reponses : le
        // temps officiel d'une seule reponse n'y suffit pas.
        if (in_array($composant, self::LONGS, true)) {
            $parQuestion = max($parQuestion, self::PAR_DEFAUT['long']);
        }

        $lecture = max(self::tempsDeLecture($exercise), self::tempsDEcoute($exercise));

        return [
            'lecture' => $lecture,
            'par_question' => $parQuestion,
            'total' => $lecture + $parQuestion * $questions,
            'officiel' => $officiel,
        ];
    }

    /** Secondes pour lire le passage (et la transcription n'est pas comptee : elle s'ecoute). */
    public static function tempsDeLecture(Exercise $exercise): int
    {
        $contenu = is_array($exercise->content) ? $exercise->content : [];
        $passage = $contenu['passage'] ?? '';
        if (is_array($passage)) {
            $passage = implode(' ', array_filter($passage, 'is_string'));
        }
        // nombreDeMots compte aussi l'espagnol, l'italien et le chinois (sans espace).
        $mots = \App\Models\Exercise::nombreDeMots(strip_tags((string) $passage));
        if ($mots === 0) {
            return 0;
        }

        return (int) (ceil($mots / self::MOTS_PAR_MINUTE * 60 / 15) * 15);
    }

    /** Secondes pour entendre deux fois chaque enregistrement different. */
    public static function tempsDEcoute(Exercise $exercise): int
    {
        $textes = [];
        $sources = is_array($exercise->questions) ? array_values($exercise->questions) : [];
        $sources[] = is_array($exercise->content) ? $exercise->content : [];
        foreach ($sources as $source) {
            $texte = is_array($source) ? ($source['audio_text'] ?? $source['audio_script'] ?? null) : null;
            if (is_string($texte) && trim($texte) !== '') {
                $textes[trim($texte)] = Exercise::nombreDeMots($texte);
            }
        }

        return (int) (ceil(array_sum($textes) / self::MOTS_PARLES_PAR_MINUTE * 60 * 2 / 15) * 15);
    }

    private static function famille(string $composant): string
    {
        return match (true) {
            in_array($composant, self::ECRITURE, true) => 'ecriture',
            in_array($composant, self::ORAL, true) => 'oral',
            in_array($composant, self::LONGS, true) => 'long',
            default => 'autre',
        };
    }
}
