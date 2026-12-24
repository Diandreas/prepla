<?php

use App\Services\TTS\DeepgramTtsService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

/**
 * Retour FSZ : dans les dialogues, une seule voix lisait tout, « A: » et « B: »
 * compris. Chaque locuteur a maintenant sa voix, et les etiquettes ne sont plus lues.
 */
test('un dialogue est dit a deux voix, sans lire les etiquettes', function () {
    Storage::fake('public');
    config(['services.deepgram.api_key' => 'cle-test']);
    Http::fake(['api.deepgram.com/*' => Http::response(str_repeat('x', 200), 200)]);

    $url = app(DeepgramTtsService::class)->speak("A: Guten Tag, wie geht es Ihnen?\nB: Danke, gut. Und Ihnen?\nA: Auch gut.", 'german');

    expect($url)->toContain('/tts/dg-dialogue-');
    $envois = Http::recorded()->map(fn ($r) => [$r[0]->url(), $r[0]->data()['text'] ?? null]);
    expect($envois)->toHaveCount(3)
        ->and($envois[0][0])->toContain('aura-2-viktoria-de')
        ->and($envois[1][0])->toContain('aura-2-julius-de')
        ->and($envois[2][0])->toContain('aura-2-viktoria-de')
        ->and($envois[0][1])->toBe('Guten Tag, wie geht es Ihnen?');
});

test('un monologue garde une seule voix', function () {
    Storage::fake('public');
    config(['services.deepgram.api_key' => 'cle-test']);
    Http::fake(['api.deepgram.com/*' => Http::response(str_repeat('x', 200), 200)]);

    $url = app(DeepgramTtsService::class)->speak('Heute ist das Wetter schön.', 'de');

    expect($url)->not->toContain('dg-dialogue');
    Http::assertSentCount(1);
});

test('« Person 1 » n est pas lu comme un nom dans la replique, et chacun a sa voix', function () {
    $r = app(\App\Services\TTS\RepartitionDesVoix::class)->repartir(
        'Person 1: Ich fahre gern Rad. Person 2: Ich lese lieber. Person 3: Ich koche jeden Abend.', 'de');

    // Des personnes separees a distinguer : la narration annonce chacune une fois.
    expect(array_column($r, 'texte'))->toBe(['Person 1.', 'Ich fahre gern Rad.', 'Person 2.', 'Ich lese lieber.', 'Person 3.', 'Ich koche jeden Abend.'])
        ->and(count(array_unique(array_column($r, 'voix'))))->toBe(4);
});

test('un nom de plusieurs mots est reconnu, avec une voix de son genre', function () {
    $r = app(\App\Services\TTS\RepartitionDesVoix::class)->repartir(
        "Professoressa Rossi: Buongiorno a tutti.\nMarco: Buongiorno, professoressa.\nProfessoressa Rossi: Cominciamo.", 'it');
    $voix = \App\Services\TTS\RepartitionDesVoix::VOIX['it'];

    expect($r)->toHaveCount(3)
        ->and($voix['F'])->toContain($r[0]['voix'])
        ->and($voix['M'])->toContain($r[1]['voix'])
        ->and($r[2]['voix'])->toBe($r[0]['voix'])
        ->and($r[0]['texte'])->toBe('Buongiorno a tutti.');
});

test('une phrase suivie de deux points n est pas un locuteur', function () {
    $voix = app(\App\Services\TTS\RepartitionDesVoix::class);

    expect($voix->repartir('Oggi parliamo di clima. Ma attenzione: non tutto è perduto. Ricordate: serve tempo.', 'it'))->toBeNull()
        ->and($voix->repartir('Anna geht ins Café. Die Dame sagt: „Guten Tag“. Anna sagt: „Einen Kaffee, bitte.“', 'de'))->toBeNull()
        ->and($voix->repartir('Der Zug fährt um 15:00 Uhr. Noch eine Frage: Haben Sie Gepäck?', 'de'))->toBeNull();
});

test('le chinois et le japonais ont aussi une voix par personne', function () {
    $voix = app(\App\Services\TTS\RepartitionDesVoix::class);

    expect(array_column($voix->repartir('女：我们几点见？男：八点。女：好。', 'zh'), 'texte'))->toBe(['我们几点见？', '八点。', '好。'])
        ->and(count(array_unique(array_column($voix->repartir('男の人：こんにちは。女の人：こんにちは。', 'ja'), 'voix'))))->toBe(2);
});
