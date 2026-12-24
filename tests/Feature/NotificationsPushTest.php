<?php

use App\Models\User;
use App\Models\UserExerciseAttempt;
use App\Models\UserProfile;
use App\Notifications\PracticeReminderNotification;
use App\Notifications\Push\AccesPlusActiveNotification;
use App\Notifications\Push\NotificationDeTest;
use App\Notifications\Push\NotificationPush;
use App\Services\Billing\ActivationMobileMoney;
use App\Services\NotificationsPush;
use GuzzleHttp\Psr7\Request;
use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Minishlink\WebPush\MessageSentReport;
use NotificationChannels\WebPush\ReportHandler;
use NotificationChannels\WebPush\WebPushChannel;

/**
 * Notifications push (Web Push). Sur Android, l'app PrePla (TWA) les affiche
 * comme les siennes. Peu de notifications, et seulement pour ceux qui les ont
 * activees dans leur profil.
 */
function npApprenant(bool $abonne = true, string $email = 'awa@exemple.cm'): User
{
    $u = User::factory()->create(['email' => $email]);
    UserProfile::factory()->for($u)->create(['onboarding_completed_at' => now(), 'streak_current' => 4]);
    if ($abonne) {
        $u->updatePushSubscription('https://fcm.googleapis.com/fcm/send/'.uniqid(), 'cle-p256dh', 'cle-auth');
    }

    return $u;
}

beforeEach(fn () => $this->withoutVite());

// Le réseau est remplacé, le traitement des rapports et des expirations reste réel.
function npRelais(User $attendu, array $codes, string $classe = NotificationDeTest::class): void
{
    $canal = Mockery::mock(WebPushChannel::class);
    $canal->shouldReceive('send')->once()->andReturnUsing(function ($destinataire, $notification) use ($attendu, $codes, $classe) {
        expect($destinataire->is($attendu))->toBeTrue()
            ->and($notification)->toBeInstanceOf($classe)
            ->and($destinataire->pushSubscriptions)->toHaveCount(count($codes));
        if ($notification instanceof PracticeReminderNotification) {
            expect($notification->streakDays)->toBe(4);
        }
        foreach ($destinataire->pushSubscriptions as $i => $abonnement) {
            $rapport = new MessageSentReport(new Request('POST', $abonnement->endpoint), new Response($codes[$i]), $codes[$i] < 300);
            app(ReportHandler::class)->handleReport($rapport, $abonnement, $notification->toWebPush($destinataire, $notification));
        }
    });
    app()->instance(WebPushChannel::class, $canal);
}

// ── Le reglage du profil : activer ou couper sur cet appareil ──────────

test('activer les notifications enregistre l appareil, les couper le retire', function () {
    $awa = npApprenant(abonne: false);
    $abonnement = ['endpoint' => 'https://fcm.googleapis.com/fcm/send/telephone', 'keys' => ['p256dh' => 'p', 'auth' => 'a']];

    $this->actingAs($awa)->postJson(route('push.subscribe'), $abonnement)->assertOk();
    expect($awa->pushSubscriptions()->pluck('endpoint')->all())->toBe(['https://fcm.googleapis.com/fcm/send/telephone']);

    $this->actingAs($awa)->deleteJson(route('push.unsubscribe'), ['endpoint' => $abonnement['endpoint']])->assertOk();
    expect($awa->pushSubscriptions()->count())->toBe(0);
});

test('un abonnement incomplet est refuse, et il faut etre connecte', function () {
    $this->postJson(route('push.subscribe'), ['endpoint' => 'https://x.test'])->assertUnauthorized();
    $this->actingAs(npApprenant(abonne: false))->postJson(route('push.subscribe'), ['endpoint' => 'https://x.test'])
        ->assertUnprocessable()->assertJsonValidationErrors(['keys.auth', 'keys.p256dh']);
});

