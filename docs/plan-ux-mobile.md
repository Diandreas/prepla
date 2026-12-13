# Plan de correction UX mobile — PrePla (12/12/2026)

Mesures prises sur Pixel 7 (412×839), 360×740 et iPhone SE (375×667), avec les comptes de démo locaux.
Sources : « Design guidelines for mobile applications » (SINTEF), « Mobile App UX Principles » (Google), Material 3, Apple HIG, WCAG 2.2, et les patterns des applis de langues (Duolingo, Babbel, Busuu).

## 1. Réponses aux questions

**Combien faut-il scroller ?**
- **Écran d'exercice ou étape de cours :** zéro scroll pour voir la consigne, la réponse et le bouton. C'est la règle des applis de langues : un écran, une tâche, un bouton en bas, toujours visible.
- **Contenu un peu long** (quiz de 5 questions, liste de mots) : jusqu'à environ 1,3 écran, à condition que le bouton reste collé en bas.
- **Texte de leçon :** scroller est normal, comme pour un article. Au-delà de 3 écrans, on le découpe en parties.
- **Listes** (cours, séances, élèves) : le scroll est acceptable, mais la prochaine action doit être visible tout de suite. Chaque ligne fait 56 à 72 px, pas 150 à 200.
- **À ne jamais faire :** obliger à scroller pour trouver un bouton, ou faire défiler le contenu horizontalement.

**Tailles recommandées**

| Élément | Mobile |
|---|---|
| Texte courant | 15–16 px, interligne 1,5 |
| Texte secondaire | 13–14 px |
| Légendes et badges | 12 px minimum (on trouve aujourd'hui 84 textes en 10 px et 11 en 9 px) |
| Champs de saisie | 16 px (en dessous, l'iPhone zoome) |
| Titres | 18 px pour une tâche, 20 px pour une page |
| Zones à toucher | 44 px minimum, 48 px pour le bouton principal |
| Marges | 16 px sur les côtés, 12–16 px dans les cartes |

**Ce qu'on doit voir sans scroller dans une séance**
1. Une barre fine en haut, de 56 px : fermer, la progression et « 3/8 ».
2. Le contenu de l'étape.
3. Un seul bouton en bas.

On retire de cet écran la barre de l'appli, la barre d'onglets, la description de la séance et les 8 pastilles.

## 2. Problèmes constatés (avant)

- **Séance de cours**
  - Le contenu ne commence qu'à 252 px, et l'habillage autour (barres et en-tête) prend 45 % de l'écran.
  - Le bouton « Suivant » est invisible sans scroller sur 1 étape sur 8 avec le Pixel 7, 4 sur 8 en 360×740, et 5 sur 8 sur iPhone SE.
  - À l'étape vocabulaire, « Suivant » est caché sous la barre d'onglets.
  - Il y a deux boutons bleus pour la même chose : « Compris » puis « Suivant ».
  - Une carte de vocabulaire fait 96 px pour un seul mot.
  - Le style des textes de leçon ne s'applique pas (plugin typography absent).
- **Liste des séances**
  - Chaque séance occupe une carte de 82 px avec « consigne + texte + vocabulaire… » répété.
  - L'en-tête fait 210 px.
  - Le message d'erreur s'affiche deux fois.
- **Base commune**
  - L'en-tête arrondi avec ombre et la barre d'onglets flottante prennent 131 px à eux deux.
  - Le contenu passe sous la barre d'onglets.
  - Deux halos du fond sont animés à l'infini.
  - Le bouton bleu a un contraste de 3,3:1 (minimum requis : 4,5:1).
  - L'onglet « Accueil » reste allumé sur toutes les pages /center/*.
- **Leçon :** une illustration décorative de 166 px s'affiche sur mobile alors qu'elle devait être cachée (conflit de couche CSS).
- **Dashboard :** 2,3 écrans de haut, avec des textes en 9–10 px.
- **Pratiquer :** 3,8 écrans de haut.
- **Liste des élèves du centre :** 8 écrans de haut.

## 3. Règles adoptées

| Sujet | Valeur |
|---|---|
| En-tête de l'appli (mobile) | 48 px, plat, filet en bas |
| Barre d'onglets | 56 px plus la zone système, collée en bas, plate ; contenu jamais dessous |
| Barre de séance | 56 px : fermer, titre, « 3/8 », progression segmentée de 4 px |
| Barre d'action de séance | fixe en bas, bouton principal de 48 px |
| Couleur principale | `#1f5fb8` avec texte blanc (6,2:1). `#4A90E2` reste la couleur de marque, sans texte dessus |
| Animations | entrées courtes et retours de réponse seulement, jamais d'animation infinie |
| Cartes | jamais de carte dans une carte |

## 4. Ce qui est fait dans cette passe

**Lot 1 : base commune**
1. Nouveau bleu principal, plus lisible, et fond neutre.
2. En-tête mobile de 48 px, plat.
3. Barre d'onglets plate collée en bas, avec une variable de hauteur partagée pour que plus rien ne passe dessous.
4. Correction de l'onglet actif : on ignore les paramètres d'URL et on retient l'adresse la plus précise.
5. Suppression des halos animés en continu.
6. Correction de l'illustration de leçon affichée à tort sur mobile.

**Lot 2 : interface des cours (le cœur de la demande)**
1. La séance passe en plein écran. Elle a sa propre barre fine en haut et un seul bouton collé en bas : « Compris », « J'ai révisé », « Suivant » ou « Terminer ».
2. Le contenu est plus compact : plus de carte dans la carte, des cartes de vocabulaire en 2 colonnes et moins hautes, des choix de quiz en gros boutons, des champs en 16 px et une zone d'écriture qui s'agrandit avec le texte.
3. Les textes de leçon sont enfin mis en forme (plugin typography).
4. Sur la page Parcours, chaque séance tient sur une ligne avec des icônes de type. « Prochain cours » devient un bandeau compact.
5. Les cartes de « Mes cours » sont plus compactes.

**Lot 3 : apprenant**
1. Dashboard : plus aucun texte sous 12 px, et des liens assez grands pour le doigt.

**Lot 4 : centre**
1. Correctif de l'onglet actif (lot 1).
2. Cartes de chiffres compactes sur mobile.

## 5. Reporté (passe suivante)

- **Refonte de l'en-tête de leçon et du lecteur d'exercices** (`exercises/player.tsx`, 2 000 lignes, déjà en plein écran).
- **Réorganisation complète du dashboard** et groupes repliables sur Pratiquer.
- **Côté centre :**
  - liste des élèves en lignes denses (composant partagé par 3 pages) ;
  - filtres et podium dans une feuille qui s'ouvre du bas ;
  - éditeur de cours mobile.
- **Écran de fin de séance avec « Séance suivante »** : il faut une nouvelle donnée côté serveur.
- **Couleur de la barre d'état**, à tester sur une vraie TWA.
- **Polices :** alléger le chargement après vérification de Kids et de la page d'accueil.

## 6. Vérification

- **Captures avant/après** en Pixel 7 et 360×740 : séance (8 étapes), parcours, dashboard, centre.
- **Mesures automatiques sur la séance :** la page fait 1 écran maximum et le bouton principal est visible, jamais sous une barre.
- **Pas de débordement horizontal à 320 px.**
- **Contrôles du code :** `tsc`, `npm run build` et les tests Pest des cours, du centre, du dashboard et des animations (`MouvementSonEtPosesTest`).
