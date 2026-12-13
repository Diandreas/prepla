<?php

namespace App\Support;

/**
 * Les phrases que le serveur envoie a l'apprenant, dans la langue de son
 * interface (LanguesInterface : sa langue maternelle ou celle qu'il apprend).
 *
 * Comme a l'ecran (resources/js/lib/i18n/traduire.ts), la CLE est la phrase
 * francaise elle-meme : `Traduction::t('Code appliqué.')`, et les variables
 * s'ecrivent entre accolades : `Traduction::t('{n} mots ajoutés.', ['n' => 3])`.
 * Les dictionnaires sont dans `lang/apprenant/<langue>/*.json`. Une phrase
 * absente s'affiche dans la langue maternelle (anglais ou francais).
 *
 * Hors requete d'un apprenant (commandes, taches planifiees, visiteurs), tout
 * reste en francais. On n'utilise pas __() de Laravel : sa langue de secours
 * (l'anglais) traduirait aussi le francais, et elle sert aux messages de validation.
 */
class Traduction
{
    private static string $langue = 'fr';

    private static string $secours = 'fr';

    /** @var array<string, array<string, string>> */
    private static array $dictionnaires = [];

    /** La langue affichee et la langue de secours (la maternelle) de la requete en cours. */
    public static function utiliser(string $langue, string $maternelle = 'fr'): void
    {
        self::$langue = in_array($langue, LanguesInterface::TOUTES, true) ? $langue : 'fr';
        self::$secours = $maternelle === 'en' ? 'en' : 'fr';
    }

    public static function langue(): string
    {
        return self::$langue;
    }

    /** La phrase dans la langue de l'interface. */
    public static function t(string $fr, array $vars = []): string
    {
        return self::dans(self::$langue, $fr, $vars);
    }

    /**
     * Traduit chaque texte d'un tableau (ex. la fiche CECRL), sauf les cles
     * techniques donnees.
     *
     * @param  list<string>  $saufLesCles
     */
    public static function recursif(array $donnees, array $saufLesCles = []): array
    {
        foreach ($donnees as $cle => $valeur) {
            if (is_string($cle) && in_array($cle, $saufLesCles, true)) {
                continue;
            }
            if (is_array($valeur)) {
                $donnees[$cle] = self::recursif($valeur, $saufLesCles);
            } elseif (is_string($valeur) && trim($valeur) !== '') {
                $donnees[$cle] = self::t($valeur);
            }
        }

        return $donnees;
    }

    /**
     * Les commentaires d'une correction, au moment de les montrer : les phrases
     * fixes (« Aucune réponse fournie. ») se traduisent, celles de l'IA restent
     * telles quelles. Ce qui est enregistre en base ne change pas.
     *
     * @param  array<int, mixed>  $retours
     * @return array<int, mixed>
     */
    public static function retours(array $retours): array
    {
        return array_map(function ($item) {
            if (! is_array($item)) {
                return $item;
            }
            foreach (['explanation', 'feedback'] as $champ) {
                if (isset($item[$champ]) && is_string($item[$champ]) && $item[$champ] !== '') {
                    $item[$champ] = self::t($item[$champ]);
                }
            }

            return $item;
        }, $retours);
    }

    /** La phrase dans une langue donnee (ex. un message prepare pour un autre apprenant). */
    public static function dans(string $langue, string $fr, array $vars = []): string
    {
        $texte = self::chercher($langue, $fr);

        return $vars === [] ? $texte : preg_replace_callback(
            '/\{(\w+)\}/',
            fn ($m) => array_key_exists($m[1], $vars) && $vars[$m[1]] !== null ? (string) $vars[$m[1]] : $m[0],
            $texte,
        );
    }

    private static function chercher(string $langue, string $fr): string
    {
        if ($langue === 'fr') {
            return $fr;
        }
        $trouvee = self::dictionnaire($langue)[$fr] ?? null;
        if ($trouvee !== null && $trouvee !== '') {
            return $trouvee;
        }

        return self::$secours === 'en' ? (self::dictionnaire('en')[$fr] ?? $fr) : $fr;
    }

    /** @return array<string, string> */
    public static function dictionnaire(string $langue): array
    {
        if (! isset(self::$dictionnaires[$langue])) {
            $tout = [];
            foreach (glob(lang_path("apprenant/{$langue}/*.json")) ?: [] as $fichier) {
                $tout = array_merge($tout, json_decode((string) file_get_contents($fichier), true) ?: []);
            }
            self::$dictionnaires[$langue] = $tout;
        }

        return self::$dictionnaires[$langue];
    }
}
