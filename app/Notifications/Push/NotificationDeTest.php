<?php

namespace App\Notifications\Push;

/** Envoyee a la main (php artisan push:test) pour verifier qu'un telephone recoit bien. */
class NotificationDeTest extends NotificationPush
{
    public function titre(): string
    {
        return 'PrePla : notification de test';
    }

    public function texte(): string
    {
        return 'Les notifications fonctionnent sur cet appareil.';
    }

    public function url(): string
    {
        return route('dashboard');
    }
}
