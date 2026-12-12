<?php

use App\Models\KidsEnfant;
use App\Models\KidsResultat;
use App\Models\User;
use App\Services\Kids\KidsProgres;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * PrePla Kids : un parent ajoute ses enfants, l'enfant joue depuis la session
 * de son parent, gagne des etoiles qui ouvrent les themes suivants.
 */
beforeEach(fn () => $this->withoutVite());

function kidsParent(array $attrs = []): User
{
    return User::factory()->create($attrs);
}

function kidsEnfant(User $parent, array $attrs = []): KidsEnfant
{
    return KidsEnfant::create(array_merge(['parent_id' => $parent->id, 'prenom' => 'Lina', 'age' => 7, 'avatar' => '🦊', 'langue' => 'english', 'langue_aide' => 'fr'], $attrs));
}

test('la page PrePla Kids se presente a qui n a pas de compte', function () {
    $this->get(route('kids.accueil'))->assertOk()
        ->assertInertia(fn (Assert $p) => $p->component('kids/accueil')->where('connecte', false));
});

test('un parent inscrit depuis PrePla Kids arrive a l espace parent, pas au questionnaire adulte', function () {
    $this->get(route('kids.inscription'))->assertRedirect(route('register'));
    $this->post(route('register'), [
        'name' => 'Maman Lina', 'email' => 'maman@exemple.test', 'phone' => '+237 6 55 44 33 22',
        'password' => 'motdepasse-solide', 'password_confirmation' => 'motdepasse-solide',
    ])->assertRedirect(route('kids.parents'));

    $this->get(route('kids.parents'))->assertOk()->assertInertia(fn (Assert $p) => $p->component('kids/parents'));
});

test('le parent ajoute un enfant, et lui seul peut le faire jouer ou le modifier', function () {
    $parent = kidsParent();
    $this->actingAs($parent)->post(route('kids.enfants.store'), ['prenom' => 'Lina', 'age' => 7, 'avatar' => '🐼', 'langue' => 'german', 'langue_aide' => 'fr'])
        ->assertSessionHasNoErrors();
    $lina = KidsEnfant::sole();
    expect($lina->only(['prenom', 'langue', 'parent_id']))->toBe(['prenom' => 'Lina', 'langue' => 'german', 'parent_id' => $parent->id]);

    $autre = kidsParent();
    $this->actingAs($autre)->post(route('kids.jouer', $lina))->assertForbidden();
    $this->actingAs($autre)->put(route('kids.enfants.update', $lina), ['prenom' => 'X', 'age' => 7, 'avatar' => '🐼', 'langue' => 'german', 'langue_aide' => 'fr'])->assertForbidden();
});

test('l enfant choisi voit sa carte : seul le premier theme est ouvert au depart', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);

    $this->actingAs($parent)->post(route('kids.jouer', $lina))->assertRedirect(route('kids.carte'));
    $this->get(route('kids.carte'))->assertInertia(fn (Assert $p) => $p->component('kids/carte')
        ->where('enfant.prenom', 'Lina')
        ->where('themes.0.ouvert', true)
        ->where('themes.1.ouvert', false)
        ->where('themes.1.verrou', 'etoiles'));
});

test('les mots sont dans la langue apprise, avec la traduction dans la langue d aide', function () {
    expect(KidsProgres::mots('animaux', 'german', 'fr')[0])->toMatchArray(['image' => '🐶', 'mot' => 'der Hund', 'aide' => 'le chien'])
        ->and(KidsProgres::mots('animaux', 'french', 'fr')[0]['aide'])->toBeNull()
        ->and(KidsProgres::mots('animaux', 'french', 'en')[0])->toMatchArray(['image' => '🐶', 'mot' => 'le chien', 'aide' => 'dog'])
        // L'illustration deposee est servie en WebP ; sans elle, l'emoji suffit.
        ->and(KidsProgres::mots('ecole', 'english')[3]['fichier'])->toBe('/illustrations/prepla-kids/mots/ecole/school-bag.webp')
        ->and(KidsProgres::fichier('mots/inconnu/rien'))->toBeNull()
        ->and(KidsProgres::cle('school bag'))->toBe('school-bag')
        ->and(KidsProgres::cle('T-shirt'))->toBe('t-shirt');
});

