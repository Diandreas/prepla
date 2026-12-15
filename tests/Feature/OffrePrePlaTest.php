<?php

use App\Http\Middleware\EnsureExerciseQuota;
use App\Models\CenterUser;
use App\Models\Exam;
use App\Models\ExamSection;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\Language;
use App\Models\LanguageCenter;
use App\Models\User;
use App\Models\UserExerciseAttempt;
use App\Models\UserProfile;
use App\Services\Billing\OffrePrePla;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * L'offre PrePla : plus d'essai, « Choisis ta formule » apres l'onboarding,
 * et des essais offerts (epreuve blanche, correction IA, outils IA) avant le
 * Premium. Jamais pour un membre de centre ni sur une marque blanche.
 */
beforeEach(function () {
    $this->withoutVite();

    $language = Language::create(['slug' => 'italian', 'name' => 'Italien', 'native_name' => 'Italiano', 'flag' => '🇮🇹']);
    $this->exam = Exam::create(['language_id' => $language->id, 'slug' => 'cils', 'name' => 'CILS']);
    $section = ExamSection::create(['exam_id' => $this->exam->id, 'slug' => 'scritta', 'name' => 'Scritta', 'skill_type' => 'writing']);
    $this->typeEcrit = ExerciseType::create(['section_id' => $section->id, 'slug' => 'essay', 'name' => 'Essay', 'skill_type' => 'writing', 'component_key' => 'essay']);
    $this->typeQcm = ExerciseType::create(['section_id' => $section->id, 'slug' => 'mcq', 'name' => 'MCQ', 'skill_type' => 'reading', 'component_key' => 'mcq']);
    $this->ecrit = Exercise::create(['exercise_type_id' => $this->typeEcrit->id, 'exam_id' => $this->exam->id, 'content' => [], 'questions' => [], 'difficulty' => 'A2']);
    $this->qcm = Exercise::create(['exercise_type_id' => $this->typeQcm->id, 'exam_id' => $this->exam->id, 'content' => [], 'questions' => [], 'difficulty' => 'A2']);
});

function apprenantLibre(array $profil = []): User
{
    $user = User::factory()->create();
    UserProfile::factory()->create(array_merge([
        'user_id' => $user->id,
        'onboarding_completed_at' => now(),
        'trial_ends_at' => null,
        'target_exam_id' => test()->exam->id,
    ], $profil));

    return $user->fresh();
}

function eleveDeCentre(): User
{
    $user = apprenantLibre();
    $centre = LanguageCenter::create(['name' => 'Centre', 'slug' => 'centre-'.uniqid(), 'seats_limit' => 50, 'is_active' => true]);
    CenterUser::create(['center_id' => $centre->id, 'user_id' => $user->id, 'role' => 'student', 'joined_at' => now()]);

    return $user->fresh();
}

function marqueBlanche(): void
{
    config(['marque.nom' => 'Ascona', 'marque.examens' => ['cils', 'celi']]);
}

test("l'inscription sur PrePla ne donne plus d'essai", function () {
    $this->post('/register', [
        'name' => 'Nouvel Apprenant',
        'email' => 'nouveau@exemple.cm',
        'phone' => '+237 690 00 00 00',
        'password' => 'motdepasse-solide-1',
        'password_confirmation' => 'motdepasse-solide-1',
    ]);

    $user = User::where('email', 'nouveau@exemple.cm')->firstOrFail();
    expect($user->profile->trial_ends_at)->toBeNull()
        ->and($user->hasPremiumAccess())->toBeFalse();
});

test("une marque blanche garde l'essai de 7 jours", function () {
    marqueBlanche();

    $this->post('/register', [
        'name' => 'Eleve Ascona',
        'email' => 'eleve@exemple.cm',
        'phone' => '+237 690 00 00 01',
        'password' => 'motdepasse-solide-1',
        'password_confirmation' => 'motdepasse-solide-1',
    ]);

    expect(User::where('email', 'eleve@exemple.cm')->firstOrFail()->profile->trial_ends_at)->not->toBeNull();
});

