<?php

namespace App\Support;

use Illuminate\Support\Facades\Route;

/**
 * Ce qu'une page publique annonce aux moteurs et aux reseaux.
 *
 * Le gabarit Inertia a besoin du titre AVANT d'inclure les balises, et ne peut
 * pas le relire depuis un partiel : la resolution vit donc ici, une fois, et le
 * gabarit comme le partiel s'en servent.
 */
final class Referencement
{
    /**
     * @return array{titre: string, description: string, image: string, indexable: bool}
     */
    public static function pour(?string $route = null): array
    {
        $route ??= Route::currentRouteName();

        // On lit la table entiere puis la cle telle quelle. `config("seo.pages.$route")`
        // prenait le point d'un nom de route pour un niveau d'imbrication :
        // « essai.index » devenait pages → essai → index, introuvable, et la page
        // retombait sans bruit sur le titre par defaut.
        $pages = config('seo.pages', []);
        $page = $route !== null && is_array($pages) ? ($pages[$route] ?? []) : [];
        $valeurs = array_merge(config('seo.defaut', []), is_array($page) ? $page : []);

        $description = (string) ($valeurs['description'] ?? '');
        // La description generale enumere les six langues et quinze examens de
        // PrePla : une marque blanche limitee a ses examens annonce son slogan.
        if (\App\Support\MarqueInstance::examens() !== [] && ($route === 'home' || ! isset($page['description']))) {
            $description = config('marque.slogan').' : test de niveau, plan de révision et exercices corrigés.';
        }

        return [
            'titre' => (string) ($valeurs['titre'] ?? \App\Support\MarqueInstance::texte('PrePla')),
            'description' => \App\Support\MarqueInstance::texte($description),
            'image' => \App\Support\MarqueInstance::imageDePartage(isset($valeurs['image']) ? (string) $valeurs['image'] : null),
            'indexable' => (bool) ($valeurs['indexable'] ?? true),
        ];
    }
}