test('une partie rapporte des etoiles, et rejouer moins bien ne fait rien perdre', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);
    $this->actingAs($parent)->post(route('kids.jouer', $lina));

    $this->postJson(route('kids.resultat'), ['theme' => 'animaux', 'activite' => 'ecoute', 'score' => 75, 'duree' => 60, 'mots_rates' => ['cow']])
        ->assertOk()->assertJson(['etoiles' => 2, 'gagnees' => 2, 'total' => 2, 'serie' => 1]);
    $this->postJson(route('kids.resultat'), ['theme' => 'animaux', 'activite' => 'ecoute', 'score' => 30])
        ->assertJson(['etoiles' => 0, 'gagnees' => 0, 'total' => 2]);
    $this->postJson(route('kids.resultat'), ['theme' => 'animaux', 'activite' => 'ecoute', 'score' => 100])
        ->assertJson(['etoiles' => 3, 'gagnees' => 1, 'total' => 3]);
});

test('quatre etoiles sur un theme ouvrent le suivant', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);
    $this->actingAs($parent)->post(route('kids.jouer', $lina));

    $this->postJson(route('kids.resultat'), ['theme' => 'couleurs', 'activite' => 'ecoute', 'score' => 100])->assertForbidden();
    $this->postJson(route('kids.resultat'), ['theme' => 'animaux', 'activite' => 'decouvrir', 'score' => 100]);
    $this->postJson(route('kids.resultat'), ['theme' => 'animaux', 'activite' => 'ecoute', 'score' => 70]);

    expect(KidsProgres::themeOuvert($lina->fresh(), 'couleurs', $parent))->toBeTrue();
    $this->get(route('kids.theme', 'couleurs'))->assertOk()->assertInertia(fn (Assert $p) => $p->component('kids/theme')->where('theme.slug', 'couleurs'));
});

test('au-dela des themes gratuits, il faut PrePla Plus', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);
    // Les trois themes gratuits reussis.
    foreach (['animaux', 'couleurs', 'nombres'] as $theme) {
        KidsResultat::create(['enfant_id' => $lina->id, 'theme' => $theme, 'activite' => 'decouvrir', 'score' => 100, 'etoiles' => 3]);
        KidsResultat::create(['enfant_id' => $lina->id, 'theme' => $theme, 'activite' => 'ecoute', 'score' => 100, 'etoiles' => 3]);
    }

    $carte = collect(KidsProgres::carte($lina, $parent))->keyBy('slug');
    expect($carte['famille']['ouvert'])->toBeFalse()->and($carte['famille']['verrou'])->toBe('plus');

    $parent->forceFill(['premium_until' => now()->addMonth()])->save();
    expect(KidsProgres::themeOuvert($lina, 'famille', $parent->fresh()))->toBeTrue();
});

test('le parent voit le bilan de son enfant, et sortir du mode enfant le ramene a son espace', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);
    $this->actingAs($parent)->post(route('kids.jouer', $lina));
    $this->postJson(route('kids.resultat'), ['theme' => 'animaux', 'activite' => 'ecoute', 'score' => 90, 'duree' => 120, 'mots_rates' => ['lion']]);

    $this->post(route('kids.quitter'))->assertRedirect(route('kids.parents'));
    $this->get(route('kids.carte'))->assertRedirect(route('kids.accueil'));

    $this->get(route('kids.parents'))->assertInertia(fn (Assert $p) => $p
        ->where('enfants.0.bilan.etoiles', 3)
        ->where('enfants.0.bilan.mots_appris', 8)
        ->where('enfants.0.bilan.parties_semaine', 1)
        ->where('enfants.0.bilan.minutes_semaine', 2)
        ->where('enfants.0.bilan.a_revoir', ['lion']));
});

