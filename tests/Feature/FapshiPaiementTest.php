<?php

use App\Models\ActivationManuelle;
use App\Models\CommissionDelegue;
use App\Models\Delegue;
use App\Models\FapshiPaiement;
use App\Models\User;
use App\Models\UserProfile;
use App\Notifications\Push\AccesPlusActiveNotification;
use App\Services\Billing\ActivationMobileMoney;
use App\Services\Billing\Delegues;
use App\Services\Billing\Fapshi\PaiementsFapshi;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Paiement PrePla Plus par Fapshi (Orange Money / MTN MoMo).
 * Aucun appel reel : Http::fake partout, environnement sandbox de test.
 */
beforeEach(function () {
    $this->withoutVite();
    config([
        'services.fapshi.env' => 'sandbox',
        'services.fapshi.base_url' => 'https://sandbox.fapshi.com',
        'services.fapshi.api_user' => 'user-test',
        'services.fapshi.api_key' => 'FAK_TEST_cle',
        'services.fapshi.webhook_secret' => 'secret-test',
    ]);
});

function fpApprenant(string $email = 'awa@exemple.cm'): User
{
    $u = User::factory()->create(['email' => $email]);
    UserProfile::factory()->for($u)->create(['onboarding_completed_at' => now()]);

    return $u;
}

function fpPaiement(User $u, array $attrs = []): FapshiPaiement
{
    $p = FapshiPaiement::create(array_merge([
        'user_id' => $u->id,
        'external_id' => 'tmp-'.uniqid(),
        'trans_id' => 'tr'.uniqid(),
        'formule' => 'mensuel',
        'montant' => 6500,
        'statut' => 'CREATED',
        'lien' => 'https://checkout.fapshi.com/payment/abc',
        'expire_le' => now()->addDay(),
    ], $attrs));
    if (str_starts_with($p->external_id, 'tmp-')) {
        $p->update(['external_id' => "pp-{$p->id}"]);
    }

    return $p;
}

/** L'objet Transaction que Fapshi renverrait pour ce paiement. */
function fpTransaction(FapshiPaiement $p, array $attrs = []): array
{
    return array_merge([
        'transId' => $p->trans_id,
        'status' => 'SUCCESSFUL',
        'medium' => 'orange money',
        'serviceName' => 'PrePla',
        'transType' => 'Collection',
        'amount' => $p->montant,
        'revenue' => (int) round($p->montant * 0.97),
        'payerName' => 'Awa',
        'email' => 'awa@exemple.cm',
        'externalId' => $p->external_id,
        'userId' => "u{$p->user_id}",
        'financialTransId' => 'MP123',
        'dateInitiated' => now()->toIso8601String(),
        'dateConfirmed' => now()->toIso8601String(),
    ], $attrs);
}

function fpInitierOk(string $transId = 'll7J2fl4'): void
{
    Http::fake([
        'sandbox.fapshi.com/initiate-pay' => Http::response(['message' => 'Request successful', 'link' => "https://checkout.fapshi.com/payment/{$transId}", 'transId' => $transId, 'dateInitiated' => now()->toIso8601String()]),
        'sandbox.fapshi.com/expire-pay' => Http::response(['transId' => 'x', 'status' => 'EXPIRED']),
    ]);
}

test('le bouton Fapshi n apparait qu avec les cles', function () {
    $awa = fpApprenant();

    config(['services.fapshi.api_key' => null]);
    $this->actingAs($awa)->get(route('subscription.index'))
        ->assertInertia(fn (Assert $page) => $page->where('mobileMoney.fapshi', false)->where('mobileMoney.fapshiEnAttente', null));

    config(['services.fapshi.api_key' => 'FAK_TEST_cle']);
    $this->actingAs($awa)->get(route('subscription.index'))
        ->assertInertia(fn (Assert $page) => $page->where('mobileMoney.fapshi', true));
});

