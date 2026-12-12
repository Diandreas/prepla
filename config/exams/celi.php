<?php

/**
 * CELI - Certificati di Lingua Italiana
 * Università per Stranieri di Perugia - CVCL (Centro per la Valutazione e le
 * Certificazioni Linguistiche)
 * Source : cvcl.unistrapg.it, unistrapg.it
 *
 * Level-based : CELI Impatto (A1), CELI 1 (A2), CELI 2 (B1), CELI 3 (B2),
 * CELI 4 (C1), CELI 5 (C2) — versions generales pour adultes.
 * CEFR : correspondance directe A1–C2.
 *
 * Reussite (lue dans les documents « valutazione e punteggi ») : un minimum
 * pour l'ecrit ET un minimum pour l'oral ; une partie reussie seule reste
 * acquise un an (deux sessions).
 *  - CELI Impatto : ecrit >= 8/16 et oral >= 8/16, sur 32 ; resultat
 *    « superato / non superato ».
 *  - CELI 1 : ecrit >= 54/90 et oral >= 25/40, sur 130 ; « superato / non
 *    superato ».
 *  - CELI 2 : ecrit >= 72/120, oral >= 22/40, total >= 94/160 ; notes A a E.
 *  - CELI 3 et 4 : ecrit >= 84/140, oral >= 33/60, total >= 117/200.
 *  - CELI 5 : ecrit >= 89/150, oral >= 28/50, total >= 117/200.
 * Le `pass_mark` ci-dessous est celui des CELI 3 a 5.
 *
 * L'ECRIT SE PASSE PAR FASCICULES, pas par epreuve : au CELI 3, par exemple,
 * le premier fascicule reunit lecture ET production ecrite en 2 h 15, sans
 * partage officiel du temps entre les deux. Ces deux sections portent donc un
 * `time_limit` vide, et la duree du fascicule est dite dans leur description.
 * `total_duration` = somme, de notre fait, des fascicules et de l'oral.
 *
 * Le nombre d'ecoutes n'est pas dans les documents de description : il vient
 * des sujets d'exemple officiels de novembre 2017 (« Ascolterete i testi due
 * volte »…), et pourrait varier d'une session a l'autre.
 *
 * Le CELI 2 general n'a PAS de partie « competenza linguistica » : elle
 * n'existe qu'aux CELI 3, 4 et 5.
 */

