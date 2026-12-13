<?php

namespace App\Support;

use App\Models\User;
use App\Models\UserProfile;

/**
 * Les deux langues d'interface d'un apprenant : sa langue maternelle et la
 * langue qu'il apprend. Pas d'autre : quelqu'un qui apprend l'allemand ne met
 * pas son interface en chinois.
 *
 * Langues maternelles proposees : francais ou anglais (le Cameroun, puis les
 * pays francophones). Sans langue apprise (personnel d'un centre, apprenant
 * sans examen), on propose le francais, l'anglais et la langue du site.
 */
class LanguesInterface
{
    /** Les langues dans lesquelles l'interface existe. */
    public const TOUTES = ['fr', 'en', 'de', 'es', 'it', 'zh'];

    /** Les langues maternelles proposees a l'inscription. */
    public const MATERNELLES = ['Français' => 'fr', 'English' => 'en'];

    /** Le slug d'une langue (table languages) vers son code d'interface. */
    private const PAR_SLUG = [
        'french' => 'fr', 'english' => 'en', 'german' => 'de',
        'spanish' => 'es', 'italian' => 'it', 'chinese' => 'zh',
    ];

    /** La langue maternelle declaree, en code ; francais par defaut. */
    public static function maternelle(?UserProfile $profil): string
    {
        $declaree = mb_strtolower(trim((string) $profil?->native_language));

        return match (true) {
            $declaree === '' => 'fr',
            str_contains($declaree, 'english') || str_contains($declaree, 'anglais') => 'en',
            // Comptes anterieurs au choix limite a deux langues : leur interface reste lisible.
            str_contains($declaree, 'allemand') || str_contains($declaree, 'deutsch') => 'de',
            default => 'fr',
        };
    }

    /** La langue de l'examen vise, en code ; null sans examen. */
    public static function apprise(?UserProfile $profil): ?string
    {
        $slug = $profil?->targetExam?->language?->slug;

        return $slug ? (self::PAR_SLUG[$slug] ?? null) : null;
    }

    /**
     * Les langues que le selecteur propose, langue maternelle d'abord.
     *
     * @return list<string>
     */
    public static function proposees(?UserProfile $profil): array
    {
        $maternelle = self::maternelle($profil);
        $apprise = self::apprise($profil);

        if ($apprise === null) {
            // Personnel d'un centre, apprenant sans examen : francais, anglais, et la
            // langue par defaut du site (l'allemand sur une ecole d'allemand).
            $site = config('marque.langue_defaut');
            $site = in_array($site, self::TOUTES, true) ? [$site] : [];

            return array_values(array_unique([$maternelle, 'fr', 'en', ...$site]));
        }

        $deux = array_values(array_unique([$maternelle, $apprise]));

        // Qui apprend sa propre langue (souvent une langue maternelle non
        // renseignee, donc le francais par defaut) garde le francais et l'anglais.
        return count($deux) > 1 ? $deux : array_values(array_unique([...$deux, 'fr', 'en']));
    }

    /** La langue affichee : le choix enregistre s'il est encore propose, sinon la maternelle. */
    public static function active(?UserProfile $profil): string
    {
        $choisie = $profil?->interface_language;

        return in_array($choisie, self::proposees($profil), true) ? $choisie : self::maternelle($profil);
    }

    /**
     * Ce que l'interface recoit : null pour un visiteur (il garde le choix FR/EN du site).
     *
     * @return array{maternelle: string, apprise: ?string, proposees: list<string>, active: string}|null
     */
    public static function pourFront(?User $user): ?array
    {
        if ($user === null) {
            return null;
        }
        $profil = $user->profile;

        return [
            'maternelle' => self::maternelle($profil),
            'apprise' => self::apprise($profil),
            'proposees' => self::proposees($profil),
            'active' => self::active($profil),
        ];
    }
}