test('sans cles, demarrer renvoie un message propre et n appelle pas Fapshi', function () {
    Http::fake();
    config(['services.fapshi.api_user' => null]);

    $this->actingAs(fpApprenant())->from(route('subscription.index'))
        ->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect(route('subscription.index'))
        ->assertSessionHas('error');

    Http::assertNothingSent();
    expect(FapshiPaiement::count())->toBe(0);
});

test('demarrer cree le paiement avant l appel puis redirige vers la page Fapshi', function () {
    fpInitierOk();
    $awa = fpApprenant();

    $this->actingAs($awa)
        ->post(route('subscription.fapshi'), ['formule' => 'mensuel'], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', 'https://checkout.fapshi.com/payment/ll7J2fl4');

    $p = FapshiPaiement::sole();
    expect($p->only(['user_id', 'external_id', 'trans_id', 'formule', 'montant', 'statut']))
        ->toBe(['user_id' => $awa->id, 'external_id' => "pp-{$p->id}", 'trans_id' => 'll7J2fl4', 'formule' => 'mensuel', 'montant' => 6500, 'statut' => 'CREATED']);

    Http::assertSent(function (Request $r) use ($awa, $p) {
        return $r->url() === 'https://sandbox.fapshi.com/initiate-pay'
            && $r->method() === 'POST'
            && $r->hasHeader('apiuser', 'user-test')
            && $r->hasHeader('apikey', 'FAK_TEST_cle')
            && $r['amount'] === 6500
            && $r['userId'] === "u{$awa->id}"
            && $r['externalId'] === "pp-{$p->id}"
            && $r['email'] === 'awa@exemple.cm'
            && $r['redirectUrl'] === route('subscription.fapshi.retour', $p);
    });
});

test('le prix suit le code delegue et un montant envoye par le navigateur est ignore', function () {
    fpInitierOk();
    $marie = Delegue::create(['nom' => 'Marie', 'code' => 'MARIE', 'taux' => 20, 'reduction' => 10, 'actif' => true]);
    $awa = fpApprenant();
    $awa->forceFill(['delegue_id' => $marie->id])->save();
    $attendu = Delegues::prix($awa)['annuel'];
    expect($attendu)->toBeLessThan(60000);

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'annuel', 'amount' => 100, 'montant' => 100]);

    expect(FapshiPaiement::sole()->montant)->toBe($attendu);
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/initiate-pay') && $r['amount'] === $attendu);
});

test('une formule inconnue est refusee', function () {
    Http::fake();
    $this->actingAs(fpApprenant())->post(route('subscription.fapshi'), ['formule' => 'trimestriel'])
        ->assertSessionHasErrors('formule');
    Http::assertNothingSent();
});

test('un double clic reutilise le lien ouvert : un seul appel a initiate-pay', function () {
    fpInitierOk();
    $awa = fpApprenant();

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'mensuel']);
    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect('https://checkout.fapshi.com/payment/ll7J2fl4');

    Http::assertSentCount(1);
    expect(FapshiPaiement::count())->toBe(1);

    $this->actingAs($awa)->get(route('subscription.index'))
        ->assertInertia(fn (Assert $page) => $page->where('mobileMoney.fapshiEnAttente.formule', 'mensuel')
            ->where('mobileMoney.fapshiEnAttente.lien', 'https://checkout.fapshi.com/payment/ll7J2fl4'));
});

test('changer de formule expire l ancien lien chez Fapshi', function () {
    fpInitierOk('nouveau1');
    $awa = fpApprenant();
    $ancien = fpPaiement($awa, ['trans_id' => 'ancien1', 'formule' => 'mensuel']);

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'annuel']);

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/expire-pay') && $r['transId'] === 'ancien1');
    expect($ancien->fresh()->statut)->toBe('EXPIRED')
        ->and(FapshiPaiement::where('trans_id', 'nouveau1')->value('formule'))->toBe('annuel');
});

