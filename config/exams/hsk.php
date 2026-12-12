<?php

/**
 * HSK - 汉语水平考试 (Hanyu Shuiping Kaoshi) - Chinese Testing International (CTI)
 * Source : chinesetest.cn
 *
 * Level-based : HSK 1 a HSK 6 (HSK « 2.0 », en vigueur depuis 2010).
 *
 * CORRESPONDANCE AVEC LE CECR — A LIRE AVANT D'UTILISER CES CLES.
 * L'application raisonne en niveaux CECR : les paliers ci-dessous sont donc
 * ranges sous A1..C2, et le vrai nom HSK est dans `name`. Cette
 * correspondance HSK 1 = A1 … HSK 6 = C2 est celle que donnent les syllabus
 * officiels du HSK 2.0 (« 对应于…《欧洲语言共同参考框架（CEF）》A1 级 »,
 * etc.). Elle est largement contestee : on estime couramment qu'un HSK 6 se
 * situe plutot vers le B2-C1, et aucune page actuelle de CTI ne la reprend.
 * Elle sert ici de rangement, pas d'equivalence a annoncer a l'apprenant.
 *
 * HSK 3.0 — CE FICHIER VA DEVOIR CHANGER.
 * CTI annonce (notice « 3.0版HSK将于12月13日正式开考 ») que le HSK 3.0, a neuf
 * niveaux, ouvre au monde entier le 2026-12-13, et les pages de niveau de
 * chinesetest.cn affichent deja les nouvelles structures (HSK 1 : 40 items en
 * 35 min ; HSK 2 : 60 items avec une partie ecrite, sur 300 ; HSK 3 : 70 items
 * en 78 min…). Au HSK 3.0, l'oral est obligatoire avec l'ecrit pour les
 * niveaux 3 a 6. Aucun document officiel lu ne dit quand cesse le HSK 2.0.
 * Les structures 3.0 partie par partie n'ont pas pu etre lues (syllabus
 * download.chinesetest.cn inaccessibles) : ce fichier decrit donc le HSK 2.0,
 * tel que ses syllabus officiels le definissent.
 *
 * Reussite (lue) : HSK 1 et 2, ecoute + lecture, 100 points chacune, 120 sur
 * 200 pour reussir ; HSK 3 a 6, ecoute + lecture + ecriture, 180 sur 300. Le
 * `pass_mark` ci-dessous est celui des niveaux 3 a 6.
 *
 * Les durees totales incluent 5 minutes pour remplir les informations
 * personnelles, et le temps de report des reponses apres l'ecoute (3 minutes
 * aux niveaux 1-2, 5 aux niveaux 3-6). Les durees par section ont ete
 * reconstituees a partir de tableaux mal extraits du PDF ; elles retombent
 * bien sur le total publie.
 *
 * L'ORAL (HSKK) est un examen distinct, avec ses trois niveaux (初级 pour
 * HSK 1-2, 中级 pour HSK 3-4, 高级 pour HSK 5-6), 100 points, 60 pour
 * reussir. Il figure ici comme section `hskk` du palier correspondant, pour
 * qu'on puisse s'y entrainer ; sa duree n'entre pas dans `total_duration`.
 */

