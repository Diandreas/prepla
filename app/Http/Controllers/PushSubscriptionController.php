<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    private const SUBSCRIPTION_RULES = [
        'endpoint' => 'required|string|url:https|max:500',
        'keys.auth' => 'required|string|max:255',
        'keys.p256dh' => 'required|string|max:255',
    ];

    public function status(Request $request)
    {
        $validated = $request->validate(self::SUBSCRIPTION_RULES);

        // Un navigateur partagé peut déjà être abonné pour un autre compte.
        // Cette lecture ne doit jamais transférer l'abonnement.
        $subscribed = $request->user()->pushSubscriptions()
            ->where('endpoint', $validated['endpoint'])
            ->where('public_key', $validated['keys']['p256dh'])
            ->where('auth_token', $validated['keys']['auth'])
            ->exists();

        return response()->json(['subscribed' => $subscribed]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate(self::SUBSCRIPTION_RULES);

        $request->user()->updatePushSubscription(
            $validated['endpoint'],
            $validated['keys']['p256dh'],
            $validated['keys']['auth']
        );

        return response()->json(['status' => 'subscribed']);
    }

    public function destroy(Request $request)
    {
        $validated = $request->validate(['endpoint' => self::SUBSCRIPTION_RULES['endpoint']]);
        $deleted = $request->user()->pushSubscriptions()
            ->where('endpoint', $validated['endpoint'])
            ->delete();

        return response()->json(['status' => 'unsubscribed', 'deleted' => $deleted > 0]);
    }
}
