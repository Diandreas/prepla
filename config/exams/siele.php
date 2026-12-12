<?php

/**
 * SIELE Global - Servicio Internacional de Evaluación de la Lengua Española
 * Instituto Cervantes, UNAM, Universidad de Salamanca, Universidad de Buenos Aires
 * Source : siele.org
 *
 * Examen multiniveau par ordinateur : chaque tache vise un niveau (A1 a C1).
 * Scoring : 0-1000 points, somme de quatre epreuves de 0 a 250. Le SIELE ne
 * delivre PAS de C2 : son echelle s'arrete au C1. Le niveau CECR est donne
 * epreuve par epreuve (voir `score_levels` de chaque section), il n'existe pas
 * de correspondance officielle pour le total sur 1000.
 *
 * Duree totale : « 3 horas » (guide 2021), avec une pause facultative de
 * 15 minutes entre la comprehension auditive et l'expression ecrite.
 * Correction : les comprehensions sont notees automatiquement
 * (bonnes reponses x 250 / nombre d'items) ; l'ecrit et l'oral par des
 * correcteurs du SIELE sur des grilles de 0 a 5, ramenees a 250.
 *
 * Ni la page ni le guide ne disent que le test est adaptatif : les taches sont
 * fixes et chacune attachee a un niveau. Nous ne l'affirmons pas pour autant.
 *
 * Documents lus le 2026-12-12 :
 *  - page « Estructura del SIELE Global » et tableaux MCER, siele.org/examenes ;
 *  - « Guía para la realización del examen SIELE » (avril 2021, 51 p.),
 *    siele.org/documents/10180/84852/Guia+de+examen+SIELE/183c79ec-cbd8-4ea9-91a7-30f6fb2a1da3 ;
 *  - pour les seuls temps de preparation et d'enregistrement de l'oral, que
 *    le guide de 2021 ne donne qu'en captures d'ecran : « Guía oficial para
 *    preparadores del SIELE » (2016), aepe.eu/ficheros/SIELE%20GuiaOficialPreparadores.pdf.
 *    Ces temps peuvent avoir change depuis 2016.
 */

