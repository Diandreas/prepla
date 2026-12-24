<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\PracticeReminderNotification;
use App\Services\NotificationsPush;
use Illuminate\Console\Command;

class SendPracticeReminders extends Command
{
    protected $signature = 'reminders:send';

    protected $description = 'Rappel push du soir aux apprenants qui n\'ont pas pratique aujourd\'hui';

    public function handle(): void
    {
        // Seulement ceux qui ont active les notifications sur au moins un
        // appareil : pas de rappel par e-mail, pour rester discret.
        $users = User::with('profile')
            ->whereHas('pushSubscriptions')
            ->whereHas('profile', fn ($q) => $q->whereNotNull('onboarding_completed_at'))
            // Le personnel d'un centre n'a pas de parcours a suivre : un enseignant
            // recevait « va pratiquer » chaque soir depuis que son inscription est
            // marquee faite.
            ->whereDoesntHave('centerMembership', fn ($q) => $q->whereIn('role', ['center_admin', 'teacher']))
            ->whereDoesntHave('exerciseAttempts', fn ($q) => $q->whereDate('created_at', today()))
            ->lazyById(100);

        $count = 0;
        foreach ($users as $user) {
            // Un abonnement expire ou invalide ne stoppe pas l'envoi aux suivants.
            if (NotificationsPush::envoyer($user, new PracticeReminderNotification($user->profile?->streak_current ?? 0))) {
                $count++;
            }
        }

        $this->info("Sent {$count} practice reminders.");
    }
}