test('apres un timeout, on cherche la transaction au lieu de rejouer initiate-pay', function () {
    $awa = fpApprenant();
    Http::fake([
        'sandbox.fapshi.com/initiate-pay' => Http::failedConnection('cURL error 28: timeout'),
        'sandbox.fapshi.com/transaction/*' => function (Request $r) use ($awa) {
            $p = FapshiPaiement::sole();

            return Http::response([[
                'transId' => 'perdu123', 'status' => 'CREATED', 'amount' => 6500,
                'externalId' => $p->external_id, 'userId' => "u{$awa->id}",
            ]]);
        },
    ]);

    $this->actingAs($awa)->from(route('subscription.index'))
        ->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect(route('subscription.index'))
        ->assertSessionHas('error');

    Http::assertSent(fn (Request $r) => $r->method() === 'GET' && $r->url() === "https://sandbox.fapshi.com/transaction/u{$awa->id}");
    Http::assertSentCount(2); // un initiate-pay, une recherche, pas de deuxieme initiate-pay
    expect(FapshiPaiement::sole()->only(['trans_id', 'statut']))->toBe(['trans_id' => 'perdu123', 'statut' => 'CREATED']);
});

test('apres un timeout sans transaction retrouvee, le paiement passe en ERREUR et un nouvel essai prend un nouvel external_id', function () {
    $awa = fpApprenant();
    Http::fake([
        'sandbox.fapshi.com/initiate-pay' => Http::sequence()
            ->pushFailedConnection()
            ->push(['link' => 'https://checkout.fapshi.com/payment/b2', 'transId' => 'b2']),
        'sandbox.fapshi.com/transaction/*' => Http::response([]),
    ]);

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'mensuel'])->assertSessionHas('error');
    $premier = FapshiPaiement::sole();
    expect($premier->statut)->toBe('ERREUR');

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect('https://checkout.fapshi.com/payment/b2');
    $second = FapshiPaiement::where('trans_id', 'b2')->sole();
    expect($second->external_id)->not->toBe($premier->external_id);
});

test('retour avec un paiement reussi et conforme : acces ouvert 30 jours, activation et commission', function () {
    $marie = Delegue::create(['nom' => 'Marie', 'code' => 'MARIE', 'taux' => 20, 'reduction' => 0, 'actif' => true]);
    $awa = fpApprenant();
    $awa->forceFill(['delegue_id' => $marie->id])->save();
    $p = fpPaiement($awa, ['trans_id' => 'ok123']);
    Http::fake(['sandbox.fapshi.com/payment-status/ok123' => Http::response(fpTransaction($p))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))
        ->assertRedirect(route('subscription.index'))
        ->assertSessionHas('success');

    $awa->refresh();
    $activation = ActivationManuelle::sole();
    expect($awa->premium_until->diffInDays(now()->addDays(30), true))->toBeLessThan(1)
        ->and($activation->only(['moyen', 'reference', 'activated_by', 'montant', 'formule']))
        ->toBe(['moyen' => 'fapshi-orange', 'reference' => 'ok123', 'activated_by' => null, 'montant' => 6500, 'formule' => 'mensuel'])
        ->and($p->fresh()->activation_manuelle_id)->toBe($activation->id)
        ->and($p->fresh()->revenu)->toBe(6305)
        ->and(CommissionDelegue::sole()->commission)->toBe(1300);
    // Le nom et l'e-mail du payeur ne sont pas gardes.
    expect($p->fresh()->payload)->not->toHaveKey('payerName')->not->toHaveKey('email');
});

test('MTN MoMo donne le moyen fapshi-mtn', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'mtn1']);
    Http::fake(['sandbox.fapshi.com/payment-status/mtn1' => Http::response(fpTransaction($p, ['medium' => 'mobile money']))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p));

    expect(ActivationManuelle::sole()->moyen)->toBe('fapshi-mtn');
});

test('le retour d un autre utilisateur renvoie 404', function () {
    Http::fake();
    $p = fpPaiement(fpApprenant());

    $this->actingAs(fpApprenant('paul@exemple.cm'))->get(route('subscription.fapshi.retour', $p))->assertNotFound();
    Http::assertNothingSent();
});