return [
    'slug' => 'siele',
    'name' => 'SIELE Global',
    'language' => 'spanish',

    'scoring' => [
        'type' => 'points',
        'min' => 0,
        'max' => 1000,
        'section_max' => 250,
        'overall_calculation' => 'sum',
    ],

    // Le SIELE Global n'a pas de paliers : une seule entree atteste tout l'examen.
    'verifications' => [
        'SIELE' => ['document' => "Page « Estructura del SIELE Global » (siele.org/examenes) et « Guía para la realización del examen SIELE », avril 2021 (siele.org/documents/10180/84852/Guia+de+examen+SIELE/183c79ec-cbd8-4ea9-91a7-30f6fb2a1da3) ; temps de l'oral : « Guía oficial para preparadores del SIELE », 2016 (aepe.eu/ficheros/SIELE%20GuiaOficialPreparadores.pdf)", 'date' => '2026-12-12'],
    ],

    // Les autres modalites du SIELE (S1 a S5 : combinaisons de deux ou trois
    // epreuves) ne sont pas decrites ici.
    'variants' => null,

    'sections' => [
        [
            'slug' => 'comprension-lectura',
            'name' => 'Comprensión de lectura (Compréhension écrite)',
            'skill_type' => 'reading',
            'time_limit' => 60,
            'question_count' => 38,
            'scoring_weight' => 25,
            'max_score' => 250,
            'description' => "5 tâches, 38 items, de l'A1 au C1. Une tâche terminée ne se rouvre pas.",
            'difficulty_range' => 'A1-C1',
            // Correspondance score de l'epreuve (sur 250) → niveau CECR. Sous 33 : en dessous de l'A1.
            'score_levels' => [
                ['min' => 33, 'max' => 65.99, 'level' => 'A1'],
                ['min' => 66, 'max' => 117.99, 'level' => 'A2'],
                ['min' => 118, 'max' => 177.99, 'level' => 'B1'],
                ['min' => 178, 'max' => 216.99, 'level' => 'B2'],
                ['min' => 217, 'max' => 250, 'level' => 'C1'],
            ],
            'parts' => [
                ['part' => 1, 'name' => 'Comprensión de lectura, Tarea 1', 'name_fr' => 'Textes courts (A1)',
                    "task" => "Cinq textes courts de 40 à 80 mots (messages, annonces, avis) : une question à choix multiple par texte, trois options.",
                    'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                ['part' => 2, 'name' => 'Comprensión de lectura, Tarea 2', 'name_fr' => 'Lettre personnelle (A2)',
                    "task" => "Une lettre ou un courriel personnel de 250 à 300 mots : cinq questions à choix multiple, trois options.",
                    'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                ['part' => 3, 'name' => 'Comprensión de lectura, Tarea 3', 'name_fr' => 'Trois textes (B1)',
                    "task" => "Trois textes de 100 à 120 mots : attribuer huit énoncés ou questions au bon texte.",
                    'type' => 'matching', 'items' => 8, 'source' => 'officiel'],
                ['part' => 4, 'name' => 'Comprensión de lectura, Tarea 4', 'name_fr' => 'Fragments à replacer (B2)',
                    "task" => "Deux textes de 230 à 280 mots, quatre trous chacun : replacer les fragments, cinq proposés par texte.",
                    'type' => 'gapped-text', 'items' => 8, 'source' => 'officiel'],
                ['part' => 5, 'name' => 'Comprensión de lectura, Tarea 5', 'name_fr' => 'Texte lacunaire (C1)',
                    "task" => "Un texte de 375 à 425 mots avec douze trous : choisir pour chacun la bonne forme parmi trois (grammaire, vocabulaire, cohésion).",
                    'type' => 'mcq-cloze', 'items' => 12, 'source' => 'officiel'],
            ],
            'exercise_types' => ['mcq', 'matching', 'gapped-text', 'mcq-cloze'],
        ],
        [
            'slug' => 'comprension-auditiva',
            'name' => 'Comprensión auditiva (Compréhension orale)',
            'skill_type' => 'listening',
            'time_limit' => 55,
            'question_count' => 38,
            'scoring_weight' => 25,
            'max_score' => 250,
            'description' => "6 tâches, 38 items, de l'A1 au C1. Chaque enregistrement passe deux fois ; la tâche se ferme à la fin de l'écoute.",
            'difficulty_range' => 'A1-C1',
            'score_levels' => [
                ['min' => 33, 'max' => 65.99, 'level' => 'A1'],
                ['min' => 66, 'max' => 111.99, 'level' => 'A2'],
                ['min' => 112, 'max' => 163.99, 'level' => 'B1'],
                ['min' => 164, 'max' => 210.99, 'level' => 'B2'],
                ['min' => 211, 'max' => 250, 'level' => 'C1'],
            ],
            'parts' => [
                ['part' => 1, 'name' => 'Comprensión auditiva, Tarea 1', 'name_fr' => 'Conversation (A1)',
                    "task" => "Une conversation entre deux personnes (deux minutes au plus) : compléter cinq courts énoncés en choisissant dans une liste de quinze propositions.",
                    'ecoutes' => 2,
                    'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                ['part' => 2, 'name' => 'Comprensión auditiva, Tarea 2', 'name_fr' => 'Annonces et nouvelles (A2)',
                    "task" => "Des nouvelles ou annonces radiophoniques (trois minutes au plus) : cinq questions à choix multiple, trois options.",
                    'ecoutes' => 2,
                    'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                ['part' => 3, 'name' => 'Comprensión auditiva, Tarea 3', 'name_fr' => 'Monologues et conversations (B1)',
                    "task" => "Huit courts monologues ou conversations informelles : associer chacun à l'un des onze énoncés proposés.",
                    'ecoutes' => 2,
                    'type' => 'matching', 'items' => 8, 'source' => 'officiel'],
                ['part' => 4, 'name' => 'Comprensión auditiva, Tarea 4', 'name_fr' => 'Interview (B2)',
                    "task" => "Une interview radio ou télévisée (quatre minutes au plus) : huit questions à choix multiple, trois options.",
                    'ecoutes' => 2,
                    'type' => 'mcq', 'items' => 8, 'source' => 'officiel'],
                ['part' => 5, 'name' => 'Comprensión auditiva, Tarea 5', 'name_fr' => 'Conférence en fragments (C1)',
                    "task" => "Un monologue de type conférence découpé en six fragments : pour chacun, choisir l'idée qu'il contient parmi trois.",
                    'ecoutes' => 2,
                    'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                ['part' => 6, 'name' => 'Comprensión auditiva, Tarea 6', 'name_fr' => 'Conférence (C1)',
                    "task" => "Un monologue de type conférence (cinq minutes au plus) : retenir, parmi douze idées, les six qu'il exprime.",
                    'ecoutes' => 2,
                    'type' => 'multiple-matching', 'items' => 6, 'source' => 'officiel'],
            ],
            'exercise_types' => ['matching', 'mcq', 'multiple-matching'],
        ],
        [
            'slug' => 'expresion-interaccion-escritas',
            'name' => 'Expresión e interacción escritas (Production écrite)',
            'skill_type' => 'writing',
            'time_limit' => 50,
            'scoring_weight' => 25,
            'max_score' => 250,
            'description' => "2 tâches, de l'A1 au C1. On peut passer de l'une à l'autre.",
            'difficulty_range' => 'A1-C1',
            'score_levels' => [
                ['min' => 34, 'max' => 68.99, 'level' => 'A1'],
                ['min' => 69, 'max' => 103.99, 'level' => 'A2'],
                ['min' => 104, 'max' => 166.99, 'level' => 'B1'],
                ['min' => 167, 'max' => 214.99, 'level' => 'B2'],
                ['min' => 215, 'max' => 250, 'level' => 'C1'],
            ],
            'parts' => [
                ['part' => 1, 'name' => 'Expresión e interacción escritas, Tarea 1', 'name_fr' => 'Réponse à un message (A1-B1)',
                    "task" => "Répondre à une lettre, un courriel, un message de forum ou de blog de 30 à 50 mots, en 100 à 150 mots.",
                    'type' => 'letter-email-writing', 'source' => 'officiel'],
                ['part' => 2, 'name' => 'Expresión e interacción escritas, Tarea 2', 'name_fr' => "Article d'opinion (B2-C1)",
                    "task" => "À partir d'un titre de presse choisi entre deux, écrire un article d'opinion ou une lettre au courrier des lecteurs de 250 à 300 mots.",
                    'type' => 'essay', 'source' => 'officiel'],
            ],
            'exercise_types' => ['letter-email-writing', 'essay'],
        ],
        [
            'slug' => 'expresion-interaccion-orales',
            'name' => 'Expresión e interacción orales (Production orale)',
            'skill_type' => 'speaking',
            'time_limit' => 20,
            'scoring_weight' => 25,
            'max_score' => 250,
            // « 15-20 minutes » selon le site : on retient la borne haute.
            'description' => "5 tâches enregistrées, de l'A1 au C1, en 15 à 20 minutes.",
            'difficulty_range' => 'A1-C1',
            'score_levels' => [
                ['min' => 40, 'max' => 75.99, 'level' => 'A1'],
                ['min' => 76, 'max' => 124.99, 'level' => 'A2'],
                ['min' => 125, 'max' => 175.99, 'level' => 'B1'],
                ['min' => 176, 'max' => 214.99, 'level' => 'B2'],
                ['min' => 215, 'max' => 250, 'level' => 'C1'],
            ],
            'parts' => [
                ['part' => 1, 'name' => 'Expresión e interacción orales, Tarea 1', 'name_fr' => 'Questions personnelles (A1-A2)',
                    "task" => "Répondre à quatre questions personnelles entendues, sans préparation : 15 secondes pour chacune des deux premières, 30 pour les deux suivantes.",
                    'type' => 'speaking-response', 'source' => 'officiel'],
                // Le guide de 2016 se contredit sur la preparation : 1 min 30 dans
                // son tableau, 30 s de lecture + 2 min dans le texte.
                ['part' => 2, 'name' => 'Expresión e interacción orales, Tarea 2', 'name_fr' => 'Décrire une photo (A2)',
                    "task" => "Choisir une photo entre deux et la décrire en suivant les points indiqués, une minute et demie au plus, après une courte préparation.",
                    'type' => 'picture-description', 'source' => 'officiel'],
                ['part' => 3, 'name' => 'Expresión e interacción orales, Tarea 3', 'name_fr' => 'Situations simulées (B1)',
                    "task" => "Deux situations simulées, l'une personnelle, l'autre publique, chacune choisie entre deux : réagir sans préparation, une minute et demie au plus par situation.",
                    'type' => 'role-play', 'source' => 'officiel'],
                ['part' => 4, 'name' => 'Expresión e interacción orales, Tarea 4', 'name_fr' => 'Texte et questions (B2)',
                    "task" => "Choisir un thème entre deux, lire un texte de 80 à 120 mots, puis répondre à trois questions entendues (opinion, information, hypothèse), une minute au plus chacune.",
                    'type' => 'speaking-response', 'source' => 'officiel'],
                ['part' => 5, 'name' => 'Expresión e interacción orales, Tarea 5', 'name_fr' => 'Argumenter (C1)',
                    "task" => "Sur le thème de la tâche 4, choisir une affirmation entre deux et défendre ou contester sa thèse : deux minutes de préparation, trois à quatre minutes d'enregistrement.",
                    'type' => 'speaking-long-turn', 'source' => 'officiel'],
            ],
            'exercise_types' => ['speaking-response', 'picture-description', 'role-play', 'speaking-long-turn'],
        ],
    ],
];
