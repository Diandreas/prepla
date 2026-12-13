<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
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
    public static function envoyer(?User $compte, Notification $notification): bool
    {
        if ($compte === null || ! $compte->pushSubscriptions()->exists()) {
            return false;
        }

        try {
            $compte->notify($notification);

            return true;
        } catch (Throwable $e) {
            Log::warning('Notification push non envoyee', [
                'user_id' => $compte->id,
                'notification' => class_basename($notification),
                'erreur' => $e->getMessage(),
            ]);

            return false;
        }
    }
}
