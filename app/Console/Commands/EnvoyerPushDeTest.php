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

        if (! NotificationsPush::envoyer($compte, new NotificationDeTest)) {
            $this->error('Envoi impossible : voir storage/logs/laravel.log.');

            return self::FAILURE;
        }

        $restants = $compte->pushSubscriptions()->count();
        $this->info("Notification envoyee a {$appareils} appareil(s).");
        if ($restants < $appareils) {
            $this->warn(($appareils - $restants).' abonnement(s) expire(s) supprime(s) : reactiver les notifications sur cet appareil.');
        }

        return self::SUCCESS;
    }
}
