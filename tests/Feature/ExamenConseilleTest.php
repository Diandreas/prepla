<?php

use App\Models\Exam;
use App\Models\Language;
use App\Models\User;
use App\Models\UserProfile;

/*
 * « Je ne sais pas quel examen passer » : l'ecran conseille un examen selon la
 * raison donnee ; le serveur enregistre l'examen et retient la raison.
 */
beforeEach(fn () => $this->withoutVite());

function examenItalien(): Exam
{
    $l = Language::create(['slug' => 'italian', 'name' => 'Italien', 'native_name' => 'Italiano', 'flag' => '🇮🇹', 'is_active' => true]);

    return Exam::create(['language_id' => $l->id, 'slug' => 'cils', 'name' => 'CILS']);
}

test('l examen conseille est enregistre avec la raison de l eleve', function () {
    $u = User::factory()->create();
    $cils = examenItalien();
    $this->actingAs($u)->post(route('onboarding.native-language.store'), ['native_language' => 'Français']);

    $this->post(route('onboarding.exam.store'), ['exam_id' => $cils->id, 'raison' => 'pays'])
        ->assertRedirect(route('onboarding.goal'));

    $profil = UserProfile::where('user_id', $u->id)->first();
    expect($profil->target_exam_id)->toBe($cils->id)
        ->and($profil->learning_preferences)->toMatchArray(['raison_apprentissage' => 'pays', 'examen_conseille' => true]);
});

test('une raison inconnue est refusee', function () {
    $u = User::factory()->create();
    $cils = examenItalien();

    $this->actingAs($u)->post(route('onboarding.exam.store'), ['exam_id' => $cils->id, 'raison' => 'n-importe'])
        ->assertSessionHasErrors('raison');
});

test('choisir soi-meme un examen retire la marque « conseille »', function () {
    $u = User::factory()->create();
    $cils = examenItalien();
    UserProfile::factory()->for($u)->create(['learning_preferences' => ['examen_conseille' => true, 'audio_enabled' => true]]);

    $this->actingAs($u)->post(route('onboarding.exam.store'), ['exam_id' => $cils->id]);

    expect(UserProfile::where('user_id', $u->id)->first()->learning_preferences)->toBe(['audio_enabled' => true]);
});