test('un montant paye different du prix attendu n ouvre pas l acces', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'mauvais']);
    Http::fake(['sandbox.fapshi.com/payment-status/mauvais' => Http::response(fpTransaction($p, ['amount' => 100]))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))->assertSessionHas('error');

    expect(ActivationManuelle::count())->toBe(0)
        ->and($awa->fresh()->premium_until)->toBeNull()
        ->and($p->fresh()->statut)->toBe('SUCCESSFUL')
        ->and($p->fresh()->note)->toContain('montant');
});

test('une transaction d un autre utilisateur ou d un autre external_id n ouvre pas l acces', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'autre1']);
    Http::fake(['sandbox.fapshi.com/payment-status/autre1' => Http::response(fpTransaction($p, ['userId' => 'u999999']))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p));

    expect(ActivationManuelle::count())->toBe(0);
});

test('webhook sans secret ou avec un mauvais secret : 401', function () {
    Http::fake();
    $p = fpPaiement(fpApprenant());

    $this->postJson(route('fapshi.webhook'), ['transId' => $p->trans_id, 'status' => 'SUCCESSFUL'])->assertStatus(401);
    $this->postJson(route('fapshi.webhook'), ['transId' => $p->trans_id], ['x-wh-secret' => 'faux'])->assertStatus(401);

    Http::assertNothingSent();
});

test('webhook : le statut du message n est jamais cru, payment-status fait foi', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'menteur']);
    Http::fake(['sandbox.fapshi.com/payment-status/menteur' => Http::response(fpTransaction($p, ['status' => 'PENDING']))]);

    $this->postJson(route('fapshi.webhook'), fpTransaction($p), ['x-wh-secret' => 'secret-test'])
        ->assertOk()->assertJson(['ok' => true]);

    Http::assertSent(fn (Request $r) => $r->method() === 'GET' && str_ends_with($r->url(), '/payment-status/menteur'));
    expect(ActivationManuelle::count())->toBe(0)
        ->and($p->fresh()->statut)->toBe('PENDING');
});

test('webhook pour une transaction inconnue : 200 et rien ne se passe', function () {
    Http::fake();

    $this->postJson(route('fapshi.webhook'), ['transId' => 'inconnu', 'status' => 'SUCCESSFUL'], ['x-wh-secret' => 'secret-test'])
        ->assertOk();

    Http::assertNothingSent();
});

test('webhook refuse en production si aucun secret n est configure', function () {
    Http::fake();
    config(['services.fapshi.webhook_secret' => null]);
    $this->app['env'] = 'production';

    $this->postJson(route('fapshi.webhook'), ['transId' => 'x'])->assertStatus(403);
    Http::assertNothingSent();
});

test('le webhook est exclu du CSRF : un POST sans jeton passe avec le bon secret', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'csrf1']);
    Http::fake(['sandbox.fapshi.com/payment-status/csrf1' => Http::response(fpTransaction($p))]);

    // post() (et non postJson) : formulaire classique, sans jeton CSRF.
    $this->post('/fapshi/webhook', ['transId' => 'csrf1'], ['x-wh-secret' => 'secret-test'])->assertOk();

    expect(ActivationManuelle::count())->toBe(1)
        // Les tests coupent la verification CSRF : on prouve aussi l'exception elle-meme.
        ->and(app(ValidateCsrfToken::class)->getExcludedPaths())->toContain('fapshi/webhook');
});

test('webhook rejoue, retour et commande : une seule activation, 30 jours et pas 60', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'rejoue']);
    Http::fake(['sandbox.fapshi.com/payment-status/rejoue' => Http::response(fpTransaction($p))]);

    $this->postJson(route('fapshi.webhook'), ['transId' => 'rejoue'], ['x-wh-secret' => 'secret-test'])->assertOk();
    Cache::flush();
    $this->postJson(route('fapshi.webhook'), ['transId' => 'rejoue'], ['x-wh-secret' => 'secret-test'])->assertOk();
    Cache::flush();
    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))->assertSessionHas('success');
    Cache::flush();
    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect(ActivationManuelle::count())->toBe(1)
        ->and($awa->fresh()->premium_until->diffInDays(now()->addDays(30), true))->toBeLessThan(1);
});

