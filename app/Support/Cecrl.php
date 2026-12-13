<?php

namespace App\Support;

/**
 * Lecture de config/cecrl.php : la seule definition des niveaux A1..C2.
 *
 * Les ecrans et l'IA y puisent les memes descripteurs, pour qu'un « B1 »
 * veuille dire la meme chose dans l'onboarding, les resultats, les exercices
 * generes et la correction des productions.
 */
class Cecrl
{
    public const NIVEAUX = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

    /** @return array<string, mixed>|null */
    public static function niveau(?string $code): ?array
    {
        // Hors application demarree (tests unitaires purs), pas de config :
        // aucune consigne plutot qu'une erreur.
        if (! app()->bound('config')) {
            return null;
        }
        $code = strtoupper(trim((string) $code));
        if ($code === 'A0' || $code === 'PRE-A1') {
            return config('cecrl.A0') + ['code' => 'A0', 'groupe' => 'A'];
        }
        $niveau = config("cecrl.niveaux.{$code}");

        return $niveau ? $niveau + ['code' => $code] : null;
    }

    /** La colonne de la fiche qui decrit une competence de l'application. */
    public static function colonne(?string $competence): ?string
    {
        return match ($competence) {
            'reading', 'listening', 'grammar', 'vocabulary' => 'comprendre',
            'speaking' => 'parler',
            'writing' => 'ecrire',
            default => null,
        };
    }

    /** Ce qu'un apprenant de ce niveau sait faire dans cette competence, ou le profil global. */
    public static function pourCompetence(?string $code, ?string $competence): ?string
    {
        $niveau = self::niveau($code);
        if (! $niveau) {
            return null;
        }
        $colonne = self::colonne($competence);

        return ($colonne && isset($niveau[$colonne])) ? $niveau[$colonne] : $niveau['profil'];
    }

    /**
     * Consigne pour l'IA : le descripteur du niveau, pour calibrer un exercice
     * genere ou la correction d'une production. Vide si le niveau est inconnu.
     */
    public static function consigneIa(?string $code, ?string $competence = null): string
    {
        $niveau = self::niveau($code);
        if (! $niveau) {
            return '';
        }
        $code = $niveau['code'];
        $texte = "\nCEFR {$code} reference (Council of Europe descriptor, in French): « {$niveau['profil']} »";
        $colonne = self::colonne($competence);
        if ($colonne && isset($niveau[$colonne])) {
            $texte .= " For this skill, a {$code} learner: « {$niveau[$colonne]} »";
        }

        return $texte.' Match the task, text length and expected answers to this descriptor — neither easier nor harder.';
    }

    /**
     * La fiche complete, pour les ecrans, dans la langue de l'interface de
     * l'apprenant (Traduction ; un visiteur la lit en francais). Les consignes
     * a l'IA (consigneIa) restent en francais.
     */
    public static function fiche(): array
    {
        return Traduction::recursif(self::ficheEnFrancais(), ['code', 'groupe', 'couleur', 'lien_officiel']);
    }

    /** La fiche telle que config/cecrl.php l'ecrit. */
    public static function ficheEnFrancais(): array
    {
        return [
            'source' => config('cecrl.source'),
            'lien_officiel' => config('cecrl.lien_officiel'),
            'groupes' => config('cecrl.groupes'),
            'niveaux' => collect(config('cecrl.niveaux'))->map(fn ($n, $code) => $n + ['code' => $code])->values()->all(),
            'A0' => config('cecrl.A0'),
            'reperes' => config('cecrl.reperes'),
        ];
    }
}
