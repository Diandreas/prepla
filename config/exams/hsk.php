<?php

/**
 * HSK - 中文水平考试 (Zhongwen Shuiping Kaoshi) - Chinese Testing International (CTI)
 * Source : chinesetest.cn
 *
 * CE FICHIER DECRIT LE HSK 3.0 (« nouveau HSK »).
 * CTI a annonce le 2026-09-09 (notice « HSK 3.0 will be officially launched
 * worldwide on December 13, 2026! », chinesetest.cn/news/51336883) que le
 * HSK 3.0 ouvre au monde entier le 2026-12-13. Il suit la norme
 * 《国际中文教育中文水平等级标准》 (GF0025-2021) : trois paliers, neuf niveaux —
 * 初等 1-3 (communication de base au quotidien), 中等 4-6 (etudes, travail,
 * vie courante), 高等 7-9 (registres specialises, professionnels,
 * academiques). Le syllabus officiel « 中文水平考试 HSK 考试大纲 » (publie
 * 2025-11, en vigueur 2026-07) donne taches, themes, vocabulaire, caracteres
 * et grammaire par niveau, mais PAS la forme des epreuves : celle-ci a ete
 * lue dans les sujets types officiels (样卷) et sur les pages de niveau de
 * chinesetest.cn (voir `verifications`).
 *
 * FIN DU HSK 2.0. Aucun document officiel lu ne dit quand le HSK 2.0 cesse.
 * Le calendrier CTI 2026 (« 2026年考试日期 ») ne distingue pas les versions :
 * il annonce une session « HSK（一—六级）、HSK口语 » le 7 novembre puis celle du
 * 13 decembre, qui est l'ouverture du 3.0. Des sites tiers affirment que le
 * 7 novembre 2026 etait la derniere session 2.0 du calendrier CTI : non
 * verifie dans un texte de CTI.
 *
 * CORRESPONDANCE AVEC LE CECR — A LIRE AVANT D'UTILISER CES CLES.
 * L'application raisonne en niveaux CECR : les niveaux 1 a 6 du HSK 3.0 sont
 * donc ranges sous A1..C2 (niveau 1 = A1, 2 = A2, 3 = B1, 4 = B2, 5 = C1,
 * 6 = C2), et le vrai nom est dans `name`. Ce n'est PAS une equivalence :
 * aucune page actuelle de CTI ne rattache le HSK 3.0 au CECR, et l'ancienne
 * correspondance HSK 6 = C2 (syllabus du HSK 2.0) etait deja largement
 * contestee. C'est un rangement, rien qu'on puisse annoncer a l'apprenant
 * (« ton HSK 4 vaut un B2 » serait faux).
 *
 * NIVEAUX 7-9 : NON PROPOSES. C'est UN examen unique, sur ordinateur
 * seulement, qui classe le candidat « sous le niveau 7 », 7, 8 ou 9 (modele
 * IRT, chaque competence notee de 0 a 100, pas de total). 91 items, environ
 * 200 minutes, cinq epreuves (page chinesetest.cn/HSK/7-9 et HSK（七—九级）样卷) :
 *  - 听力 : 40 items, environ 33 min — partie 1, 10 items vrai/faux sur
 *    l'original ; parties 2 et 3, 12 et 18 items (QCM ou reponse breve) ;
 *  - 阅读 : 40 items, 50 min — 21 QCM, 5 paragraphes a remettre en ordre,
 *    14 reponses de dix caracteres au plus ;
 *  - 写作 : 2 taches, 55 min — decrire et analyser un graphique (200
 *    caracteres au moins, 15 min), dissertation sur un theme (40 min) ;
 *  - 翻译 : 4 taches, environ 42 min — deux textes a traduire par ecrit vers
 *    le chinois (35 min), deux interpretations orales ;
 *  - 口语 : 5 taches, environ 20 min — 应用读说, trois questions sur un
 *    document entendu, une prise de position.
 * Il n'a pas de cle ici : l'application n'a pas de palier au-dessus de C2, et
 * le ranger sous C2 effacerait le vrai niveau 6. Pas de section « traduction »
 * pour la meme raison : seul cet examen en comporte.
 *
 * REUSSITE (lue sur les pages de niveau). Niveau 1 : ecoute + lecture, 200
 * points, 120 pour reussir. Niveaux 2 a 4 : ecoute + lecture + ecriture, 300
 * points, 180 pour reussir. Niveaux 5 et 6 : 300 points, mais la page ne
 * publie AUCUN seuil de reussite. Le `pass_mark` ci-dessous est celui des
 * niveaux 2 a 4.
 *
 * DUREES. Le sujet type annonce « 全部考试约 N 分钟（含考生填写个人信息时间
 * 5 分钟）» : 40, 60, 83, 85, 110 et 125 minutes du niveau 1 au niveau 6.
 * La page de niveau annonce 5 minutes de moins (35, 55, 78, 80, 105, 120) :
 * elle ne compte pas le remplissage des informations personnelles. Ce n'est
 * pas une contradiction ; `total_duration` reprend le chiffre du sujet type,
 * comme le faisait ce fichier pour le HSK 2.0. Apres l'ecoute, 3 minutes
 * (niveaux 1-2) ou 5 minutes (niveaux 3-6) servent a reporter les reponses :
 * elles ne sont pas dans le `time_limit` de l'ecoute. Le nombre d'ecoutes de
 * chaque enregistrement n'est ecrit nulle part dans ce qui a ete lu (la
 * consigne est dans l'audio) : aucune partie ne le declare.
 *
 * L'ORAL. Il n'y en a pas aux niveaux 1 et 2. Aux niveaux 3 a 6, chaque
 * niveau a son examen oral, « HSK口语（N级）» (HSK Speaking), qui remplace les
 * trois niveaux de l'ancien HSKK (初级, 中级, 高级) : le calendrier CTI 2026 ne
 * connait plus que « HSK口语 », et la page /HSKK de chinesetest.cn presente
 * desormais les quatre niveaux du HSK Speaking. Il s'enregistre a part, 100
 * points, 60 pour reussir, note a part et non additionne au total ecrit. CTI
 * a fait savoir des la phase d'essai que les candidats aux niveaux 3 a 6
 * « 要与对应的口语考试同时报名 » (notice reprise par gmw.cn le 2025-12-19) ;
 * aucun texte officiel lu ne dit qu'on ne peut pas passer l'ecrit seul. Il
 * figure ici comme section `hskk` du niveau — le slug est garde pour que les
 * exercices oraux deja produits restent rattaches ; il correspond d'ailleurs
 * a l'adresse chinesetest.cn/HSKK. Sa duree n'entre pas dans `total_duration`.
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
     * « source => officiel » sur une partie signifie : lu dans le document de
     * l'organisme, avec ses chiffres. Ici, deux sources CTI concordantes :
     *  - les sujets types officiels du HSK 3.0 et leurs corriges, dans
     *    l'archive « HSK3.0.zip » (lien « Sample Questions » de chinesetest.cn,
     *    hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip), edites
     *    par le 中外语言交流合作中心 : nombre de parties, numeros des items,
     *    consignes, forme de chaque item ;
     *  - les pages de niveau de chinesetest.cn (onglet « Test Structure ») :
     *    items par partie, durees, points, seuil de reussite.
     * Les deux donnent les memes nombres d'items partie par partie, a tous les
     * niveaux. Une seule coquille releve : le corrige du niveau 2 numerote les
     * items d'ecriture 54-63 au lieu de 51-60.
     */
    'verifications' => [
        'A1' => ['document' => 'HSK（一级）样卷 et 样卷答案, archive officielle HSK3.0.zip (hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip) ; page « HSK Level 1 — Test Structure », chinesetest.cn/HSK/1', 'date' => '2026-12-12'],
        'A2' => ['document' => 'HSK（二级）样卷 et 样卷答案, archive officielle HSK3.0.zip (hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip) ; page « HSK Level 2 — Test Structure », chinesetest.cn/HSK/2', 'date' => '2026-12-12'],
        'B1' => ['document' => 'HSK（三级）样卷, 样卷答案 et HSK（三级）口语样卷, archive officielle HSK3.0.zip (hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip) ; pages « Test Structure » chinesetest.cn/HSK/3 et chinesetest.cn/HSKK/1 (HSK Speaking Level 3)', 'date' => '2026-12-12'],
        'B2' => ['document' => 'HSK（四级）样卷, 样卷答案 et HSK（四级）口语样卷, archive officielle HSK3.0.zip (hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip) ; pages « Test Structure » chinesetest.cn/HSK/4 et chinesetest.cn/HSKK/2 (HSK Speaking Level 4)', 'date' => '2026-12-12'],
        'C1' => ['document' => 'HSK（五级）样卷, 样卷答案 et HSK（五级）口语样卷, archive officielle HSK3.0.zip (hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip) ; pages « Test Structure » chinesetest.cn/HSK/5 et chinesetest.cn/HSKK/3 (HSK Speaking Level 5)', 'date' => '2026-12-12'],
        'C2' => ['document' => 'HSK（六级）样卷, 样卷答案 et HSK（六级）口语样卷, archive officielle HSK3.0.zip (hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip) ; pages « Test Structure » chinesetest.cn/HSK/6 et chinesetest.cn/HSKK/4 (HSK Speaking Level 6)', 'date' => '2026-12-12'],
    ],

    'levels' => [
        // ━━━━━━━━━━ A1 : HSK 3.0, niveau 1 (初等) ━━━━━━━━━━
        'A1' => [
            'name' => 'HSK 3.0 · 一级',
            'total_duration' => 40,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 4,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 12,
                    'scoring_weight' => 50,
                    'description' => "4 parties, 20 items, environ 12 minutes, puis 3 minutes pour reporter les réponses. Le pinyin est imprimé au-dessus des caractères.",
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Choisir l’image',
                            "task" => "Cinq items : écouter, puis choisir parmi trois images (A, B, C) celle qui correspond.",
                            'type' => 'picture-mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Choisir la réponse',
                            "task" => "Cinq questions entendues (seules les réponses sont imprimées) : choisir parmi trois la réplique qui convient.",
                            'type' => 'listen-choose-response', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Dialogue et images',
                            "task" => "Cinq courts dialogues : associer chacun à l'une des six images proposées (A à F).",
                            'type' => 'picture-mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '听力，第四部分', 'name_fr' => 'Phrase et question',
                            "task" => "Une phrase, puis une question : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'listen-choose-response', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 4,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 20,
                    'scoring_weight' => 50,
                    'description' => '4 parties, 20 items, 20 minutes. Le pinyin est imprimé au-dessus des caractères.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Phrase et image',
                            "task" => "Cinq phrases : associer chacune à l'une des six images proposées (A à F).",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Questions et réponses',
                            "task" => "Cinq questions : associer chacune à sa réponse parmi six (A à F).",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Mot manquant',
                            "task" => "Cinq phrases ou mini-dialogues à un trou : choisir le mot qui convient parmi six (A à F).",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '阅读，第四部分', 'name_fr' => 'Phrase et question',
                            "task" => "Cinq phrases courtes, chacune suivie d'une question (★) : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'gap-fill', 'mcq'],
                ],
            ],
        ],

        // ━━━━━━━━━━ A2 : HSK 3.0, niveau 2 (初等) ━━━━━━━━━━
        'A2' => [
            'name' => 'HSK 3.0 · 二级',
            'total_duration' => 60,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 3,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 17,
                    'scoring_weight' => 33,
                    'description' => "3 parties, 25 items, environ 17 minutes, puis 3 minutes pour reporter les réponses. Le pinyin est imprimé au-dessus des caractères.",
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Choisir l’image',
                            "task" => "Cinq items : écouter, puis choisir parmi trois images (A, B, C) celle qui correspond.",
                            'type' => 'picture-mcq', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Dialogue et images',
                            "task" => "Dix courts dialogues, en deux séries de cinq : associer chacun à l'une des images proposées (A à F).",
                            'type' => 'picture-mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Dialogue et question',
                            "task" => "Dix courts dialogues suivis d'une question : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 4,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 25,
                    'scoring_weight' => 33,
                    'description' => '4 parties, 25 items, 25 minutes. Le pinyin est imprimé au-dessus des caractères.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Phrase et image',
                            "task" => "Cinq phrases : associer chacune à l'une des six images proposées (A à F).",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Mot manquant',
                            "task" => "Cinq phrases ou mini-dialogues à un trou : choisir le mot qui convient parmi six.",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Phrases associées',
                            "task" => "Dix phrases, en deux séries de cinq : associer chacune à la phrase qui lui répond ou la prolonge (A à F).",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 4, 'name' => '阅读，第四部分', 'name_fr' => 'Texte court et question',
                            "task" => "Cinq textes de une à trois phrases, chacun suivi d'une question (★) : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'gap-fill', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '书写 (Écriture des caractères)',
                    'skill_type' => 'writing',
                    'time_limit' => 10,
                    'scoring_weight' => 34,
                    'description' => '2 parties, 10 items, 10 minutes : compléter des caractères.',
                    'parts' => [
                        // Choisir le composant (部件) qui complete un caractere : aucun
                        // type ne le reproduit. On reprend l'appariement, puisque chaque
                        // item recoit l'un des six composants proposes (A a F).
                        ['part' => 1, 'name' => '书写，第一部分', 'name_fr' => 'Composant manquant',
                            "task" => "Cinq mots dont un caractère est incomplet (pinyin fourni) : choisir parmi six composants (A à F) celui qui le complète.",
                            'type' => 'matching', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '书写，第二部分', 'name_fr' => 'Écrire le caractère',
                            "task" => "Cinq phrases à un trou : écrire le caractère qui manque.",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'gap-fill'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B1 : HSK 3.0, niveau 3 (初等) ━━━━━━━━━━
        'B1' => [
            'name' => 'HSK 3.0 · 三级',
            'total_duration' => 83,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 3,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 23,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 30 items, environ 23 minutes, puis 5 minutes pour reporter les réponses.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Dialogue et images',
                            "task" => "Dix courts dialogues, en deux séries de cinq : associer chacun à l'une des images proposées (A à F).",
                            'type' => 'picture-mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Dialogue et question',
                            "task" => "Dix courts dialogues suivis d'une question : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Passage et question',
                            "task" => "Dix courts passages dits par une seule voix, suivis d'une question : choisir la bonne réponse parmi trois.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['picture-mcq', 'mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 30,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 30 items, 30 minutes.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Phrases associées',
                            "task" => "Dix phrases, en deux séries de cinq : associer chacune à la réplique qui lui répond (A à F).",
                            'type' => 'matching', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Mot manquant',
                            "task" => "Dix phrases ou mini-dialogues à un trou, en deux séries de cinq : choisir le mot qui convient parmi six.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Textes courts',
                            "task" => "Des textes courts suivis d'une ou deux questions (★) : dix questions, trois options.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['matching', 'gap-fill', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '书写 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 20,
                    'scoring_weight' => 34,
                    'description' => '2 parties, 10 items, 20 minutes : écrire des caractères, construire des phrases.',
                    'parts' => [
                        ['part' => 1, 'name' => '书写，第一部分', 'name_fr' => 'Écrire le caractère',
                            "task" => "Cinq phrases à un trou : écrire le caractère qui manque.",
                            'type' => 'gap-fill', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '书写，第二部分', 'name_fr' => 'Phrase avec un mot donné',
                            "task" => "Cinq mots imposés : écrire pour chacun une phrase qui l'emploie.",
                            'type' => 'short-writing', 'items' => 5, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'short-writing'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSK 口语（三级）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 15,
                    'scoring_weight' => null,
                    'description' => "Examen oral du niveau 3, inscrit et noté à part : 15 items enregistrés, environ 15 minutes dont 6 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSK 口语（三级），第一部分（听后重复）', 'name_fr' => 'Écouter et répéter',
                            "task" => "Huit phrases entendues : répéter chacune (10 secondes par item).",
                            'type' => 'listen-repeat', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSK 口语（三级），第二部分（看图说话）', 'name_fr' => 'Parler sur une image',
                            "task" => "Cinq images : dire pour chacune ce qu'elle montre (15 secondes par item).",
                            'type' => 'picture-description', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSK 口语（三级），第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions imprimées : 3 minutes de préparation et 1 minute 30 de réponse pour chacune.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['listen-repeat', 'picture-description', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ B2 : HSK 3.0, niveau 4 (中等) ━━━━━━━━━━
        'B2' => [
            'name' => 'HSK 3.0 · 四级',
            'total_duration' => 85,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 2,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 20,
                    'scoring_weight' => 33,
                    'description' => '2 parties, 32 items, environ 20 minutes, puis 5 minutes pour reporter les réponses. Seules les options sont imprimées.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Une question par enregistrement',
                            "task" => "Quatorze enregistrements, une question chacun : choisir la bonne réponse parmi quatre.",
                            'type' => 'mcq', 'items' => 14, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Enregistrements et questions',
                            "task" => "Dix-huit questions sur des enregistrements entendus : choisir la bonne réponse parmi quatre.",
                            'type' => 'mcq', 'items' => 18, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 30,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 32 items, 30 minutes.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分（选词填空）', 'name_fr' => 'Mot manquant',
                            "task" => "Dix phrases ou mini-dialogues à un trou, en deux séries de cinq : choisir le mot qui convient parmi six, dont un intrus.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分', 'name_fr' => 'Textes courts',
                            "task" => "Des textes courts suivis d'une à trois questions (★) : quinze questions, quatre options.",
                            'type' => 'mcq', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分（选句填空）', 'name_fr' => 'Phrases à replacer',
                            "task" => "Deux textes à trous (trois, puis quatre) : replacer les morceaux de phrase proposés.",
                            'type' => 'gapped-text', 'items' => 7, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'mcq', 'gapped-text'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '写作 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 25,
                    'scoring_weight' => 34,
                    'description' => '2 parties, 6 items, 25 minutes : cinq phrases sur image, un texte court.',
                    'parts' => [
                        ['part' => 1, 'name' => '写作，第一部分（看图，用词造句）', 'name_fr' => 'Phrase sur une image',
                            "task" => "Cinq images, chacune avec un mot imposé : écrire une phrase qui emploie ce mot et correspond à l'image.",
                            'type' => 'short-writing', 'items' => 5, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '写作，第二部分（写短文）', 'name_fr' => 'Texte court',
                            "task" => "Un texte d'au moins 80 caractères sur un sujet donné (par exemple : raconter son voyage le plus mémorable).",
                            'type' => 'short-writing', 'items' => 1, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['short-writing'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSK 口语（四级）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 20,
                    'scoring_weight' => null,
                    'description' => "Examen oral du niveau 4, inscrit et noté à part : 5 items enregistrés, environ 20 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSK 口语（四级），第一部分（听后复述）', 'name_fr' => 'Écouter et redire',
                            "task" => "Deux enregistrements : redire chacun avec ses mots (40 secondes par item).",
                            'type' => 'speaking-long-turn', 'items' => 2, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSK 口语（四级），第二部分（看图说话）', 'name_fr' => 'Parler sur une image',
                            "task" => "Une image : 3 minutes de préparation, 2 minutes pour en parler.",
                            'type' => 'picture-description', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSK 口语（四级），第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions imprimées : 3 minutes 30 de préparation et 2 minutes de réponse pour chacune.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'picture-description', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C1 : HSK 3.0, niveau 5 (中等) ━━━━━━━━━━
        'C1' => [
            'name' => 'HSK 3.0 · 五级',
            'total_duration' => 110,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 2,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 25,
                    'scoring_weight' => 33,
                    'description' => '2 parties, 35 items, environ 25 minutes, puis 5 minutes pour reporter les réponses. Seules les options sont imprimées.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Une question par enregistrement',
                            "task" => "Dix-neuf enregistrements, une question chacun : choisir la bonne réponse parmi quatre.",
                            'type' => 'mcq', 'items' => 19, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Enregistrements et questions',
                            "task" => "Seize questions sur des enregistrements entendus : choisir la bonne réponse parmi quatre.",
                            'type' => 'mcq', 'items' => 16, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 35,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 35 items, 35 minutes.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分', 'name_fr' => 'Texte lacunaire',
                            "task" => "Trois textes à trous : dix trous, à combler chacun par un mot ou un membre de phrase choisi parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分（段落排序）', 'name_fr' => 'Paragraphes à remettre en ordre',
                            "task" => "Deux textes de cinq paragraphes mélangés : retrouver l'ordre de chacun.",
                            'type' => 'ordering', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Textes longs',
                            "task" => "Quatre textes suivis de trois ou quatre questions : quinze questions, quatre options.",
                            'type' => 'mcq', 'items' => 15, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq-cloze', 'ordering', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '写作 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 40,
                    'scoring_weight' => 34,
                    'description' => '2 tâches, 40 minutes : un récit à partir de quatre images, une rédaction sur un thème.',
                    'parts' => [
                        ['part' => 1, 'name' => '写作，第71题（看图写作）', 'name_fr' => 'Récit sur images',
                            "task" => "Quatre images : raconter en au moins 100 caractères l'histoire qu'elles montrent.",
                            'type' => 'story-writing', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '写作，第72题（话题作文）', 'name_fr' => 'Rédaction sur un thème',
                            "task" => "Une rédaction d'au moins 200 caractères sur un thème donné (par exemple : une tentative qu'on a faite, et ce qu'on en a retiré).",
                            'type' => 'essay', 'items' => 1, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['story-writing', 'essay'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSK 口语（五级）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 23,
                    'scoring_weight' => null,
                    'description' => "Examen oral du niveau 5, inscrit et noté à part : 5 items enregistrés, environ 23 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSK 口语（五级），第一部分（听后复述）', 'name_fr' => 'Écouter et redire',
                            "task" => "Deux enregistrements : redire chacun avec ses mots (1 minute 30 par item).",
                            'type' => 'speaking-long-turn', 'items' => 2, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSK 口语（五级），第二部分（看图说话）', 'name_fr' => 'Parler sur une image',
                            "task" => "Une image : 3 minutes de préparation, 2 minutes pour en parler.",
                            'type' => 'picture-description', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSK 口语（五级），第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions imprimées, dont une demande un avis : 3 minutes 30 de préparation et 2 minutes 30 de réponse pour chacune.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'picture-description', 'speaking-response'],
                ],
            ],
        ],

        // ━━━━━━━━━━ C2 : HSK 3.0, niveau 6 (中等) ━━━━━━━━━━
        'C2' => [
            'name' => 'HSK 3.0 · 六级',
            'total_duration' => 125,
            'sections' => [
                [
                    'slug' => 'tingli',
                    'task_count' => 3,
                    'name' => '听力 (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 40 items, environ 30 minutes, puis 5 minutes pour reporter les réponses. Seules les options sont imprimées.',
                    'parts' => [
                        ['part' => 1, 'name' => '听力，第一部分', 'name_fr' => 'Enregistrement et affirmations',
                            "task" => "Huit enregistrements : choisir, parmi quatre affirmations, celle qui est conforme à ce qui est dit.",
                            'type' => 'mcq', 'items' => 8, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '听力，第二部分', 'name_fr' => 'Enregistrements et questions',
                            "task" => "Vingt questions sur des enregistrements entendus : choisir la bonne réponse parmi quatre.",
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '听力，第三部分', 'name_fr' => 'Enregistrements et questions (suite)',
                            "task" => "Douze questions sur des enregistrements entendus : choisir la bonne réponse parmi quatre.",
                            'type' => 'mcq', 'items' => 12, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'yuedu',
                    'task_count' => 3,
                    'name' => '阅读 (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 40,
                    'scoring_weight' => 33,
                    'description' => '3 parties, 40 items, 40 minutes.',
                    'parts' => [
                        ['part' => 1, 'name' => '阅读，第一部分（选词填空）', 'name_fr' => 'Texte lacunaire',
                            "task" => "Deux textes à cinq trous : pour chaque trou, choisir le mot qui convient parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '阅读，第二部分（选句填空）', 'name_fr' => 'Phrases à replacer',
                            "task" => "Deux textes à cinq trous : replacer les phrases manquantes, six proposées par texte dont un intrus.",
                            'type' => 'gapped-text', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => '阅读，第三部分', 'name_fr' => 'Textes longs',
                            "task" => "Cinq textes suivis de quatre questions : vingt questions, quatre options.",
                            'type' => 'mcq', 'items' => 20, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq-cloze', 'gapped-text', 'mcq'],
                ],
                [
                    'slug' => 'shuxie',
                    'task_count' => 2,
                    'name' => '写作 (Expression écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 45,
                    'scoring_weight' => 34,
                    'description' => '2 tâches, 45 minutes : un écrit pratique, une rédaction argumentée.',
                    'parts' => [
                        // Ecrit pratique (应用文) : l'exemple officiel est une annonce de
                        // colocation a publier en ligne. Aucun type « annonce » : le
                        // texte court est le plus proche ; une lettre ne conviendrait pas.
                        ['part' => 1, 'name' => '写作，第81题（应用文写作）', 'name_fr' => 'Écrit pratique',
                            "task" => "Un écrit de la vie pratique d'au moins 150 caractères, selon une situation donnée (par exemple : une annonce pour trouver un colocataire).",
                            'type' => 'short-writing', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 2, 'name' => '写作，第82题（话题作文）', 'name_fr' => 'Rédaction argumentée',
                            "task" => "Une rédaction d'au moins 300 caractères donnant et défendant son point de vue sur un thème.",
                            'type' => 'essay', 'items' => 1, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['short-writing', 'essay'],
                ],
                [
                    'slug' => 'hskk',
                    'task_count' => 3,
                    'name' => 'HSK 口语（六级）(Oral, examen distinct)',
                    'skill_type' => 'speaking',
                    'time_limit' => 23,
                    'scoring_weight' => null,
                    'description' => "Examen oral du niveau 6, inscrit et noté à part : 5 items enregistrés, environ 23 minutes dont 10 de préparation. 100 points, 60 pour réussir.",
                    'parts' => [
                        ['part' => 1, 'name' => 'HSK 口语（六级），第一部分（听后复述）', 'name_fr' => 'Écouter et redire',
                            "task" => "Deux enregistrements : redire chacun avec ses mots (1 minute 30 par item).",
                            'type' => 'speaking-long-turn', 'items' => 2, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'HSK 口语（六级），第二部分（看图说话）', 'name_fr' => 'Parler sur une image',
                            "task" => "Une image : 3 minutes de préparation, 2 minutes pour en parler.",
                            'type' => 'picture-description', 'items' => 1, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'HSK 口语（六级），第三部分（回答问题）', 'name_fr' => 'Répondre à des questions',
                            "task" => "Deux questions imprimées, dont une demande un avis argumenté : 3 minutes 30 de préparation et 2 minutes 30 de réponse pour chacune.",
                            'type' => 'speaking-response', 'items' => 2, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-long-turn', 'picture-description', 'speaking-response'],
                ],
            ],
        ],
    ],
];