return [
    'slug' => 'hsk',
    'name' => 'HSK',
    'language' => 'chinese',

    'scoring' => [
        'type' => 'level',
        'total' => 300,
        'pass_mark' => 180,
        'section_max' => 100,
        'overall_calculation' => 'sum',
    ],

    'variants' => null,

    // ─── Structure par niveau ───
    /*
     * QUI A VERIFIE QUOI, ET QUAND.
     *
     * Syllabus officiels « 新汉语水平考试（HSK）介绍 / HSK（N级）介绍 » avec
     * sujet type (样卷), edition Hanban, sur old.chinesetest.cn ; page HSKK de
     * chinesetest.cn pour l'oral.
     */
    'verifications' => [
        'A1' => ['document' => 'HSK（一级）介绍 et 样卷, syllabus officiel du HSK 2.0, old.chinesetest.cn/userfiles/file/dagang/HSK1.pdf ; HSKK : admin.chinesetest.cn/gonewcontent.do?id=40576416', 'date' => '2026-12-12'],
        'A2' => ['document' => 'HSK（二级）介绍 et 样卷, syllabus officiel du HSK 2.0, old.chinesetest.cn/userfiles/file/dagang/HSK2.pdf ; HSKK : admin.chinesetest.cn/gonewcontent.do?id=40576416', 'date' => '2026-12-12'],
        'B1' => ['document' => 'HSK（三级）介绍 et 样卷, syllabus officiel du HSK 2.0, old.chinesetest.cn/userfiles/file/dagang/HSK3.pdf ; HSKK : admin.chinesetest.cn/gonewcontent.do?id=40576416', 'date' => '2026-12-12'],
        'B2' => ['document' => 'HSK（四级）介绍 et 样卷, syllabus officiel du HSK 2.0, old.chinesetest.cn/userfiles/file/dagang/HSK4.pdf ; HSKK : admin.chinesetest.cn/gonewcontent.do?id=40576416', 'date' => '2026-12-12'],
        'C1' => ['document' => 'HSK（五级）介绍 et 样卷, syllabus officiel du HSK 2.0, old.chinesetest.cn/userfiles/file/dagang/HSK5.pdf ; HSKK : admin.chinesetest.cn/gonewcontent.do?id=40576416', 'date' => '2026-12-12'],
        'C2' => ['document' => 'HSK（六级）介绍 et 样卷, syllabus officiel du HSK 2.0, old.chinesetest.cn/userfiles/file/dagang/HSK6.pdf ; HSKK : admin.chinesetest.cn/gonewcontent.do?id=40576416', 'date' => '2026-12-12'],
    ],

    'levels' => [
        // ━━━━━━━━━━ A1 : HSK 1 (150 mots) ━━━━━━━━━━
        'A1' => [
            'name' => 'HSK 1（一级）',
            'total_duration' => 40,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 4,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 15,
                    'scoring_weight' => 50,
                    'description' => '4 parties, 20 items, chaque item entendu deux fois. Le pinyin est imprimé sur le sujet.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Mot et image',
                            "task" => "Cinq items : un mot ou une expression entendus et une image, dire si l'image correspond.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Phrase et images',
                            "task" => "Cinq phrases entendues : pour chacune, choisir la bonne image parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'picture-mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Dialogue et images',
                            "task" => "Cinq courts dialogues : associer chacun à l'image qui lui correspond, parmi plusieurs.",
                            'ecoutes' => 2,
                            'type' => 'picture-mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '听力，第四部分', 'name_fr' => 'Phrase et question',
                            "task" => "Une phrase, puis une question posée par une seconde voix : choisir la bonne réponse parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['true-false', 'picture-mcq', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 4,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 17,
                    'scoring_weight' => 50,
                    'description' => '4 parties, 20 items. Le pinyin est imprimé sur le sujet.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Mot et image',
                            "task" => "Cinq items : un mot écrit et une image, dire s'ils correspondent.",
                            'type' => 'true-false', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Phrase et image',
                            "task" => "Cinq phrases : associer chacune à l'image qui lui correspond.",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Questions et réponses',
                            "task" => "Associer cinq questions à leurs cinq réponses.",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '阅读，第四部分', 'name_fr' => 'Mot manquant',
                            "task" => "Cinq phrases à un trou : choisir le mot qui convient dans la liste proposée.",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['true-false', 'matching', 'gap-fill'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSKK 初级（口试）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 17,
                    'scoring_weight' => null,
                    'description' => "Examen oral distinct du HSK, niveau élémentaire (correspond aux HSK 1-2) : 27 items enregistrés, environ 17 minutes dont 7 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSKK 初级，第一部分（听后重复）', 'name_fr' => 'Écouter et répéter',
                            "task" => "Écouter quinze phrases et les répéter. Quatre minutes.",
                            'type' => 'listen-repeat', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSKK 初级，第二部分（听后回答）', 'name_fr' => 'Écouter et répondre',
                            "task" => "Écouter dix questions et répondre brièvement à chacune. Trois minutes.",
                            'type' => 'speaking-response', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSKK 初级，第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions, pinyin fourni : répondre à chacune en cinq phrases au moins. Trois minutes.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['listen-repeat', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ A2 : HSK 2 (300 mots) ━━━━━━━━━━
        'A2' => [
            'name' => 'HSK 2（二级）',
            'total_duration' => 55,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 4,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 25,
                    'scoring_weight' => 50,
                    'description' => '4 parties, 35 items, chaque item entendu deux fois. Le pinyin est imprimé sur le sujet.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Phrase et image',
                            "task" => "Dix phrases entendues, chacune avec une image : dire si l'image correspond.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Dialogue et images',
                            "task" => "Dix courts dialogues : associer chacun à l'image qui lui correspond.",
                            'ecoutes' => 2,
                            'type' => 'picture-mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Dialogue court et question',
                            "task" => "Dix dialogues de deux répliques suivis d'une question : choisir la bonne réponse parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '听力，第四部分', 'name_fr' => 'Dialogue long et question',
                            "task" => "Cinq dialogues de quatre ou cinq répliques suivis d'une question : choisir la bonne réponse parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['true-false', 'picture-mcq', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 4,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 22,
                    'scoring_weight' => 50,
                    'description' => '4 parties, 25 items. Le pinyin est imprimé sur le sujet.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Phrase et image',
                            "task" => "Cinq phrases : associer chacune à l'image qui lui correspond.",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Mot manquant',
                            "task" => "Cinq phrases à un trou : choisir le mot qui convient dans la liste proposée.",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Deux phrases',
                            "task" => "Cinq paires de phrases : dire si la seconde est conforme à ce que dit la première.",
                            'type' => 'true-false', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '阅读，第四部分', 'name_fr' => 'Phrases associées',
                            "task" => "Vingt phrases : former dix paires de phrases qui se répondent.",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'gap-fill', 'true-false'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSKK 初级（口试）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 17,
                    'scoring_weight' => null,
                    'description' => "Examen oral distinct du HSK, niveau élémentaire (correspond aux HSK 1-2) : 27 items enregistrés, environ 17 minutes dont 7 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSKK 初级，第一部分（听后重复）', 'name_fr' => 'Écouter et répéter',
                            "task" => "Écouter quinze phrases et les répéter. Quatre minutes.",
                            'type' => 'listen-repeat', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSKK 初级，第二部分（听后回答）', 'name_fr' => 'Écouter et répondre',
                            "task" => "Écouter dix questions et répondre brièvement à chacune. Trois minutes.",
                            'type' => 'speaking-response', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSKK 初级，第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions, pinyin fourni : répondre à chacune en cinq phrases au moins. Trois minutes.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['listen-repeat', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B1 : HSK 3 (600 mots) ━━━━━━━━━━
        'B1' => [
            'name' => 'HSK 3（三级）',
            'total_duration' => 90,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 4,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 35,
                    'scoring_weight' => 33,
                    'description' => '4 parties, 40 items, chaque item entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Dialogue et images',
                            "task" => "Dix courts dialogues : associer chacun à l'image qui lui correspond.",
                            'ecoutes' => 2,
                            'type' => 'picture-mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Passage et phrase',
                            "task" => "Dix courts passages entendus, chacun avec une phrase imprimée : dire si la phrase est conforme.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Dialogue court et question',
                            "task" => "Dix dialogues de deux répliques suivis d'une question : choisir la bonne réponse parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '听力，第四部分', 'name_fr' => 'Dialogue long et question',
                            "task" => "Dix dialogues de quatre ou cinq répliques suivis d'une question : choisir la bonne réponse parmi trois.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'true-false', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 30,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 30 items.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Phrases associées',
                            "task" => "Vingt phrases : former dix paires de phrases qui se répondent.",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Mot manquant',
                            "task" => "Dix phrases ou courts dialogues à un trou : choisir le mot qui convient dans la liste proposée.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Passages courts',
                            "task" => "Dix courts passages, une question chacun : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'gap-fill', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '书写 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 15,
                    'scoring_weight' => 34,
                    'description' => '2 parties, 10 items : construire des phrases, écrire des caractères.',
                    'parts' => [
                        ['part' => 1, 'name' => '书写，第一部分', 'name_fr' => 'Construire la phrase',
                            "task" => "Cinq items : remettre les mots donnés dans l'ordre pour former une phrase correcte.",
                            'type' => 'build-a-sentence', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '书写，第二部分', 'name_fr' => 'Écrire le caractère',
                            "task" => "Cinq phrases à un trou : écrire le bon caractère.",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['build-a-sentence', 'gap-fill'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSKK 中级（口试）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 21,
                    'scoring_weight' => null,
                    'description' => "Examen oral distinct du HSK, niveau intermédiaire (correspond aux HSK 3-4) : 14 items enregistrés, environ 21 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSKK 中级，第一部分（听后重复）', 'name_fr' => 'Écouter et répéter',
                            "task" => "Écouter dix phrases et les répéter. Trois minutes.",
                            'type' => 'listen-repeat', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSKK 中级，第二部分（看图说话）', 'name_fr' => 'Parler à partir d\'une image',
                            "task" => "Deux images : décrire chacune et en parler. Quatre minutes.",
                            'type' => 'picture-description', 'items' => 2, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSKK 中级，第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions : répondre à chacune. Quatre minutes.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['listen-repeat', 'picture-description', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B2 : HSK 4 (1200 mots) ━━━━━━━━━━
        'B2' => [
            'name' => 'HSK 4（四级）',
            'total_duration' => 105,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 3,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 45 items, chaque item entendu une seule fois.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Passage et phrase',
                            "task" => "Dix passages entendus, chacun avec une phrase imprimée : dire si la phrase est conforme.",
                            'ecoutes' => 1,
                            'type' => 'true-false', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Dialogue court et question',
                            "task" => "Quinze dialogues de deux répliques suivis d'une question : choisir la bonne réponse parmi quatre.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Dialogues longs et passages',
                            "task" => "Des dialogues de quatre ou cinq répliques et de courts passages, une ou deux questions chacun : vingt questions à choix multiple, quatre options.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['true-false', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 40,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 40 items.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Mot manquant',
                            "task" => "Dix phrases ou courts dialogues à un trou : choisir le mot qui convient dans la liste proposée.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Remettre en ordre',
                            "task" => "Dix items de trois phrases : les remettre dans l'ordre logique.",
                            'type' => 'ordering', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Passages courts',
                            "task" => "De courts passages, une ou deux questions chacun : vingt questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'ordering', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '书写 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 25,
                    'scoring_weight' => 34,
                    'description' => '2 parties, 15 items : construire des phrases, écrire une phrase sur une image.',
                    'parts' => [
                        ['part' => 1, 'name' => '书写，第一部分', 'name_fr' => 'Construire la phrase',
                            "task" => "Dix items : remettre les mots donnés dans l'ordre pour former une phrase correcte.",
                            'type' => 'build-a-sentence', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '书写，第二部分', 'name_fr' => 'Phrase sur une image',
                            "task" => "Cinq images, chacune avec un mot imposé : écrire une phrase qui emploie ce mot et décrit l'image.",
                            'type' => 'short-writing', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['build-a-sentence', 'short-writing'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSKK 中级（口试）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 21,
                    'scoring_weight' => null,
                    'description' => "Examen oral distinct du HSK, niveau intermédiaire (correspond aux HSK 3-4) : 14 items enregistrés, environ 21 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSKK 中级，第一部分（听后重复）', 'name_fr' => 'Écouter et répéter',
                            "task" => "Écouter dix phrases et les répéter. Trois minutes.",
                            'type' => 'listen-repeat', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSKK 中级，第二部分（看图说话）', 'name_fr' => 'Parler à partir d\'une image',
                            "task" => "Deux images : décrire chacune et en parler. Quatre minutes.",
                            'type' => 'picture-description', 'items' => 2, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSKK 中级，第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions : répondre à chacune. Quatre minutes.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['listen-repeat', 'picture-description', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C1 : HSK 5 (2500 mots) ━━━━━━━━━━
        'C1' => [
            'name' => 'HSK 5（五级）',
            'total_duration' => 125,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 2,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 33,
                    'description' => '2 parties, 45 items, chaque item entendu une seule fois.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Dialogue court et question',
                            "task" => "Vingt dialogues de deux répliques suivis d'une question : choisir la bonne réponse parmi quatre.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Dialogues longs et passages',
                            "task" => "Des dialogues de quatre ou cinq répliques et des passages, une ou plusieurs questions chacun : vingt-cinq questions à choix multiple, quatre options.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 25, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 45,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 45 items.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Texte lacunaire',
                            "task" => "Des textes à trous : quinze trous, à combler chacun par un mot ou une phrase choisis parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Passage et affirmations',
                            "task" => "Dix courts passages : choisir, parmi quatre affirmations, celle qui est conforme au texte.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Textes longs',
                            "task" => "Des textes suivis de plusieurs questions : vingt questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq-cloze', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '书写 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 40,
                    'scoring_weight' => 34,
                    'description' => '2 parties, 10 items : construire des phrases, puis deux textes courts d\'environ 80 caractères.',
                    'parts' => [
                        ['part' => 1, 'name' => '书写，第一部分', 'name_fr' => 'Construire la phrase',
                            "task" => "Huit items : remettre les mots donnés dans l'ordre pour former une phrase correcte.",
                            'type' => 'build-a-sentence', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '书写，第二部分', 'name_fr' => 'Deux textes courts',
                            "task" => "Deux textes d'environ 80 caractères : l'un en employant les mots donnés, l'autre à partir d'une image.",
                            'type' => 'short-writing', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['build-a-sentence', 'short-writing'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSKK 高级（口试）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 24,
                    'scoring_weight' => null,
                    'description' => "Examen oral distinct du HSK, niveau avancé (correspond aux HSK 5-6) : 6 items enregistrés, environ 24 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSKK 高级，第一部分（听后复述）', 'name_fr' => 'Écouter et redire',
                            "task" => "Écouter trois enregistrements et redire chacun avec ses mots. Sept minutes.",
                            'type' => 'speaking-long-turn', 'items' => 3, 'source' => 'officiel'],
                        // Lecture a voix haute d'un texte : aucun type ne la reproduit
                        // exactement, l'enregistreur de reponse orale est le plus proche.
                        ['part' => 2, 'name' => 'HSKK 高级，第二部分（朗读）', 'name_fr' => 'Lire à voix haute',
                            "task" => "Lire un texte à voix haute. Deux minutes.",
                            'type' => 'speaking-response', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSKK 高级，第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions : répondre à chacune. Cinq minutes.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C2 : HSK 6 (5000 mots et plus) ━━━━━━━━━━
        'C2' => [
            'name' => 'HSK 6（六级）',
            'total_duration' => 140,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 3,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 35,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 50 items, chaque item entendu une seule fois.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Passage et affirmations',
                            "task" => "Quinze courts passages : choisir, parmi quatre affirmations, celle qui est conforme à ce qui est dit.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Interviews',
                            "task" => "Trois interviews, cinq questions chacune : choisir la bonne réponse parmi quatre.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Passages longs',
                            "task" => "Des passages suivis de plusieurs questions : vingt questions à choix multiple, quatre options.",
                            'ecoutes' => 1,
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 4,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 50,
                    'scoring_weight' => 33,
                    'description' => '4 parties, 50 items.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Phrase fautive',
                            "task" => "Dix items de quatre phrases : trouver celle qui contient une faute (病句).",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Texte lacunaire',
                            "task" => "Dix passages à trois, quatre ou cinq trous : choisir la meilleure des quatre propositions.",
                            'type' => 'mcq-cloze', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Phrases à replacer',
                            "task" => "Deux textes à cinq trous chacun : replacer les phrases manquantes, cinq proposées par texte.",
                            'type' => 'gapped-text', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '阅读，第四部分', 'name_fr' => 'Textes longs',
                            "task" => "Des textes suivis de plusieurs questions : vingt questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'mcq-cloze', 'gapped-text'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 1,
                    'name' => '书写 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 45,
                    'scoring_weight' => 34,
                    'description' => "1 tâche : résumer (缩写) un récit d'environ 1000 caractères en 400 caractères environ.",
                    'parts' => [
                        ['part' => 1, 'name' => '书写（缩写）', 'name_fr' => 'Résumé de récit',
                            "task" => "Lire un récit d'environ 1000 caractères en dix minutes, puis le résumer en 400 caractères environ en trente-cinq minutes, avec un titre de son choix, sans donner son avis.",
                            'type' => 'guided-rewrite', 'items' => 1, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['guided-rewrite', 'short-writing'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSKK 高级（口试）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 24,
                    'scoring_weight' => null,
                    'description' => "Examen oral distinct du HSK, niveau avancé (correspond aux HSK 5-6) : 6 items enregistrés, environ 24 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSKK 高级，第一部分（听后复述）', 'name_fr' => 'Écouter et redire',
                            "task" => "Écouter trois enregistrements et redire chacun avec ses mots. Sept minutes.",
                            'type' => 'speaking-long-turn', 'items' => 3, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSKK 高级，第二部分（朗读）', 'name_fr' => 'Lire à voix haute',
                            "task" => "Lire un texte à voix haute. Deux minutes.",
                            'type' => 'speaking-response', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSKK 高级，第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions : répondre à chacune. Cinq minutes.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'speaking-response'],
                ],
            ],
        ],
    ],
];
