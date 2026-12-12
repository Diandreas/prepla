<?php

/*
 * CECRL — Cadre europeen commun de reference pour les langues.
 *
 * LA reference des niveaux dans PrePla : l'onboarding, la page des niveaux,
 * les resultats et les consignes donnees a l'IA lisent tous ce fichier, pour
 * dire la meme chose partout. Textes de la fiche du proprietaire (Conseil de
 * l'Europe, 2001 ; volume complementaire 2018/2020), descripteurs reformules
 * de facon synthetique. Texte officiel :
 * coe.int/fr/web/common-european-framework-reference-languages
 *
 * Le A0 de PrePla (« je n'ai jamais etudie cette langue ») correspond au
 * Pre-A1 du volume complementaire.
 */

return [
    'source' => 'Conseil de l’Europe, 2001 ; volume complémentaire 2018/2020',
    'lien_officiel' => 'https://www.coe.int/fr/web/common-european-framework-reference-languages',

    'groupes' => [
        // Couleurs de la fiche, foncees juste assez pour un texte blanc a 4,5:1.
        'A' => ['nom' => 'Utilisateur élémentaire', 'couleur' => '#2d7a47'],
        'B' => ['nom' => 'Utilisateur indépendant', 'couleur' => '#2f6fb3'],
        'C' => ['nom' => 'Utilisateur expérimenté', 'couleur' => '#6b3fa0'],
    ],

    'niveaux' => [
        'A1' => [
            'groupe' => 'A',
            'nom' => 'Introductif / découverte',
            'profil' => 'Comprend et emploie des expressions familières et très simples du quotidien. Peut se présenter et répondre à des questions élémentaires si l’interlocuteur parle lentement.',
            'comprendre' => 'Reconnaît des mots familiers, des noms et des phrases très courtes (panneaux, affiches, consignes simples).',
            'parler' => 'Interagit de façon simple : salutations, questions sur soi, son lieu de vie, ses besoins immédiats.',
            'ecrire' => 'Remplit un formulaire (nom, adresse, nationalité) ; écrit une carte postale brève.',
        ],
        'A2' => [
            'groupe' => 'A',
            'nom' => 'Intermédiaire / survie',
            'profil' => 'Comprend des phrases isolées sur des sujets proches (famille, achats, travail, environnement). Gère des échanges courts et routiniers.',
            'comprendre' => 'Saisit l’essentiel d’annonces et de messages clairs ; trouve une info précise dans un menu, un horaire, une publicité.',
            'parler' => 'Décrit en termes simples sa formation, son entourage, son quotidien ; échange sur des activités familières.',
            'ecrire' => 'Rédige des notes et messages simples ; une lettre personnelle très courte (remerciement).',
            'heures' => '180 à 200 h',
        ],
        'B1' => [
            'groupe' => 'B',
            'nom' => 'Seuil',
            'profil' => 'Comprend l’essentiel d’un discours clair et standard sur des sujets familiers. Se débrouille en voyage ; raconte un événement, une expérience, un projet et justifie brièvement un avis.',
            'comprendre' => 'Comprend les points principaux d’émissions et de textes courants liés au travail ou aux loisirs ; suit la description d’événements et de sentiments.',
            'parler' => 'Prend part sans préparation à une conversation sur un sujet connu ; raconte une histoire, l’intrigue d’un film ou d’un livre.',
            'ecrire' => 'Écrit un texte simple et cohérent sur un sujet familier ; une lettre décrivant expériences et impressions.',
        ],
        'B2' => [
            'groupe' => 'B',
            'nom' => 'Avancé / indépendant',
            'profil' => 'Comprend le contenu essentiel de textes complexes, y compris techniques dans sa spécialité. Communique avec spontanéité et aisance avec un locuteur natif ; défend un point de vue argumenté.',
            'comprendre' => 'Suit des conférences et la plupart des journaux télévisés ; lit des articles où l’auteur adopte une position.',
            'parler' => 'S’exprime de façon claire et détaillée sur de nombreux sujets ; participe activement à un débat en développant ses idées.',
            'ecrire' => 'Rédige un essai ou un rapport clair et détaillé, en avançant des arguments pour ou contre une opinion.',
            'heures' => '500 à 600 h',
        ],
        'C1' => [
            'groupe' => 'C',
            'nom' => 'Autonome',
            'profil' => 'Comprend des textes longs et exigeants et en saisit l’implicite. S’exprime couramment, sans chercher ses mots, avec souplesse en contexte social, professionnel ou universitaire.',
            'comprendre' => 'Comprend un discours long même peu structuré ; lit des textes spécialisés et littéraires longs en percevant le style.',
            'parler' => 'S’exprime avec précision et naturel ; construit une présentation détaillée et nuancée sur un sujet complexe.',
            'ecrire' => 'Produit un texte bien structuré sur un sujet complexe, en maîtrisant l’organisation et les articulations.',
        ],
        'C2' => [
            'groupe' => 'C',
            'nom' => 'Maîtrise',
            'profil' => 'Comprend sans effort pratiquement tout ce qu’il lit ou entend. Restitue et résume des informations de sources diverses ; s’exprime spontanément avec une grande finesse de nuances.',
            'comprendre' => 'Comprend toute forme de langue parlée, même rapide ; lit sans difficulté tout type de texte, abstrait ou complexe.',
            'parler' => 'Participe sans effort à toute conversation ; maîtrise expressions idiomatiques et nuances fines de sens.',
            'ecrire' => 'Écrit un texte fluide, au style adapté ; rédige rapports ou articles complexes et résume des œuvres.',
            'heures' => '1 000 à 1 200 h',
        ],
    ],

    // Le debutant complet, avant le A1.
    'A0' => [
        'nom' => 'Pré-A1 / grand débutant',
        'profil' => 'Découvre la langue : quelques mots isolés, les sons, les formules de politesse. Le parcours part vraiment du début.',
    ],

    'reperes' => 'Fin d’école primaire ≈ A1 ; fin de collège (3e) ≈ A2/B1 en LV1 ; baccalauréat ≈ B2 en LVA, B1 en LVB. Volume indicatif d’apprentissage guidé, très variable selon la langue : A2 ≈ 180–200 h, B2 ≈ 500–600 h, C2 ≈ 1 000–1 200 h.',
];