test('FAILED : message generique et pas d activation', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'echec1']);
    Http::fake(['sandbox.fapshi.com/payment-status/echec1' => Http::response(fpTransaction($p, ['status' => 'FAILED']))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))
        ->assertSessionHas('error', "Le paiement n'a pas abouti. Vérifie ton solde puis réessaie.");

    expect(ActivationManuelle::count())->toBe(0)->and($p->fresh()->statut)->toBe('FAILED');
});

test('EXPIRED : on propose de relancer le paiement', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'exp1']);
    Http::fake(['sandbox.fapshi.com/payment-status/exp1' => Http::response(fpTransaction($p, ['status' => 'EXPIRED']))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))
        ->assertSessionHas('error', 'Ce lien a expiré, relance le paiement.');

    expect($p->fresh()->statut)->toBe('EXPIRED');
});

test('un 404 sur payment-status ne fait pas passer le paiement en FAILED', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'absent', 'statut' => 'PENDING']);
    Http::fake(['sandbox.fapshi.com/payment-status/absent' => Http::response(['message' => 'Transaction not found'], 404)]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))
        ->assertSessionHas('error', 'Ton paiement est en cours de confirmation. Recharge la page dans une minute.');

    expect($p->fresh()->statut)->toBe('PENDING')->and(ActivationManuelle::count())->toBe(0);
});

test('fapshi:verifier active un paiement devenu reussi et expire un lien de plus de 26 h', function () {
    $awa = fpApprenant();
    $paul = fpApprenant('paul@exemple.cm');
    $paye = fpPaiement($awa, ['trans_id' => 'paye1', 'statut' => 'PENDING']);
    $vieux = fpPaiement($paul, ['trans_id' => 'vieux1', 'expire_le' => now()->subHours(3)]);
    $vieux->forceFill(['created_at' => now()->subHours(27)])->save();
    Http::fake([
        'sandbox.fapshi.com/payment-status/paye1' => Http::response(fpTransaction($paye)),
        'sandbox.fapshi.com/payment-status/vieux1' => Http::response(fpTransaction($vieux, ['status' => 'CREATED'])),
    ]);

    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($paye->fresh()->activation_manuelle_id)->not->toBeNull()
        ->and($awa->fresh()->hasPremiumAccess())->toBeTrue()
        ->and($vieux->fresh()->statut)->toBe('EXPIRED')
        ->and($paul->fresh()->premium_until)->toBeNull();
});

test('fapshi:verifier retrouve le transId d un paiement en erreur depuis plus d une heure', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => null, 'statut' => 'ERREUR', 'lien' => null]);
    $p->forceFill(['created_at' => now()->subHours(2)])->save();
    Http::fake([
        'sandbox.fapshi.com/transaction/*' => Http::response([fpTransaction($p, ['transId' => 'retrouve1', 'status' => 'SUCCESSFUL'])]),
        'sandbox.fapshi.com/payment-status/retrouve1' => Http::response(fpTransaction($p, ['transId' => 'retrouve1'])),
    ]);

    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($p->fresh()->trans_id)->toBe('retrouve1')
        ->and($p->fresh()->activation_manuelle_id)->not->toBeNull();
});

test('les lectures de statut respectent la limite de Fapshi (une toutes les 12 secondes)', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'limite1', 'statut' => 'PENDING']);
    Http::fake(['sandbox.fapshi.com/payment-status/limite1' => Http::response(fpTransaction($p, ['status' => 'PENDING']))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p));
    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p));

    Http::assertSentCount(1);
});

test('prepla:check avertit pour Fapshi sans secret de webhook ou avec une cle de test en live', function () {
    config(['services.fapshi.webhook_secret' => null, 'services.fapshi.env' => 'live']);

    $this->artisan('prepla:check')
        ->expectsOutputToContain('FAPSHI_WEBHOOK_SECRET est vide')
        ->expectsOutputToContain('ressemble à une clé de test');
});

