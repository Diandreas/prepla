<?php

use App\Models\User;
use App\Models\UserError;
use App\Models\UserProfile;
use App\Services\Content\ErreursDeRedaction;
use App\Services\RevisionDEcrit;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;

/*
 * Revoir une faute d'ECRIT : corriger sa phrase, pas retaper un fragment.
 *
 * Avant, la revision demandait de retaper le fragment corrige, compare a
 * l'identique : l'apprenant ne savait pas ce qu'on attendait, et toute autre
 * formulation juste etait comptee fausse.
 */

const TEXTE_REDACTION = "Bonjour Madame. Hier, je suis allé à la bibliothèque et les livres était fermés. Je voudrais savoir si il y a des places.";

function apprenantEcrit(): User
{
    $user = User::factory()->create();
    UserProfile::factory()->for($user)->create(['onboarding_completed_at' => now()]);

    return $user;
}

function fauteEcrite(User $user, string $faute = 'les livres était fermés', string $juste = 'les livres étaient fermés', string $sous = 'agreement'): UserError
{
    app(ErreursDeRedaction::class)->memoriser($user, [[
        'original' => $faute, 'corrected' => $juste, 'category' => 'grammar', 'subcategory' => $sous,
        'explanation' => 'Le sujet est au pluriel : le verbe aussi.',
    ]], TEXTE_REDACTION);

    $erreur = UserError::where('user_id', $user->id)->where('user_answer', $faute)->firstOrFail();
    $erreur->update(['next_review_at' => now()->subHour()]);

    return $erreur;
}

function iaRepond(bool $correcte, string $pourquoi): void
{
    config(['services.mistral.api_key' => 'cle-de-test']);
    Http::fake(['api.mistral.ai/*' => Http::response([
        'choices' => [['message' => ['content' => json_encode(['correcte' => $correcte, 'pourquoi' => $pourquoi])]]],
    ])]);
}

beforeEach(function () {
    // Par defaut, pas d'IA ; chaque test qui en veut une la configure.
    config(['services.mistral.api_key' => null]);
});

test('la faute est memorisee avec sa phrase entiere, pas un extrait coupe', function () {
    $erreur = fauteEcrite(apprenantEcrit());

    expect($erreur->question_text)->toBe('Dans ta rédaction : « Hier, je suis allé à la bibliothèque et les livres était fermés. »')
        ->and(RevisionDEcrit::phrase($erreur))->toBe('Hier, je suis allé à la bibliothèque et les livres était fermés.');
});

test('une ancienne faute a extrait coupe garde sa faute et ses points de suspension', function () {
    $erreur = new UserError([
        'question_text' => 'Dans ta rédaction : « …nt Hier, je suis allé et les livres était fermés. Je voudrais savoir si il y a des place… »',
        'user_answer' => 'les livres était fermés',
    ]);

    expect(RevisionDEcrit::phrase($erreur))->toBe('…nt Hier, je suis allé et les livres était fermés.');

    $erreur->user_answer = 'si il y a';
    expect(RevisionDEcrit::phrase($erreur))->toBe('Je voudrais savoir si il y a des place…');
});

test('la revision pose la phrase a corriger, sans la correction', function () {
    $user = apprenantEcrit();
    fauteEcrite($user);

    $reponse = $this->actingAs($user)->get(route('errors.practice', ['type' => 'ecrit']));
    $reponse->assertInertia(fn (AssertableInertia $page) => $page
        ->component('errors/practice')
        ->has('errors', 1)
        ->where('errors.0.kind', 'ecrit')
        ->where('errors.0.source', 'ecrit')
        ->where('errors.0.sentence', 'Hier, je suis allé à la bibliothèque et les livres était fermés.')
        ->where('errors.0.fault', 'les livres était fermés')
        ->where('errors.0.category_label', 'Accord')
        ->where('errors.0.has_correction', true)
        ->missing('errors.0.correct_answer'));

    // Ni le fragment corrige ni la phrase corrigee ne partent au navigateur.
    expect($reponse->getContent())->not->toContain('étaient');
});

test('la correction attendue est acceptee avec des espaces, apostrophes et ponctuation differents', function () {
    Http::fake();
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => "  hier, je suis allé  à la bibliothèque et les livres étaient fermés "])
        ->assertOk()
        ->assertJsonPath('verdict', 'juste')
        ->assertJsonPath('correct', true)
        ->assertJsonPath('correct_answer', 'Hier, je suis allé à la bibliothèque et les livres étaient fermés.')
        ->assertJsonPath('correct_fragment', 'les livres étaient fermés')
        ->assertJsonPath('rule', fn ($r) => str_contains($r, 'sujet'))
        ->assertJsonPath('needs_self_assessment', false);

    expect($erreur->fresh()->reviewed_count)->toBe(1);
    Http::assertNothingSent();

    $apostrophe = fauteEcrite($user, 'si il y a', "s'il y a", 'typo');
    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $apostrophe), ['answer' => 'Je voudrais savoir s’il y a des places'])
        ->assertJsonPath('verdict', 'juste');
});

