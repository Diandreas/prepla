# PrePla — reprise du travail (pour n'importe quel Claude en CLI)

Dernière mise à jour : 2026-11-15 (soir). Lis ce fichier en entier avant d'agir.

## État au démarrage (vérifié le 2026-11-15 au soir)
- Tout le travail est fusionné dans `main` et poussé sur GitHub. Le dossier `E:\project\prepla` est à jour avec `origin/main`. Travaille ici, sur `main`.
- La prod tourne sur le commit `c4890cc` (déployé le 2026-11-15, sauvegarde `storage/backups/avant-badges-20261115.sqlite`).
- **Google : Drive et Live class sont ACTIFS en prod depuis `c4890cc`.** Ils reprennent le client OAuth de la connexion Google (`GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET`, déjà dans le `.env`) quand `GOOGLE_DRIVE_*` est absent. L'App ID est déduit de l'ID client. Il n'y a pas encore de `GOOGLE_DRIVE_API_KEY` : le Picker reste masqué, mais l'envoi vers le Drive fonctionne. Le propriétaire dit avoir activé les API Drive, Picker et Meet dans son projet Google Cloud.
- **Bloquant au 2026-11-15 :** Google REFUSE les adresses de retour `/center/google/callback` et `/center/google/retour` (redirect_uri_mismatch). Seule `/auth/google/callback` est acceptée. Le propriétaire doit les ajouter dans Google Cloud, rubrique Identifiants, sur le MÊME ID client OAuth que celui de la connexion Google. Tant que ce n'est pas fait, le bouton « Connecter Google » des centres échoue.
- Pour revérifier sans afficher l'identifiant : sur le VPS, lire `GOOGLE_CLIENT_ID` dans le `.env`, puis appeler `https://accounts.google.com/o/oauth2/v2/auth?client_id=…&redirect_uri=…&response_type=code&scope=openid%20email` avec curl. La réponse contient `authError` ou `redirect_uri_mismatch` quand l'adresse n'est pas déclarée.
- Une fois les adresses acceptées : test réel avec un compte centre et un compte Google (étape 5 de la section Google Cloud).
- Les dossiers de `.claude/worktrees/` sont d'anciennes sessions, déjà fusionnées. N'y travaille pas. Ne les supprime pas sans avoir vérifié avec `git branch --no-merged main`.
- `.claude/settings.local.json` est suivi par git alors qu'il ne devrait pas l'être. Avant un `git pull` : `git stash push -- .claude/settings.local.json`, puis `pull`, puis `stash pop`. Ne commite jamais ce fichier.
- `robocopy` renvoie le code 1 quand la copie a RÉUSSI (des fichiers ont été copiés). Ce n'est pas une erreur : seuls les codes 8 et plus en sont.

### Ordre conseillé pour la suite
1. Quand les 2 adresses de retour sont déclarées : tester Drive et Meet avec un vrai compte. Pour le Picker, le propriétaire peut créer une clé API et la poser lui-même dans `GOOGLE_DRIVE_API_KEY`.
2. Vérifier dans un navigateur (démo locale) les écrans listés dans « À vérifier dans un navigateur ».
3. Le créateur d'exercices (`zone-media.tsx`) n'envoie pas encore vers Drive.
4. Demander au propriétaire quand retirer l'ancien éditeur de parcours.

Corrigés et en prod le 2026-11-15 (`98ac826`, `98fc3fc`, `572acd4`) : le passage de A0 à A1 par les examens blancs, le comptage des mots accentués (`Exercise::nombreDeMots`) et la traduction de la page des badges. 1204 tests passent.

## Le projet
- PrePla : préparation aux examens de langue (TCF, TEF, DELF, IELTS, Goethe, telc…) : apprenants adultes, espace centre (écoles), PrePla Kids.
- Stack : Laravel 12, Inertia et React 19, Pest, SQLite en prod.
- Prod : https://prepla.mirlab.cloud
- Dépôt local : `E:\project\prepla`, sur la branche main.
- Mémoire Claude : `C:\Users\Ncomp\.claude\projects\E--project-prepla\memory\MEMORY.md`, à lire.
- Parler au propriétaire en français simple. Il veut qu'on aille vite et qu'on déploie dès que c'est prêt.

