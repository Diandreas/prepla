# Paiement PrePla Plus par Fapshi (Orange Money et MTN MoMo)

Avec Fapshi, l'apprenant paie lui-même sur une page sécurisée de Fapshi. Son accès PrePla Plus s'ouvre tout seul dès que le paiement est confirmé. Tu n'as plus de capture WhatsApp à vérifier.

Le paiement manuel par WhatsApp reste affiché en dessous, en secours.

## 1. Avant de commencer

1. Crée un compte sur https://dashboard.fapshi.com.
2. Fais activer le compte (onglet Account, formulaire KYC). Il faut une pièce camerounaise valide : CNI, passeport ou récépissé. Compte 48 h environ.
3. Crée un **service de collecte** dans le tableau de bord. Il te donne un **API User** et une **API Key**.
   - La clé live ne s'affiche **qu'une seule fois** : copie-la tout de suite dans un endroit sûr.
   - N'active **pas** les payouts sur ce service : un service avec payouts ne peut plus encaisser.

## 2. Où mettre les clés

Les clés vont **uniquement** dans le fichier `.env` du serveur. Jamais dans le code, jamais dans Git, jamais dans le navigateur.

```
FAPSHI_ENV=sandbox            # sandbox pour tester, live pour le vrai argent
FAPSHI_API_USER=...
FAPSHI_API_KEY=...
FAPSHI_WEBHOOK_SECRET=...     # une longue phrase secrète que tu inventes
FAPSHI_TIMEOUT=20             # facultatif : délai max d'un appel à Fapshi, en secondes
```

`FAPSHI_TIMEOUT` vaut 20 secondes par défaut. Plus il est court, plus un appel lent finit en « pas de réponse » (PrePla cherche alors la transaction au lieu d'en créer une autre). Le verrou contre le double clic s'adapte tout seul à ce délai.

Puis, sur le serveur :

```
php artisan config:clear
php artisan migrate
php artisan prepla:check
```

Sans `FAPSHI_API_USER` ou `FAPSHI_API_KEY`, le bouton Fapshi est masqué. Seul le paiement par WhatsApp reste alors proposé.

## 3. Le webhook (obligatoire)

Dans le tableau de bord, sur ton service, renseigne :

- l'URL du webhook : `https://ton-domaine/fapshi/webhook` (toujours en **https**) ;
- le secret du webhook : **la même valeur** que `FAPSHI_WEBHOOK_SECRET`.

Le tableau de bord n'indique pas si un secret est déjà défini. En cas de doute, redéfinis-le.

En production, un webhook reçu alors que `FAPSHI_WEBHOOK_SECRET` est vide est refusé.

Même avec un webhook valide, PrePla redemande toujours le statut à Fapshi avant d'ouvrir l'accès. Un faux message ne peut donc rien ouvrir.

## 4. Le cron doit tourner

Fapshi n'envoie chaque webhook **qu'une fois**, sans nouvel essai. La commande `fapshi:verifier` passe toutes les 10 minutes pour rattraper les oublis. Elle :

- relit pendant 48 h tous les liens pas encore activés, même ceux en échec (Fapshi laisse réessayer 24 h sur le même lien) ;
- ouvre l'accès des paiements confirmés ;
- marque expirés les liens de plus de 26 h, seulement après une lecture réussie chez Fapshi ;
- retrouve les paiements dont la réponse de Fapshi s'était perdue ;
- affiche un avertissement s'il reste des paiements « à vérifier » (voir plus bas).

Vérifie que le planificateur Laravel tourne (`* * * * * php artisan schedule:run`). Tu peux aussi lancer `php artisan fapshi:verifier` à la main.

## 5. Tester en sandbox

Avec `FAPSHI_ENV=sandbox` et les clés sandbox, utilise ces numéros sur la page Fapshi :

| Opérateur | Paiement réussi | Paiement échoué |
|---|---|---|
| Orange Money | 690000000 | 690000001 |
| MTN MoMo | 670000000 | 670000001 |

Tout autre numéro donne un résultat au hasard.

## 6. Passer en live

1. `FAPSHI_ENV=live`, puis les clés **live** du service (les clés de test commencent par `FAK_TEST_`).
2. `php artisan config:clear`.
3. Reconfigure le webhook et son secret sur le service **live**.
4. Fais un vrai petit paiement (par exemple avec un code promo qui baisse le prix ; le minimum Fapshi est de 100 FCFA).
5. `php artisan prepla:check` : la commande avertit si le secret manque, si la clé ne correspond pas à l'environnement, ou si `APP_URL` n'est pas en https.

## 7. Bon à savoir

- **Liste blanche d'IP** : n'en mets aucune si l'adresse IP du serveur peut changer. Sinon, la création des paiements sera refusée.
- **Frais** : Fapshi garde 3 % de chaque paiement. Le montant reçu est enregistré dans la colonne `revenu`.
- **Remboursement** : Fapshi n'a pas de remboursement automatique. Rembourse depuis un service payout séparé (ou à la main), puis annule l'activation dans admin/activations.
- **Activations** : chaque paiement Fapshi crée une ligne dans admin/activations, avec l'auteur « Fapshi » et le moyen `fapshi-orange` ou `fapshi-mtn`. La référence est le transId Fapshi.
- **Paiement à vérifier** : si un paiement est réussi mais ne correspond pas (montant ou identifiant), l'accès n'est **pas** ouvert. Le log contient une erreur critique, et la colonne `note` de `fapshi_paiements` commence par `a_verifier`. `php artisan prepla:check` et `php artisan fapshi:verifier` le signalent aussi. Vérifie alors dans le tableau de bord Fapshi, puis active à la main si tout va bien.
- **Choix de l'opérateur** : l'apprenant choisit Orange Money ou MTN MoMo sur la page Fapshi, pas dans PrePla (initiate-pay ne prend pas d'opérateur). Le paiement direct sur le téléphone (`direct-pay`) n'est pas utilisé : il est désactivé par défaut en live et ses demandes n'expirent jamais.
- **Support Fapshi** : support@fapshi.com.
