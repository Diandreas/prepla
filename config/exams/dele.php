<?php

/**
 * DELE - Diplomas de Español como Lengua Extranjera - Instituto Cervantes
 * Source : guias de examen officielles de l'Instituto Cervantes
 *
 * Level-based : A1 a C2 (versions adultes, pas « para escolares »).
 * CEFR : correspondance directe A1–C2.
 *
 * Reussite (lue dans les guides) :
 *  - A1 a C1 : 100 points, quatre epreuves de 25 points reparties en deux
 *    groupes — Groupe 1 = comprension de lectura + expresion escrita,
 *    Groupe 2 = comprension auditiva + expresion oral. « Apto » exige au moins
 *    30 points dans CHACUN des deux groupes (d'ou le pass_mark de 60, qui
 *    n'est qu'une approximation : 60 points mal repartis ne suffisent pas).
 *  - C2 : trois epreuves de 33,33 / 33,33 / 33,34 points, sans groupes ; il
 *    faut au moins 20 points dans chacune.
 *
 * COMMENT LES GUIDES ONT ETE LUS (2026-12-12). Les URL officielles
 * (examenes.cervantes.es/sites/default/files/...) redirigent desormais vers
 * cervantes.org/es/examenes/dele, qui ne propose plus les guides, et
 * agenda.cervantes.es refuse les connexions. Les PDF ont donc ete lus dans
 * leurs copies archivees par la Wayback Machine (instantanes « id_ », octets
 * d'origine), sous leur URL officielle. Chaque attestation ci-dessous le dit.
 *
 * Aucun guide ne donne la duree TOTALE en un seul chiffre : les
 * `total_duration` ci-dessous sont la SOMME, de notre fait, des durees
 * d'epreuve publiees, preparation de l'oral exclue.
 */

