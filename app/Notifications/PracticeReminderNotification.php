<?php

namespace App\Notifications;

use App\Notifications\Push\NotificationPush;

/**
 * Rappel du soir (reminders:send) : garder sa serie ou faire sa seance du jour.
 *
 * Push seulement, et seulement a ceux qui ont active les notifications. Avant,
 * le rappel partait aussi par e-mail a tous les autres, mais il etait mis en
 * file (ShouldQueue) et la production n'a pas de queue:work : rien ne partait.
 */
class PracticeReminderNotification extends NotificationPush
{
    public function __construct(
        public readonly int $streakDays = 0
    ) {}

    public function titre(): string
    {
        return $this->streakDays > 0 ? 'Ta série t’attend' : 'Ta séance du jour t’attend';
    }

    public function texte(): string
    {
        if ($this->streakDays > 0) {
            $jours = $this->streakDays.' jour'.($this->streakDays > 1 ? 's' : '');

            return "Garde ta série de {$jours} : une courte séance suffit aujourd’hui.";
        }

        return 'Quelques minutes suffisent pour avancer. On s’y met ?';
    }

    public function url(): string
    {
        return route('dashboard');
    }
}
