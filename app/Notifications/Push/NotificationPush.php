<?php

namespace App\Notifications\Push;

use App\Support\MarqueInstance;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

/**
 * Base des notifications push : un titre, un texte, une page a ouvrir au clic.
 * Volontairement sans ShouldQueue (voir App\Services\NotificationsPush).
 * Le nom « PrePla » est remplace par celui de l'instance (marque blanche).
 */
abstract class NotificationPush extends Notification
{
    abstract public function titre(): string;

    abstract public function texte(): string;

    abstract public function url(): string;

    /** Regroupe les notifications d'un meme type : la plus recente remplace l'ancienne. */
    public function etiquette(): string
    {
        return 'prepla-'.strtolower(class_basename($this));
    }

    public function via(object $notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush(object $notifiable, $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title(MarqueInstance::texte($this->titre()))
            ->body(MarqueInstance::texte($this->texte()))
            ->icon(config('marque.icone_192'))
            ->badge(config('marque.icone_192'))
            ->tag($this->etiquette())
            ->data(['url' => $this->url()])
            ->options(['TTL' => 86400, 'urgency' => 'normal']);
    }
}
