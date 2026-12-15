<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class WelcomeMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public User $user) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->essai()
                ? \App\Support\MarqueInstance::texte('Bienvenue sur PrePla — votre essai de 7 jours commence maintenant')
                : \App\Support\MarqueInstance::texte('Bienvenue sur PrePla — votre préparation commence maintenant'),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.welcome',
            with: [
                'userName'    => $this->user->name,
                'dashboardUrl' => url(route('dashboard')),
                // Plus d'essai sur PrePla meme (OffrePrePla) : le message presente
                // alors les deux formules, prix en FCFA.
                'trialDays'   => $this->essai() ? 7 : null,
                'prix'        => config('prepla.mobile_money.prix'),
                'formuleUrl'  => url(route('formule', ['raison' => 'bienvenue'])),
            ],
        );
    }

    private function essai(): bool
    {
        return $this->user->profile?->trial_ends_at !== null;
    }

    public function attachments(): array
    {
        return [];
    }
}
