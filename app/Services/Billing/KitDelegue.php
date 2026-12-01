<?php

namespace App\Services\Billing;

use App\Models\Delegue;
use App\Support\MarqueInstance;

/**
 * Le kit d'un delegue : son lien, ses prix et le message a partager. La meme
 * source sert la commande delegue:kit et la page du kit (image de statut,
 * video de 15 secondes).
 */
class KitDelegue
{
    /** @return array{nom: string, code: string, lien: string, lien_qr: string, marque: string, reduction: int, prix_normal: int, prix_reduit: int, message: string} */
    public static function pour(Delegue $delegue): array
    {
        $normal = (int) config('prepla.mobile_money.prix.mensuel');
        $reduit = $delegue->prix_mensuel ?: $delegue->prixReduit($normal);
        $barre = $delegue->prix_barre ?: $normal;
        $lien = route('delegue.lien', $delegue->code);
        $marque = MarqueInstance::nom();
        $fcfa = fn (int $n) => number_format($n, 0, ',', ' ').' FCFA';

        $message = "Tu prépares un examen de langue (TCF, DELF, IELTS, TOEFL, Goethe…) ?\n"
            ."Entraîne-toi sur {$marque} : exercices corrigés, examens blancs et suivi de ta progression.\n\n"
            .($reduit < $barre
                ? "Avec mon code *{$delegue->code}*, le mois passe de {$fcfa($barre)} à *{$fcfa($reduit)}*.\n"
                : "Inscris-toi avec mon code *{$delegue->code}*.\n")
            ."Inscris-toi ici : {$lien}";

        return [
            'nom' => $delegue->nom,
            'code' => $delegue->code,
            'lien' => $lien,
            // Le QR code mene directement au paiement apres l'inscription.
            'lien_qr' => $lien.'?abonnement=1',
            'marque' => $marque,
            // Le pourcentage reellement affiche : celui des deux prix.
            'reduction' => $barre > 0 && $reduit < $barre ? (int) round(($barre - $reduit) * 100 / $barre) : 0,
            'prix_normal' => $barre,
            'prix_reduit' => $reduit,
            'message' => $message,
        ];
    }
}
