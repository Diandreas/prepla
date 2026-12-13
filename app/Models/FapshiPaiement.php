<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Une tentative de paiement PrePla Plus par Fapshi (voir PaiementsFapshi).
 */
class FapshiPaiement extends Model
{
    protected $table = 'fapshi_paiements';

    public const OUVERTS = ['CREATED', 'PENDING'];

    public const FINAUX = ['SUCCESSFUL', 'FAILED', 'EXPIRED'];

    protected $fillable = [
        'user_id', 'external_id', 'trans_id', 'formule', 'montant', 'statut', 'lien', 'medium',
        'revenu', 'financial_trans_id', 'note', 'payload', 'activation_manuelle_id', 'verifie_le', 'expire_le',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'montant' => 'integer',
            'revenu' => 'integer',
            'verifie_le' => 'datetime',
            'expire_le' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function activation(): BelongsTo
    {
        return $this->belongsTo(ActivationManuelle::class, 'activation_manuelle_id');
    }

    /** Encore payable : lien cree, pas de paiement final, moins de 24 h. */
    public function estOuvert(): bool
    {
        return in_array($this->statut, self::OUVERTS, true) && $this->expire_le->isFuture();
    }

    public function estFinal(): bool
    {
        return in_array($this->statut, self::FINAUX, true);
    }
}