test('une phrase inchangee ou qui garde la faute est fausse, sans appeler l IA', function () {
    iaRepond(true, 'Ne devrait pas servir.');
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, je suis allé à la bibliothèque et les livres était fermés.'])
        ->assertJsonPath('verdict', 'faux')
        ->assertJsonPath('source', 'inchangee');

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, je suis allée à la bibliothèque et les livres était fermés.'])
        ->assertJsonPath('verdict', 'faux')
        ->assertJsonPath('source', 'faute-restante');

    expect($erreur->fresh()->reviewed_count)->toBe(0)
        ->and($erreur->fresh()->interval_days)->toBe(1);
    Http::assertNothingSent();
});

test('une autre formulation est jugee par l IA quand elle est configuree', function () {
    iaRepond(true, 'Ta phrase est juste : « étaient » s’accorde avec « les livres ».');
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, je suis allé à la bibliothèque mais les livres étaient fermés.'])
        ->assertOk()
        ->assertJsonPath('verdict', 'juste')
        ->assertJsonPath('source', 'ia')
        ->assertJsonPath('why', fn ($w) => str_contains($w, 'étaient'));

    Http::assertSent(fn ($req) => str_contains($req->url(), 'api.mistral.ai')
        && str_contains(json_encode($req->data(), JSON_UNESCAPED_UNICODE), 'mais les livres étaient fermés'));
    expect($erreur->fresh()->reviewed_count)->toBe(1);
});

test('l IA peut refuser une autre formulation', function () {
    iaRepond(false, 'Le verbe doit rester au passé.');
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, je suis allé à la bibliothèque et les livres sont fermés.'])
        ->assertJsonPath('verdict', 'faux')
        ->assertJsonPath('why', 'Le verbe doit rester au passé.');

    expect($erreur->fresh()->reviewed_count)->toBe(0);
});

test('une IA qui repond mal fait passer a l auto-evaluation, pas a un faux « faux »', function () {
    config(['services.mistral.api_key' => 'cle-de-test']);
    Http::fake(['api.mistral.ai/*' => Http::response(['choices' => [['message' => ['content' => 'pas du json']]]])]);
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, à la bibliothèque, les livres étaient fermés.'])
        ->assertJsonPath('verdict', 'a_juger')
        ->assertJsonPath('needs_self_assessment', true);
});

test('sans IA, une autre formulation montre la correction puis l apprenant s evalue, une seule fois', function () {
    Http::fake();
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, à la bibliothèque, les livres étaient fermés.'])
        ->assertOk()
        ->assertJsonPath('verdict', 'a_juger')
        ->assertJsonPath('correct', null)
        ->assertJsonPath('needs_self_assessment', true)
        ->assertJsonPath('correct_answer', 'Hier, je suis allé à la bibliothèque et les livres étaient fermés.')
        ->assertJsonPath('explanation', 'Le sujet est au pluriel : le verbe aussi.');

    // Rien n'est planifie tant que l'apprenant n'a pas repondu.
    expect($erreur->fresh()->reviewed_count)->toBe(0)
        ->and($erreur->fresh()->last_reviewed_at)->toBeNull();
    Http::assertNothingSent();

    $this->actingAs($user)
        ->postJson(route('errors.self-assessment', $erreur), ['knew' => true])
        ->assertOk()
        ->assertJsonPath('correct', true);
    expect($erreur->fresh()->reviewed_count)->toBe(1);

    // Rejeu : refuse, rien ne bouge.
    $this->actingAs($user)
        ->postJson(route('errors.self-assessment', $erreur), ['knew' => true])
        ->assertStatus(409);
    expect($erreur->fresh()->reviewed_count)->toBe(1);
});

test('on ne peut pas s auto-evaluer sans avoir corrige la phrase', function () {
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.self-assessment', $erreur), ['knew' => true])
        ->assertStatus(409);

    // Une correction tranchee (juste) n'ouvre pas non plus d'auto-evaluation.
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, je suis allé à la bibliothèque et les livres étaient fermés.'])
        ->assertJsonPath('verdict', 'juste');
    $this->actingAs($user)
        ->postJson(route('errors.self-assessment', $erreur), ['knew' => true])
        ->assertStatus(409);

    expect($erreur->fresh()->reviewed_count)->toBe(1);
});

