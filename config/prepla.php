<?php

/*
 * Reglages propres a PrePla, hors fournisseurs (voir services.php).
 */

return [

    'generation' => [

        /*
         * La verification « a l'aveugle » d'un exercice genere : un second
         * appel a l'IA resout l'exercice SANS la cle, et l'exercice est refuse
         * si sa reponse differe de la reponse marquee ou s'il trouve deux
         * bonnes options. Releve en production : des reponses marquees justes
         * qui etaient fausses (#464, #2287), des associations a deux bonnes
         * reponses (#581). Cela double le nombre d'appels par exercice ecrit.
         *
         * Activee par defaut. Les tests la coupent (phpunit.xml) et la
         * rallument explicitement la ou ils la verifient.
         */
        'verification_aveugle' => (bool) env('PREPLA_VERIFICATION_AVEUGLE', true),

        /*
         * Prepare la lecon suivante juste apres la reponse HTTP, quand une lecon ou
         * une pratique se termine : l'ouverture de la lecon suivante devient
         * instantanee (seuil de Doherty). Les tests la coupent (phpunit.xml)
         * pour ne pas appeler l'IA, et la rallument la ou ils la verifient.
         */
        'prefetch_lecon_suivante' => (bool) env('PREPLA_PREFETCH_LECON', true),

    ],

    /*
     * Paiement par Mobile Money, active a la main : l'apprenant paie, envoie la
     * capture sur WhatsApp, et l'equipe ouvre son acces depuis /admin/activations.
     * Les prix se changent dans le .env, sans redeployer.
     */
    'mobile_money' => [
        'orange' => env('MOBILE_MONEY_ORANGE', '693427913'),
        'mtn' => env('MOBILE_MONEY_MTN', '683735889'),
        // Numero WhatsApp au format international, sans « + » (lien wa.me).
        'whatsapp' => env('MOBILE_MONEY_WHATSAPP', '237693427913'),
        // 7 500 FCFA le mois : le prix public. Les delegues le barrent pour leur
        // prix reduit (« 6 500 FCFA au lieu de 7 500 FCFA ») ; a 6 500 par defaut,
        // leur reduction annoncee etait fausse.
        'prix' => [
            'mensuel' => (int) env('MOBILE_MONEY_PRIX_MENSUEL', 7500),
            'annuel' => (int) env('MOBILE_MONEY_PRIX_ANNUEL', 60000),
        ],
    ],

    // L'offre PrePla (App\Services\Billing\OffrePrePla) : ce qu'un apprenant
    // independant sans abonnement peut essayer avant de payer. Jamais applique
    // aux membres d'un centre ni sur une instance en marque blanche.
    'offre' => [
        // Epreuves blanches completes (Pratiquer -> Epreuve blanche).
        'epreuves_offertes' => (int) env('OFFRE_EPREUVES_OFFERTES', 1),
        // Exercices d'ecrit et d'oral corriges par l'IA.
        'corrections_ia_offertes' => (int) env('OFFRE_CORRECTIONS_IA_OFFERTES', 3),
        // Outils IA : correcteur de redaction, tuteur, generateur d'exercices.
        'outils_ia_offerts' => (int) env('OFFRE_OUTILS_IA_OFFERTS', 5),
    ],

];