test('le retour donne a la page d abonnement l etat du paiement pour l ecran de retour', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'ecran1', 'statut' => 'PENDING']);
    Http::fake(['sandbox.fapshi.com/payment-status/ecran1' => Http::response(fpTransaction($p, ['status' => 'FAILED']))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))
        ->assertSessionHas('fapshi_retour', ['etat' => 'echec', 'paiement' => $p->id, 'formule' => 'mensuel']);

    $this->actingAs($awa)->get(route('subscription.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('settings/subscription')
            ->where('fapshiRetour.etat', 'echec')
            ->where('fapshiRetour.paiement', $p->id)
            ->where('mobileMoney.fapshi', true));
});

test('fermer : si expire-pay echoue, le lien reste ouvert et fapshi:verifier l active quand meme', function () {
    $awa = fpApprenant();
    $ancien = fpPaiement($awa, ['trans_id' => 'tenace1', 'formule' => 'mensuel']);
    Http::fake([
        'sandbox.fapshi.com/expire-pay' => Http::response(['message' => 'Erreur serveur'], 500),
        'sandbox.fapshi.com/initiate-pay' => Http::response(['link' => 'https://checkout.fapshi.com/payment/n2', 'transId' => 'n2']),
        'sandbox.fapshi.com/payment-status/tenace1' => Http::response(fpTransaction($ancien)),
        'sandbox.fapshi.com/payment-status/n2' => Http::response(['transId' => 'n2', 'status' => 'CREATED']),
    ]);

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'annuel']);
    expect($ancien->fresh()->statut)->toBe('CREATED');

    $this->artisan('fapshi:verifier')->assertSuccessful();
    expect($ancien->fresh()->activation_manuelle_id)->not->toBeNull();
});

test('expire-pay qui repond « Link already expired » compte comme un succes', function () {
    $awa = fpApprenant();
    $ancien = fpPaiement($awa, ['trans_id' => 'deja1', 'formule' => 'mensuel']);
    Http::fake([
        'sandbox.fapshi.com/expire-pay' => Http::response(['message' => 'Link already expired'], 400),
        'sandbox.fapshi.com/initiate-pay' => Http::response(['link' => 'https://checkout.fapshi.com/payment/n3', 'transId' => 'n3']),
    ]);

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'annuel'])
        ->assertRedirect('https://checkout.fapshi.com/payment/n3');

    expect($ancien->fresh()->statut)->toBe('EXPIRED')
        ->and($ancien->fresh()->payload['status'])->toBe('EXPIRED');
});

test('un nouvel essai apres un echec expire d abord le lien FAILED', function () {
    $awa = fpApprenant();
    $echoue = fpPaiement($awa, ['trans_id' => 'echoue1', 'statut' => 'FAILED']);
    fpInitierOk('neuf1');

    $this->actingAs($awa)->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect('https://checkout.fapshi.com/payment/neuf1');

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/expire-pay') && $r['transId'] === 'echoue1');
    expect($echoue->fresh()->statut)->toBe('EXPIRED');
});

test('une creation encore en cours bloque un deuxieme initiate-pay', function () {
    Http::fake();
    $awa = fpApprenant();
    fpPaiement($awa, ['trans_id' => null, 'lien' => null, 'statut' => 'en_cours']);

    $this->actingAs($awa)->from(route('subscription.index'))
        ->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect(route('subscription.index'))
        ->assertSessionHas('error');

    Http::assertNothingSent();
    expect(FapshiPaiement::count())->toBe(1);
});

test('le verrou anti double clic dure plus longtemps que la creation la plus lente', function () {
    config(['services.fapshi.timeout' => 20]);

    // initiate-pay (5 + 20 s), puis la recherche : 3 essais de 25 s au pire.
    expect(PaiementsFapshi::dureeMaxCreation())->toBeGreaterThan(4 * 25);
});