test('la correction d une phrase ne se rejoue pas', function () {
    $user = apprenantEcrit();
    $erreur = fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['abandon' => true])
        ->assertOk()
        ->assertJsonPath('verdict', 'faux')
        ->assertJsonPath('source', 'abandon')
        ->assertJsonPath('correct_answer', 'Hier, je suis allé à la bibliothèque et les livres étaient fermés.');

    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hier, je suis allé à la bibliothèque et les livres étaient fermés.'])
        ->assertStatus(409);

    expect($erreur->fresh()->reviewed_count)->toBe(0);
});

test('on ne corrige ni n evalue la faute d un autre apprenant', function () {
    $proprietaire = apprenantEcrit();
    $erreur = fauteEcrite($proprietaire);
    $intrus = apprenantEcrit();

    $this->actingAs($proprietaire)->get(route('errors.practice'));
    $this->actingAs($intrus)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'les livres étaient fermés'])
        ->assertForbidden();
    $this->actingAs($intrus)
        ->postJson(route('errors.self-assessment', $erreur), ['knew' => true])
        ->assertForbidden();

    expect($erreur->fresh()->reviewed_count)->toBe(0);
});

test('une faute sans correction connue se corrige puis s auto-evalue, meme avec l IA', function () {
    iaRepond(true, 'Ne devrait pas servir.');
    $user = apprenantEcrit();
    $erreur = UserError::create([
        'user_id' => $user->id, 'exercise_id' => null, 'question_id' => 'q1', 'skill_type' => 'writing',
        'exercise_type_slug' => 'short-writing', 'question_text' => 'Écris un courriel.',
        'user_answer' => 'Hello I want complain.', 'correct_answer' => '', 'explanation' => 'Il manque « to ».',
        'mastered' => false, 'next_review_at' => now()->subDay(),
    ]);

    $this->actingAs($user)->get(route('errors.practice'))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('errors.0.kind', 'ecrit')
            ->where('errors.0.has_correction', false)
            ->where('errors.0.sentence', 'Hello I want complain.')
            ->where('errors.0.instruction', 'Écris un courriel.'));

    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Hello, I want to complain.'])
        ->assertJsonPath('verdict', 'a_juger')
        ->assertJsonPath('explanation', 'Il manque « to ».');
    Http::assertNothingSent();

    $this->actingAs($user)->postJson(route('errors.self-assessment', $erreur), ['knew' => false])->assertOk();
    expect($erreur->fresh()->reviewed_count)->toBe(0)
        ->and($erreur->fresh()->last_reviewed_at)->not->toBeNull();
});

test('une faute d oral transcrit se revise et n est plus comptee comme comprehension', function () {
    $user = apprenantEcrit();
    app(ErreursDeRedaction::class)->memoriser($user, [[
        'original' => 'au piscine', 'corrected' => 'à la piscine', 'category' => 'grammar', 'subcategory' => 'preposition',
        'explanation' => 'Piscine est féminin.',
    ]], 'Hier je suis allé au piscine avec mes amis.', 'speaking');
    UserError::where('user_id', $user->id)->update(['next_review_at' => now()->subHour()]);
    fauteEcrite($user);

    $this->actingAs($user)->get(route('errors.practice', ['type' => 'ecrit']))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->has('errors', 2)
            ->where('errors', fn ($items) => collect($items)->contains(fn ($i) => $i['source'] === 'oral' && $i['sentence'] === 'Hier je suis allé au piscine avec mes amis.')));

    $this->actingAs($user)->get(route('errors.practice', ['type' => 'questions']))
        ->assertInertia(fn (AssertableInertia $page) => $page->has('errors', 0));

    $this->actingAs($user)->get(route('errors.index'))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('groups.ecrit.total', 2)
            ->where('groups.ecrit.due', 2)
            ->where('groups.questions.total', 0)
            ->where('comprehensionBySkill', fn ($c) => collect($c)->isEmpty())
            ->where('errors.data.0.kind', 'ecrit'));
});

test('la comparaison tolere la typographie mais pas un mot change', function () {
    expect(RevisionDEcrit::comparable("Je voudrais savoir s’il y a des places !"))
        ->toBe(RevisionDEcrit::comparable("je voudrais  savoir s'il y a des places"))
        ->and(RevisionDEcrit::comparable('Il est la.'))->not->toBe(RevisionDEcrit::comparable('Il est là.'));
});