test('chaque theme a huit mots, une image, six langues et le pinyin', function () {
    foreach (config('kids.themes') as $slug => $theme) {
        expect($theme['mots'])->toHaveCount(8, $slug);
        foreach ($theme['mots'] as $mot) {
            // [emoji, en, fr, de, es, it, zh, pinyin] : aucune case vide.
            expect($mot)->toHaveCount(8, "{$slug} : {$mot[1]}")
                ->and(array_filter($mot, fn ($c) => is_string($c) && trim($c) !== ''))->toHaveCount(8, "{$slug} : case vide pour {$mot[1]}");
            // Le chinois en caracteres, le pinyin a part : la voix ne doit pas lire de lettres latines.
            expect(preg_match('/\p{Han}/u', $mot[6]))->toBe(1, "{$slug} : {$mot[6]}")
                ->and(preg_match('/\p{Han}/u', $mot[7]))->toBe(0, "{$slug} : {$mot[7]}");
        }
        // Un mot en double dans un theme casserait les jeux (Memory, Ecoute) : chaque colonne est unique.
        foreach (KidsProgres::COLONNE as $langue => $col) {
            expect(array_unique(array_column($theme['mots'], $col)))->toHaveCount(8, "mots {$langue} en double dans {$slug}");
        }
    }
});

test('les six langues donnent les mots de chaque theme, et le chinois son pinyin', function () {
    expect(array_keys(config('kids.langues')))->toBe(['english', 'french', 'german', 'spanish', 'italian', 'chinese'])
        ->and(array_keys(KidsProgres::COLONNE))->toBe(array_keys(config('kids.langues')));

    foreach (array_keys(config('kids.langues')) as $langue) {
        expect(config("kids.langues.{$langue}"))->toHaveKeys(['nom', 'nom_en', 'drapeau', 'tts']);
        foreach (array_keys(config('kids.themes')) as $theme) {
            $mots = KidsProgres::mots($theme, $langue, 'fr');
            expect($mots)->toHaveCount(8, "{$langue} / {$theme}");
            foreach ($mots as $m) {
                expect(trim($m['mot']))->not->toBe('', "{$langue} / {$theme}");
                $langue === 'chinese'
                    ? expect($m['pinyin'])->toBeString()->not->toBe('')
                    : expect($m['pinyin'])->toBeNull();
            }
        }
    }

    expect(KidsProgres::mots('animaux', 'spanish', 'fr')[0])->toMatchArray(['image' => '🐶', 'mot' => 'el perro', 'aide' => 'le chien'])
        ->and(KidsProgres::mots('animaux', 'italian', 'en')[2])->toMatchArray(['mot' => "l'uccello", 'aide' => 'bird'])
        ->and(KidsProgres::mots('animaux', 'chinese', 'fr')[1])->toMatchArray(['mot' => '猫', 'pinyin' => 'māo', 'aide' => 'le chat'])
        ->and(config('kids.langues.spanish.tts'))->toBe('es-ES')
        ->and(config('kids.langues.italian.tts'))->toBe('it-IT')
        ->and(config('kids.langues.chinese.tts'))->toBe('zh-CN');
});

