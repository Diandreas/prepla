<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'http' => [
        'ca_bundle' => env('HTTP_CA_BUNDLE'),
    ],

    'mistral' => [
        'api_key' => env('MISTRAL_API_KEY'),
        'base_url' => 'https://api.mistral.ai/v1',
    ],

    'forvo' => [
        'key' => env('FORVO_API_KEY'),
    ],

    // Voix a deux locuteurs pour les dialogues d'ecoute. Sans cle, le service
    // se declare indisponible et Deepgram continue de tout lire : rien ne casse.
    'elevenlabs' => [
        'api_key' => env('ELEVENLABS_API_KEY'),
    ],

    'deepgram' => [
        'api_key' => env('DEEPGRAM_API_KEY'),
    ],

    'stripe' => [
        // Un identifiant de tarif n'existe que dans le mode où il a été créé : codés
        // en dur, ils faisaient tomber le paiement en 500 (« No such price ») dès que
        // les clés passaient en mode réel. Chaque environnement pointe vers les siens.
        //
        // Aucun repli ici, volontairement : une valeur par défaut ramenait en silence
        // des identifiants d'un autre mode dès que le .env manquait — le défaut même
        // qu'on voulait supprimer, mais devenu invisible. Sans variable définie, la
        // page annonce les montants de référence, le paiement refuse proprement, et
        // `php artisan prepla:check` le signale.
        'prices' => [
            'monthly' => env('STRIPE_PRICE_MONTHLY'),
            'annual' => env('STRIPE_PRICE_ANNUAL'),
        ],
    ],

    // Fapshi : paiement Orange Money et MTN MoMo par une page securisee
    // (initiate-pay). Sans api_user ET api_key, le bouton n'apparait pas et
    // seul le paiement manuel par WhatsApp reste propose. Les cles ne vivent
    // QUE dans le .env du serveur, jamais dans le code ni dans le navigateur.
    'fapshi' => [
        'env' => env('FAPSHI_ENV', 'sandbox'), // sandbox | live
        'api_user' => env('FAPSHI_API_USER'),
        'api_key' => env('FAPSHI_API_KEY'),
        // Le meme secret que dans le tableau de bord Fapshi (en-tete x-wh-secret).
        'webhook_secret' => env('FAPSHI_WEBHOOK_SECRET'),
        'base_url' => env('FAPSHI_ENV', 'sandbox') === 'live' ? 'https://live.fapshi.com' : 'https://sandbox.fapshi.com',
        'timeout' => (int) env('FAPSHI_TIMEOUT', 20),
    ],

    'google' => [
        'client_id'     => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect'      => env('GOOGLE_REDIRECT_URI', env('APP_URL') . '/auth/google/callback'),
    ],

    // Google Drive des centres (docs/google-drive-centres.md). Sans client_id et
    // client_secret, la fonction est masquee partout.
    // A defaut de GOOGLE_DRIVE_*, on reprend le client OAuth de la connexion
    // Google (GOOGLE_CLIENT_*) : c'est le meme projet Google Cloud, il suffit d'y
    // declarer les adresses de retour /center/google/callback et /center/google/retour.
    // Sans api_key, le Picker est masque ; l'envoi vers le Drive marche quand meme.
    'google_drive' => [
        'client_id' => env('GOOGLE_DRIVE_CLIENT_ID', env('GOOGLE_CLIENT_ID')),
        'client_secret' => env('GOOGLE_DRIVE_CLIENT_SECRET', env('GOOGLE_CLIENT_SECRET')),
        'api_key' => env('GOOGLE_DRIVE_API_KEY'),
        // L'App ID du Picker est le numero du projet : le debut de l'ID client
        // (« 123456789-abc.apps.googleusercontent.com »).
        'app_id' => env('GOOGLE_DRIVE_APP_ID', (function () {
            $client = (string) env('GOOGLE_DRIVE_CLIENT_ID', env('GOOGLE_CLIENT_ID', ''));

            return preg_match('/^(\d+)-/', $client, $m) ? $m[1] : null;
        })()),
    ],
    // Live class (Google Meet REST API v2). Meme application OAuth que Google
    // Drive : GOOGLE_MEET_* si on veut l'ecrire a part, sinon GOOGLE_DRIVE_*.
    // Sans identifiants, le module est masque. Voir docs/live-class.md.
    'google_meet' => [
        'client_id' => env('GOOGLE_MEET_CLIENT_ID', env('GOOGLE_DRIVE_CLIENT_ID', env('GOOGLE_CLIENT_ID'))),
        'client_secret' => env('GOOGLE_MEET_CLIENT_SECRET', env('GOOGLE_DRIVE_CLIENT_SECRET', env('GOOGLE_CLIENT_SECRET'))),
        'redirect' => env('GOOGLE_MEET_REDIRECT_URI', env('APP_URL').'/center/google/retour'),
        // OPEN : qui a le lien entre sans « frapper » ; TRUSTED : les comptes du
        // domaine Workspace et les invites entrent, les autres demandent.
        'access_type' => env('GOOGLE_MEET_ACCESS_TYPE', 'OPEN'),
    ],

    // Live class : salle video Daily.co integree a la page PrePla (fournisseur
    // par defaut). Cle secrete cote serveur seulement, jamais envoyee au navigateur.
    // « daily_key » (minuscules) est accepte en repli. Voir docs/live-class.md.
    'daily' => [
        'api_key' => env('DAILY_API_KEY', env('daily_key')),
        // Sous-domaine Daily (ex. « prepla » pour prepla.daily.co), facultatif :
        // l'URL de la salle est renvoyee par l'API.
        'domaine' => env('DAILY_DOMAINE'),
        // Enregistrement cloud (payant chez Daily) : desactive par defaut.
        'enregistrement' => (bool) env('DAILY_ENREGISTREMENT', false),
        'max_participants' => (int) env('DAILY_MAX_PARTICIPANTS', 60),
    ],

];