test('la consultation sur un appareil partage ne deplace jamais son abonnement', function () {
    $awa = npApprenant(abonne: false);
    $zoe = npApprenant(abonne: false, email: 'zoe@exemple.cm');
    $abonnement = ['endpoint' => 'https://fcm.googleapis.com/fcm/send/partage', 'keys' => ['p256dh' => 'p', 'auth' => 'a']];

    $this->postJson(route('push.status'), $abonnement)->assertUnauthorized();
    $this->actingAs($awa)->postJson(route('push.subscribe'), $abonnement)->assertOk();
    $this->actingAs($zoe)->postJson(route('push.status'), $abonnement)->assertExactJson(['subscribed' => false]);
    $this->deleteJson(route('push.unsubscribe'), $abonnement)->assertJson(['deleted' => false]);
    $this->actingAs($awa)->postJson(route('push.status'), $abonnement)->assertExactJson(['subscribed' => true]);
    $this->actingAs($zoe)->postJson(route('push.subscribe'), $abonnement)->assertOk();
    $this->actingAs($awa)->postJson(route('push.status'), $abonnement)->assertExactJson(['subscribed' => false]);
    $abonnement['keys']['auth'] = 'renouvele';
    $this->actingAs($zoe)->postJson(route('push.status'), $abonnement)->assertExactJson(['subscribed' => false]);
});

test('un endpoint non https ou trop long est refuse', function () {
    $this->actingAs(npApprenant(abonne: false));
    foreach (['http://example.org/push', 'https://example.org/'.str_repeat('x', 500)] as $endpoint) {
        $this->postJson(route('push.subscribe'), ['endpoint' => $endpoint, 'keys' => ['p256dh' => 'p', 'auth' => 'a']])
            ->assertUnprocessable()->assertJsonValidationErrors(['endpoint']);
    }
});

test('rien n est envoye a un compte qui a coupe les notifications', function () {
    Notification::fake();
    $awa = npApprenant(abonne: false);

    expect(NotificationsPush::envoyer($awa, new NotificationDeTest))->toBeFalse()
        ->and(NotificationsPush::envoyer(null, new NotificationDeTest))->toBeFalse();
    Notification::assertNothingSent();
});

// ── Ce qui part dans la notification ───────────────────────────────────

test('une notification push porte un titre, un texte, l icone et la page a ouvrir', function () {
    $awa = npApprenant();
    $message = (new PracticeReminderNotification(4))->toWebPush($awa, null)->toArray();

    expect((new PracticeReminderNotification(4))->via($awa))->toBe([WebPushChannel::class])
        ->and($message['title'])->toBe('Ta série t’attend')
        ->and($message['body'])->toContain('série de 4 jours')
        ->and($message['icon'])->toBe(config('marque.icone_192'))
        ->and($message['tag'])->toBe('prepla-practiceremindernotification')
        ->and($message['data']['url'])->toBe(route('dashboard'));
    expect((new PracticeReminderNotification(0))->toWebPush($awa, null)->toArray()['title'])->toBe('Ta séance du jour t’attend');
});

test('aucune notification push n est mise en file : la prod n a pas de queue:work', function () {
    foreach (glob(app_path('Notifications/Push/*.php')) as $fichier) {
        $classe = 'App\\Notifications\\Push\\'.basename($fichier, '.php');
        expect(is_subclass_of($classe, Illuminate\Contracts\Queue\ShouldQueue::class))->toBeFalse();
    }
    expect(is_subclass_of(PracticeReminderNotification::class, NotificationPush::class))->toBeTrue()
        ->and(is_subclass_of(PracticeReminderNotification::class, Illuminate\Contracts\Queue\ShouldQueue::class))->toBeFalse();
});

test('sur une autre marque, le nom PrePla ne parait pas dans la notification', function () {
    config(['marque.nom' => 'FSZ Lernen']);
    $message = (new AccesPlusActiveNotification(now()->addDays(30)))->toWebPush(npApprenant(), null)->toArray();

    expect($message['title'])->toBe('FSZ Lernen Plus est activé');
});

test('une panne du service push ne fait pas echouer ce qui l a declenchee', function () {
    Log::spy();
    $awa = npApprenant();
    $enPanne = new class extends NotificationPush
    {
        public function titre(): string
        {
            throw new RuntimeException('service push injoignable');
        }

        public function texte(): string
        {
            return '';
        }

        public function url(): string
        {
            return '/';
        }
    };

    expect(NotificationsPush::envoyer($awa, $enPanne))->toBeFalse();
    Log::shouldHaveReceived('warning')->withArgs(fn ($m, $c) => $m === 'Notification push non envoyee' && $c['user_id'] === $awa->id)->once();
});