test('la prononciation en espagnol, italien et chinois', function () {
    expect(KidsProgres::prononciationJuste('Perro', 'el perro', 'spanish'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('es un perro', 'el perro', 'spanish'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('agua', 'el agua', 'spanish'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('uccello', "l'uccello", 'italian'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('zaino', 'lo zaino', 'italian'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('gli occhiali', 'gli occhiali', 'italian'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('3', 'tres', 'spanish'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('7', 'sette', 'italian'))->toBeTrue()
        // « uno » et « un » sont des articles, mais aussi le nombre 1.
        ->and(KidsProgres::prononciationJuste('uno', 'uno', 'italian'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('1', 'uno', 'italian'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('un', 'un', 'french'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('gatto', 'il cane', 'italian'))->toBeFalse()
        ->and(KidsProgres::prononciationJuste('gato', 'el perro', 'spanish'))->toBeFalse()
        // Le chinois : par caractere, avec ou sans espaces ou ponctuation.
        ->and(KidsProgres::prononciationJuste('猫。', '猫', 'chinese'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('是 猫', '猫', 'chinese'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('大 象', '大象', 'chinese'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('3', '三', 'chinese'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('狗', '猫', 'chinese'))->toBeFalse()
        ->and(KidsProgres::prononciationJuste('牛奶', '奶牛', 'chinese'))->toBeFalse()
        ->and(KidsProgres::prononciationJuste('火车', '出租车', 'chinese'))->toBeFalse()
        ->and(KidsProgres::prononciationJuste('', '猫', 'chinese'))->toBeFalse();
});

test('dis-le : l italien et le chinois sont transcrits avec leur code, sans article ni mot cle chinois', function () {
    expect(KidsProgres::motsCles('lo zaino', 'italian'))->toBe(['zaino'])
        ->and(KidsProgres::motsCles('las tijeras', 'spanish'))->toBe(['tijeras'])
        ->and(KidsProgres::motsCles('der Hund', 'german'))->toBe(['Hund'])
        ->and(KidsProgres::motsCles('大象', 'chinese'))->toBe([]);

    $parent = kidsParent();
    $stt = Mockery::mock(App\Services\AI\DeepgramSttService::class);
    $stt->shouldReceive('transcribe')->once()->withArgs(fn ($f, $lang, $mots) => $lang === 'it' && $mots === ['cane'])->andReturn('Il cane!');
    $stt->shouldReceive('transcribe')->once()->withArgs(fn ($f, $lang, $mots) => $lang === 'zh' && $mots === [])->andReturn('狗。');
    // La transcription qui refuse la langue rend null : une panne, pas une erreur.
    $stt->shouldReceive('transcribe')->once()->andReturn(null);
    app()->instance(App\Services\AI\DeepgramSttService::class, $stt);
    $audio = fn () => Illuminate\Http\UploadedFile::fake()->create('mot.webm', 20, 'audio/webm');

    $this->actingAs($parent)->post(route('kids.jouer', kidsEnfant($parent, ['langue' => 'italian'])));
    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 0, 'audio' => $audio()], ['Accept' => 'application/json'])
        ->assertOk()->assertJson(['juste' => true, 'panne' => false]);

    $this->post(route('kids.jouer', kidsEnfant($parent, ['prenom' => 'Mei', 'langue' => 'chinese'])));
    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 0, 'audio' => $audio()], ['Accept' => 'application/json'])
        ->assertOk()->assertJson(['juste' => true, 'panne' => false, 'entendu' => '狗。']);
    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 0, 'audio' => $audio()], ['Accept' => 'application/json'])
        ->assertOk()->assertJson(['juste' => null, 'panne' => true]);
});

test('le parent peut choisir l espagnol, l italien ou le chinois, et le jeu recoit la bonne voix', function () {
    $parent = kidsParent();
    foreach (['spanish', 'italian', 'chinese'] as $langue) {
        $this->actingAs($parent)->post(route('kids.enfants.store'), ['prenom' => "Enfant {$langue}", 'age' => 8, 'avatar' => '🐼', 'langue' => $langue, 'langue_aide' => 'fr'])
            ->assertSessionHasNoErrors();
    }
    $this->post(route('kids.enfants.store'), ['prenom' => 'X', 'age' => 8, 'avatar' => '🐼', 'langue' => 'klingon', 'langue_aide' => 'fr'])
        ->assertSessionHasErrors('langue');

    $mei = KidsEnfant::where('langue', 'chinese')->sole();
    $this->post(route('kids.jouer', $mei));
    $this->get(route('kids.jeu', ['animaux', 'decouvrir']))->assertOk()
        ->assertInertia(fn (Assert $p) => $p->component('kids/jeu')
            ->where('tts', 'zh-CN')
            ->where('enfant.drapeau', '🇨🇳')
            ->where('mots.0.mot', '狗')
            ->where('mots.0.pinyin', 'gǒu'));
});

test('la prononciation est jugee avec indulgence : sans article, dans une phrase, avec un petit accent', function () {
    expect(KidsProgres::prononciationJuste('Dog.', 'dog', 'english'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste("it's a dog", 'dog', 'english'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('chien', 'le chien', 'french'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste("L'oiseau !", "l'oiseau", 'french'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('Hund', 'der Hund', 'german'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('elefant', 'elephant', 'english'))->toBeTrue()
        // La transcription ecrit les nombres en chiffres.
        ->and(KidsProgres::prononciationJuste('3', 'three', 'english'))->toBeTrue()
        ->and(KidsProgres::prononciationJuste('7', 'sieben', 'german'))->toBeTrue()
        // Un autre mot n'est pas le bon.
        ->and(KidsProgres::prononciationJuste('cat', 'dog', 'english'))->toBeFalse()
        ->and(KidsProgres::prononciationJuste('', 'dog', 'english'))->toBeFalse()
        ->and(KidsProgres::prononciationJuste('die Katze', 'der Hund', 'german'))->toBeFalse();
});

test('dis-le : le mot dit au micro est transcrit dans la langue apprise et compare', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent, ['langue' => 'german']);
    $stt = Mockery::mock(App\Services\AI\DeepgramSttService::class);
    $stt->shouldReceive('transcribe')->once()->withArgs(fn ($f, $lang) => $lang === 'german')->andReturn('Der Hund.');
    $stt->shouldReceive('transcribe')->once()->andReturn('Katze');
    app()->instance(App\Services\AI\DeepgramSttService::class, $stt);
    $this->actingAs($parent)->post(route('kids.jouer', $lina));
    $audio = Illuminate\Http\UploadedFile::fake()->create('mot.webm', 20, 'audio/webm');

    // Le chien est le premier mot des animaux.
    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 0, 'audio' => $audio], ['Accept' => 'application/json'])
        ->assertOk()->assertJson(['juste' => true, 'panne' => false, 'entendu' => 'Der Hund.']);
    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 0, 'audio' => $audio], ['Accept' => 'application/json'])
        ->assertJson(['juste' => false, 'entendu' => 'Katze']);
});

test('dis-le : une panne de la transcription n est pas une erreur de l enfant', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);
    $stt = Mockery::mock(App\Services\AI\DeepgramSttService::class);
    $stt->shouldReceive('transcribe')->andReturn(null);
    app()->instance(App\Services\AI\DeepgramSttService::class, $stt);
    $this->actingAs($parent)->post(route('kids.jouer', $lina));

    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 1, 'audio' => Illuminate\Http\UploadedFile::fake()->create('mot.webm', 20)], ['Accept' => 'application/json'])
        ->assertJson(['juste' => null, 'panne' => true]);

    // Et sans enfant choisi, rien.
    $this->post(route('kids.quitter'));
    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 1, 'audio' => Illuminate\Http\UploadedFile::fake()->create('mot.webm', 20)], ['Accept' => 'application/json'])
        ->assertForbidden();
});

test('dis-le : quand rien n est entendu, l essai ne compte pas', function () {
    $parent = kidsParent();
    $lina = kidsEnfant($parent);
    $stt = Mockery::mock(App\Services\AI\DeepgramSttService::class);
    // Le mot attendu est donne a la transcription, sans son article.
    $stt->shouldReceive('transcribe')->once()->withArgs(fn ($f, $lang, $mots) => $lang === 'english' && $mots === ['cat'])->andReturn('');
    app()->instance(App\Services\AI\DeepgramSttService::class, $stt);
    $this->actingAs($parent)->post(route('kids.jouer', $lina));

    $this->post(route('kids.dis'), ['theme' => 'animaux', 'index' => 1, 'audio' => Illuminate\Http\UploadedFile::fake()->create('mot.webm', 20)], ['Accept' => 'application/json'])
        ->assertJson(['juste' => null, 'panne' => false, 'silence' => true]);
});
