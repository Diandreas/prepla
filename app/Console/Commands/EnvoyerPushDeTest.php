<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\Push\NotificationDeTest;
use App\Services\NotificationsPush;
use Illuminate\Console\Command;

/** Verifie qu'un telephone recoit les notifications : php artisan push:test eleve@exemple.cm */
class EnvoyerPushDeTest extends Command
{
    protected $signature = 'push:test {email : e-mail du compte qui a active les notifications}';

    protected $description = 'Envoie une notification push de test aux appareils d\'un compte';

    public function handle(): int
    {
        $compte = User::where('email', $this->argument('email'))->first();
        if (! $compte) {
            $this->error('Aucun compte avec cet e-mail.');

            return self::FAILURE;
        }

        $appareils = $compte->pushSubscriptions()->count();
        if ($appareils === 0) {
            $this->warn('Ce compte n\'a active les notifications sur aucun appareil (Profil > Rappels).');

            return self::FAILURE;
        }

        $acceptes = NotificationsPush::envoyerAuxAppareils($compte, new NotificationDeTest);
        $restants = $compte->pushSubscriptions()->count();
        if ($restants < $appareils) {
            $this->warn(($appareils - $restants).' abonnement(s) expire(s) supprime(s) : reactiver les notifications sur cet appareil.');
        }
        if (! $acceptes) {
            $this->error('Aucun envoi accepte par le relais. Voir storage/logs/laravel.log.');

            return self::FAILURE;
        }
        $this->info("Envoi accepte par le relais pour {$acceptes} appareil(s) sur {$appareils}.");

        return self::SUCCESS;
    }
}