return [
    'slug' => 'celi',
    'name' => 'CELI',
    'language' => 'italian',

    'scoring' => [
        'type' => 'level',
        'total' => 200,
        'pass_mark' => 117,
        'overall_calculation' => 'sum',
    ],

    'variants' => null,

    // ─── Structure par niveau ───
    /*
     * QUI A VERIFIE QUOI, ET QUAND.
     *
     * Pour chaque palier, trois documents officiels de unistrapg.it
     * (sites/default/files/docs/certificazioni/), lies depuis
     * cvcl.unistrapg.it/pagine/esami-celi-generici : la « struttura e
     * descrizione della prova », la « valutazione e punteggi », et l'archive
     * des epreuves d'exemple de novembre 2017.
     */
    'verifications' => [
        'A1' => ['document' => 'CELI Impatto : struttura e descrizione della prova (celi-impatto-descrizione-prova.pdf), valutazione e punteggi (celi-impatto-valutazione.pdf) et prove d\'esame novembre 2017 (celi-i-prove-esame.zip), unistrapg.it/sites/default/files/docs/certificazioni/', 'date' => '2026-12-12'],
        'A2' => ['document' => 'CELI 1 : struttura e descrizione della prova (celi-1-descrizione-prova.pdf), valutazione e punteggi (celi-1-valutazione.pdf) et prove d\'esame novembre 2017 (celi-1-prove-esame.zip), unistrapg.it/sites/default/files/docs/certificazioni/', 'date' => '2026-12-12'],
        'B1' => ['document' => 'CELI 2 : struttura e descrizione della prova (celi-2-descrizione-prova.pdf), valutazione e punteggi (celi-2-valutazione.pdf) et prove d\'esame novembre 2017 (celi-2-prove-esame.zip), unistrapg.it/sites/default/files/docs/certificazioni/', 'date' => '2026-12-12'],
        'B2' => ['document' => 'CELI 3 : struttura e descrizione della prova (celi-3-descrizione-prova.pdf), valutazione e punteggi (celi-3-valutazione.pdf) et prove d\'esame novembre 2017 (celi-3-prove-esame.zip), unistrapg.it/sites/default/files/docs/certificazioni/', 'date' => '2026-12-12'],
        'C1' => ['document' => 'CELI 4 : struttura e descrizione della prova (celi-4-descrizione-prova.pdf), valutazione e punteggi (celi-4-valutazione.pdf) et prove d\'esame novembre 2017 (celi-4-prove-esame.zip), unistrapg.it/sites/default/files/docs/certificazioni/', 'date' => '2026-12-12'],
        'C2' => ['document' => 'CELI 5 : struttura e descrizione della prova (celi-5-descrizione-prova.pdf), valutazione e punteggi (celi-5-valutazione.pdf) et prova d\'esame novembre 2017 (celi-5-prova-esame.zip), unistrapg.it/sites/default/files/docs/certificazioni/', 'date' => '2026-12-12'],
    ],

    'levels' => [
        // ━━━━━━━━━━ A1 : CELI Impatto ━━━━━━━━━━
        // Un fascicule (A + B) de 1 h 15, puis un oral de 5 a 6 minutes.
        'A1' => [
            'name' => 'CELI Impatto',
            'total_duration' => 81,
            'sections' => [
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 2,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => null,
                    'scoring_weight' => 25,
                    'description' => 'Parte A, 8 points. Passée dans le même fascicule que la production écrite : 1 h 15 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, A.1', 'name_fr' => 'Texte court',
                            "task" => "Un texte court : quatre questions à choix binaire.",
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, A.2', 'name_fr' => 'Textes et illustrations',
                            "task" => "Huit textes courts : choisir pour chacun, entre deux illustrations, celle qui correspond.",
                            'type' => 'picture-mcq', 'items' => 8, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'picture-mcq'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione di testi scritti (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => null,
                    'scoring_weight' => 25,
                    'description' => 'Parte B, 8 points. Même fascicule que la lecture : 1 h 15 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione di testi scritti, B.1', 'name_fr' => 'Texte à compléter',
                            "task" => "Un texte court à huit trous : écrire un mot dans chacun.",
                            'type' => 'gap-fill', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione di testi scritti, B.2', 'name_fr' => 'Carte postale',
                            "task" => "Écrire une carte postale de 15 à 20 mots.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'short-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 3,
                    'name' => "Prova orale : comprensione dell'ascolto e produzione orale (Oral)",
                    'skill_type' => 'speaking',
                    'time_limit' => 6,
                    'scoring_weight' => 50,
                    'description' => "Oral de 5 à 6 minutes, 16 points. La compréhension orale n'a pas d'épreuve à part : elle est évaluée par les réponses du candidat aux questions de l'examinateur.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Prova orale, parte 1', 'name_fr' => 'Se présenter',
                            "task" => "Se présenter en un court monologue.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Prova orale, parte 2', 'name_fr' => 'Conversation sur une photo',
                            "task" => "Converser avec l'examinateur à partir d'une photographie remise au début de l'épreuve.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Prova orale, parte 3', 'name_fr' => 'Annonces',
                            "task" => "L'examinateur lit trois courtes annonces : répondre brièvement à une question sur chacune.",
                            'type' => 'speaking-response', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'picture-description', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ A2 : CELI 1 ━━━━━━━━━━
        // Fascicule 1 (A + B) 2 h ; fascicule 2 (C, ecoute) 20 min ; oral 8 a 10 min.
        'A2' => [
            'name' => 'CELI 1',
            'total_duration' => 150,
            'sections' => [
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 5,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => null,
                    'scoring_weight' => 25,
                    'description' => 'Parte A, 5 épreuves, 28 items, ramenée à 30 points. Même fascicule que la production écrite : 2 heures pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, A.1', 'name_fr' => 'Textes et illustrations',
                            "task" => "Quatre items : choisir, entre deux illustrations, celle qui correspond au texte.",
                            'type' => 'picture-mcq', 'items' => 4, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, A.2', 'name_fr' => 'Textes et images',
                            "task" => "Associer cinq textes aux illustrations qui leur correspondent.",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, A.3', 'name_fr' => 'Phrases à reconstituer',
                            "task" => "Reconstituer sept phrases en associant leurs moitiés, prises dans deux listes.",
                            'type' => 'matching', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensione della lettura, A.4', 'name_fr' => 'Questions et réponses',
                            "task" => "Associer sept questions à leurs réponses.",
                            'type' => 'matching', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 5, 'name' => 'Comprensione della lettura, A.5', 'name_fr' => 'Textes courts',
                            "task" => "De courts textes : cinq questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'matching', 'mcq'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione di testi scritti (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => null,
                    'scoring_weight' => 15,
                    'description' => 'Parte B, 20 points. Même fascicule que la lecture : 2 heures pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione di testi scritti, B.1', 'name_fr' => 'Texte à compléter',
                            "task" => "Un texte à dix trous à compléter.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        // « circa 80 parole » selon la description ; 70 a 80 mots, recit au
                        // passe, dans l'epreuve d'exemple de 2017.
                        ['part' => 2, 'name' => 'Produzione di testi scritti, B.2', 'name_fr' => 'Texte guidé',
                            "task" => "Développer un plan schématique en un court texte d'environ 80 mots.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'short-writing'],
                ],
                [
                    'slug' => 'comprensione-ascolto',
                    'task_count' => 4,
                    'name' => "Comprensione dell'ascolto (Compréhension orale)",
                    'skill_type' => 'listening',
                    'time_limit' => 20,
                    'scoring_weight' => 30,
                    'description' => "Parte C, 4 épreuves, 31 items, ramenée à 40 points. Chaque texte entendu deux fois (épreuve d'exemple de 2017).",
                    'parts' => [
                        ['part' => 1, 'name' => "Comprensione dell'ascolto, C.1", 'name_fr' => 'Dialogues courts',
                            "task" => "De courts dialogues : dix questions à choix binaire.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => "Comprensione dell'ascolto, C.2", 'name_fr' => 'Monologues et images',
                            "task" => "Six monologues : associer chacun à l'illustration qui lui correspond.",
                            'ecoutes' => 2,
                            'type' => 'matching', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 3, 'name' => "Comprensione dell'ascolto, C.3", 'name_fr' => 'Informations présentes',
                            "task" => "Cinq monologues : dire, pour dix affirmations, si elles sont dites ou non.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 4, 'name' => "Comprensione dell'ascolto, C.4", 'name_fr' => 'Monologues',
                            "task" => "Des monologues : cinq questions à choix binaire.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching', 'true-false'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 3,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 10,
                    'scoring_weight' => 30,
                    'description' => "Oral de 8 à 10 minutes, 40 points ; le matériel est remis une dizaine de minutes avant.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, parte 1', 'name_fr' => 'Se présenter',
                            "task" => "Conversation simple avec l'examinateur : se présenter.",
                            'type' => 'speaking-response', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, parte 2', 'name_fr' => 'Décrire des images',
                            "task" => "Décrire des illustrations ou une suite d'images.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Produzione orale, parte 3', 'name_fr' => 'Jeu de rôle',
                            "task" => "Jeu de rôle dans une situation donnée par une image (l'image n'est pas à décrire).",
                            'type' => 'role-play', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-response', 'picture-description', 'role-play'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B1 : CELI 2 ━━━━━━━━━━
        // Fascicule 1 (A + B) 2 h ; fascicule 2 (C, ecoute) 20 min ; oral 10 a 12 min.
        'B1' => [
            'name' => 'CELI 2',
            'total_duration' => 152,
            'sections' => [
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 5,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => null,
                    'scoring_weight' => 25,
                    'description' => 'Parte A, 5 épreuves, 37 items, ramenée à 40 points. Même fascicule que la production écrite : 2 heures pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, A.1', 'name_fr' => 'Textes courts',
                            "task" => "De courts textes : sept questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, A.2', 'name_fr' => 'Informations présentes',
                            "task" => "Un texte : dire, pour dix affirmations, si elles y figurent ou non.",
                            'type' => 'true-false', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, A.3', 'name_fr' => 'Phrases à compléter',
                            "task" => "Cinq phrases à compléter : choisir la bonne fin parmi quatre.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Comprensione della lettura, A.4', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte à dix trous : choisir pour chacun la bonne réponse parmi trois.",
                            'type' => 'mcq-cloze', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 5, 'name' => 'Comprensione della lettura, A.5', 'name_fr' => 'Phrases à compléter',
                            "task" => "Compléter cinq phrases (des pronoms, dans l'épreuve d'exemple de 2017).",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false', 'mcq-cloze', 'gap-fill'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 3,
                    'name' => 'Produzione di testi scritti (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => null,
                    'scoring_weight' => 25,
                    'description' => 'Parte B, 40 points. Même fascicule que la lecture : 2 heures pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione di testi scritti, B.1', 'name_fr' => 'Questionnaire',
                            "task" => "Remplir un formulaire ou un questionnaire : neuf réponses.",
                            'type' => 'form-completion', 'items' => 9, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione di testi scritti, B.2', 'name_fr' => 'Petite annonce',
                            "task" => "Rédiger une petite annonce, ou répondre à une annonce, en une cinquantaine de mots.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Produzione di testi scritti, B.3', 'name_fr' => 'Lettre',
                            "task" => "Écrire une lettre ou un courriel de 90 à 100 mots en suivant un plan.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['form-completion', 'short-writing', 'letter-email-writing'],
                ],
                [
                    'slug' => 'comprensione-ascolto',
                    'task_count' => 3,
                    'name' => "Comprensione dell'ascolto (Compréhension orale)",
                    'skill_type' => 'listening',
                    'time_limit' => 20,
                    'scoring_weight' => 25,
                    'description' => "Parte C, 3 épreuves, 33 items, ramenée à 40 points.",
                    'parts' => [
                        ['part' => 1, 'name' => "Comprensione dell'ascolto, C.1", 'name_fr' => 'Messages courts',
                            "task" => "De courts messages : quatre questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        ['part' => 2, 'name' => "Comprensione dell'ascolto, C.2", 'name_fr' => 'Messages courts',
                            "task" => "D'autres messages courts : quatre questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        // Epreuve d'exemple : premier texte entendu une fois, second deux fois.
                        ['part' => 3, 'name' => "Comprensione dell'ascolto, C.3", 'name_fr' => 'Informations présentes',
                            "task" => "Deux textes : dire, pour vingt-cinq affirmations, si elles sont dites ou non.",
                            'type' => 'true-false', 'items' => 25, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 3,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 12,
                    'scoring_weight' => 25,
                    'description' => "Oral de 10 à 12 minutes, 40 points ; le matériel est remis une douzaine de minutes avant.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, parte 1', 'name_fr' => 'Entretien',
                            "task" => "Entretien avec l'examinateur sur soi-même.",
                            'type' => 'speaking-response', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, parte 2', 'name_fr' => 'Décrire une photo',
                            "task" => "Décrire une photographie.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Produzione orale, parte 3', 'name_fr' => 'Jeu de rôle',
                            "task" => "Jeu de rôle dans une situation donnée par une image.",
                            'type' => 'role-play', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-response', 'picture-description', 'role-play'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B2 : CELI 3 ━━━━━━━━━━
        // Fascicule 1 (A + B) 2 h 15 ; fascicule 2 (C, competence linguistique)
        // 45 min ; fascicule 3 (D, ecoute) 25 min ; oral 15 min environ.
        'B2' => [
            'name' => 'CELI 3',
            'total_duration' => 220,
            'sections' => [
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => null,
                    'scoring_weight' => 20,
                    'description' => 'Parte A, 3 épreuves, ramenée à 40 points. Même fascicule que la production écrite : 2 h 15 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, A.1', 'name_fr' => 'Deux textes',
                            "task" => "Deux textes : neuf questions à choix multiple (cinq puis quatre), quatre options.",
                            'type' => 'mcq', 'items' => 9, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, A.2', 'name_fr' => 'Textes comparés',
                            "task" => "Deux textes comparés : attribuer dix affirmations au texte A ou au texte B.",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, A.3', 'name_fr' => 'Questions ouvertes',
                            "task" => "Un texte : répondre à quatre questions ouvertes en quelques mots (de 7 à 20 mots selon la question dans l'épreuve d'exemple).",
                            'type' => 'short-answer', 'items' => 4, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching', 'short-answer'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione di testi scritti (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => null,
                    'scoring_weight' => 20,
                    'description' => 'Parte B, 40 points. Même fascicule que la lecture : 2 h 15 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione di testi scritti, B.1', 'name_fr' => 'Composition',
                            "task" => "Une composition de 120 à 180 mots, au choix entre deux sujets.",
                            'type' => 'essay', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione di testi scritti, B.2', 'name_fr' => 'Lettre',
                            "task" => "Une lettre ou un courriel de 80 à 100 mots, au choix entre trois sujets.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'competenza-linguistica',
                    'task_count' => 3,
                    'name' => 'Competenza linguistica (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 45,
                    'scoring_weight' => 10,
                    'description' => 'Parte C, 3 épreuves, 35 items, ramenée à 20 points.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Competenza linguistica, C.1', 'name_fr' => 'Textes à compléter',
                            "task" => "Deux textes à compléter : vingt-trois trous en tout.",
                            'type' => 'gap-fill', 'items' => 23, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Competenza linguistica, C.2', 'name_fr' => 'Relier et transformer',
                            "task" => "Sept items : relier des phrases par un connecteur, ou les transformer.",
                            'type' => 'key-word-transformation', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Competenza linguistica, C.3', 'name_fr' => 'Formation des mots',
                            "task" => "Cinq mots à former à partir d'une racine donnée.",
                            'type' => 'word-formation', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'key-word-transformation', 'word-formation'],
                ],
                [
                    'slug' => 'comprensione-ascolto',
                    'task_count' => 2,
                    'name' => "Comprensione dell'ascolto (Compréhension orale)",
                    'skill_type' => 'listening',
                    'time_limit' => 25,
                    'scoring_weight' => 20,
                    'description' => "Parte D, 2 épreuves, 20 items, ramenée à 40 points. Chaque texte entendu deux fois (épreuve d'exemple de 2017).",
                    'parts' => [
                        ['part' => 1, 'name' => "Comprensione dell'ascolto, D.1", 'name_fr' => 'Deux textes',
                            "task" => "Deux textes : dix questions à choix multiple (cinq par texte), quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => "Comprensione dell'ascolto, D.2", 'name_fr' => 'Phrases à compléter',
                            "task" => "Compléter dix phrases avec des mots entendus (trois au plus dans l'épreuve d'exemple).",
                            'ecoutes' => 2,
                            'type' => 'sentence-completion', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'sentence-completion'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 3,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 15,
                    'scoring_weight' => 30,
                    'description' => "Oral d'environ 15 minutes, 60 points ; le matériel est remis une quinzaine de minutes avant.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, parte 1', 'name_fr' => 'Photographie',
                            "task" => "Décrire une photographie et en discuter avec l'examinateur.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, parte 2', 'name_fr' => 'Texte à résumer',
                            "task" => "Résumer un texte, puis en discuter.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Produzione orale, parte 3', 'name_fr' => 'Jeu de rôle',
                            "task" => "Jeu de rôle avec l'examinateur.",
                            'type' => 'role-play', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-description', 'speaking-long-turn', 'role-play'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C1 : CELI 4 ━━━━━━━━━━
        // Fascicule 1 (A + B) 2 h 45 ; fascicule 2 (C) 1 h 15 ; fascicule 3 (D)
        // 25 min ; oral 18 a 20 min.
        'C1' => [
            'name' => 'CELI 4',
            'total_duration' => 285,
            'sections' => [
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => null,
                    'scoring_weight' => 20,
                    'description' => 'Parte A, 3 épreuves, ramenée à 40 points. Même fascicule que la production écrite : 2 h 45 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, A.1', 'name_fr' => 'Deux textes',
                            "task" => "Deux textes : dix questions à choix multiple (cinq par texte), quatre options.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, A.2', 'name_fr' => 'Questions ouvertes',
                            "task" => "Répondre à quatre questions ouvertes (10 à 25 mots par réponse dans l'épreuve d'exemple).",
                            'type' => 'short-answer', 'items' => 4, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, A.3', 'name_fr' => 'Textes comparés',
                            "task" => "Deux textes comparés : attribuer dix affirmations à l'un ou à l'autre.",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'short-answer', 'matching'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione di testi scritti (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => null,
                    'scoring_weight' => 25,
                    'description' => 'Parte B, 50 points. Même fascicule que la lecture : 2 h 45 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione di testi scritti, B.1', 'name_fr' => 'Résumé guidé',
                            "task" => "Rédiger un résumé de 150 à 200 mots en suivant un plan.",
                            'type' => 'guided-rewrite', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione di testi scritti, B.2', 'name_fr' => 'Composition',
                            "task" => "Une composition de 220 à 250 mots (rapport, récit ou lettre formelle), au choix entre deux sujets.",
                            'types' => ['essay', 'letter-email-writing'], 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['guided-rewrite', 'essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'competenza-linguistica',
                    'task_count' => 4,
                    'name' => 'Competenza linguistica (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 75,
                    'scoring_weight' => 10,
                    'description' => 'Parte C, 4 épreuves, 48 items, ramenée à 20 points.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Competenza linguistica, C.1', 'name_fr' => 'Texte lacunaire ouvert',
                            "task" => "Un texte à quatorze trous : écrire un mot dans chacun.",
                            'type' => 'open-cloze', 'items' => 14, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Competenza linguistica, C.2', 'name_fr' => 'Parties manquantes',
                            "task" => "Compléter un texte en choisissant dix parties manquantes dans une liste.",
                            'type' => 'gapped-text', 'items' => 10, 'source' => 'officiel'],
                        // Repérer et corriger les fautes ligne a ligne : aucun type ne
                        // reproduit exactement ce format, la reponse courte en est le plus proche.
                        ['part' => 3, 'name' => 'Competenza linguistica, C.3', 'name_fr' => 'Correction de fautes',
                            "task" => "Repérer et corriger les fautes ligne par ligne (quatorze items), ou marquer la ligne comme correcte.",
                            'type' => 'short-answer', 'items' => 14, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Competenza linguistica, C.4', 'name_fr' => 'Développer des notes',
                            "task" => "Construire un texte cohérent en développant dix notes.",
                            'type' => 'guided-rewrite', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['open-cloze', 'gapped-text', 'short-answer', 'guided-rewrite'],
                ],
                [
                    'slug' => 'comprensione-ascolto',
                    'task_count' => 3,
                    'name' => "Comprensione dell'ascolto (Compréhension orale)",
                    'skill_type' => 'listening',
                    'time_limit' => 25,
                    'scoring_weight' => 15,
                    'description' => "Parte D, 3 épreuves, ramenée à 30 points.",
                    'parts' => [
                        ['part' => 1, 'name' => "Comprensione dell'ascolto, D.1", 'name_fr' => 'Phrases à compléter',
                            "task" => "Compléter huit phrases avec des mots entendus (quatre au plus dans l'épreuve d'exemple).",
                            'ecoutes' => 2,
                            'type' => 'sentence-completion', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 2, 'name' => "Comprensione dell'ascolto, D.2", 'name_fr' => 'Informations présentes',
                            "task" => "Dire, pour onze affirmations, si elles sont dites ou non.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 11, 'source' => 'officiel'],
                        // La description annonce 12 items ; l'epreuve d'exemple de 2017
                        // n'en compte que 4 (items 20 a 23), entendus une seule fois. Sans
                        // chiffre sur, la partie reste « tache ».
                        ['part' => 3, 'name' => "Comprensione dell'ascolto, D.3", 'name_fr' => 'Tableau à compléter',
                            "task" => "Compléter un tableau ou une grille avec les informations entendues.",
                            'type' => 'table-completion', 'source' => 'tache'],
                    ],
                    'exercise_types' => ['sentence-completion', 'true-false', 'table-completion'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 3,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 20,
                    'scoring_weight' => 30,
                    'description' => "Oral de 18 à 20 minutes, 60 points ; le matériel est remis une vingtaine de minutes avant.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, parte 1', 'name_fr' => 'Deux photographies',
                            "task" => "Comparer deux photographies et en discuter.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, parte 2', 'name_fr' => 'Texte à résumer',
                            "task" => "Résumer un texte.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Produzione orale, parte 3', 'name_fr' => 'Graphique',
                            "task" => "Expliquer un graphique ou un tableau.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-description', 'speaking-long-turn'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C2 : CELI 5 ━━━━━━━━━━
        // Fascicule 1 (A + B) 2 h 45 ; fascicule 2 (C) 1 h 15 ; fascicule 3 (D)
        // 30 min ; oral 20 min environ.
        'C2' => [
            'name' => 'CELI 5',
            'total_duration' => 290,
            'sections' => [
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 2,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => null,
                    'scoring_weight' => 20,
                    'description' => 'Parte A, 2 épreuves, ramenée à 40 points. Même fascicule que la production écrite : 2 h 45 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, A.1', 'name_fr' => 'Deux textes',
                            "task" => "Deux textes : dix questions à choix multiple (cinq par texte), quatre options.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, A.2', 'name_fr' => 'Questions ouvertes',
                            "task" => "Répondre à cinq questions ouvertes (4 à 20 mots par réponse dans l'épreuve d'exemple).",
                            'type' => 'short-answer', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'short-answer'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione di testi scritti (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => null,
                    'scoring_weight' => 30,
                    'description' => 'Parte B, 60 points. Même fascicule que la lecture : 2 h 45 pour les deux.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione di testi scritti, B.1', 'name_fr' => 'Composition libre',
                            "task" => "Une composition de 330 à 360 mots (rapport ou essai, récit, expérience personnelle, y compris sur la civilisation italienne), au choix entre trois sujets.",
                            'type' => 'essay', 'source' => 'officiel'],
                        // Environ 180 mots en tout selon la description ; 90-110 + 70-90
                        // dans l'epreuve d'exemple.
                        ['part' => 2, 'name' => 'Produzione di testi scritti, B.2', 'name_fr' => 'Deux lettres liées',
                            "task" => "Deux lettres ou courriels formels liés, une lettre et sa réponse, environ 180 mots en tout.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'competenza-linguistica',
                    'task_count' => 4,
                    'name' => 'Competenza linguistica (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 75,
                    'scoring_weight' => 10,
                    'description' => 'Parte C, 4 épreuves, 51 items, ramenée à 20 points.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Competenza linguistica, C.1', 'name_fr' => 'Texte lacunaire ouvert',
                            "task" => "Un texte à treize trous : écrire un mot dans chacun.",
                            'type' => 'open-cloze', 'items' => 13, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Competenza linguistica, C.2', 'name_fr' => 'Formes verbales',
                            "task" => "Insérer douze verbes donnés à l'infinitif, à la forme qui convient.",
                            'type' => 'gap-fill', 'items' => 12, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Competenza linguistica, C.3', 'name_fr' => 'Correction de fautes',
                            "task" => "Trouver et corriger quatorze fautes.",
                            'type' => 'short-answer', 'items' => 14, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Competenza linguistica, C.4', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte à douze trous : choisir pour chacun la bonne réponse parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 12, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['open-cloze', 'gap-fill', 'short-answer', 'mcq-cloze'],
                ],
                [
                    'slug' => 'comprensione-ascolto',
                    'task_count' => 3,
                    'name' => "Comprensione dell'ascolto (Compréhension orale)",
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 15,
                    'description' => "Parte D, 3 épreuves, 31 items, ramenée à 30 points.",
                    'parts' => [
                        // 10 items selon la description ; l'epreuve d'exemple en compte 9.
                        ['part' => 1, 'name' => "Comprensione dell'ascolto, D.1", 'name_fr' => 'Deux textes',
                            "task" => "Deux textes : dix questions à choix multiple (cinq par texte), quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => "Comprensione dell'ascolto, D.2", 'name_fr' => 'Informations présentes',
                            "task" => "Dire, pour onze affirmations, si elles sont dites ou non.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 11, 'source' => 'officiel'],
                        ['part' => 3, 'name' => "Comprensione dell'ascolto, D.3", 'name_fr' => 'Phrases à compléter',
                            "task" => "Compléter dix phrases, quatre mots au plus, synonymes acceptés. Une seule écoute.",
                            'ecoutes' => 1,
                            'type' => 'sentence-completion', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false', 'sentence-completion'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 3,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 20,
                    'scoring_weight' => 25,
                    'description' => "Oral d'environ 20 minutes, 50 points ; le matériel est remis une vingtaine de minutes avant.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, parte 1', 'name_fr' => 'Photographie',
                            "task" => "Parler d'une photographie.",
                            'type' => 'picture-description', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, parte 2', 'name_fr' => 'Texte à résumer',
                            "task" => "Résumer un texte.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Produzione orale, parte 3', 'name_fr' => 'Maximes',
                            "task" => "Commenter des expressions ou des maximes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-description', 'speaking-long-turn', 'speaking-discussion'],
                ],
            ],
        ],
    ],
];
