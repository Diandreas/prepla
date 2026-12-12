<?php

use App\Services\AI\TtsAudioGenerator;
use App\Services\TTS\DeepgramTtsService;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

/*
 * Espagnol et italien parlent avec des voix Aura-2 (/v1/speak) ; le mandarin
 * n'existe qu'en Flux, servi par /v2/speak : la meme requete vers /v1 echoue.
 */
beforeEach(function () {
    config(['services.deepgram.api_key' => 'cle-de-test']);
    Storage::fake('public');
    Http::fake(['api.deepgram.com/*' => Http::response(str_repeat('a', 500), 200)]);
});

test('chaque nouvelle langue part vers la bonne voix et la bonne adresse', function (string $langue, string $voix, string $chemin) {
    expect((new DeepgramTtsService)->speak('Texte de test '.$langue, $langue))->not->toBeNull();

    Http::assertSent(fn (Request $r) => str_contains($r->url(), $chemin.'?model='.$voix));
})->with([
    'espagnol' => ['spanish', 'aura-2-carina-es', '/v1/speak'],
    'italien' => ['it', 'aura-2-livia-it', '/v1/speak'],
    'chinois' => ['chinese', 'flux-wenjing-zh', '/v2/speak'],
]);

test('le generateur d audio des ecoutes choisit les memes voix', function () {
    $gen = app(TtsAudioGenerator::class);

    expect($gen->defaultVoiceFor('spanish'))->toBe('aura-2-carina-es')
        ->and($gen->defaultVoiceFor('italian'))->toBe('aura-2-livia-it')
        ->and($gen->defaultVoiceFor('chinese'))->toBe('flux-wenjing-zh');

    expect($gen->generate('你好，我叫小明。', 'flux-wenjing-zh'))->not->toBeNull();
    Http::assertSent(fn (Request $r) => str_contains($r->url(), 'api.deepgram.com/v2/speak?model=flux-wenjing-zh'));
});

test('un long texte chinois sans espace est decoupe sous la limite de l api', function () {
    $texte = str_repeat('我们今天去公园散步，天气很好。', 200);

    (new DeepgramTtsService)->speak($texte, 'zh');

    expect(Http::recorded()->every(fn ($paire) => mb_strlen($paire[0]['text'] ?? '') <= 1800))->toBeTrue()
        ->and(Http::recorded()->count())->toBeGreaterThan(1);
});

test('les noms de langue affiches donnent le bon code court', function () {
    expect(DeepgramTtsService::langueCourte('Español'))->toBe('es')
        ->and(DeepgramTtsService::langueCourte('Italien'))->toBe('it')
        ->and(DeepgramTtsService::langueCourte('Chinois Mandarin'))->toBe('zh')
        ->and(DeepgramTtsService::langueCourte('Allemand'))->toBe('de');
});
