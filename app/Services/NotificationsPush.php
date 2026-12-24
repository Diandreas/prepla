<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
use NotificationChannels\WebPush\Events\NotificationFailed;
use NotificationChannels\WebPush\Events\NotificationSent;
use Throwable;

/**
 * Envoie une notification push (Web Push) aux appareils d'un compte.
 *
 * Sur Android, l'app PrePla est une TWA : elle affiche ces notifications Web
 * Push comme les siennes (delegation des notifications), sans Firebase.
 *
 * Regles :
 * - rien n'est envoye a un compte qui n'a active les notifications sur aucun
 *   appareil (le bouton du profil cree ou supprime l'abonnement) ;
 * - l'envoi est SYNCHRONE : la production n'a pas de processus queue:work, une
 *   notification mise en file n'y partirait jamais ;
 * - une panne du service push ne fait jamais echouer ce qui l'a declenchee
 *   (un paiement, une correction) : l'erreur est seulement notee.
 */
class NotificationsPush
{
    private int $acceptes = 0;

    // WebPushChannel ne lève pas d'exception lorsque le relais refuse un envoi.
    // Le rapport du relais confirme l'acceptation, pas l'affichage sur l'écran.
    public function rapport(NotificationSent|NotificationFailed $event): void
    {
        if ($event instanceof NotificationSent) {
            $this->acceptes++;

            return;
        }

        Log::warning('Notification push refusee par le relais', [
            'user_id' => $event->subscription->subscribable_id,
            'http' => $event->report->getResponse()?->getStatusCode(),
            'expire' => $event->report->isSubscriptionExpired(),
        ]);
    }

    public static function envoyer(?User $compte, Notification $notification): bool
    {
        return self::envoyerAuxAppareils($compte, $notification) > 0;
    }

    public static function envoyerAuxAppareils(?User $compte, Notification $notification): int
    {
        if ($compte === null) {
            return 0;
        }

        $suivi = app(self::class);
        $avant = $suivi->acceptes;
        try {
            // Charger les abonnements à jour sans les sérialiser dans auth.user.
            $destinataire = clone $compte;
            $destinataire->load('pushSubscriptions');
            if ($destinataire->pushSubscriptions->isEmpty()) {
                return 0;
            }

            $destinataire->notify($notification);
        } catch (Throwable $e) {
            Log::warning('Notification push non envoyee', [
                'user_id' => $compte->id,
                'notification' => class_basename($notification),
                'erreur' => $e::class,
            ]);
        }

        return $suivi->acceptes - $avant;
    }
}