test('fapshi:verifier retrouve une creation coupee net (en_cours depuis plus d une heure)', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => null, 'statut' => 'en_cours', 'lien' => null]);
    $p->forceFill(['created_at' => now()->subHours(2)])->save();
    Http::fake([
        'sandbox.fapshi.com/transaction/*' => Http::response([fpTransaction($p, ['transId' => 'coupe1', 'status' => 'CREATED'])]),
    ]);

    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($p->fresh()->only(['trans_id', 'statut']))->toBe(['trans_id' => 'coupe1', 'statut' => 'CREATED']);
});

test('fapshi:verifier relit un paiement FAILED : un nouvel essai reussi sur le meme lien ouvre l acces', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'relance1', 'statut' => 'FAILED']);
    Http::fake(['sandbox.fapshi.com/payment-status/relance1' => Http::response(fpTransaction($p))]);

    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($p->fresh()->activation_manuelle_id)->not->toBeNull();
});

test('fapshi:verifier ne marque pas EXPIRED un vieux lien quand la lecture echoue', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'muet1', 'expire_le' => now()->subHours(3)]);
    $p->forceFill(['created_at' => now()->subHours(27)])->save();
    Http::fake(['sandbox.fapshi.com/payment-status/muet1' => Http::response(['message' => 'Erreur'], 500)]);

    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($p->fresh()->statut)->toBe('CREATED');
});

test('fapshi:verifier ne relit pas un lien dont Fapshi a confirme l expiration', function () {
    $awa = fpApprenant();
    fpPaiement($awa, ['trans_id' => 'fini1', 'statut' => 'EXPIRED', 'payload' => ['status' => 'EXPIRED']]);
    Http::fake();

    $this->artisan('fapshi:verifier')->assertSuccessful();

    Http::assertNothingSent();
});

test('fapshi:verifier : un paiement qui plante ne bloque pas les suivants', function () {
    $awa = fpApprenant();
    fpPaiement($awa, ['trans_id' => 'id invalide', 'statut' => 'PENDING']);
    $bon = fpPaiement(fpApprenant('paul@exemple.cm'), ['trans_id' => 'suivant1', 'statut' => 'PENDING']);
    Http::fake(['sandbox.fapshi.com/payment-status/suivant1' => Http::response(fpTransaction($bon))]);

    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($bon->fresh()->activation_manuelle_id)->not->toBeNull();
});

test('fapshi:verifier et prepla:check signalent les paiements a verifier a la main', function () {
    $awa = fpApprenant();
    fpPaiement($awa, ['trans_id' => 'louche1', 'statut' => 'SUCCESSFUL', 'note' => 'a_verifier : montant']);
    Http::fake();

    $this->artisan('fapshi:verifier')->expectsOutputToContain('a verifier a la main')->assertSuccessful();
    $this->artisan('prepla:check')->expectsOutputToContain('à vérifier à la main');
});

test('un webhook recu dans les 12 s apres une lecture du retour ouvre quand meme l acces', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'course1']);
    Http::fake(['sandbox.fapshi.com/payment-status/course1' => Http::sequence()
        ->push(fpTransaction($p, ['status' => 'PENDING']))
        ->push(fpTransaction($p))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))
        ->assertSessionHas('fapshi_retour', ['etat' => 'attente', 'paiement' => $p->id, 'formule' => 'mensuel']);
    $this->postJson(route('fapshi.webhook'), ['transId' => 'course1'], ['x-wh-secret' => 'secret-test'])->assertOk();

    expect($p->fresh()->activation_manuelle_id)->not->toBeNull();
    Http::assertSentCount(2);
});

test('hors production, le webhook sans secret configure est accepte et relit le statut', function () {
    config(['services.fapshi.webhook_secret' => null]);
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'local1']);
    Http::fake(['sandbox.fapshi.com/payment-status/local1' => Http::response(fpTransaction($p))]);

    $this->postJson(route('fapshi.webhook'), ['transId' => 'local1'])->assertOk();

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/payment-status/local1'));
    expect($p->fresh()->activation_manuelle_id)->not->toBeNull();
});

