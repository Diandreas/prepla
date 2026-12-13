<?php

namespace App\Services\Billing\Fapshi;

use RuntimeException;

/**
 * Une reponse d'erreur de Fapshi. Le message est celui renvoye par Fapshi
 * (champ « message »), le code est le code HTTP (0 si le reseau a lache).
 */
class FapshiException extends RuntimeException
{
    public function statutHttp(): int
    {
        return (int) $this->getCode();
    }

    /** 400 ou 404 sur payment-status : la transaction n'existe pas (ce n'est PAS un echec de paiement). */
    public function transactionInconnue(): bool
    {
        return in_array($this->statutHttp(), [400, 404], true);
    }
}
