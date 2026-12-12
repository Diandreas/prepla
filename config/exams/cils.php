<?php

/**
 * CILS - Certificazione di Italiano come Lingua Straniera
 * Università per Stranieri di Siena (Centro CILS)
 * Source : cils.unistrasi.it
 *
 * Level-based : A1, A2, UNO-B1, DUE-B2, TRE-C1, QUATTRO-C2 (versions
 * standard pour adultes ; ni « Integrazione », ni enfants, ni adolescents).
 * CEFR : correspondance directe A1–C2.
 *
 * Cinq competences notees SEPAREMENT : Ascolto, Comprensione della lettura,
 * Analisi delle strutture di comunicazione, Produzione scritta, Produzione
 * orale. Le certificat exige d'avoir reussi chacune d'elles.
 *  - A1 et A2 : 12 points par competence, 7 pour la reussir ; 60 au total.
 *  - UNO-B1 a QUATTRO-C2 : 20 points par competence, 11 pour la reussir ;
 *    100 au total. Le `pass_mark` (55 = 5 x 11) et le `section_max` sont
 *    ceux de ces niveaux. Aux strutture, le brut sur 24 est ramene a 20.
 * Ces seuils chiffres viennent d'un texte du Centro CILS heberge par l'Istituto
 * Italiano di Cultura de Buenos Aires ; les pages de cils.unistrasi.it disent
 * seulement « soglia di sufficienza in ogni abilità ».
 * Capitalisation : selon le site actuel, les competences echouees se repassent
 * dans les 18 mois ; le texte du Centro CILS parle d'un an. Les deux divergent.
 *
 * Ecoute, a tous les niveaux (transcriptions officielles) : chaque prova est
 * entendue deux fois.
 *
 * D'OU VIENNENT LES CHIFFRES. Les durees viennent des « Istruzioni per lo
 * svolgimento delle prove » (non datees). Le nombre de prove et d'items vient
 * des seuls sujets d'exemple officiels publies, ceux de la session de juin
 * 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni) : une session
 * plus recente pourrait differer. A plusieurs endroits, la grille de notation
 * (criteri) et le cahier du candidat (quaderno, feuille de reponses) ne
 * donnent pas le meme nombre d'affirmations a juger : ces parties-la restent
 * « tache », avec le chiffre du cahier du candidat, et un commentaire.
 *
 * `total_duration` = duree annoncee pour l'ecrit (pause de 15 minutes
 * comprise) + duree approximative de l'oral : somme de notre fait.
 */

