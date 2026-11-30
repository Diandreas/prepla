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