test('corriger aussi les autres fautes connues de la phrase reste juste', function () {
    Http::fake();
    $user = apprenantEcrit();
    $texte = 'Je suis interessé par les cours du soir parce que je travaille le journée.';
    app(ErreursDeRedaction::class)->memoriser($user, [
        ['original' => 'interessé', 'corrected' => 'intéressé', 'category' => 'spelling', 'subcategory' => 'accent', 'explanation' => 'Accent aigu.'],
        ['original' => 'le journée', 'corrected' => 'la journée', 'category' => 'grammar', 'subcategory' => 'article', 'explanation' => 'Journée est féminin.'],
    ], $texte);
    $erreur = UserError::where('user_id', $user->id)->where('user_answer', 'le journée')->firstOrFail();

    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Je suis intéressé par les cours du soir parce que je travaille la journée.'])
        ->assertJsonPath('verdict', 'juste')
        // La correction montree corrige toutes les fautes connues, pas une seule.
        ->assertJsonPath('correct_answer', 'Je suis intéressé par les cours du soir parce que je travaille la journée.');
    Http::assertNothingSent();

    // Ne corriger que la faute soulignee est juste aussi.
    $this->actingAs($user)->get(route('errors.practice'));
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Je suis interessé par les cours du soir parce que je travaille la journée.'])
        ->assertJsonPath('verdict', 'juste');
});

test('la faute est cherchee comme un mot entier, pas dans un autre mot', function () {
    $user = apprenantEcrit();
    app(ErreursDeRedaction::class)->memoriser($user, [[
        'original' => 'a', 'corrected' => 'an', 'category' => 'grammar', 'subcategory' => 'article',
    ]], 'I have a idea for the weekend.');

    $erreur = UserError::where('user_id', $user->id)->firstOrFail();
    $phrase = RevisionDEcrit::phrase($erreur);

    // Le « a » de « have » n'est pas la faute.
    expect($phrase)->toBe('I have a idea for the weekend.')
        ->and(RevisionDEcrit::phraseAttendue($erreur, $phrase))->toBe('I have an idea for the weekend.');
});

test('une faute qui revient plusieurs fois n enseigne pas une correction au mauvais endroit', function () {
    $user = apprenantEcrit();
    app(ErreursDeRedaction::class)->memoriser($user, [[
        'original' => 'in', 'corrected' => 'im', 'category' => 'grammar', 'subcategory' => 'preposition',
    ]], 'Ich wohne in Berlin. Ich bin in Sommer gekommen.');

    $erreur = UserError::where('user_id', $user->id)->firstOrFail();

    // On ne sait pas quel « in » l'IA a corrige : pas de « Ich wohne im Berlin ».
    // L'extrait garde le contexte, et la revision passe a l'auto-evaluation.
    expect($erreur->question_text)->toBe('Dans ta rédaction : « Ich wohne in Berlin. Ich bin in Sommer gekommen. »')
        ->and(RevisionDEcrit::phraseAttendue($erreur, RevisionDEcrit::phrase($erreur)))->toBe('');

    $this->actingAs($user)->get(route('errors.practice'))->assertOk();
    $this->actingAs($user)
        ->postJson(route('errors.submit-review', $erreur), ['answer' => 'Ich wohne in Berlin. Ich bin im Sommer gekommen.'])
        ->assertJsonPath('verdict', 'a_juger')
        ->assertJsonPath('correct_answer', 'in → im');

    // Un long texte : l'extrait resserre garde les deux occurrences.
    $long = 'Ich wohne in Berlin und arbeite dort seit vielen Jahren als Lehrer an einer grossen Schule mit sehr vielen Kindern, Kollegen und Eltern aus aller Welt, die jeden Tag kommen und gehen, ohne Pause und ohne Ende, wirklich jeden einzelnen Tag des Jahres '.'Ich bin in Sommer gekommen.';
    expect(ErreursDeRedaction::positionsDuMot(ErreursDeRedaction::enonce('in', $long), 'in'))->toHaveCount(2);

    // Une ancienne erreur dont l'extrait contient la faute deux fois : pas de phrase attendue devinee.
    $ancienne = new UserError(['question_text' => 'Dans ta rédaction : « Ich wohne in Berlin. Ich bin in Sommer gekommen. »', 'user_answer' => 'in', 'correct_answer' => 'im']);
    $phrase = RevisionDEcrit::phrase($ancienne);
    expect($phrase)->toBe('Ich wohne in Berlin. Ich bin in Sommer gekommen.')
        ->and(RevisionDEcrit::phraseAttendue($ancienne, $phrase))->toBe('');
});
