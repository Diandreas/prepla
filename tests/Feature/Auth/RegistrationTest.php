<?php

test('registration screen can be rendered', function () {
    $response = $this->get('/register');

    $response->assertStatus(200);
});

test('new users can register', function () {
    $response = $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'phone' => '+237 6 55 44 33 22',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('onboarding.native-language', absolute: false));
});

// La seance dure 2 h : sans « se souvenir de moi », un apprenant revenu plus
// tard etait renvoye vers la connexion au premier clic (« Mes mots »).
test('une inscription garde l appareil connecte', function () {
    $response = $this->post('/register', [
        'name' => 'Test User',
        'email' => 'reste-connecte@example.com',
        'phone' => '+237 6 55 44 33 21',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $nom = \Illuminate\Support\Facades\Auth::guard('web')->getRecallerName();
    expect(collect($response->headers->getCookies())->contains(fn ($c) => $c->getName() === $nom))->toBeTrue();
    expect(\App\Models\User::where('email', 'reste-connecte@example.com')->value('remember_token'))->not->toBeNull();
});
