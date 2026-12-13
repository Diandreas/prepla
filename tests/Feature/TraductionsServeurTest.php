<?php

use App\Models\Exam;
use App\Models\Language;
use App\Models\User;
use App\Models\UserProfile;
use App\Support\Cecrl;
use App\Support\Traduction;

/**
 * Ce que le serveur ecrit a l'apprenant (messages, raisons, fiche CECRL) suit
 * la langue de son interface, comme l'ecran : sa langue maternelle ou celle
 * qu'il apprend. Chaque phrase a sa traduction dans les cinq langues.
 */
function phrasesDuServeur(): array
{
    $phrases = [];
    $fichiers = array_filter(array_map('trim', file(base_path('scripts/i18n/serveur-apprenant.txt'))));
    foreach ($fichiers as $fichier) {
        $source = file_get_contents(base_path($fichier));
        preg_match_all('/Traduction::(?:t|dans)\(\s*(?:\$\w+\s*,\s*|\'[a-z]{2}\'\s*,\s*)?\'((?:\\\\.|[^\'\\\\])*)\'/u', $source, $m);
        foreach ($m[1] as $brut) {
            $phrases[str_replace(["\\'", '\\\\'], ["'", '\\'], $brut)] = true;
        }
    }
    $fiche = Cecrl::ficheEnFrancais();
    array_walk_recursive($fiche, function ($v, $k) use (&$phrases) {
        if (is_string($v) && trim($v) !== '' && ! in_array($k, ['code', 'groupe', 'couleur', 'lien_officiel'], true)) {
            $phrases[$v] = true;
        }
    });
    foreach (array_keys(Traduction::dictionnaire('en')) as $cle) {
        $phrases[$cle] = true;
    }

    return array_keys($phrases);
}

function variablesDe(string $texte): string
{
    preg_match_all('/\{(\w+)\}/', $texte, $m);
    $v = array_diff($m[1], ['marque']);
    sort($v);

    return implode(',', $v);
}

test('le serveur a des phrases pour l apprenant', function () {
    expect(count(phrasesDuServeur()))->toBeGreaterThan(100);
});

foreach (['en', 'de', 'es', 'it', 'zh'] as $langue) {
    test("chaque phrase du serveur est traduite en {$langue}, avec les memes variables", function () use ($langue) {
        $dico = Traduction::dictionnaire($langue);
        $manquantes = [];
        $fausses = [];
        foreach (phrasesDuServeur() as $phrase) {
            $traduction = $dico[$phrase] ?? '';
            if (trim($traduction) === '') {
                $manquantes[] = $phrase;
            } elseif (variablesDe($traduction) !== variablesDe($phrase)) {
                $fausses[] = $phrase;
            }
        }
        expect(array_slice($manquantes, 0, 15))->toBe([], count($manquantes)." phrases sans traduction en {$langue}")
            ->and(array_slice($fausses, 0, 15))->toBe([]);
    });
}

test('une phrase suit la langue de l interface et retombe sur la langue maternelle', function () {
    Traduction::utiliser('de', 'en');
    expect(Traduction::t('Utilisateur élémentaire'))->not->toBe('Utilisateur élémentaire')
        ->and(Traduction::t('Phrase inconnue {n}', ['n' => 2]))->toBe('Phrase inconnue 2');
    Traduction::utiliser('fr');
    expect(Traduction::t('Utilisateur élémentaire'))->toBe('Utilisateur élémentaire');
});

test('la fiche CECRL arrive dans la langue de l interface de l apprenant', function () {
    $this->withoutVite();
    $langue = Language::firstOrCreate(['slug' => 'chinese'], ['name' => 'Chinois', 'native_name' => '中文', 'flag' => 'cn']);
    $exam = Exam::firstOrCreate(['slug' => 'hsk-test'], ['language_id' => $langue->id, 'name' => 'HSK']);
    $user = User::factory()->create();
    UserProfile::create(['user_id' => $user->id, 'target_exam_id' => $exam->id, 'native_language' => 'Français', 'interface_language' => 'zh']);

    $this->actingAs($user)->get(route('onboarding.result'));
    // Le reglage ne survit pas a la requete : la suivante repart du francais.
    expect(Traduction::langue())->toBe('fr');

    Traduction::utiliser('zh', 'fr');
    expect(Cecrl::fiche()['groupes']['A']['nom'])->toBe(Traduction::dictionnaire('zh')['Utilisateur élémentaire'] ?? null)
        ->and(Cecrl::fiche()['groupes']['A']['couleur'])->toBe('#2d7a47');
    Traduction::utiliser('fr');
});

test('un message du serveur arrive dans la langue de l interface de l apprenant', function () {
    $langue = Language::firstOrCreate(['slug' => 'chinese'], ['name' => 'Chinois', 'native_name' => '中文', 'flag' => 'cn']);
    $exam = Exam::firstOrCreate(['slug' => 'hsk-message'], ['language_id' => $langue->id, 'name' => 'HSK']);
    $user = User::factory()->create();
    UserProfile::create(['user_id' => $user->id, 'target_exam_id' => $exam->id, 'native_language' => 'Français', 'interface_language' => 'zh', 'onboarding_completed_at' => now()]);

    $this->actingAs($user)->from(route('center.join'))->post(route('center.join.store'), ['code' => 'ZZZZZZ'])
        ->assertSessionHasErrors(['code' => Traduction::dictionnaire('zh')['Code invalide ou centre indisponible.']]);

    // En francais, le meme message reste en francais.
    $user->profile->update(['interface_language' => 'fr']);
    $this->actingAs($user->fresh())->from(route('center.join'))->post(route('center.join.store'), ['code' => 'ZZZZZZ'])
        ->assertSessionHasErrors(['code' => 'Code invalide ou centre indisponible.']);
});
