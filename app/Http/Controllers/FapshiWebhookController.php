<?php

namespace App\Http\Controllers;

use App\Models\FapshiPaiement;
use App\Services\Billing\Fapshi\PaiementsFapshi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Fapshi previent ici quand un paiement devient SUCCESSFUL, FAILED ou EXPIRED.
 *
 * - L'en-tete x-wh-secret est un secret partage (pas une signature) : on le
 *   compare en temps constant.
 * - Le statut du message n'est jamais cru : verifier() le relit chez Fapshi.
 * - Fapshi n'envoie qu'une fois et ne reessaie pas : on repond 200 vite, meme
 *   en cas de souci chez nous (fapshi:verifier rattrape le reste).
 */
class FapshiWebhookController extends Controller
{
    public function __invoke(Request $request, PaiementsFapshi $paiements): JsonResponse
    {
        $secret = (string) config('services.fapshi.webhook_secret');

        if ($secret === '') {
            if (app()->environment('production')) {
                Log::warning('Fapshi : webhook recu mais FAPSHI_WEBHOOK_SECRET est vide, requete refusee.');

                return response()->json(['ok' => false], 403);
            }
        } elseif (! hash_equals($secret, (string) $request->header('x-wh-secret', ''))) {
            return response()->json(['ok' => false], 401);
        }

        $transId = $request->input('transId');
        if (! is_string($transId) || ! preg_match('/^[A-Za-z0-9_-]{1,100}$/', $transId)) {
            return response()->json(['ok' => true]);
        }

        try {
            $paiement = FapshiPaiement::where('trans_id', $transId)->first();
            if ($paiement) {
                $paiements->verifier($paiement, forcer: true);
            }
        } catch (\Throwable $e) {
            Log::error('Fapshi : traitement du webhook impossible', ['trans_id' => $transId, 'message' => $e->getMessage()]);
        }

        return response()->json(['ok' => true]);
    }
}