test("la page « Choisis ta formule » s'affiche pour l'apprenant gratuit de PrePla", function () {
    $this->actingAs(apprenantLibre())
        ->get(route('formule', ['raison' => 'bienvenue']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('formule')
            ->where('raison', 'bienvenue')
            ->where('prix.mensuel', config('prepla.mobile_money.prix.mensuel'))
            ->where('gratuit.exercicesParJour', EnsureExerciseQuota::DAILY_FREE_LIMIT)
            ->where('examen', 'CILS'));
});

test("la page de formule n'est jamais montree a un eleve de centre, a un abonne ni sur une marque blanche", function () {
    $this->actingAs(eleveDeCentre())->get(route('formule'))->assertRedirect(route('dashboard'));

    $premium = apprenantLibre(['trial_ends_at' => now()->addDays(3)]);
    $this->actingAs($premium)->get(route('formule'))->assertRedirect(route('dashboard'));

    marqueBlanche();
    $this->actingAs(apprenantLibre())->get(route('formule'))->assertRedirect(route('dashboard'));
});

test('la limite du jour mene a la page de formule', function () {
    $user = apprenantLibre();
    UserExerciseAttempt::factory()->count(EnsureExerciseQuota::DAILY_FREE_LIMIT)->create(['user_id' => $user->id, 'exercise_id' => $this->qcm->id]);

    $this->actingAs($user)
        ->get(route('exercise.show', $this->qcm))
        ->assertRedirect(route('formule', ['raison' => 'quota']));
});

test("apres les corrections IA offertes, l'ecrit mene a la page de formule mais le QCM reste ouvert", function () {
    $user = apprenantLibre();
    UserExerciseAttempt::factory()->count(OffrePrePla::offert(OffrePrePla::CORRECTION))->create([
        'user_id' => $user->id, 'exercise_id' => $this->ecrit->id, 'created_at' => now()->subDays(2),
    ]);

    expect(OffrePrePla::restant($user, OffrePrePla::CORRECTION))->toBe(0);

    $this->actingAs($user)
        ->get(route('exercise.show', $this->ecrit))
        ->assertRedirect(route('formule', ['raison' => 'correction']));

    $this->actingAs($user)
        ->get(route('exercise.show', $this->qcm))
        ->assertOk();
});

test("l'eleve d'un centre n'est jamais limite sur l'ecrit", function () {
    $user = eleveDeCentre();
    UserExerciseAttempt::factory()->count(10)->create(['user_id' => $user->id, 'exercise_id' => $this->ecrit->id, 'created_at' => now()->subDays(2)]);

    expect(OffrePrePla::bloque($user, OffrePrePla::CORRECTION))->toBeFalse();
    $this->actingAs($user)->get(route('exercise.show', $this->ecrit))->assertOk();
});

test("l'epreuve blanche offerte est comptee, puis reservee au Premium", function () {
    $user = apprenantLibre();

    expect(OffrePrePla::restant($user, OffrePrePla::EPREUVE))->toBe(1);
    OffrePrePla::noter($user, OffrePrePla::EPREUVE);
    expect(OffrePrePla::restant($user, OffrePrePla::EPREUVE))->toBe(0);

    $this->actingAs($user)
        ->get(route('practice.simulate', $this->exam))
        ->assertRedirect(route('formule', ['raison' => 'epreuve']));
});

test('les outils IA offerts sont comptes, puis reserves au Premium (ecran et appel JSON)', function () {
    $user = apprenantLibre();
    foreach (range(1, OffrePrePla::offert(OffrePrePla::OUTIL)) as $_) {
        OffrePrePla::noter($user, OffrePrePla::OUTIL);
    }

    $this->actingAs($user)
        ->get(route('ai-tools.writing-corrector'))
        ->assertRedirect(route('formule', ['raison' => 'outil']));

    $this->actingAs($user)
        ->postJson(route('ai-tools.explainer.ask'), ['messages' => [['role' => 'user', 'content' => 'Ciao']]])
        ->assertStatus(402)
        ->assertJsonPath('formule', route('formule', ['raison' => 'outil']));
});

test("rien n'est compte pour un abonne ni pour un membre de centre", function () {
    $premium = apprenantLibre(['trial_ends_at' => now()->addDays(3)]);
    OffrePrePla::noter($premium, OffrePrePla::OUTIL);
    OffrePrePla::noter(eleveDeCentre(), OffrePrePla::EPREUVE);

    expect(\Illuminate\Support\Facades\DB::table('usages_offerts')->count())->toBe(0);
});

test("la donnee partagee « offre » ne concerne que l'apprenant gratuit de PrePla", function () {
    $libre = apprenantLibre();
    UserExerciseAttempt::factory()->create(['user_id' => $libre->id, 'exercise_id' => $this->qcm->id]);

    $this->actingAs($libre)->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('offre.exercicesParJour', 3)
            ->where('offre.exercicesRestants', 2)
            ->where('offre.epreuvesRestantes', 1));

    $this->actingAs(eleveDeCentre())->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('offre', null));
});