## Règles absolues
- Ne jamais lancer `demo:reset` ni `B2BDemoSeeder` en prod.
- Ne jamais écraser ni commiter le `.env` de prod.
- Ne jamais commiter `.claude/settings.local.json` ni `.claude/launch.json`.
- Ne jamais écrire ni promettre « audios officiels » : ce sont des voix de synthèse et des textes originaux.
- Les données personnelles restent en local, et aucun mot de passe de démo dans les documents.
- Commits en français, avec cette dernière ligne : `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## Déployer (VPS)
```bash
ssh -i ~/.ssh/hostinger_vps root@147.93.87.67
```
Puis, dans `/home/mirlab-prepla/htdocs/prepla.mirlab.cloud` :
1. Sauvegarde : `sudo -u mirlab-prepla sqlite3 database/database.sqlite "VACUUM INTO 'storage/backups/avant-XXX.sqlite'"`
2. `git pull origin main && php artisan migrate --force`
3. Build en arrière-plan, parce que le réseau coupe : `(nohup bash -c 'npm run build > /tmp/build.log 2>&1; echo FIN >> /tmp/build.log' &)`. Attendre que `FIN` apparaisse dans `/tmp/build.log`.
4. `php artisan optimize:clear && php artisan config:cache && php artisan route:cache && php artisan view:cache`
5. `chown -R mirlab-prepla:mirlab-prepla storage bootstrap/cache public/build database .git`
6. `php artisan prepla:check`

Nginx : `client_max_body_size 120m` est posé dans `/etc/nginx/sites-enabled/prepla.mirlab.cloud.conf`. L'ancienne configuration est sauvegardée dans `/root/prepla.conf.bak-20261115`.

## Tests en local
- Suite complète : `php -d memory_limit=1G vendor/bin/pest --parallel --processes=6`
- Puis `npx tsc --noEmit -p .` et `npm run build`. Le build est nécessaire : sans lui, les tests d'une nouvelle page échouent sur le manifest Vite.
- Dans un worktree, copier `vendor` (une vraie copie, pas une jonction), `.env` et `public/build`.

## Déjà en prod (commit 3092f7f)
- Révision des erreurs : notée côté serveur, et un rejeu reçoit une erreur 409.
- Test de niveau sur les 4 compétences, de A0 à C2, et grilles officielles de l'écrit.
- Examens blancs créés par le centre.
- Audios du centre, avec source et droits obligatoires. Les brouillons ne sont jamais visibles des élèves.
- Animations : sons, « +N XP », poses du renard.
- Pré-génération de la leçon suivante, protégée par un verrou.
- 32 illustrations adultes en WebP.

## Fait le 2026-11-15 et en prod (commit acdae63)
- Exercices similaires corrigés côté serveur.
- Bilan de niveau affiché à l'apprenant, et passage de A0 à A1 réparé.
- Illustrations branchées.
- Correction humaine par l'enseignant, avec la page « À corriger ».
- Import CSV d'élèves et de QCM.
- Google Drive par centre : invisible tant que les clés `GOOGLE_DRIVE_*` ne sont pas dans le `.env`.

Pour toute nouvelle fusion : `git fetch && git merge origin/main`, puis `git push origin HEAD:main`. Ne PAS faire de rebase.

## Aussi en prod (commit c41a4c5)
- **Créateur de parcours complet** : modules, séances et 12 types de blocs, avec les pages `/center/cours` et `/mes-cours`. L'ancien parcours d'étapes existe toujours : il faudra décider quand le retirer.
- **Live class Google Meet** : invisible sans clés Google. Le live utilise l'adresse de retour `/center/google/retour`, qui doit AUSSI être déclarée dans Google Cloud.

À vérifier dans un navigateur :
- le glisser-déposer de l'éditeur ;
- le texte riche ;
- le micro ;
- l'affichage des PDF ;
- les vidéos YouTube et Drive intégrées.

Les envois vidéo des parcours vont jusqu'à 500 Mo, mais nginx s'arrête à 120 Mo.

## Google Cloud (le propriétaire le fait lui-même)
Il crée un projet sur https://console.cloud.google.com :
1. APIs : activer Google Drive API, Google Picker API et Google Meet REST API.
2. Écran de consentement OAuth :
   - type Externe ;
   - nom PrePla ;
   - e-mail de contact ;
   - domaine `mirlab.cloud` ;
   - scopes `openid`, `email`, `.../auth/drive.file`, `.../auth/meetings.space.created` et `.../auth/meetings.space.readonly`.
   Jusqu'à 100 testeurs en mode test. Ensuite, demander la vérification (Meet est un scope sensible).
3. Identifiants :
   - ID client OAuth, de type Application Web, avec l'origine `https://prepla.mirlab.cloud` ;
   - URIs de redirection `https://prepla.mirlab.cloud/center/google/callback` ET `https://prepla.mirlab.cloud/center/google/retour` (ajouter aussi l'URI du live si `docs/live-class.md` en donne une autre) ;
   - une clé API, restreinte au référent `https://prepla.mirlab.cloud/*` et aux APIs Picker et Drive ;
   - l'App ID, c'est-à-dire le numéro du projet.
4. Il met lui-même ces valeurs dans le `.env` du VPS (ne jamais lui demander de les coller dans le chat) :
   ```
   GOOGLE_DRIVE_CLIENT_ID=
   GOOGLE_DRIVE_CLIENT_SECRET=
   GOOGLE_DRIVE_API_KEY=
   GOOGLE_DRIVE_APP_ID=
   ```
   Puis `php artisan config:cache`. Le détail est dans `docs/google-drive-centres.md` et `docs/live-class.md`.
5. Ensuite Claude teste avec un vrai compte :
   - l'envoi par morceaux (CORS) ;
   - le Picker ;
   - la lecture audio et vidéo ;
   - la création d'une réunion Meet.

Comptes Gmail gratuits : les réunions Meet de groupe sont limitées à 60 minutes. Pour des cours plus longs, il faut Workspace.

## Reste à faire (après la fusion)
- Le créateur d'exercices (`zone-media.tsx`) ne permet pas encore d'envoyer un fichier vers Drive.
- Il n'y a que 5 médailles pour 12 badges.
- Vidéo : les rendus EN et 9:16 sont dans `E:\project\prepla-films\out\`, à vérifier. Changer la voix quand le paiement ElevenLabs sera réglé.
- Vérifier les nouveaux écrans dans un navigateur, sur la démo locale (port 8001, `.env.demo`).

## Seconde instance : Fliessende Sprache Zentrum (depuis le 2026-11-16)
- https://app.fszentrum.com : site CloudPanel, utilisateur `fszentrum-app`, dossier `/home/fszentrum-app/htdocs/app.fszentrum.com`. Même dépôt, branche main.
- Base SQLite à part. Elle contient seulement la banque commune, copiée depuis PrePla (exercices sans centre, examens, examens blancs PrePla). Aucun compte PrePla.
- `.env` : copie de celui de PrePla, avec les mêmes clés pour l'instant (le propriétaire leur créera leurs propres clés). `APP_URL`, `APP_NAME` et `CACHE_PREFIX=fsz_` sont propres à ce site.
- Certificat Let's Encrypt posé le 2026-11-16, valable jusqu'au 2027-02-14 (CloudPanel le renouvelle).
- Leur logo : `public/marques/fszentrum/logo.png`, fond gris en basse définition (en demander un en SVG). Couleurs : noir #1A1A1A, rouge #DD0000, or #FFCE00. Tous les examens sont proposés, le centre choisit lui-même.
- **À chaque déploiement de PrePla**, refaire la même procédure dans ce dossier (git pull, migrate, build, caches), en `sudo -u fszentrum-app`.
- Limites connues :
  - les webhooks Stripe arrivent sur PrePla ;
  - la connexion Google n'est pas autorisée pour ce domaine ;
  - le propriétaire crée lui-même le compte admin et règle le DNS.
- En cours : configuration de marque (`config/marque.php`, variables `MARQUE_*`), branche `worktree-wf_4d32ec00-b0d-*`. Une fois fusionnée, mettre les `MARQUE_*` dans le `.env` de FSZ.

## Mise à jour du 2026-11-16 (commit 4741792, sur les deux sites)
- **Marque par site** : variables `MARQUE_*` (voir `docs/marque-blanche.md`). FSZ est configuré dans son `.env` : logo, icônes, rouge #DD0000 et or #FFCE00, interface de/fr/en, sans renard ni Kids. Les couleurs doivent être ENTRE GUILLEMETS dans le .env (sinon `#` est lu comme un commentaire). Pour vérifier : `php artisan marque:verifier`.
- **Live class** : toujours visible. Daily.co par défaut (`DAILY_API_KEY` posée sur les deux .env, compte « prepla » ; salles privées, jeton par personne). Google Meet si les clés Google sont posées, ou lien collé à la main.
- **Déployer les deux sites d'un coup** : `/root/deploy2.sh` sur le VPS (sauvegarde, pull, npm install, migrate, build, caches, chown pour chacun). À lancer avec `nohup bash /root/deploy2.sh > /tmp/deploy2.log 2>&1 &`.
- **En local** : en parallèle, Pest efface parfois `vendor/pestphp/pest/bin/worker.php`. Dans ce cas, supprimer `vendor/pestphp/pest`, relancer `composer install` et lancer Pest sans `--parallel`. Avec le npm récent, faire `npm install-scripts approve esbuild` puis `npm rebuild esbuild` (ne pas commiter la modification de package.json).
- **Restes** :
  - textes élève du live non traduits en allemand ;
  - salle Daily pas encore essayée avec une vraie caméra ;
  - mettre à jour `/root/deploy2.sh` si on ajoute un site.

## Mise à jour du 2026-11-23 (finitions de la marque FSZ)
- Plus de « PrePla » visible sur app.fszentrum.com : écran hors ligne, page Kids (404 quand `MARQUE_MASQUER_KIDS`), pages d'erreur sans renard (logo carré à la place), icônes des notifications, images d'aperçu des liens.
- Contact du support par instance : `MARQUE_TELEPHONE` et `MARQUE_EMAIL_CONTACT` (PrePla par défaut). Tant que le .env de FSZ ne les pose pas, ses élèves voient le WhatsApp et l'e-mail de PrePla.
- Pest n'a plus besoin de `MISTRAL_API_KEY` dans `.env` (2026-12-13) : les tests qui simulent Mistral posent eux-mêmes une clé factice (`config(['services.mistral.api_key' => 'test-key'])`). Sans clé, `MistralService::chat()` rend null sans appel HTTP : tout nouveau test qui fait `Http::fake` sur Mistral doit poser cette clé.

## Mise à jour du 2026-12-12 : espagnol, italien, chinois ; mobile ; « je ne sais pas quel examen »
- **Trois langues ajoutées** dans `config/languages.php` (la source de vérité ; `LanguageSeeder` les active) : espagnol (DELE, SIELE), italien (CILS, CELI), chinois (HSK, niveaux HSK 1 à 6 rangés sur A1..C2). Structures dans `config/exams/{dele,siele,cils,celi,hsk}.php`. Les noms affichés sont en français (« Espagnol », « Italien », « Chinois ») : **le code compare les slugs**, jamais les noms.
- **Voix** (vérifiées contre la vraie API le 2026-12-12, HTTP 200) : espagnol `aura-2-carina-es` / `aura-2-nestor-es`, italien `aura-2-livia-it` / `aura-2-dionisio-it` (Aura-2, `/v1/speak`). Le mandarin n'existe qu'en **Flux** : `flux-wenjing-zh` / `flux-jian-zh`, servi par **`/v2/speak`** (`DeepgramTtsService::urlPour()`), marqué « Early Access » chez Deepgram.
- **Ancien son espagnol et chinois** : fabriqué avec la voix ANGLAISE (aucune voix de ces langues n'existait). À refaire avec `php artisan prepla:fabriquer-medias --son --exam=dele --exam=siele --exam=hsk --refaire`.
- **Kids** : six langues. Chaque mot est `[emoji, en, fr, de, es, it, zh, pinyin]` ; le pinyin est affiché, jamais lu ni comparé.
- **Onboarding** : « Je ne sais pas quel examen passer » sous la liste des examens. L'élève donne sa raison (études, travail, vivre dans le pays, progresser) et l'écran conseille un examen (`CONSEILS` dans `exam-select.tsx`). La raison est gardée dans `learning_preferences.raison_apprentissage`.
- **Écoute dès A0** : une séance de parcours de débutant (A0 à A2) a toujours une écoute (`NodeStartController::avecUneEcoute`), sauf si l'élève a coupé le son.
- **Mobile** : accueil (cartes en défilement horizontal), onboarding (boutons collés en bas), tableau de bord et « Pratiquer » resserrés.
- **Déploiement** : compiler sur le PC (`npm run build`), envoyer `public/build`, ne plus compiler sur le VPS (panne du 8 décembre). `/root/deploy2.sh` compile encore sur le VPS : ne pas l'utiliser tel quel.
- **Déployé le 2026-12-12 vers 16 h 45 UTC** (commit `0b1aa9a`) sur prepla.mirlab.cloud ET app.fszentrum.com, build compilé sur le PC (`/root/deploy-site.sh <utilisateur> <dossier> <nom>` sur le VPS ; il attend l'archive `/tmp/build-0b1aa9a.tgz`, à adapter). Sauvegardes : `storage/backups/avant-langues-20261212-*.sqlite` sur chaque site.
- Seules les trois nouvelles langues ont été seedées (les examens déjà en ligne n'ont pas été retouchés). Les 6 anciennes structures vides de SIELE ont reçu la structure officielle.
- Exercices de démarrage créés en base pour DELE, SIELE, CILS, CELI, HSK sur les deux sites (126 par site) : l'essai sans compte les propose.
- Son espagnol et chinois refait avec la bonne voix (24 fichiers, 36 exercices).
- **En cours sur PrePla** : `/root/contenus-langues.sh`, journal `/tmp/contenus-langues.log` : `garnir-vivier` pour les 5 examens (1 446 exercices visés), puis `fabriquer-medias --son`. Plusieurs heures. Quand `FIN-CONTENUS` apparaît, compter par examen et regarder les échecs. FSZ n'a pas encore ces exercices générés (seulement les exercices de démarrage).
- **HSK 3.0** (fait le 2026-12-12) : `config/exams/hsk.php` décrit le HSK 3.0, niveaux 1 à 6 rangés sur A1..C2 (rangement, pas une équivalence CECR). Sources : sujets types officiels `HSK3.0.zip` du CTI et pages chinesetest.cn/HSK/1…6, /HSKK. Oral (« HSK口语 ») obligatoire avec l'écrit aux niveaux 3 à 6, section `hskk`. Le HSK 7-9 (examen unique, sur ordinateur) est décrit en tête du fichier mais pas proposé. Aucune date officielle de fin du HSK 2.0 trouvée.
- Anciennes sections génériques (reading/listening/writing/speaking) de DELE, SIELE, HSK : toujours en base avec leurs 192 anciens exercices (144 tentatives) ; masquées dans Pratiquer par la structure du niveau.
- **Son (2026-12-12 soir)** : le son manquant des écoutes est généré avec Deepgram Aura-2 (`prepla:fabriquer-medias --son`, journal `/tmp/son-manquant.log`). Français, allemand, anglais, chinois : complets. Italien et espagnol : en cours. **Décision du propriétaire (2026-12-12) : Deepgram suffit**, pas d'abonnement ElevenLabs, après écoute d'échantillons espagnol et italien.
- **Suite automatique** : `/root/suite-langues.sh` (journal `/tmp/suite-langues.log`) attend `FIN-CONTENUS`, puis compose les examens blancs DELE, SIELE, CILS, CELI, HSK (`--ia`), fabrique leur son et le son restant. `FIN-SUITE` quand c'est fini.
