<?php

use App\Models\User;
use App\Models\UserProfile;
use App\Support\Cecrl;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * La fiche CECRL du proprietaire est LA reference des niveaux : ecrans et IA
 * y lisent les memes descripteurs.
 */
beforeEach(fn () => $this->withoutVite());

test('la fiche decrit les six niveaux, chacun avec son profil et ses trois competences', function () {
    foreach (Cecrl::NIVEAUX as $code) {
        $n = Cecrl::niveau($code);
        expect($n)->not->toBeNull()
            ->and($n['groupe'])->toBe($code[0])
            ->and($n['nom'])->not->toBe('');
        foreach (['profil', 'comprendre', 'parler', 'ecrire'] as $champ) {
            expect(mb_strlen($n[$champ]))->toBeGreaterThan(30, "{$code} {$champ}");
        }
    }
    expect(Cecrl::niveau('B1')['nom'])->toBe('Seuil')
        ->and(Cecrl::niveau('a0')['code'])->toBe('A0')
        ->and(Cecrl::niveau('Z9'))->toBeNull();
});

test('chaque competence de l application lit la bonne colonne de la fiche', function () {
    expect(Cecrl::pourCompetence('B2', 'listening'))->toBe(config('cecrl.niveaux.B2.comprendre'))
        ->and(Cecrl::pourCompetence('B2', 'speaking'))->toBe(config('cecrl.niveaux.B2.parler'))
        ->and(Cecrl::pourCompetence('B2', 'writing'))->toBe(config('cecrl.niveaux.B2.ecrire'))
        ->and(Cecrl::pourCompetence('B2', null))->toBe(config('cecrl.niveaux.B2.profil'));
});

test('la consigne donnee a l IA porte le descripteur du niveau et de la competence', function () {
    $consigne = Cecrl::consigneIa('A2', 'writing');

    expect($consigne)->toContain('CEFR A2')
        ->toContain(config('cecrl.niveaux.A2.profil'))
        ->toContain(config('cecrl.niveaux.A2.ecrire'))
        ->and(Cecrl::consigneIa('inconnu'))->toBe('');
});

test('la page des niveaux s ouvre sans compte et montre les six niveaux', function () {
    $this->get('/niveaux')->assertOk()->assertInertia(fn (Assert $p) => $p
        ->component('niveaux')
        ->has('fiche.niveaux', 6)
        ->where('fiche.niveaux.2.code', 'B1')
        ->where('niveauActuel', null));
});

test('connecte, l apprenant voit son niveau mis en avant', function () {
    $u = User::factory()->create();
    UserProfile::factory()->for($u)->create(['current_level' => 'B2', 'onboarding_completed_at' => now()]);

    $this->actingAs($u)->get('/niveaux')->assertOk()
        ->assertInertia(fn (Assert $p) => $p->where('niveauActuel', 'B2'));
});

test('l etape objectif de l onboarding recoit la fiche', function () {
    $u = User::factory()->create();
    UserProfile::factory()->for($u)->create();

    $this->actingAs($u)->get(route('onboarding.goal'))->assertOk()
        ->assertInertia(fn (Assert $p) => $p->has('cecrl.niveaux', 6)->where('cecrl.niveaux.4.nom', 'Autonome'));
});