return [
    'slug' => 'cils',
    'name' => 'CILS',
    'language' => 'italian',

    'scoring' => [
        'type' => 'level',
        'total' => 100,
        'pass_mark' => 55,
        'section_max' => 20,
        'overall_calculation' => 'sum',
    ],

    'variants' => null,

    // ─── Structure par niveau ───
    /*
     * QUI A VERIFIE QUOI, ET QUAND.
     *
     * Pour chaque palier : les « Istruzioni per lo svolgimento delle prove »
     * (cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf)
     * pour les durees, et les sujets d'exemple officiels de juin 2017 du palier
     * (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale).
     */
    'verifications' => [
        'A1' => ['document' => 'CILS A1 standard, esempi di prove giugno 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale), cils.unistrasi.it/1/89/195/Prove_Liv._A1_standard.htm ; durées : Istruzioni per lo svolgimento delle prove, cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf', 'date' => '2026-12-12'],
        'A2' => ['document' => 'CILS A2 standard, esempi di prove giugno 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale), cils.unistrasi.it/1/89/196/Prove_Liv._A2_standard.htm ; durées : Istruzioni per lo svolgimento delle prove, cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf', 'date' => '2026-12-12'],
        'B1' => ['document' => 'CILS UNO-B1, esempi di prove giugno 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale), cils.unistrasi.it/1/89/197/Prove_Liv._B1.htm ; durées : Istruzioni per lo svolgimento delle prove, cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf', 'date' => '2026-12-12'],
        'B2' => ['document' => 'CILS DUE-B2, esempi di prove giugno 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale), cils.unistrasi.it/1/89/198/Prove_Liv._B2.htm ; durées : Istruzioni per lo svolgimento delle prove, cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf', 'date' => '2026-12-12'],
        'C1' => ['document' => 'CILS TRE-C1, esempi di prove giugno 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale), cils.unistrasi.it/1/89/199/Prove_Liv._C1.htm ; durées : Istruzioni per lo svolgimento delle prove, cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf', 'date' => '2026-12-12'],
        'C2' => ['document' => 'CILS QUATTRO-C2, esempi di prove giugno 2017 (quaderno, chiavi, criteri di valutazione, trascrizioni, produzione orale), cils.unistrasi.it/1/89/200/Prove_Liv._C2.htm ; durées : Istruzioni per lo svolgimento delle prove, cils.unistrasi.it/public/articoli/28/Istruzioni%20svolgimento%20prove.pdf', 'date' => '2026-12-12'],
    ],

    'levels' => [
        // ━━━━━━━━━━ A1 ━━━━━━━━━━
        // Ecrit : 2 h 15 environ, pause comprise ; oral : 10 minutes environ.
        'A1' => [
            'name' => 'CILS A1',
            'total_duration' => 145,
            'sections' => [
                [
                    'slug' => 'ascolto',
                    'task_count' => 2,
                    'name' => 'Ascolto (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves, 12 items, chaque texte entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Ascolto, Prova 1', 'name_fr' => 'Textes courts',
                            "task" => "Plusieurs textes courts : compléter chaque phrase en choisissant parmi trois propositions.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Ascolto, Prova 2', 'name_fr' => 'Dialogue',
                            "task" => "Un dialogue : compléter chaque phrase en choisissant parmi trois propositions.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves : choix multiple, repérage d\'informations, appariement.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, Prova 1', 'name_fr' => 'Texte et questions',
                            "task" => "Un texte : quatre questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        // La grille compte « 12 item » : ce sont les 4 x 3 affirmations.
                        ['part' => 2, 'name' => 'Comprensione della lettura, Prova 2', 'name_fr' => "Repérer l'information",
                            "task" => "Quatre textes courts (annonce, avis…), trois affirmations chacun : choisir la seule qui figure dans le texte.",
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, Prova 3', 'name_fr' => 'Appariement',
                            "task" => "Compléter quatre textes en choisissant, parmi huit fragments, celui qui convient à chacun.",
                            'type' => 'matching', 'items' => 4, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching'],
                ],
                [
                    'slug' => 'strutture-comunicazione',
                    'task_count' => 3,
                    'name' => 'Analisi delle strutture di comunicazione (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves : articles, auxiliaires, vocabulaire en contexte.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Analisi delle strutture di comunicazione, Prova 1', 'name_fr' => 'Articles',
                            "task" => "Un texte à dix trous : écrire l'article défini qui convient.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Analisi delle strutture di comunicazione, Prova 2', 'name_fr' => 'Auxiliaires',
                            "task" => "Un texte à dix trous : choisir l'auxiliaire essere ou avere et l'écrire à la bonne forme.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Analisi delle strutture di comunicazione, Prova 3', 'name_fr' => 'Vocabulaire',
                            "task" => "Un texte à huit trous : choisir pour chacun le bon mot parmi trois.",
                            'type' => 'mcq-cloze', 'items' => 8, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'mcq-cloze'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione scritta (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves notées 6 points chacune.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione scritta, Prova 1', 'name_fr' => 'Décrire une image',
                            "task" => "Décrire une image en 20 à 40 mots.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione scritta, Prova 2', 'name_fr' => 'Message à un ami',
                            "task" => "Écrire à un ami un message de 15 à 30 mots pour lui proposer de sortir.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['short-writing', 'letter-email-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 2,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 10,
                    'scoring_weight' => 20,
                    'description' => "2 épreuves face à l'examinateur, notées 6 points chacune.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, Prova 1', 'name_fr' => 'Conversation',
                            "task" => "Converser avec l'examinateur sur soi-même, guidé par ses questions. Deux à trois minutes.",
                            'type' => 'speaking-response', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, Prova 2', 'name_fr' => 'Monologue',
                            "task" => "Parler d'un thème choisi parmi trois (l'un est une image), environ une minute et demie ; l'examinateur peut aider.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-response', 'speaking-long-turn'],
                ],
            ],
        ],

        // ━━━━━━━━━━ A2 ━━━━━━━━━━
        // Ecrit : 2 h 45 environ, pause comprise ; oral : 10 minutes environ.
        'A2' => [
            'name' => 'CILS A2',
            'total_duration' => 175,
            'sections' => [
                [
                    'slug' => 'ascolto',
                    'task_count' => 2,
                    'name' => 'Ascolto (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves, 12 items, chaque texte entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Ascolto, Prova 1', 'name_fr' => 'Textes courts',
                            "task" => "Plusieurs textes courts : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Ascolto, Prova 2', 'name_fr' => 'Dialogue',
                            "task" => "Un dialogue : six questions à choix multiple, trois options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq'],
                ],
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 40,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves : choix multiple, repérage d\'informations, appariement.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, Prova 1', 'name_fr' => 'Texte et questions',
                            "task" => "Un texte : quatre questions à choix multiple, trois options.",
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        // La grille compte « 12 item » : ce sont les 4 x 3 affirmations.
                        ['part' => 2, 'name' => 'Comprensione della lettura, Prova 2', 'name_fr' => "Repérer l'information",
                            "task" => "Quatre textes, trois affirmations chacun : choisir la seule qui figure dans le texte.",
                            'type' => 'mcq', 'items' => 4, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, Prova 3', 'name_fr' => 'Appariement',
                            "task" => "Compléter quatre textes en choisissant, parmi huit fragments, celui qui convient à chacun.",
                            'type' => 'matching', 'items' => 4, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'matching'],
                ],
                [
                    'slug' => 'strutture-comunicazione',
                    'task_count' => 3,
                    'name' => 'Analisi delle strutture di comunicazione (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 40,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves : accord des adjectifs, formes verbales, vocabulaire en contexte.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Analisi delle strutture di comunicazione, Prova 1', 'name_fr' => 'Adjectifs',
                            "task" => "Un texte à dix trous : accorder l'adjectif.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Analisi delle strutture di comunicazione, Prova 2', 'name_fr' => 'Formes verbales',
                            "task" => "Un texte à dix trous : écrire le verbe à la bonne forme.",
                            'type' => 'gap-fill', 'items' => 10, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Analisi delle strutture di comunicazione, Prova 3', 'name_fr' => 'Vocabulaire',
                            "task" => "Un texte à huit trous : choisir pour chacun le bon mot parmi trois.",
                            'type' => 'mcq-cloze', 'items' => 8, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'mcq-cloze'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione scritta (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 40,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves : un court récit, puis un courriel ou une lettre.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione scritta, Prova 1', 'name_fr' => 'Récit',
                            "task" => "Raconter une expérience (par exemple un repas au restaurant) en 40 à 60 mots.",
                            'type' => 'short-writing', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione scritta, Prova 2', 'name_fr' => 'Courriel',
                            "task" => "Écrire un courriel ou une lettre de 25 à 40 mots.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['short-writing', 'letter-email-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 2,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 10,
                    'scoring_weight' => 20,
                    'description' => "2 épreuves face à l'examinateur.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, Prova 1', 'name_fr' => 'Conversation',
                            "task" => "Converser avec l'examinateur. Deux à trois minutes.",
                            'type' => 'speaking-response', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, Prova 2', 'name_fr' => 'Monologue',
                            "task" => "Parler d'un thème choisi parmi trois (l'un est une image), environ une minute et demie.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-response', 'speaking-long-turn'],
                ],
            ],
        ],

        // ━━━━━━━━━━ UNO-B1 ━━━━━━━━━━
        // Ecrit : 3 h 45 environ, pause comprise ; oral : 10 minutes environ.
        'B1' => [
            'name' => 'CILS UNO-B1',
            'total_duration' => 235,
            'sections' => [
                [
                    'slug' => 'ascolto',
                    'task_count' => 3,
                    'name' => 'Ascolto (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves, chaque texte entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Ascolto, Prova 1', 'name_fr' => 'Textes courts',
                            "task" => "Plusieurs textes courts : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Ascolto, Prova 2', 'name_fr' => 'Interview radio',
                            "task" => "Un texte long (interview radiophonique) : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        // Le cahier propose 13 affirmations (A a M), la grille en compte 12.
                        ['part' => 3, 'name' => 'Ascolto, Prova 3', 'name_fr' => 'Repérer les informations',
                            "task" => "Une émission de radio : parmi les affirmations proposées, retrouver les six qui sont dites.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 13, 'source' => 'tache'],
                    ],
                    'exercise_types' => ['mcq', 'true-false'],
                ],
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 50,
                    'scoring_weight' => 20,
                    'description' => "3 épreuves : choix multiple, repérage d'informations, texte à remettre en ordre.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, Prova 1', 'name_fr' => 'Texte et questions',
                            "task" => "Un texte : sept questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        // Le cahier propose 15 affirmations (A a O), la grille en compte 14.
                        ['part' => 2, 'name' => 'Comprensione della lettura, Prova 2', 'name_fr' => 'Repérer les informations',
                            "task" => "Un texte : parmi les affirmations proposées, retrouver les sept qui y figurent.",
                            'type' => 'true-false', 'items' => 15, 'source' => 'tache'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, Prova 3', 'name_fr' => 'Remettre en ordre',
                            "task" => "Un texte découpé en onze parties mélangées : les remettre dans l'ordre (dix enchaînements à trouver).",
                            'type' => 'ordering', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false', 'ordering'],
                ],
                [
                    'slug' => 'strutture-comunicazione',
                    'task_count' => 4,
                    'name' => 'Analisi delle strutture di comunicazione (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 60,
                    'scoring_weight' => 20,
                    'description' => '4 épreuves, notées sur 24 puis ramenées à 20.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Analisi delle strutture di comunicazione, Prova 1', 'name_fr' => 'Articles et prépositions',
                            "task" => "Un texte à vingt trous : écrire l'article ou la préposition, simple ou articulée.",
                            'type' => 'gap-fill', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Analisi delle strutture di comunicazione, Prova 2', 'name_fr' => 'Formes verbales',
                            "task" => "Un texte à vingt trous : écrire le verbe à la bonne forme.",
                            'type' => 'gap-fill', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Analisi delle strutture di comunicazione, Prova 3', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte à quinze trous : choisir pour chacun la bonne réponse parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Analisi delle strutture di comunicazione, Prova 4', 'name_fr' => 'Expressions en situation',
                            "task" => "Dix expressions : choisir pour chacune, parmi quatre, la situation de communication où on l'emploie.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'mcq-cloze', 'mcq'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione scritta (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 70,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves notées 10 points chacune.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione scritta, Prova 1', 'name_fr' => 'Raconter un événement',
                            "task" => "Décrire un événement en 100 à 120 mots.",
                            'type' => 'essay', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione scritta, Prova 2', 'name_fr' => 'Courriel à un ami',
                            "task" => "Écrire un courriel à un ami, en 50 à 80 mots.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['essay', 'letter-email-writing', 'short-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 2,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 10,
                    'scoring_weight' => 20,
                    'description' => "2 épreuves face à l'examinateur, notées 10 points chacune.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, Prova 1', 'name_fr' => 'Dialogue',
                            "task" => "Dialogue avec l'examinateur sur un thème choisi par le candidat parmi quatre. Deux à trois minutes.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, Prova 2', 'name_fr' => 'Monologue',
                            "task" => "Parler d'un thème choisi parmi quatre (deux sont des images), environ une minute et demie.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-discussion', 'speaking-long-turn'],
                ],
            ],
        ],

        // ━━━━━━━━━━ DUE-B2 ━━━━━━━━━━
        // Ecrit : 3 h 45 environ, pause comprise ; oral : 10 minutes environ.
        'B2' => [
            'name' => 'CILS DUE-B2',
            'total_duration' => 235,
            'sections' => [
                [
                    'slug' => 'ascolto',
                    'task_count' => 3,
                    'name' => 'Ascolto (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 30,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves, chaque texte entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Ascolto, Prova 1', 'name_fr' => 'Textes courts',
                            "task" => "Plusieurs textes : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Ascolto, Prova 2', 'name_fr' => 'Texte long',
                            "task" => "Un texte long : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        // Cahier et feuille de reponses : 12 affirmations ; la grille en compte 13.
                        ['part' => 3, 'name' => 'Ascolto, Prova 3', 'name_fr' => 'Vrai ou faux',
                            "task" => "Dire si chacune des affirmations proposées est vraie ou fausse.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 12, 'source' => 'tache'],
                    ],
                    'exercise_types' => ['mcq', 'true-false'],
                ],
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 50,
                    'scoring_weight' => 20,
                    'description' => "3 épreuves : choix multiple, vrai ou faux, texte à remettre en ordre.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, Prova 1', 'name_fr' => 'Texte et questions',
                            "task" => "Un texte : sept questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        // Cahier et feuille de reponses : 14 affirmations ; la grille en compte 15.
                        ['part' => 2, 'name' => 'Comprensione della lettura, Prova 2', 'name_fr' => 'Vrai ou faux',
                            "task" => "Un texte : dire si chacune des affirmations proposées est vraie ou fausse.",
                            'type' => 'true-false', 'items' => 14, 'source' => 'tache'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, Prova 3', 'name_fr' => 'Remettre en ordre',
                            "task" => "Un texte découpé en onze parties mélangées : les remettre dans l'ordre (dix enchaînements à trouver).",
                            'type' => 'ordering', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false', 'ordering'],
                ],
                [
                    'slug' => 'strutture-comunicazione',
                    'task_count' => 4,
                    'name' => 'Analisi delle strutture di comunicazione (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 60,
                    'scoring_weight' => 20,
                    'description' => '4 épreuves, notées sur 24 puis ramenées à 20.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Analisi delle strutture di comunicazione, Prova 1', 'name_fr' => 'Adjectifs et pronoms',
                            "task" => "Un texte à vingt trous : écrire l'adjectif ou le pronom qui convient.",
                            'type' => 'gap-fill', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Analisi delle strutture di comunicazione, Prova 2', 'name_fr' => 'Formes verbales',
                            "task" => "Un texte à vingt trous : écrire le verbe à la bonne forme.",
                            'type' => 'gap-fill', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Analisi delle strutture di comunicazione, Prova 3', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte à quinze trous : choisir pour chacun la bonne réponse parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Analisi delle strutture di comunicazione, Prova 4', 'name_fr' => 'Expressions en situation',
                            "task" => "Dix expressions : choisir pour chacune, parmi quatre, la situation de communication où on l'emploie.",
                            'type' => 'mcq', 'items' => 10, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['gap-fill', 'mcq-cloze', 'mcq'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione scritta (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 70,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves notées 10 points chacune.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione scritta, Prova 1', 'name_fr' => 'Récit',
                            "task" => "Raconter un engagement important ou un événement imprévu, en 120 à 140 mots.",
                            'type' => 'essay', 'source' => 'officiel'],
                        // La consigne de l'epreuve 2017 dit 50 a 80 mots, la grille 80 a 100.
                        ['part' => 2, 'name' => 'Produzione scritta, Prova 2', 'name_fr' => 'Lettre formelle',
                            "task" => "Écrire une lettre ou un courriel d'excuses à un professeur (50 à 80 mots selon la consigne de l'épreuve d'exemple, 80 à 100 selon sa grille).",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 2,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 10,
                    'scoring_weight' => 20,
                    'description' => "2 épreuves face à l'examinateur, notées 10 points chacune.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, Prova 1', 'name_fr' => 'Situation',
                            "task" => "Conversation avec l'examinateur dans une situation choisie parmi quatre. Deux à trois minutes.",
                            'type' => 'role-play', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, Prova 2', 'name_fr' => 'Monologue',
                            "task" => "Parler d'un thème choisi parmi quatre (deux sont des images), environ une minute et demie.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['role-play', 'speaking-long-turn'],
                ],
            ],
        ],

        // ━━━━━━━━━━ TRE-C1 ━━━━━━━━━━
        // Ecrit : 4 h 50 environ, pause comprise ; oral : 15 minutes environ.
        'C1' => [
            'name' => 'CILS TRE-C1',
            'total_duration' => 305,
            'sections' => [
                [
                    'slug' => 'ascolto',
                    'task_count' => 3,
                    'name' => 'Ascolto (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 40,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves, chaque texte entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Ascolto, Prova 1', 'name_fr' => 'Premier texte',
                            "task" => "Un texte : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Ascolto, Prova 2', 'name_fr' => 'Second texte',
                            "task" => "Un autre texte : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        // Feuille de reponses : 12 affirmations ; la grille en compte 15.
                        ['part' => 3, 'name' => 'Ascolto, Prova 3', 'name_fr' => 'Vrai ou faux',
                            "task" => "Dire si chacune des affirmations proposées est vraie ou fausse.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 12, 'source' => 'tache'],
                    ],
                    'exercise_types' => ['mcq', 'true-false'],
                ],
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 70,
                    'scoring_weight' => 20,
                    'description' => "3 épreuves : choix multiple, vrai ou faux, texte à remettre en ordre.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, Prova 1', 'name_fr' => 'Texte et questions',
                            "task" => "Un texte : sept questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        // Feuille de reponses : 14 affirmations ; la grille en compte 15.
                        ['part' => 2, 'name' => 'Comprensione della lettura, Prova 2', 'name_fr' => 'Vrai ou faux',
                            "task" => "Un texte : dire si chacune des affirmations proposées est vraie ou fausse.",
                            'type' => 'true-false', 'items' => 14, 'source' => 'tache'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, Prova 3', 'name_fr' => 'Remettre en ordre',
                            "task" => "Un texte découpé en seize parties mélangées : les remettre dans l'ordre (quinze enchaînements à trouver).",
                            'type' => 'ordering', 'items' => 15, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false', 'ordering'],
                ],
                [
                    'slug' => 'strutture-comunicazione',
                    'task_count' => 4,
                    'name' => 'Analisi delle strutture di comunicazione (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 75,
                    'scoring_weight' => 20,
                    'description' => '4 épreuves, notées sur 24 puis ramenées à 20.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Analisi delle strutture di comunicazione, Prova 1', 'name_fr' => 'Texte lacunaire ouvert',
                            "task" => "Un texte à vingt trous : écrire le mot qui manque (connecteurs, adverbes…).",
                            'type' => 'open-cloze', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Analisi delle strutture di comunicazione, Prova 2', 'name_fr' => 'Formes verbales',
                            "task" => "Un texte : insérer vingt verbes à la forme qui convient.",
                            'type' => 'gap-fill', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Analisi delle strutture di comunicazione, Prova 3', 'name_fr' => 'Texte lacunaire',
                            "task" => "Un texte à quinze trous : choisir pour chacun la bonne réponse parmi quatre.",
                            'type' => 'mcq-cloze', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Analisi delle strutture di comunicazione, Prova 4', 'name_fr' => 'Reformulation',
                            "task" => "Six phrases à réécrire à partir des mots imposés, sans en changer le sens.",
                            'type' => 'key-word-transformation', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['open-cloze', 'gap-fill', 'mcq-cloze', 'key-word-transformation'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione scritta (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 90,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves au choix entre deux sujets chacune.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione scritta, Prova 1', 'name_fr' => 'Texte argumenté',
                            "task" => "Un texte d'opinion de 160 à 180 mots sur l'un des deux sujets proposés.",
                            'type' => 'essay', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione scritta, Prova 2', 'name_fr' => 'Lettre formelle',
                            "task" => "Une lettre ou un courriel formel de 100 à 120 mots, au choix entre deux sujets.",
                            'type' => 'letter-email-writing', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['essay', 'letter-email-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 2,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 15,
                    'scoring_weight' => 20,
                    'description' => "2 épreuves, chacune précédée d'une courte préparation.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, Prova 1', 'name_fr' => 'Jeu de rôle',
                            "task" => "Jeu de rôle dans une situation choisie parmi quatre : deux à trois minutes de préparation, trois à quatre minutes d'échange.",
                            'type' => 'role-play', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, Prova 2', 'name_fr' => 'Monologue argumenté',
                            "task" => "Exposé argumenté sur un thème choisi parmi quatre : trois minutes de préparation, deux à trois minutes de parole, sans intervention de l'examinateur.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['role-play', 'speaking-long-turn'],
                ],
            ],
        ],

        // ━━━━━━━━━━ QUATTRO-C2 ━━━━━━━━━━
        // Ecrit : 5 h 25 environ, pause comprise ; oral : 15 minutes environ.
        'C2' => [
            'name' => 'CILS QUATTRO-C2',
            'total_duration' => 340,
            'sections' => [
                [
                    'slug' => 'ascolto',
                    'task_count' => 3,
                    'name' => 'Ascolto (Compréhension orale)',
                    'skill_type' => 'listening',
                    'time_limit' => 50,
                    'scoring_weight' => 20,
                    'description' => '3 épreuves, chaque texte entendu deux fois.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Ascolto, Prova 1', 'name_fr' => 'Premier texte',
                            "task" => "Un texte : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Ascolto, Prova 2', 'name_fr' => 'Second texte',
                            "task" => "Un autre texte : sept questions à choix multiple, quatre options.",
                            'ecoutes' => 2,
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Ascolto, Prova 3', 'name_fr' => 'Repérer les informations',
                            "task" => "Plusieurs textes : parmi quinze affirmations (A à O), retrouver les six qui sont dites.",
                            'ecoutes' => 2,
                            'type' => 'true-false', 'items' => 15, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false'],
                ],
                [
                    'slug' => 'comprensione-lettura',
                    'task_count' => 3,
                    'name' => 'Comprensione della lettura (Compréhension écrite)',
                    'skill_type' => 'reading',
                    'time_limit' => 80,
                    'scoring_weight' => 20,
                    'description' => "3 épreuves : choix multiple, repérage d'informations, texte à remettre en ordre.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Comprensione della lettura, Prova 1', 'name_fr' => 'Texte et questions',
                            "task" => "Un texte : sept questions à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 7, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Comprensione della lettura, Prova 2', 'name_fr' => 'Repérer les informations',
                            "task" => "Un texte : parmi quinze affirmations (A à O), retrouver les sept qui y figurent.",
                            'type' => 'true-false', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Comprensione della lettura, Prova 3', 'name_fr' => 'Remettre en ordre',
                            "task" => "Un texte découpé en seize parties mélangées : les remettre dans l'ordre (quinze enchaînements à trouver).",
                            'type' => 'ordering', 'items' => 15, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['mcq', 'true-false', 'ordering'],
                ],
                [
                    'slug' => 'strutture-comunicazione',
                    'task_count' => 4,
                    'name' => 'Analisi delle strutture di comunicazione (Grammaire et lexique)',
                    'skill_type' => 'grammar',
                    'time_limit' => 90,
                    'scoring_weight' => 20,
                    'description' => '4 épreuves, notées sur 24 puis ramenées à 20.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Analisi delle strutture di comunicazione, Prova 1', 'name_fr' => 'Texte lacunaire ouvert',
                            "task" => "Un texte à vingt trous : écrire le connecteur qui manque.",
                            'type' => 'open-cloze', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Analisi delle strutture di comunicazione, Prova 2', 'name_fr' => 'Formes verbales',
                            "task" => "Un texte : insérer vingt verbes à la forme qui convient.",
                            'type' => 'gap-fill', 'items' => 20, 'source' => 'officiel'],
                        ['part' => 3, 'name' => 'Analisi delle strutture di comunicazione, Prova 3', 'name_fr' => 'Choix multiple',
                            "task" => "Quinze items à choix multiple, quatre options.",
                            'type' => 'mcq', 'items' => 15, 'source' => 'officiel'],
                        ['part' => 4, 'name' => 'Analisi delle strutture di comunicazione, Prova 4', 'name_fr' => 'Reformulation',
                            "task" => "Six phrases à réécrire à partir des mots imposés, sans en changer le sens.",
                            'type' => 'key-word-transformation', 'items' => 6, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['open-cloze', 'gap-fill', 'mcq', 'mcq-cloze', 'key-word-transformation'],
                ],
                [
                    'slug' => 'produzione-scritta',
                    'task_count' => 2,
                    'name' => 'Produzione scritta (Production écrite)',
                    'skill_type' => 'writing',
                    'time_limit' => 90,
                    'scoring_weight' => 20,
                    'description' => '2 épreuves au choix entre deux sujets chacune.',
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione scritta, Prova 1', 'name_fr' => 'Texte argumenté',
                            "task" => "Un texte argumenté de 200 à 250 mots sur l'un des deux sujets proposés.",
                            'type' => 'essay', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione scritta, Prova 2', 'name_fr' => 'Lettre ou proposition',
                            "task" => "Une lettre ou une proposition de projet de 120 à 150 mots, au choix entre deux sujets.",
                            'types' => ['letter-email-writing', 'proposal-writing'], 'items' => 1, 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['essay', 'letter-email-writing', 'proposal-writing'],
                ],
                [
                    'slug' => 'produzione-orale',
                    'task_count' => 2,
                    'name' => 'Produzione orale (Production orale)',
                    'skill_type' => 'speaking',
                    'time_limit' => 15,
                    'scoring_weight' => 20,
                    'description' => "2 épreuves, chacune précédée d'une courte préparation.",
                    'parts' => [
                        ['part' => 1, 'name' => 'Produzione orale, Prova 1', 'name_fr' => 'Discussion',
                            "task" => "Discussion avec l'examinateur sur un thème choisi parmi quatre : deux à trois minutes de préparation, trois à quatre minutes d'échange.",
                            'type' => 'speaking-discussion', 'source' => 'officiel'],
                        ['part' => 2, 'name' => 'Produzione orale, Prova 2', 'name_fr' => 'Exposé de synthèse',
                            "task" => "Exposé de synthèse sur un thème choisi parmi quatre : trois minutes de préparation, deux à trois minutes de parole, sans intervention de l'examinateur.",
                            'type' => 'speaking-long-turn', 'source' => 'officiel'],
                    ],
                    'exercise_types' => ['speaking-discussion', 'speaking-long-turn'],
                ],
            ],
        ],
    ],
];
