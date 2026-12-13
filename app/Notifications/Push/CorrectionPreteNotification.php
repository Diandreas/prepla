<?php

namespace App\Notifications\Push;

/** Un enseignant a corrige une production (redaction, prise de parole) de l'eleve. */
class CorrectionPreteNotification extends NotificationPush
{
    public function __construct(
        public readonly string $lien,
        public readonly ?string $enseignant = null,
    ) {}

    public function titre(): string
    {
        return 'Ta correction est prête';
    }

    public function texte(): string
    {
        return $this->enseignant
            ? "{$this->enseignant} a corrigé ta production. Viens voir sa note et ses conseils."
            : 'Ton enseignant a corrigé ta production. Viens voir sa note et ses conseils.';
    }

    public function url(): string
    {
        return $this->lien;
    }
}
