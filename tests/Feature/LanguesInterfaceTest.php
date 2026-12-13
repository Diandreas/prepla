<?php

use App\Models\Exam;
use App\Models\Language;
use App\Models\User;
use App\Models\UserProfile;
use App\Support\LanguesInterface;

/**
 * Deux langues d'interface par apprenant : sa langue maternelle (francais ou
 * anglais) et la langue qu'il apprend. Quelqu'un qui apprend l'allemand ne met
 * pas son interface en chinois.
 */
function apprenantQuiApprend(string $slug, string $maternelle, ?string $interface = null): User
{
    $langue = Language::firstOrCreate(['slug' => $slug], ['name' => ucfirst($slug), 'native_name' => ucfirst($slug), 'flag' => 'x']);
    $exam = Exam::firstOrCreate(['slug' => 'examen-'.$slug], ['language_id' => $langue->id, 'name' => 'Examen '.$slug]);
    $user = User::factory()->create();
    UserProfile::create([
        'user_id' => $user->id, 'target_exam_id' => $exam->id,
        'native_language' => $maternelle, 'interface_language' => $interface ?? 'fr',
        'onboarding_completed_at' => now(),
    ]);

    return $user->fresh();
}

test('un francophone qui apprend l allemand choisit entre le francais et l allemand', function () {
    $user = apprenantQuiApprend('german', 'Français');

    expect(LanguesInterface::pourFront($user))->toBe([
        'maternelle' => 'fr', 'apprise' => 'de', 'proposees' => ['fr', 'de'], 'active' => 'fr',
    ]);
});

test('un anglophone qui apprend le chinois choisit entre l anglais et le chinois', function () {
    $user = apprenantQuiApprend('chinese', 'English', 'zh');

    expect(LanguesInterface::pourFront($user))->toMatchArray([
        'maternelle' => 'en', 'apprise' => 'zh', 'proposees' => ['en', 'zh'], 'active' => 'zh',
    ]);
});

test('une langue qui n est ni la maternelle ni l apprise n est pas affichee', function () {
    // Choisie avant un changement d'examen : on revient a la langue maternelle.
    $user = apprenantQuiApprend('italian', 'Français', 'zh');

    expect(LanguesInterface::active($user->profile))->toBe('fr');
});

test('qui apprend sa propre langue ou n a pas d examen garde le francais et l anglais', function () {
    $sansExamen = User::factory()->create();
    UserProfile::create(['user_id' => $sansExamen->id, 'native_language' => 'English']);

    expect(LanguesInterface::proposees($sansExamen->fresh()->profile))->toBe(['en', 'fr'])
        ->and(LanguesInterface::proposees(apprenantQuiApprend('english', 'English')->profile))->toBe(['en', 'fr'])
        ->and(LanguesInterface::proposees(apprenantQuiApprend('french', 'Français')->profile))->toBe(['fr', 'en']);
});

test('le choix de l en-tete accepte la langue apprise et refuse une troisieme langue', function () {
    $user = apprenantQuiApprend('spanish', 'Français');

    $this->actingAs($user)->patch(route('langue.interface'), ['langue' => 'es'])->assertSessionHasNoErrors();
    expect($user->profile->fresh()->interface_language)->toBe('es');

    $this->actingAs($user)->patch(route('langue.interface'), ['langue' => 'zh'])->assertSessionHasErrors('langue');
    expect($user->profile->fresh()->interface_language)->toBe('es');
});

test('les pages recoivent les deux langues de l apprenant', function () {
    $this->withoutVite();
    $user = apprenantQuiApprend('italian', 'English', 'it');

    $this->actingAs($user)->get(route('dictionary.index'))
        ->assertInertia(fn ($page) => $page
            ->where('languesInterface.proposees', ['en', 'it'])
            ->where('languesInterface.active', 'it'));
});

test('a l inscription, la langue maternelle met l interface dans cette langue', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('onboarding.native-language.store'), ['native_language' => 'English']);

    expect($user->profile()->first()->interface_language)->toBe('en');
});

test('sur une ecole d allemand, le personnel garde aussi l allemand', function () {
    config(['marque.langue_defaut' => 'de']);
    $personnel = User::factory()->create();
    UserProfile::create(['user_id' => $personnel->id, 'native_language' => 'Français']);

    expect(LanguesInterface::proposees($personnel->fresh()->profile))->toBe(['fr', 'en', 'de']);
});