test('un prix sous 100 FCFA (reduction delegue) est refuse sans appel a Fapshi', function () {
    Http::fake();
    $petit = Delegue::create(['nom' => 'Petit', 'code' => 'PETIT', 'taux' => 20, 'reduction' => 0, 'prix_mensuel' => 50, 'actif' => true]);
    $awa = fpApprenant();
    $awa->forceFill(['delegue_id' => $petit->id])->save();

    $this->actingAs($awa)->from(route('subscription.index'))
        ->post(route('subscription.fapshi'), ['formule' => 'mensuel'])
        ->assertRedirect(route('subscription.index'))
        ->assertSessionHas('error');

    Http::assertNothingSent();
    expect(FapshiPaiement::count())->toBe(0);
});

test('payment-status : un 429 est relance puis le statut est lu', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'limite2']);
    Http::fake(['sandbox.fapshi.com/payment-status/limite2' => Http::sequence()
        ->push(['message' => 'Too many requests'], 429)
        ->push(fpTransaction($p))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))->assertSessionHas('success');

    Http::assertSentCount(2);
    expect($p->fresh()->activation_manuelle_id)->not->toBeNull();
});

test('une activation qui plante laisse le paiement SUCCESSFUL, et le passage suivant l active', function () {
    $awa = fpApprenant();
    $p = fpPaiement($awa, ['trans_id' => 'plante1']);
    Http::fake(['sandbox.fapshi.com/payment-status/plante1' => Http::response(fpTransaction($p))]);
    $vraie = app(ActivationMobileMoney::class);
    app()->instance(ActivationMobileMoney::class, new class extends ActivationMobileMoney
    {
        public function activer(User $compte, ?User $auteur, string $formule, ?int $jours, string $moyen, ?int $montant, ?string $reference): ActivationManuelle
        {
            throw new RuntimeException('base occupee');
        }
    });

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))->assertRedirect(route('subscription.index'));
    expect($p->fresh()->only(['statut', 'activation_manuelle_id']))->toBe(['statut' => 'SUCCESSFUL', 'activation_manuelle_id' => null]);

    app()->instance(ActivationMobileMoney::class, $vraie);
    Cache::flush();
    $this->artisan('fapshi:verifier')->assertSuccessful();

    expect($p->fresh()->statut)->toBe('SUCCESSFUL')
        ->and(ActivationManuelle::count())->toBe(1)
        ->and($p->fresh()->activation_manuelle_id)->toBe(ActivationManuelle::sole()->id);
});

test('un paiement Fapshi reussi previent le telephone une seule fois, meme rejoue', function () {
    Notification::fake();
    $awa = fpApprenant();
    $awa->updatePushSubscription('https://fcm.googleapis.com/fcm/send/awa', 'p', 'a');
    $p = fpPaiement($awa, ['trans_id' => 'push1']);
    Http::fake(['sandbox.fapshi.com/payment-status/push1' => Http::response(fpTransaction($p))]);

    $this->postJson(route('fapshi.webhook'), ['transId' => 'push1'], ['x-wh-secret' => 'secret-test'])->assertOk();
    Cache::flush();
    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p))->assertSessionHas('success');

    Notification::assertSentToTimes($awa, AccesPlusActiveNotification::class, 1);
});

test('un paiement Fapshi non conforme ne previent pas le telephone', function () {
    Notification::fake();
    $awa = fpApprenant();
    $awa->updatePushSubscription('https://fcm.googleapis.com/fcm/send/awa', 'p', 'a');
    $p = fpPaiement($awa, ['trans_id' => 'push2']);
    Http::fake(['sandbox.fapshi.com/payment-status/push2' => Http::response(fpTransaction($p, ['amount' => 100]))]);

    $this->actingAs($awa)->get(route('subscription.fapshi.retour', $p));

    Notification::assertNothingSent();
});
