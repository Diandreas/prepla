<?php

namespace App\Notifications\Push;

use Carbon\CarbonInterface;

/** L'acces PrePla Plus vient d'etre ouvert ou prolonge (Fapshi ou activation manuelle). */
class AccesPlusActiveNotification extends NotificationPush
{
    public function __construct(public readonly CarbonInterface $fin) {}

    public function titre(): string
    {
        return 'PrePla Plus est activé';
    }

    public function texte(): string
    {
        return 'Merci ! Ton accès est ouvert jusqu’au '.$this->fin->copy()->timezone('Africa/Douala')->format('d/m/Y').'. Bonne préparation.';
    }

    public function url(): string
    {
        return route('dashboard');
    }
}