return [
    'slug' => 'dele',
    'name' => 'DELE',
    'language' => 'spanish',

    'scoring' => [
        'type' => 'level',
        'total' => 100,
        'pass_mark' => 60,
        'section_max' => 25,
        'overall_calculation' => 'sum',
    ],

    'variants' => null,

    // ─── Structure par niveau ───
    /*
     * QUI A VERIFIE QUOI, ET QUAND.
     *
     * « source => officiel » sur une partie signifie : lu dans le document de
     * l'organisme, avec ses chiffres. Chaque palier qui le revendique nomme ici
     * le document et la date de lecture.
     */
    'verifications' => [
        'A1' => ['document' => 'DELE A1 – Guía del examen (v2020), Instituto Cervantes, examenes.cervantes.es/sites/default/files/DELE_A1_v2020_Guia-de-examen.pdf, lue dans sa copie archivée (web.archive.org, instantané du 2025-01-28)', 'date' => '2026-12-12'],
        'A2' => ['document' => 'DELE A2 – Guía del examen (v2020), Instituto Cervantes, examenes.cervantes.es/sites/default/files/DELE_A2_v2020_Guia_de_examen.pdf, lue dans sa copie archivée (web.archive.org, instantané du 2023-05-23)', 'date' => '2026-12-12'],
        'B1' => ['document' => 'Guía del examen DELE B1 (2014), examenes.cervantes.es/sites/default/files/guia_examen_dele_b1_1.pdf, et DELE B1 – Cuadro de especificaciones (2018), examenes.cervantes.es/sites/default/files/dele_b1_especificaciones.pdf, lus dans leurs copies archivées (web.archive.org, 2024)', 'date' => '2026-12-12'],
        'B2' => ['document' => 'Guía del examen DELE B2 (2014), agenda.cervantes.es/sites/default/files/guia_examen_dele_b2_0.pdf, lue dans sa copie archivée (web.archive.org, instantané du 2025-01-16)', 'date' => '2026-12-12'],
        'C1' => ['document' => 'DELE C1 – Guía del examen (v2024), examenes.cervantes.es/sites/default/files/DELE_C1_v2024_Guía_de_examen_def_0.pdf, lue dans sa copie archivée (web.archive.org, instantané du 2024-08-12)', 'date' => '2026-12-12'],
        'C2' => ['document' => 'Guía del examen DELE C2 (2024), examenes.cervantes.es/sites/default/files/Guia_examen_dele_C2_2024_1.pdf, lue dans sa copie archivée (web.archive.org, instantané du 2026-08-07)', 'date' => '2026-12-12'],
    ],

    'levels' => [
        // ━━━━━━━━━━ A1 ━━━━━━━━━━
        // 45 + 25 + 25 + 10 = 105 minutes, plus 10 minutes de preparation de l'oral.
        'A1' => [
            'name' => 'DELE A1',
            'total_duration' => 105,
            'sections' => [
                [
                    'slug' => 'comprension-lectura',
                    'task_count' => 4,
                    'name' => 'Comprensión de lectura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 45,
                    'scoring_weight' => 25,
                    'description' => '4 tâches, 25 items : choix multiple à trois options et appariements sur des textes très courts de la vie quotidienne.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión de lectura, Tarea 1', 'name_fr' => 'Lettre ou courriel',
                            "task" => "Un texte court (carte postale, lettre, courriel de 150 à 175 mots) : cinq questions à choix multiple, trois options, la dernière avec des images.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión de lectura, Tarea 2', 'name_fr' => 'Notes et panneaux',
                            "task" => "Neuf textes très courts (notes, panneaux) : en associer six à six courts énoncés.",
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión de lectura, Tarea 3', 'name_fr' => 'Petites annonces',
                            "task" => "Neuf petites annonces : en associer six aux besoins exprimés par six personnes.",
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión de lectura, Tarea 4', 'name_fr' => 'Annonce informative',
                            "task" => "Un texte informatif (annonce, avis) de 175 à 210 mots : huit questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 8, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching'],
                ],
                [
                    'slug' => 'comprension-auditiva',
                    'task_count' => 4,
                    'name' => 'Comprensión auditiva (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 25,
                    'scoring_weight' => 25,
                    'description' => '4 tâches, 25 items. Chaque enregistrement est entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión auditiva, Tarea 1', 'name_fr' => 'Courts dialogues',
                            "task" => "Cinq courts dialogues : pour chacun, choisir la bonne image parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'picture-mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión auditiva, Tarea 2', 'name_fr' => 'Messages brefs',
                            "task" => "Cinq messages très courts : associer chacun à l'une de huit images.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión auditiva, Tarea 3', 'name_fr' => 'Monologue',
                            "task" => "Une personne parle de son quotidien en huit énoncés : relier huit débuts de phrase à huit des onze fins proposées.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión auditiva, Tarea 4', 'name_fr' => 'Conversation',
                            "task" => "Une conversation : compléter sept courts énoncés en choisissant parmi huit propositions.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 7, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'matching', 'mcq'],
                ],
                [
                    'slug' => 'expresion-interaccion-escritas',
                    'task_count' => 2,
                    'name' => 'Expresión e interacción escritas (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 25,
                    'scoring_weight' => 25,
                    'description' => '2 tâches, 45 à 65 mots en tout : un formulaire, puis un court message en réponse à un texte.',
                    'parts' => [
                        // Le guide ne dit pas combien de champs compte le formulaire :
                        // sans ce chiffre, la partie reste « tache ».
                        ['part' => 1, 'name' => 'Expresión e interacción escritas, Tarea 1', 'name_fr' => 'Formulaire',
                            "task" => "Remplir un formulaire par de courtes réponses (15 à 25 mots en tout).",
                            'type' => 'form-completion', 'source' => 'tache'],
                        ['part' => 2, 'name' => 'Expresión e interacción escritas, Tarea 2', 'name_fr' => 'Message court',
                            "task" => "Répondre à un texte par une carte postale, un courriel ou un court message de 30 à 40 mots.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['form-completion', 'short-writing', 'letter-email-writing'],
                ],
                [
                    'slug' => 'expresion-interaccion-orales',
                    'task_count' => 3,
                    'name' => 'Expresión e interacción orales (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 10,
                    'scoring_weight' => 25,
                    'description' => '3 tâches en 10 minutes, après 10 minutes de préparation.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión e interacción orales, Tarea 1', 'name_fr' => 'Se présenter',
                            "task" => "Se présenter en un court monologue préparé, d'une à deux minutes.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción orales, Tarea 2', 'name_fr' => 'Exposé sur un thème',
                            "task" => "Parler de son environnement personnel immédiat, en monologue préparé, deux à trois minutes.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Expresión e interacción orales, Tarea 3', 'name_fr' => "Conversation avec l'examinateur",
                            "task" => "Converser avec l'examinateur sur ce qui vient d'être dit, et lui poser deux questions préparées. Trois à quatre minutes.",
                            'type' => 'speaking-response', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ A2 ━━━━━━━━━━
        // 60 + 40 + 45 + 12 = 157 minutes, plus 12 minutes de preparation de l'oral.
        'A2' => [
            'name' => 'DELE A2',
            'total_duration' => 157,
            'sections' => [
                [
                    'slug' => 'comprension-lectura',
                    'task_count' => 4,
                    'name' => 'Comprensión de lectura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 60,
                    'scoring_weight' => 25,
                    'description' => '4 tâches, 25 items : choix multiple à trois options et appariement.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión de lectura, Tarea 1', 'name_fr' => 'Lettre personnelle',
                            "task" => "Une lettre ou un courriel personnel de 250 à 300 mots : cinq questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión de lectura, Tarea 2', 'name_fr' => 'Textes courts',
                            "task" => "Huit textes courts (50 à 80 mots) : une question à choix multiple par texte, trois options.",
                            'type' => 'mcq', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión de lectura, Tarea 3', 'name_fr' => 'Trois textes',
                            "task" => "Trois textes de 100 à 120 mots : attribuer six énoncés ou questions au bon texte.",
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión de lectura, Tarea 4', 'name_fr' => 'Récit',
                            "task" => "Un texte narratif de 375 à 425 mots : six questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching'],
                ],
                [
                    'slug' => 'comprension-auditiva',
                    'task_count' => 4,
                    'name' => 'Comprensión auditiva (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 40,
                    'scoring_weight' => 25,
                    'description' => '4 tâches, 25 items. Chaque enregistrement est entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión auditiva, Tarea 1', 'name_fr' => 'Conversations courtes',
                            "task" => "Six courtes conversations : pour chacune, choisir la bonne image parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'picture-mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión auditiva, Tarea 2', 'name_fr' => 'Messages radio',
                            "task" => "Six courts messages radiophoniques : une question à choix multiple par message, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión auditiva, Tarea 3', 'name_fr' => 'Qui dit quoi',
                            "task" => "Une conversation entre un homme et une femme : attribuer six énoncés à l'homme, à la femme, ou à aucun des deux.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión auditiva, Tarea 4', 'name_fr' => 'Messages',
                            "task" => "Sept messages : associer chacun à l'un des dix énoncés proposés.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 7, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'mcq', 'matching'],
                ],
                [
                    'slug' => 'expresion-interaccion-escritas',
                    'task_count' => 2,
                    'name' => 'Expresión e interacción escritas (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 45,
                    'scoring_weight' => 25,
                    'description' => '2 tâches, 130 à 150 mots en tout.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión e interacción escritas, Tarea 1', 'name_fr' => 'Message en réponse',
                            "task" => "Répondre à un court texte (35 à 45 mots) par une note, un courriel ou une courte lettre de 60 à 70 mots.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción escritas, Tarea 2', 'name_fr' => 'Rédaction courte',
                            "task" => "Une courte rédaction de 70 à 80 mots, au choix : un sujet du quotidien, ou un texte biographique ou narratif à partir de photos ou de données.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['letter-email-writing', 'short-writing'],
                ],
                [
                    'slug' => 'expresion-interaccion-orales',
                    'task_count' => 3,
                    'name' => 'Expresión e interacción orales (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 12,
                    'scoring_weight' => 25,
                    'description' => '3 tâches en 12 minutes, après 12 minutes de préparation.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión e interacción orales, Tarea 1', 'name_fr' => 'Présentation',
                            "task" => "Un court monologue préparé sur l'un des deux thèmes proposés, deux à trois minutes.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción orales, Tarea 2', 'name_fr' => "Décrire une image",
                            "task" => "Décrire une photographie, en monologue préparé, deux à trois minutes.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Expresión e interacción orales, Tarea 3', 'name_fr' => 'Situation simulée',
                            "task" => "Jeu de rôle avec l'examinateur dans une situation liée à la photographie de la tâche 2, trois à quatre minutes.",
                            'type' => 'role-play', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'picture-description', 'role-play'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B1 ━━━━━━━━━━
        // Guide de 2014 et specifications de 2018 : aucune version plus recente
        // du DELE B1 adulte n'a ete trouvee. La ou les deux divergent, on suit
        // celle de 2018 et on le dit. 70 + 40 + 60 + 15 = 185 minutes.
        'B1' => [
            'name' => 'DELE B1',
            'total_duration' => 185,
            'sections' => [
                [
                    'slug' => 'comprension-lectura',
                    'task_count' => 5,
                    'name' => 'Comprensión de lectura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 70,
                    'scoring_weight' => 25,
                    'description' => '5 tâches, 30 items : appariements, choix multiple à trois options, fragments à replacer, texte lacunaire.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión de lectura, Tarea 1', 'name_fr' => 'Textes courts et énoncés',
                            "task" => "Neuf textes courts (40 à 60 mots) : en associer six à six courts énoncés.",
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión de lectura, Tarea 2', 'name_fr' => 'Texte informatif',
                            "task" => "Un texte informatif de 400 à 450 mots : six questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión de lectura, Tarea 3', 'name_fr' => 'Trois textes',
                            "task" => "Trois textes de 100 à 120 mots : attribuer six énoncés ou questions au bon texte.",
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión de lectura, Tarea 4', 'name_fr' => 'Fragments à replacer',
                            "task" => "Un texte de 400 à 450 mots dont on a retiré six fragments : les replacer en choisissant parmi huit.",
                            'type' => 'gapped-text', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 5, 'name' => 'Comprensión de lectura, Tarea 5', 'name_fr' => 'Texte lacunaire',
                            "task" => "Une lettre ou un courriel de 150 à 200 mots avec six trous : choisir pour chacun la bonne forme parmi trois (grammaire et vocabulaire).",
                            'type' => 'mcq-cloze', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'mcq', 'gapped-text', 'mcq-cloze'],
                ],
                [
                    'slug' => 'comprension-auditiva',
                    'task_count' => 5,
                    'name' => 'Comprensión auditiva (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 40,
                    'scoring_weight' => 25,
                    'description' => '5 tâches, 30 items. Chaque enregistrement est entendu deux fois (guide de 2014).',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión auditiva, Tarea 1', 'name_fr' => 'Messages et annonces',
                            "task" => "Six courts monologues (annonces, messages) : une question à choix multiple chacun, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión auditiva, Tarea 2', 'name_fr' => 'Monologue long',
                            "task" => "Un monologue de 400 à 450 mots : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión auditiva, Tarea 3', 'name_fr' => "Journal d'information",
                            "task" => "Un bulletin d'information radio ou télévisé de six nouvelles : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión auditiva, Tarea 4', 'name_fr' => 'Monologues courts',
                            "task" => "Six monologues ou courtes conversations : associer chacun à l'un des neuf énoncés proposés.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        // Le guide de 2014 en fait un choix multiple ; les specifications
                        // de 2018, plus recentes, un « homme / femme / aucun des deux ».
                        ['part' => 5, 'name' => 'Comprensión auditiva, Tarea 5', 'name_fr' => 'Qui dit quoi',
                            "task" => "Une conversation entre deux personnes : attribuer six énoncés à l'homme, à la femme, ou à aucun des deux.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching'],
                ],
                [
                    'slug' => 'expresion-interaccion-escritas',
                    'task_count' => 2,
                    'name' => 'Expresión e interacción escritas (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 60,
                    'scoring_weight' => 25,
                    'description' => '2 tâches, 230 à 270 mots en tout.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión e interacción escritas, Tarea 1', 'name_fr' => 'Lettre ou message',
                            "task" => "À partir d'un court texte, écrire une lettre ou un message (forum, courriel, blog) de 100 à 120 mots.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción escritas, Tarea 2', 'name_fr' => 'Rédaction',
                            "task" => "Une rédaction de 130 à 150 mots (texte, journal intime, biographie…), au choix entre deux sujets, à partir d'une courte nouvelle.",
                            'type' => 'essay', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['letter-email-writing', 'essay', 'short-writing'],
                ],
                [
                    'slug' => 'expresion-interaccion-orales',
                    'task_count' => 4,
                    'name' => 'Expresión e interacción orales (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 15,
                    'scoring_weight' => 25,
                    'description' => '4 tâches en 15 minutes, après 15 minutes de préparation des tâches 1 et 2.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión e interacción orales, Tarea 1', 'name_fr' => 'Brève présentation',
                            "task" => "Présenter un thème préparé, au choix entre deux, deux à trois minutes.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción orales, Tarea 2', 'name_fr' => 'Conversation',
                            "task" => "Converser avec l'examinateur sur le thème de la présentation, trois à quatre minutes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Expresión e interacción orales, Tarea 3', 'name_fr' => 'Décrire une photographie',
                            // Sans preparation selon le guide de 2014 ; les specifications
                            // de 2018 disent seulement « elige una foto entre dos ».
                            "task" => "Décrire une photographie choisie entre deux, puis en parler avec l'examinateur, deux à trois minutes.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Expresión e interacción orales, Tarea 4', 'name_fr' => 'Situation simulée',
                            "task" => "Jeu de rôle avec l'examinateur dans une situation liée à la photographie, deux à trois minutes.",
                            'type' => 'role-play', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'speaking-discussion', 'picture-description', 'role-play'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B2 ━━━━━━━━━━
        // Guide de 2014 : aucune version plus recente du DELE B2 adulte n'a ete
        // trouvee. 70 + 40 + 80 + 20 = 210 minutes.
        'B2' => [
            'name' => 'DELE B2',
            'total_duration' => 210,
            'sections' => [
                [
                    'slug' => 'comprension-lectura',
                    'task_count' => 4,
                    'name' => 'Comprensión de lectura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 70,
                    'scoring_weight' => 25,
                    'description' => '4 tâches, 36 items : choix multiple, appariement, fragments à replacer, texte lacunaire.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión de lectura, Tarea 1', 'name_fr' => 'Texte informatif complexe',
                            "task" => "Un texte informatif complexe de 400 à 450 mots : six questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión de lectura, Tarea 2', 'name_fr' => 'Quatre textes',
                            "task" => "Quatre textes de 130 à 150 mots : attribuer dix énoncés ou questions au bon texte.",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión de lectura, Tarea 3', 'name_fr' => 'Fragments à replacer',
                            "task" => "Un texte de 400 à 450 mots : replacer six fragments de 15 à 20 mots, choisis parmi huit.",
                            'type' => 'gapped-text', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión de lectura, Tarea 4', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte de 400 à 450 mots avec quatorze trous : choisir pour chacun la bonne forme parmi trois.",
                            'type' => 'mcq-cloze', 'items' => 14, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching', 'gapped-text', 'mcq-cloze'],
                ],
                [
                    'slug' => 'comprension-auditiva',
                    'task_count' => 5,
                    'name' => 'Comprensión auditiva (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 40,
                    'scoring_weight' => 25,
                    'description' => '5 tâches, 30 items. Chaque enregistrement est entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión auditiva, Tarea 1', 'name_fr' => 'Conversations courtes',
                            "task" => "Six courtes conversations : une question à choix multiple chacune, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        // Le guide ne precise pas les choix proposes (homme / femme /
                        // aucun, ou autre) : seul l'appariement est atteste.
                        ['part' => 2, 'name' => 'Comprensión auditiva, Tarea 2', 'name_fr' => 'Qui dit quoi',
                            "task" => "Une conversation : attribuer six idées à la personne qui les exprime.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión auditiva, Tarea 3', 'name_fr' => 'Interview',
                            "task" => "Une interview radio ou télévisée de 400 à 450 mots : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        // Nombre d'enonces proposes non precise dans le guide.
                        ['part' => 4, 'name' => 'Comprensión auditiva, Tarea 4', 'name_fr' => 'Monologues courts',
                            "task" => "De courts monologues ou conversations : associer six énoncés aux personnes qui les expriment.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 5, 'name' => 'Comprensión auditiva, Tarea 5', 'name_fr' => 'Conférence',
                            "task" => "Une conférence, un discours ou un monologue de 400 à 450 mots : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching'],
                ],
                [
                    'slug' => 'expresion-interaccion-escritas',
                    'task_count' => 2,
                    'name' => 'Expresión e interacción escritas (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 80,
                    'scoring_weight' => 25,
                    'description' => '2 tâches, 300 à 360 mots en tout.',
                    'parts' => [
                        // Le guide ne dit pas combien de fois l'enregistrement est entendu.
                        ['part' => 1, 'name' => 'Expresión e interacción escritas, Tarea 1', 'name_fr' => "Lettre à partir d'une écoute",
                            "task" => "Écouter un enregistrement, prendre des notes, puis écrire une lettre ou un courriel de 150 à 180 mots qui en rapporte le contenu et donne son avis.",
                            'type' => 'integrated-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción escritas, Tarea 2', 'name_fr' => "Article d'opinion",
                            "task" => "Un article d'opinion de 150 à 180 mots, au choix : commenter un graphique, ou un article de blog ou une critique.",
                            'type' => 'essay', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['integrated-writing', 'essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'expresion-interaccion-orales',
                    'task_count' => 3,
                    'name' => 'Expresión e interacción orales (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 20,
                    'scoring_weight' => 25,
                    'description' => '3 tâches en 20 minutes, après 20 minutes de préparation des tâches 1 et 2.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión e interacción orales, Tarea 1', 'name_fr' => 'Évaluer des propositions',
                            "task" => "Un problème et cinq à sept propositions de solution : les évaluer en monologue, puis en discuter avec l'examinateur. Six à sept minutes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión e interacción orales, Tarea 2', 'name_fr' => 'Situation imaginée sur photo',
                            "task" => "Décrire une situation imaginée à partir d'une photographie, puis en parler avec l'examinateur. Cinq à six minutes.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Expresión e interacción orales, Tarea 3', 'name_fr' => "Commenter une enquête",
                            "task" => "Sans préparation, donner son avis sur les résultats d'une enquête ou d'un sondage, en conversation informelle. Trois à quatre minutes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-discussion', 'picture-description'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C1 ━━━━━━━━━━
        // Guide v2024. Chaque epreuve fait entendre ou lire au moins trois
        // varietes d'espagnol. 90 + 50 + 80 + 20 = 240 minutes.
        //  - Le guide annonce « entre 130 y 150 palabras » pour l'ensemble de
        //    l'ecrit : c'est une erreur du document, ses deux taches font
        //    ensemble 400 a 470 mots. On suit le detail des taches.
        'C1' => [
            'name' => 'DELE C1',
            'total_duration' => 240,
            'sections' => [
                [
                    'slug' => 'comprension-lectura',
                    'task_count' => 5,
                    'name' => 'Comprensión de lectura y uso de la lengua (Compréhension écrite et usage de la langue)',
                    'skill_type' => 'reading',
                    'time_limit' => 90,
                    'scoring_weight' => 25,
                    'description' => '5 tâches, 40 items : choix multiple, fragments à replacer, appariement, texte lacunaire de grammaire et de vocabulaire.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión de lectura y uso de la lengua, Tarea 1', 'name_fr' => 'Texte administratif',
                            "task" => "Un texte administratif, juridique ou commercial (contrat, conditions générales) de 650 à 750 mots : six questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión de lectura y uso de la lengua, Tarea 2', 'name_fr' => 'Fragments à replacer',
                            "task" => "Un texte de 550 à 650 mots avec six trous : choisir pour chacun le bon fragment parmi sept.",
                            'type' => 'gapped-text', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión de lectura y uso de la lengua, Tarea 3', 'name_fr' => "Article d'opinion",
                            "task" => "Un article d'opinion ou un éditorial de 550 à 650 mots : six questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión de lectura y uso de la lengua, Tarea 4', 'name_fr' => 'Six textes',
                            "task" => "Six textes de 100 à 150 mots sur des thèmes voisins : y rattacher huit courts énoncés.",
                            'type' => 'matching', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 5, 'name' => 'Comprensión de lectura y uso de la lengua, Tarea 5', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte de 375 à 425 mots avec quatorze trous : choisir pour chacun la bonne forme parmi trois (grammaire et vocabulaire).",
                            'type' => 'mcq-cloze', 'items' => 14, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'gapped-text', 'matching', 'mcq-cloze'],
                ],
                [
                    'slug' => 'comprension-auditiva',
                    'task_count' => 4,
                    'name' => 'Comprensión auditiva y uso de la lengua (Compréhension orale et usage de la langue)',
                    'skill_type' => 'listening',
                    'time_limit' => 50,
                    'scoring_weight' => 25,
                    'description' => '4 tâches, 30 items. Chaque enregistrement est entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensión auditiva y uso de la lengua, Tarea 1', 'name_fr' => 'Monologue',
                            "task" => "Un monologue d'environ cinq minutes : retenir, parmi douze énoncés, les six qui correspondent à son contenu.",
                            'ecoutes' => 2,
                            'type' => 'multiple-matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensión auditiva y uso de la lengua, Tarea 2', 'name_fr' => 'Quatre conversations',
                            "task" => "Quatre conversations d'une minute et demie à deux minutes : deux questions à choix multiple par conversation, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensión auditiva y uso de la lengua, Tarea 3', 'name_fr' => 'Interview',
                            "task" => "Une interview de cinq à six minutes : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensión auditiva y uso de la lengua, Tarea 4', 'name_fr' => 'Expressions idiomatiques',
                            "task" => "Dix très courts dialogues contenant une expression idiomatique ou familière : pour chacun, choisir le bon sens parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['multiple-matching', 'mcq'],
                ],
                [
                    'slug' => 'expresion-interaccion-escritas',
                    'task_count' => 2,
                    'name' => 'Expresión, mediación e interacción escritas (Production écrite et médiation)',
                    'skill_type' => 'writing',
                    'time_limit' => 80,
                    'scoring_weight' => 25,
                    'description' => "2 tâches : médiation écrite d'un exposé oral (220 à 250 mots), puis un texte formel au choix (180 à 220 mots).",
                    'parts' => [
                        // Le guide ne dit pas combien de fois la conference est entendue.
                        ['part' => 1, 'name' => 'Expresión, mediación e interacción escritas, Tarea 1', 'name_fr' => "Médiation d'un texte oral",
                            "task" => "Écouter une conférence ou un exposé, prendre des notes, puis en rédiger une synthèse évaluée et argumentée de 220 à 250 mots.",
                            'type' => 'integrated-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión, mediación e interacción escritas, Tarea 2', 'name_fr' => 'Texte formel au choix',
                            "task" => "Un texte formel de 180 à 220 mots, au choix : un texte académique, un rapport ou un article à partir d'un graphique, ou une lettre formelle (réclamation, demande) en réponse à un court texte.",
                            'types' => ['essay', 'letter-email-writing'], 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['integrated-writing', 'essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'expresion-interaccion-orales',
                    'task_count' => 3,
                    'name' => 'Expresión, mediación e interacción orales (Production orale et médiation)',
                    'skill_type' => 'speaking',
                    'time_limit' => 20,
                    'scoring_weight' => 25,
                    'description' => '3 tâches en 20 minutes, après 20 minutes de préparation des tâches 1 et 2.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión, mediación e interacción orales, Tarea 1', 'name_fr' => 'Exposé de médiation',
                            "task" => "Résumer un article de presse de 750 à 850 mots, choisi entre deux thèmes, et donner son avis. Trois à cinq minutes.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión, mediación e interacción orales, Tarea 2', 'name_fr' => 'Entretien sur le thème',
                            "task" => "Répondre aux questions de l'examinateur sur le thème de l'exposé. Quatre à six minutes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Expresión, mediación e interacción orales, Tarea 3', 'name_fr' => 'Négociation',
                            "task" => "Conversation informelle : se mettre d'accord avec l'examinateur sur l'une de quatre options. Quatre à six minutes.",
                            'type' => 'negotiation', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'speaking-discussion', 'negotiation'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C2 ━━━━━━━━━━
        // Guide de 2024. TROIS epreuves officielles, pas quatre : la premiere,
        // « Uso de la lengua, comprension de lectura y auditiva » (105 minutes,
        // 7 taches, 52 items), reunit lecture et ecoute. Une section ne porte
        // qu'une competence : on la presente donc en deux modules, lecture
        // (taches 1 a 3, 60 minutes) et ecoute (taches 4 a 7, 45 minutes), en
        // gardant la numerotation officielle des taches.
        //  - La premiere epreuve ne dit pas combien de fois les enregistrements
        //    sont entendus (« cada escucha » laisse penser a plus d'une) : pas
        //    de champ `ecoutes`.
        //  - Le tableau de structure annonce 30 minutes de preparation de
        //    l'oral, la section orale 20 : le guide se contredit.
        //  - 105 + 150 + 20 = 275 minutes, preparation exclue.
        'C2' => [
            'name' => 'DELE C2',
            'total_duration' => 275,
            'sections' => [
                [
                    'slug' => 'comprension-lectura',
                    'task_count' => 3,
                    'name' => 'Uso de la lengua, comprensión de lectura y auditiva : lectura (Usage de la langue et compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 60,
                    'scoring_weight' => 17,
                    'description' => 'Partie lecture de la première épreuve : 3 tâches, 26 items.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 1', 'name_fr' => 'Texte lacunaire lexical',
                            "task" => "Un texte de 300 à 400 mots avec douze trous : choisir pour chacun le bon mot parmi trois.",
                            'type' => 'mcq-cloze', 'items' => 12, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 2', 'name_fr' => 'Fragments à replacer',
                            "task" => "Un texte de 550 à 600 mots avec six trous : choisir pour chacun le bon fragment parmi sept.",
                            'type' => 'gapped-text', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 3', 'name_fr' => 'Six textes',
                            "task" => "Six textes courts sur des thèmes voisins : y rattacher huit énoncés.",
                            'type' => 'matching', 'items' => 8, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq-cloze', 'gapped-text', 'matching'],
                ],
                [
                    'slug' => 'comprension-auditiva',
                    'task_count' => 4,
                    'name' => 'Uso de la lengua, comprensión de lectura y auditiva : audición (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 45,
                    'scoring_weight' => 16,
                    'description' => 'Partie écoute de la première épreuve : 4 tâches, 26 items.',
                    'parts' => [
                        ['part' => 4, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 4', 'name_fr' => 'Monologue',
                            "task" => "Un monologue d'environ cinq minutes : retenir, parmi douze énoncés, les cinq qui lui correspondent.",
                            'type' => 'multiple-matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 5, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 5', 'name_fr' => 'Qui dit quoi',
                            "task" => "Une conversation : attribuer sept énoncés à l'homme, à la femme, ou à aucun des deux.",
                            'type' => 'matching', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 6, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 6', 'name_fr' => 'Interview ou débat',
                            "task" => "Une interview ou un débat de quatre à cinq minutes : six questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 7, 'name' => 'Uso de la lengua, comprensión de lectura y auditiva, Tarea 7', 'name_fr' => 'Expressions idiomatiques',
                            "task" => "Huit très courts monologues contenant une expression idiomatique : associer chacun à l'un des onze énoncés proposés.",
                            'type' => 'matching', 'items' => 8, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['multiple-matching', 'matching', 'mcq'],
                ],
                [
                    'slug' => 'expresion-interaccion-escritas',
                    'task_count' => 3,
                    'name' => 'Expresión, mediación e interacción escritas (Production écrite et médiation)',
                    'skill_type' => 'writing',
                    'time_limit' => 150,
                    'scoring_weight' => 33,
                    'description' => '3 tâches, 800 à 950 mots en tout.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión, mediación e interacción escritas, Tarea 1', 'name_fr' => 'Médiation de textes oraux et écrits',
                            "task" => "Un enregistrement de quatre à six minutes, entendu deux fois, et deux ou trois textes : en tirer un texte intégré (lettre, rapport, essai, article) de 400 à 450 mots.",
                            'type' => 'integrated-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión, mediación e interacción escritas, Tarea 2', 'name_fr' => 'Médiation écrite',
                            "task" => "Transformer des notes ou un plan en un texte formel (procès-verbal, rapport, courriel) de 200 à 250 mots.",
                            'types' => ['report-writing', 'letter-email-writing'], 'source' => 'officiel'],
                        // Le guide ne dit pas si le candidat choisit entre plusieurs sujets.
                        ['part' => 3, 'name' => 'Expresión, mediación e interacción escritas, Tarea 3', 'name_fr' => 'Texte formel',
                            "task" => "Un texte formel de 200 à 250 mots à partir d'un graphique, d'un tableau de données, d'une brève ou d'une annonce.",
                            'type' => 'essay', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['integrated-writing', 'report-writing', 'letter-email-writing', 'essay'],
                ],
                [
                    'slug' => 'expresion-interaccion-orales',
                    'task_count' => 3,
                    'name' => 'Expresión, mediación e interacción orales (Production orale et médiation)',
                    'skill_type' => 'speaking',
                    'time_limit' => 20,
                    'scoring_weight' => 34,
                    'description' => '3 tâches en 20 minutes, après la préparation des tâches 1 et 2.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Expresión, mediación e interacción orales, Tarea 1', 'name_fr' => 'Exposé de médiation',
                            "task" => "À partir de deux ou trois textes et d'un ou deux graphiques, sur un thème choisi entre deux, faire un exposé de cinq à six minutes.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Expresión, mediación e interacción orales, Tarea 2', 'name_fr' => 'Entretien sur le thème',
                            "task" => "Répondre aux questions de l'examinateur sur le thème de l'exposé. Cinq à six minutes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Expresión, mediación e interacción orales, Tarea 3', 'name_fr' => 'Négociation',
                            "task" => "À partir de deux titres de presse, improviser une conversation avec l'examinateur pour parvenir à un accord. Cinq à six minutes.",
                            'type' => 'negotiation', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'speaking-discussion', 'negotiation'],
                ],
            ],
        ],
    ],
];