// ── Rappel du soir ─────────────────────────────────────────────────────

test('le rappel du soir ne part qu aux apprenants abonnes qui n ont pas pratique, et jamais par e-mail', function () {
    $abonne = npApprenant();
    npRelais($abonne, [201], PracticeReminderNotification::class);
    npApprenant(abonne: false, email: 'zoe@exemple.cm');
    $dejaPratique = npApprenant(email: 'ali@exemple.cm');
    $langue = App\Models\Language::create(['slug' => 'french', 'name' => 'French', 'native_name' => 'Français', 'flag' => 'fr']);
    $examen = App\Models\Exam::create(['language_id' => $langue->id, 'slug' => 'delf-b1', 'name' => 'DELF B1']);
    $section = App\Models\ExamSection::create(['exam_id' => $examen->id, 'slug' => 'reading', 'name' => 'Lecture', 'skill_type' => 'reading']);
    $type = App\Models\ExerciseType::create(['section_id' => $section->id, 'slug' => 'mcq', 'name' => 'QCM', 'skill_type' => 'reading', 'component_key' => 'mcq']);
    $exercice = App\Models\Exercise::create(['exam_id' => $examen->id, 'exercise_type_id' => $type->id, 'difficulty' => 'B1', 'content' => [], 'questions' => []]);
    UserExerciseAttempt::factory()->create(['user_id' => $dejaPratique->id, 'exercise_id' => $exercice->id]);

    $this->artisan('reminders:send')->expectsOutput('Sent 1 practice reminders.')->assertSuccessful();

    expect((new PracticeReminderNotification(4))->via($abonne))->toBe([WebPushChannel::class]);
});

// ── Acces PrePla Plus active ───────────────────────────────────────────

test('une activation PrePla Plus previent le telephone avec la date de fin', function () {
    Notification::fake();
    $awa = npApprenant();
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('admin.activations.store'), ['email' => $awa->email, 'formule' => 'mensuel', 'moyen' => 'orange']);

    Notification::assertSentTo($awa, AccesPlusActiveNotification::class, function ($n) use ($awa) {
        $texte = $n->toWebPush($awa, null)->toArray();

        return abs($n->fin->diffInSeconds($awa->fresh()->premium_until)) < 1
            && $texte['title'] === 'PrePla Plus est activé'
            && str_contains($texte['body'], $awa->fresh()->premium_until->timezone('Africa/Douala')->format('d/m/Y'));
    });
});

test('une activation annulee avec sa transaction ne previent personne', function () {
    Notification::fake();
    $awa = npApprenant();

    try {
        DB::transaction(function () use ($awa) {
            app(ActivationMobileMoney::class)->activer($awa, null, 'mensuel', null, 'fapshi-orange', 6500, 'tr1');
            throw new RuntimeException('echec apres activation');
        });
    } catch (RuntimeException) {
    }

    expect($awa->fresh()->premium_until)->toBeNull();
    Notification::assertNothingSent();
});

// ── Notification de test (php artisan push:test) ───────────────────────

test('push:test ne compte que les appareils acceptes par le relais', function () {
    $awa = npApprenant();
    $awa->updatePushSubscription('https://fcm.googleapis.com/fcm/send/second', 'p', 'a');
    npRelais($awa, [201, 403]);

    $this->artisan('push:test', ['email' => $awa->email])->expectsOutput('Envoi accepte par le relais pour 1 appareil(s) sur 2.')->assertSuccessful();
});

test('push:test echoue si le seul appareil a expire et retire son abonnement', function () {
    $awa = npApprenant();
    npRelais($awa, [410]);

    $this->artisan('push:test', ['email' => $awa->email])->assertFailed();
    expect($awa->pushSubscriptions()->count())->toBe(0);
});

test('push:test explique pourquoi rien ne part', function () {
    Notification::fake();
    npApprenant(abonne: false);

    $this->artisan('push:test', ['email' => 'inconnu@exemple.cm'])->expectsOutput('Aucun compte avec cet e-mail.')->assertFailed();
    $this->artisan('push:test', ['email' => 'awa@exemple.cm'])->assertFailed();
    Notification::assertNothingSent();
});
