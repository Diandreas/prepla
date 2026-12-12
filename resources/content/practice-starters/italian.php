<?php

return [
    'A1' => [
        'mcq' => [
            'title' => 'Italien A1 · La journée de Luca',
            'description' => 'Entraînement général à la lecture de phrases du quotidien, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis choisis la réponse qui correspond à chaque information.',
                'passage' => "Mi chiamo Luca e abito a Torino. Lavoro in una farmacia vicino alla stazione. Il mio lavoro comincia alle otto e mezza. Vado al lavoro in bicicletta. A pranzo mangio un panino e bevo un caffè. La sera studio l'inglese con mia sorella.",
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => 'Dove abita Luca?',
                    'options' => ['A Torino', 'A Milano', 'A Roma', 'A Napoli'],
                    'correct_answer' => 'A',
                    'explanation' => 'Luca écrit « abito a Torino ». Le verbe « abitare » signifie habiter, et on emploie « a » devant un nom de ville.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => 'Dove lavora Luca?',
                    'options' => ['In una scuola', 'In un ristorante', 'In una farmacia', 'In un negozio di vestiti'],
                    'correct_answer' => 'C',
                    'explanation' => '« Lavoro in una farmacia » indique que Luca travaille dans une pharmacie. La gare (« la stazione ») sert seulement à situer la pharmacie.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => 'A che ora comincia il suo lavoro?',
                    'options' => ['Alle otto', 'Alle otto e mezza', 'Alle nove', 'Alle sette e mezza'],
                    'correct_answer' => 'B',
                    'explanation' => '« Comincia alle otto e mezza » signifie commence à huit heures et demie. On utilise « alle » pour une heure précise.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => 'Come va al lavoro Luca?',
                    'options' => ['In macchina', 'In autobus', 'A piedi', 'In bicicletta'],
                    'correct_answer' => 'D',
                    'explanation' => 'Le texte dit « Vado al lavoro in bicicletta » : il va au travail à vélo. En italien, on dit « in » devant le moyen de transport.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => 'Che cosa fa Luca la sera?',
                    'options' => ['Gioca a calcio.', "Studia l'inglese.", 'Lavora in farmacia.', 'Mangia un panino.'],
                    'correct_answer' => 'B',
                    'explanation' => '« La sera studio l’inglese » décrit son activité du soir : il apprend l’anglais avec sa sœur. Le sandwich, lui, est mangé à midi (« a pranzo »).',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Italien A1 · Se présenter au présent',
            'description' => 'Entraînement général à la conjugaison dans de courtes phrases écrites, sans génération IA.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot : le verbe entre parenthèses conjugué au présent.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => "Io ___ vent'anni. (avere)", 'correct_answer' => 'ho',
                    'explanation' => 'Avec « io », « avere » devient « ho » (le h ne se prononce pas). Attention : pour dire son âge, l’italien utilise « avere », comme le français.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Tu ___ italiano? (essere)', 'correct_answer' => 'sei',
                    'explanation' => 'La forme de « essere » avec « tu » est « sei ». Ce verbe est irrégulier : « sono, sei, è... ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Noi ___ a Firenze. (abitare)', 'correct_answer' => 'abitiamo',
                    'explanation' => 'Avec « noi », tous les verbes prennent la terminaison -iamo au présent : abit- + -iamo donne « abitiamo ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => "Lei ___ l'italiano ogni giorno. (studiare)", 'correct_answer' => 'studia',
                    'explanation' => 'Avec « lei », un verbe en -are prend la terminaison -a : studi- + -a donne « studia ». On n’écrit pas deux i.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Voi ___ a calcio nel parco. (giocare)', 'correct_answer' => 'giocate',
                    'explanation' => 'Avec « voi », un verbe en -are prend la terminaison -ate : gioc- + -ate donne « giocate ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Italien A1 · Trouver le bon lieu',
            'description' => 'Entraînement général pour associer une situation simple au lieu correspondant.',
            'content' => [
                'instructions' => 'Lis chaque situation et choisis le lieu qui convient. Une seule réponse est attendue par question.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Qui compro il pane fresco.',
                    'options' => ['La scuola', 'Il panificio', 'La stazione', 'Il cinema'],
                    'correct_answer' => 'B',
                    'explanation' => '« Il pane fresco » est le pain frais. On l’achète au « panificio », la boulangerie.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Qui prendo il treno.',
                    'options' => ['La biblioteca', 'La piscina', 'Il panificio', 'La stazione'],
                    'correct_answer' => 'D',
                    'explanation' => '« Prendere il treno » signifie prendre le train. Le lieu correspondant est « la stazione », la gare.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Qui guardo un film su un grande schermo.',
                    'options' => ['Il cinema', 'La scuola', 'La farmacia', 'La stazione'],
                    'correct_answer' => 'A',
                    'explanation' => 'Un film sur un grand écran (« su un grande schermo ») se regarde au cinéma : « il cinema ».',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => "Qui nuoto nell'acqua.",
                    'options' => ['Il panificio', 'La biblioteca', 'La piscina', 'Il cinema'],
                    'correct_answer' => 'C',
                    'explanation' => '« Nuotare » signifie nager. « La piscina » est la piscine.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Qui prendo in prestito dei libri.',
                    'options' => ['La stazione', 'La biblioteca', 'Il panificio', 'La piscina'],
                    'correct_answer' => 'B',
                    'explanation' => '« Prendere in prestito » signifie emprunter. On emprunte des livres à « la biblioteca », la bibliothèque. Attention : « la libreria » est la librairie, où on les achète.',
                ],
            ],
        ],
    ],
    'A2' => [
        'mcq' => [
            'title' => 'Italien A2 · Un dîner déplacé',
            'description' => 'Entraînement général à la lecture d’un message d’organisation, sans lien avec un sujet officiel.',
            'content' => [
                'instructions' => 'Lis le message, puis repère le nouveau programme et les consignes.',
                'passage' => "Ciao Marco, la cena per il compleanno di Sara non è più venerdì ma sabato, perché venerdì Sara deve lavorare fino a tardi. Ci troviamo alle otto davanti al ristorante «Da Pino», in via Roma. Il ristorante è piccolo, quindi ho già prenotato un tavolo per dieci persone. Ognuno porta cinque euro per il regalo: un libro di cucina che Sara desidera da tanto tempo. Dopo cena andiamo a prendere un gelato in piazza. Rispondimi entro giovedì, così posso confermare il numero dei posti. Un abbraccio, Giulia",
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => 'In quale giorno si fa la cena?',
                    'options' => ['Giovedì', 'Venerdì', 'Sabato', 'Domenica'],
                    'correct_answer' => 'C',
                    'explanation' => 'La structure « non è più venerdì ma sabato » corrige une information : plus vendredi, mais samedi. Jeudi est seulement la date limite pour répondre.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => 'Perché Giulia ha cambiato il giorno?',
                    'options' => ['Venerdì Sara deve lavorare fino a tardi.', 'Venerdì il ristorante è chiuso.', 'Marco non è libero venerdì.', 'Sabato è il compleanno di Sara.'],
                    'correct_answer' => 'A',
                    'explanation' => '« Perché » introduit la raison : vendredi, Sara doit travailler tard (« fino a tardi »). Le texte ne dit pas quel jour tombe son anniversaire.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => 'Dove si incontrano gli amici?',
                    'options' => ['A casa di Sara', 'In piazza', 'Davanti alla stazione', 'Davanti al ristorante'],
                    'correct_answer' => 'D',
                    'explanation' => '« Ci troviamo ... davanti al ristorante » donne le point de rendez-vous. La place (« la piazza ») est l’endroit où ils iront après le dîner.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => 'A che cosa servono i cinque euro?',
                    'options' => ['A pagare la cena', 'A comprare un regalo per Sara', 'A prendere un gelato', 'A prenotare il tavolo'],
                    'correct_answer' => 'B',
                    'explanation' => '« Cinque euro per il regalo » : l’argent sert au cadeau, un livre de cuisine. La table est déjà réservée (« ho già prenotato »).',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => 'Che cosa deve fare Marco entro giovedì?',
                    'options' => ['Prenotare un tavolo', 'Comprare il libro', 'Rispondere a Giulia', 'Telefonare a Sara'],
                    'correct_answer' => 'C',
                    'explanation' => '« Rispondimi entro giovedì » demande à Marco de répondre au plus tard jeudi. « Entro » signifie avant ou au plus tard.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Italien A2 · Raconter au passé',
            'description' => 'Entraînement général au passé composé italien (passato prossimo) avec l’auxiliaire déjà donné.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot : le participe passé du verbe entre parenthèses. L’auxiliaire est déjà écrit ; avec « essere », pense à l’accord.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Ieri ho ___ una lunga passeggiata. (fare)', 'correct_answer' => 'fatto',
                    'explanation' => 'Le participe passé de « fare » est irrégulier : « fatto ». Avec l’auxiliaire « avere », il ne s’accorde pas avec le sujet.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Sabato Marco e Paolo sono ___ al mare. (andare)', 'correct_answer' => 'andati',
                    'explanation' => '« Andare » se conjugue avec « essere », et le participe s’accorde avec le sujet. Deux garçons : masculin pluriel, donc « andati ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Anna ha ___ una lettera a sua nonna. (scrivere)', 'correct_answer' => 'scritto',
                    'explanation' => 'Le participe passé irrégulier de « scrivere » est « scritto ». Avec « avere », il reste invariable même si le sujet est féminin.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'Stamattina ho ___ il giornale al bar. (leggere)', 'correct_answer' => 'letto',
                    'explanation' => 'Le participe passé irrégulier de « leggere » est « letto ». La forme « leggiuto » n’existe pas.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Ieri sera Giulia è ___ a casa tardi. (tornare)', 'correct_answer' => 'tornata',
                    'explanation' => '« Tornare » se conjugue avec « essere » : le participe s’accorde avec Giulia, au féminin singulier, donc « tornata ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Italien A2 · Les petites annonces utiles',
            'description' => 'Entraînement général pour comprendre le sens pratique de courtes annonces.',
            'content' => [
                'instructions' => 'Lis chaque annonce et choisis la phrase qui en reformule le sens.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => "L'ascensore è guasto. Si prega di usare le scale.",
                    'options' => ["L'ascensore non funziona.", 'Le scale sono chiuse.', "L'ascensore è solo per i bambini.", "Bisogna aspettare nell'ascensore."],
                    'correct_answer' => 'A',
                    'explanation' => '« Guasto » signifie en panne. L’annonce demande donc de prendre les escaliers (« le scale »).',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Il negozio resta aperto anche la domenica mattina.',
                    'options' => ['Il negozio è chiuso tutta la domenica.', 'Si può fare la spesa la domenica mattina.', 'Il negozio apre solo la domenica.', 'La domenica il negozio apre il pomeriggio.'],
                    'correct_answer' => 'B',
                    'explanation' => '« Resta aperto » signifie reste ouvert, et « anche » veut dire aussi : le magasin est ouvert le dimanche matin, en plus des autres jours.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Per questo corso è necessario iscriversi prima.',
                    'options' => ['Il corso è annullato.', 'Si può venire senza iscrizione.', 'Bisogna iscriversi prima del corso.', 'Il corso si fa tutti i giorni.'],
                    'correct_answer' => 'C',
                    'explanation' => '« Iscriversi » signifie s’inscrire. « Prima » précise que l’inscription doit se faire avant le cours.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Oggi si accettano solo pagamenti in contanti.',
                    'options' => ['Oggi è tutto gratis.', 'Oggi si paga solo con la carta.', 'Oggi il negozio è chiuso.', 'Oggi bisogna pagare in contanti.'],
                    'correct_answer' => 'D',
                    'explanation' => '« In contanti » désigne le paiement en espèces. « Solo » signifie seulement : la carte n’est donc pas acceptée aujourd’hui.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => "Vietato fumare in tutto l'edificio.",
                    'options' => ["Si può fumare solo all'ingresso.", "Nell'edificio non si può fumare.", 'Si può fumare nei corridoi.', "All'ingresso si vendono sigarette."],
                    'correct_answer' => 'B',
                    'explanation' => '« Vietato » signifie interdit, et « in tutto l’edificio » couvre tout le bâtiment, entrée et couloirs compris.',
                ],
            ],
        ],
    ],
    'B1' => [
        'mcq' => [
            'title' => 'Italien B1 · Les vélos partagés en question',
            'description' => 'Entraînement général à la lecture d’un texte informatif, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis choisis la réponse qui correspond à ce qui est dit — pas à ce que tu penses toi-même.',
                'passage' => "Da qualche anno molte città italiane offrono un servizio di biciclette condivise. Un'indagine condotta tra 1.200 abitanti di una città del Nord mostra risultati contrastanti. Circa due utenti su tre dichiarano di usare meno la macchina per i tragitti brevi, perché con la bicicletta non perdono tempo a cercare parcheggio. Allo stesso tempo, quasi la metà si lamenta che spesso non trova biciclette nelle stazioni vicine a casa, soprattutto la mattina presto. Gli anziani, invece, usano il servizio molto poco, perché hanno paura del traffico. Il Comune non intende quindi aumentare il numero di biciclette, ma vuole distribuirle meglio e costruire nuove piste ciclabili protette. Chi ha delle proposte può inviarle all'ufficio mobilità entro la fine del mese.",
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => "Qual è il risultato principale dell'indagine?",
                    'options' => [
                        'Gli abitanti rifiutano il servizio.',
                        'Gli abitanti vedono vantaggi e problemi.',
                        'Tutti gli abitanti usano solo la bicicletta.',
                        "L'indagine non ha dato risultati utili.",
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'Le texte annonce des « risultati contrastanti » : deux usagers sur trois prennent moins la voiture, mais près de la moitié se plaint du manque de vélos. Les deux faces sont rapportées.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => 'Perché molti usano meno la macchina per i tragitti brevi?',
                    'options' => [
                        'Perché la benzina costa troppo.',
                        'Perché il Comune lo vieta.',
                        'Perché non perdono tempo a cercare parcheggio.',
                        'Perché le biciclette sono gratuite.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'La proposition introduite par « perché » donne la cause exacte : « non perdono tempo a cercare parcheggio ». Le prix et la gratuité ne sont pas évoqués.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => 'Quale gruppo usa poco il servizio?',
                    'options' => [
                        'Gli studenti',
                        'I lavoratori pendolari',
                        'I turisti',
                        'Gli anziani',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => 'Le texte précise « gli anziani, invece, usano il servizio molto poco » : ce sont les personnes âgées, qui ont peur de la circulation.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => 'Che cosa vuole fare il Comune?',
                    'options' => [
                        'Distribuire meglio le biciclette e costruire piste protette',
                        'Aumentare il numero di biciclette',
                        'Chiudere il servizio la mattina presto',
                        "Fare una nuova indagine l'anno prossimo",
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'La tournure « non intende ..., ma vuole ... » écarte l’augmentation du nombre de vélos et annonce le projet : mieux les répartir et créer des pistes protégées.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => 'Che cosa può fare chi ha delle proposte?',
                    'options' => [
                        'Scrivere una lettera al giornale',
                        "Inviarle all'ufficio mobilità entro la fine del mese",
                        'Presentarle alla prossima indagine',
                        'Lasciarle nelle stazioni delle biciclette',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La dernière phrase le dit : « può inviarle all’ufficio mobilità entro la fine del mese ». « Entro » fixe la date limite.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Italien B1 · Subjonctif, conditionnel et imparfait',
            'description' => 'Entraînement général au choix du mode et du temps dans la langue standard.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot : le verbe entre parenthèses au mode et au temps qu’exige la phrase, en italien standard écrit.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Penso che Marco ___ ragione. (avere)',
                    'correct_answer' => 'abbia',
                    'explanation' => 'Après un verbe d’opinion comme « pensare che », l’italien standard emploie le subjonctif (congiuntivo) : « avere » donne « abbia » à la troisième personne.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Se avessi più tempo, ___ a suonare uno strumento. (imparare, io)',
                    'correct_answer' => 'imparerei',
                    'explanation' => 'L’hypothèse au subjonctif imparfait (« se avessi ») appelle le conditionnel présent dans la principale : « imparerei ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Quando ero piccolo, ___ al mare ogni estate. (andare)',
                    'correct_answer' => 'andavo',
                    'explanation' => '« Ogni estate » marque une habitude du passé : c’est le rôle de l’imparfait (imperfetto). « Andare » donne « andavo » avec « io ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'È necessario che tu ___ il modulo entro domani. (compilare)',
                    'correct_answer' => 'compili',
                    'explanation' => 'L’expression « è necessario che » exige le subjonctif. Pour un verbe en -are, la forme avec « tu » est « compili ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Mentre ___ la cena, è suonato il telefono. (preparare, io)',
                    'correct_answer' => 'preparavo',
                    'explanation' => 'L’action en cours, interrompue par une autre (« è suonato »), se met à l’imparfait : « preparavo ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Italien B1 · Reformuler une consigne',
            'description' => 'Entraînement général à saisir l’intention d’un message professionnel ou administratif.',
            'content' => [
                'instructions' => 'Lis chaque message et choisis la phrase qui en rend le mieux le sens.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Le iscrizioni sono aperte fino al 15 marzo. Le domande arrivate dopo non saranno prese in considerazione.',
                    'options' => [
                        'Dopo il 15 marzo non ci si può più iscrivere.',
                        'Le iscrizioni cominciano il 15 marzo.',
                        'Le domande in ritardo costano di più.',
                        'La scadenza può essere rinviata.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Fino al » fixe une limite, et « non saranno prese in considerazione » signifie que les demandes tardives ne seront pas examinées du tout.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => "Per qualsiasi informazione rivolgersi direttamente all'impiegata responsabile della pratica, non al centralino.",
                    'options' => [
                        'Si risponde solo per iscritto.',
                        'Il centralino è chiuso.',
                        'Le domande vanno fatte alla persona competente.',
                        'Non ci sono più persone di riferimento.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Rivolgersi a » veut dire s’adresser à. Le message désigne la personne chargée du dossier et écarte le standard.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Il corso si terrà a condizione che si iscrivano almeno otto persone.',
                    'options' => [
                        'Il corso è già al completo.',
                        'Il corso si fa solo se ci sono abbastanza iscritti.',
                        'Otto persone si sono già iscritte.',
                        'Il corso è stato annullato.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« A condizione che » pose une condition : le cours n’a lieu que si le seuil de huit inscrits est atteint. Rien ne dit qu’il l’est déjà.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => "Si prega di lasciare la sala nelle stesse condizioni in cui la si è trovata.",
                    'options' => [
                        'La sala deve essere ristrutturata.',
                        'La sala non può essere usata.',
                        'La sala va lasciata in ordine.',
                        "L'uso della sala è a pagamento.",
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Nelle stesse condizioni in cui la si è trovata » demande de rendre la salle dans l’état où on l’a trouvée : donc rangée.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'La consegna subirà probabilmente un ritardo di una settimana. Ci scusiamo per il disagio.',
                    'options' => [
                        'La consegna arriverà probabilmente più tardi del previsto.',
                        "L'ordine è stato annullato.",
                        'La consegna è già arrivata.',
                        'Il cliente deve aspettare una settimana prima di ordinare.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Subire un ritardo » signifie prendre du retard, et « probabilmente » marque une prévision, pas une certitude.',
                ],
            ],
        ],
    ],
    'B2' => [
        'mcq' => [
            'title' => 'Italien B2 · Ce que valent les avis en ligne',
            'description' => 'Entraînement général à la lecture argumentative, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis distingue ce que l’auteur affirme de ce qu’il rapporte ou nuance.',
                'passage' => "Le recensioni online sono spesso considerate la voce sincera dei consumatori. Questa idea, però, regge solo in parte. Diverse ricerche hanno mostrato che chi lascia un commento lo fa soprattutto dopo un'esperienza molto positiva o molto negativa, mentre la maggioranza dei clienti moderatamente soddisfatti tace. Il quadro che ne risulta è quindi deformato. Concludere che le recensioni siano inutili sarebbe tuttavia affrettato: per un ristorante appena aperto o per un piccolo artigiano rappresentano uno dei pochi modi per farsi conoscere. Il problema nasce quando un solo punteggio medio viene letto come un giudizio definitivo sulla qualità di un servizio. Chi vuole farsi un'idea fondata dovrebbe dunque leggere i commenti per intero e confrontare fonti diverse, anche se questo richiede molto più tempo.",
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => 'Quale idea mette in discussione il testo?',
                    'options' => [
                        'Che i consumatori scrivano troppe recensioni',
                        'Che le recensioni siano la voce sincera dei consumatori',
                        'Che i ristoranti nuovi siano poco conosciuti',
                        'Che i punteggi medi siano difficili da calcolare',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La première phrase pose l’idée reçue, la deuxième la nuance : « regge solo in parte ». C’est bien la sincérité des avis comme reflet des consommateurs qui est visée.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => 'Che cosa hanno mostrato le ricerche citate?',
                    'options' => [
                        'Scrivono soprattutto i clienti con esperienze molto positive o molto negative.',
                        'I clienti moderatamente soddisfatti scrivono più degli altri.',
                        'Le recensioni negative sono quasi sempre false.',
                        'I commenti lunghi sono più affidabili di quelli brevi.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'Les recherches montrent que ceux qui écrivent ont vécu une expérience extrême, tandis que les clients moyennement satisfaits se taisent (« tace »). La fausseté des avis n’est pas évoquée.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => 'Come giudica il testo la conclusione che le recensioni siano inutili?',
                    'options' => [
                        'La condivide pienamente.',
                        'La considera dimostrata.',
                        'Non ne parla.',
                        'La ritiene affrettata.',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« Sarebbe tuttavia affrettato » signale un contre-argument : l’auteur refuse d’aller jusque-là. « Tuttavia » marque la restriction.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => 'Quando diventano davvero un problema le recensioni, secondo il testo?',
                    'options' => [
                        'Quando sono troppo poche',
                        'Quando sono scritte da piccoli artigiani',
                        'Quando un solo punteggio medio è letto come giudizio definitivo',
                        "Quando arrivano subito dopo l'apertura di un ristorante",
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Il problema nasce quando ... » délimite précisément le cas : une note moyenne unique lue comme un verdict définitif sur un service.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => 'Quale atteggiamento ha il testo verso la lettura completa dei commenti?',
                    'options' => [
                        'La raccomanda, pur ammettendo che richiede più tempo.',
                        'La rifiuta perché poco realistica.',
                        'La considera più rapida del punteggio medio.',
                        'La cita solo di passaggio.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Dovrebbe » exprime une recommandation, et la concession « anche se questo richiede molto più tempo » en reconnaît le coût. Recommandation assortie d’une réserve.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Italien B2 · Passif, concordance et relatifs',
            'description' => 'Entraînement général aux constructions de l’écrit soutenu.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot. Cherche d’abord quelle construction ou quelle concordance la phrase exige.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Ogni anno il premio ___ assegnato a un giovane scrittore. (venire)',
                    'correct_answer' => 'viene',
                    'explanation' => 'Aux temps simples, le passif peut se former avec « venire » + participe passé. Au présent : « viene assegnato », il est attribué.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Nonostante ___ piovuto per tutta la settimana precedente, la partita si giocò regolarmente. (avere)',
                    'correct_answer' => 'avesse',
                    'explanation' => '« Nonostante » exige le subjonctif. L’action est antérieure à un fait passé (« si giocò ») : on emploie le plus-que-parfait du subjonctif, « avesse piovuto ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Si tratta di una decisione le ___ conseguenze non sono ancora chiare.',
                    'correct_answer' => 'cui',
                    'explanation' => 'Placé entre l’article et le nom, « cui » exprime l’appartenance : « le cui conseguenze » signifie dont les conséquences.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => "Se lo avessi saputo prima, ___ venuto anch'io. (essere)",
                    'correct_answer' => 'sarei',
                    'explanation' => 'L’hypothèse irréelle du passé associe « se » + plus-que-parfait du subjonctif et le conditionnel passé. « Venire » prend « essere » : « sarei venuto ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Pur ___ molto stanco, ha finito il lavoro prima di sera. (essere)',
                    'correct_answer' => 'essendo',
                    'explanation' => '« Pur » suivi du gérondif exprime la concession : « pur essendo stanco » signifie bien qu’il soit fatigué.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Italien B2 · Ce que le ton laisse entendre',
            'description' => 'Entraînement général à saisir l’intention derrière une formule de la langue courante.',
            'content' => [
                'instructions' => 'Lis chaque énoncé et choisis ce qu’il veut réellement dire, au-delà des mots.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => "Non è che il tuo lavoro sia brutto, ma forse potresti rivederlo un po'.",
                    'options' => [
                        'Il lavoro è perfetto così.',
                        'Il lavoro va migliorato.',
                        'Il lavoro è da rifare completamente.',
                        'Chi parla non ha letto il lavoro.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Non è che ... ma » adoucit une critique : le travail n’est pas mauvais, mais il faut le retoucher (« rivederlo un po’ »). Ni éloge total, ni rejet.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => "Ti ringrazio per l'offerta, ma per il momento preferisco cavarmela da solo.",
                    'options' => [
                        "Rifiuta gentilmente l'aiuto.",
                        "Accetta volentieri l'aiuto.",
                        'Chiede più tempo per decidere.',
                        "Si offre di aiutare l'altro.",
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Cavarsela da solo » signifie se débrouiller seul. Le remerciement est une formule de politesse qui précède un refus.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Figurati se Paolo arriva in orario!',
                    'options' => [
                        'Paolo è sempre puntuale.',
                        'Paolo non viene alla festa.',
                        'Chi parla è convinto che Paolo arriverà in ritardo.',
                        'Chi parla vuole che Paolo arrivi presto.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Figurati se ... ! » exprime l’ironie : la personne juge la chose impossible. Elle est donc sûre que Paolo sera en retard.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => "Magari potessi venire anch'io!",
                    'options' => [
                        'Chi parla verrà sicuramente.',
                        'Chi parla forse verrà.',
                        'Chi parla non ha voglia di venire.',
                        'Chi parla vorrebbe venire, ma non può.',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => 'Suivi du subjonctif imparfait, « magari » n’a pas le sens de « peut-être » : il exprime un souhait irréalisable, comme « si seulement je pouvais ».',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Sarà anche bravo, ma di puntualità non ne vuole sapere.',
                    'options' => [
                        'Chi parla ammette che forse è bravo, ma critica la sua mancanza di puntualità.',
                        'Chi parla lo considera bravo e puntuale.',
                        'Chi parla pensa che sia incapace.',
                        'Chi parla vuole conoscerlo meglio.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'Le futur « sarà anche bravo » a une valeur de concession (il est peut-être doué), et « non ne vuole sapere » souligne son refus d’être ponctuel.',
                ],
            ],
        ],
    ],
    'C1' => [
        'mcq' => [
            'title' => 'Italien C1 · L’ennui comme signal',
            'description' => 'Entraînement général à la lecture d’un texte de vulgarisation savante, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis repère la thèse, les réserves et ce qui reste ouvert.',
                'passage' => "La noia gode di una pessima reputazione. Viene considerata uno spreco di tempo, un vuoto da riempire al più presto con uno schermo o con un impegno qualsiasi. Alcuni studi di psicologia suggeriscono tuttavia una lettura diversa: la noia non sarebbe un guasto dell'attenzione, bensì un segnale. Essa avvertirebbe che l'attività in corso non corrisponde più ai nostri obiettivi e ci spingerebbe a cercarne di nuovi. Una mente che non si annoiasse mai non sarebbe dunque più efficiente, ma meno capace di cambiare rotta. Decisivo, in questa prospettiva, non è quanto spesso ci si annoi, ma che cosa si fa del momento di noia. Questa interpretazione non è però rimasta senza obiezioni. I critici ricordano che dall'utilità di uno stato non si può dedurre senz'altro la sua funzione, e che una noia cronica resta una sofferenza. Su un punto, almeno, il consenso è ampio: la noia merita di essere studiata come fenomeno a sé, e non soltanto come assenza di stimoli.",
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => 'Quale tesi sostengono alcuni studi di psicologia?',
                    'options' => [
                        "La noia è un difetto dell'attenzione.",
                        'La noia è un segnale utile.',
                        "La noia si può eliminare con l'allenamento.",
                        'La noia riguarda solo le persone inattive.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Non sarebbe un guasto ..., bensì un segnale » oppose explicitement les deux lectures. Le conditionnel « sarebbe » indique que l’auteur rapporte la thèse sans la reprendre à son compte.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => 'Perché, secondo il testo, una mente che non si annoiasse mai sarebbe svantaggiata?',
                    'options' => [
                        'Perché si stancherebbe più in fretta',
                        'Perché dimenticherebbe i propri obiettivi',
                        'Perché sarebbe meno capace di cambiare rotta',
                        'Perché avrebbe bisogno di più stimoli',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'La raison est donnée en toutes lettres : « meno capace di cambiare rotta ». Le problème n’est pas la fatigue ni l’oubli, mais l’incapacité à changer de direction.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => 'Che cosa conta davvero in questa prospettiva?',
                    'options' => [
                        'Quello che si fa del momento di noia',
                        'La frequenza con cui ci si annoia',
                        'La durata della noia',
                        'Il numero di attività svolte',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'La structure « non è quanto spesso ..., ma che cosa si fa ... » écarte la fréquence au profit de l’usage qu’on fait de l’ennui.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => 'Quale obiezione sollevano i critici?',
                    'options' => [
                        'Gli studi riguardano troppe poche persone.',
                        "Dall'utilità di uno stato non si deduce automaticamente la sua funzione.",
                        'La noia non si può misurare.',
                        'La ricerca ignora gli studi precedenti.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'L’objection est d’ordre logique : passer de l’utile au fonctionnel ne va pas de soi (« non si può dedurre senz’altro »). Aucune critique de méthode ou d’échantillon n’est formulée.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => "Su che cosa c'è ampio consenso?",
                    'options' => [
                        'Che la noia sia sempre una sofferenza',
                        'Che i critici abbiano torto',
                        'Che la questione sia definitivamente chiarita',
                        'Che la noia vada studiata come fenomeno a sé',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« Su un punto, almeno » ne concède qu’un point minimal : l’ennui mérite d’être étudié pour lui-même. Le débat, lui, reste ouvert.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Italien C1 · Registre écrit et nuance',
            'description' => 'Entraînement général aux tournures de l’italien écrit soigné.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot, en respectant le registre écrit et la construction attendue.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Benché il metodo ___ ormai superato, molti continuano a usarlo. (essere)',
                    'correct_answer' => 'sia',
                    'explanation' => '« Benché » exige toujours le subjonctif. La principale étant au présent, on emploie le subjonctif présent : « sia ».',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'La ricerca è stata condotta allo scopo ___ chiarire le condizioni di partenza.',
                    'correct_answer' => 'di',
                    'explanation' => 'La locution finale « allo scopo di » se construit avec « di » + infinitif : dans le but de clarifier.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Se i dati ___ stati confermati, la norma sarebbe già stata modificata. (essere)',
                    'correct_answer' => 'fossero',
                    'explanation' => 'L’irréel du passé demande le plus-que-parfait du subjonctif après « se » : « fossero stati confermati », en écho au conditionnel passé « sarebbe stata modificata ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'Le ipotesi sulle ___ si fonda lo studio sono discutibili.',
                    'correct_answer' => 'quali',
                    'explanation' => 'Après une préposition contractée, le relatif soutenu est « il quale » accordé : « sulle quali » renvoie à « le ipotesi », féminin pluriel.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => "In questi casi ___ si rende conto troppo tardi dell'errore. (forme impersonnelle : « on »)",
                    'correct_answer' => 'ci',
                    'explanation' => 'Un verbe pronominal comme « rendersi conto » ne peut pas prendre deux fois « si » : à la forme impersonnelle, on dit « ci si rende conto ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Italien C1 · Distinguer des formulations proches',
            'description' => 'Entraînement général à la discrimination fine entre énoncés voisins.',
            'content' => [
                'instructions' => 'Choisis la reformulation qui conserve exactement la portée de l’énoncé, ni plus ni moins.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Non si può escludere un legame tra i due fenomeni.',
                    'options' => [
                        'Il legame è dimostrato.',
                        'Il legame è possibile, ma non provato.',
                        'Il legame è smentito.',
                        'Il legame è probabile.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La double négation « non si può escludere » ouvre une simple possibilité. Elle n’avance ni preuve ni probabilité.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'La misura non si è dimostrata efficace.',
                    'options' => [
                        'La misura si è rivelata dannosa.',
                        'La misura non è mai stata applicata.',
                        'La misura non ha provato la propria efficacia.',
                        'La misura funziona solo a lungo termine.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'L’absence de preuve d’efficacité n’équivaut pas à une preuve de nocivité. La formulation reste au niveau du constat.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Questa interpretazione è quantomeno sostenibile.',
                    'options' => [
                        "È l'unica interpretazione possibile.",
                        "È un'interpretazione chiaramente sbagliata.",
                        "È un'interpretazione condivisa da tutti.",
                        "È un'interpretazione difendibile, senza essere obbligata.",
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« Quantomeno sostenibile » accorde le minimum : défendable, sans prétendre à l’exclusivité ni au consensus.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Lo studio si limita a descrivere il fenomeno.',
                    'options' => [
                        'Lo studio descrive il fenomeno senza spiegarne le cause.',
                        'Lo studio spiega le cause del fenomeno.',
                        "Lo studio nega l'esistenza del fenomeno.",
                        'Lo studio prevede come evolverà il fenomeno.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Si limita a » restreint la portée : l’étude décrit, et rien de plus. Elle n’explique ni ne prévoit.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Il provvedimento è stato accolto con una certa freddezza.',
                    'options' => [
                        'Il provvedimento è stato accolto con entusiasmo.',
                        'Il provvedimento è stato accolto con scarso entusiasmo.',
                        'Il provvedimento è stato respinto.',
                        'Il provvedimento è passato inosservato.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Una certa freddezza » atténue le jugement : l’accueil est réservé, sans aller jusqu’au rejet. La mesure a bien été remarquée.',
                ],
            ],
        ],
    ],
    'C2' => [
        'mcq' => [
            'title' => 'Italien C2 · Ce que la restauration ne peut pas rendre',
            'description' => 'Entraînement général à la lecture critique d’une argumentation dense, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis distingue l’argument de l’illustration, et la portée réelle de chaque affirmation.',
                'passage' => "Si tende a pensare che un buon restauro debba restituire all'opera il suo aspetto originario. L'idea, per quanto seducente, presuppone proprio ciò che andrebbe dimostrato: che un aspetto originario esista e sia ancora recuperabile. Un affresco ha cambiato volto molte volte nel corso dei secoli: le vernici si sono ossidate, i colori si sono alterati, interventi precedenti hanno aggiunto e tolto. Scegliere quale di questi strati riportare alla luce significa già interpretare, e ogni pulitura, una volta eseguita, non si può annullare. Non ne consegue che un intervento valga l'altro. Chi, dall'impossibilità di un ritorno puro all'origine, conclude che il restauro sia mera questione di gusto del momento, scambia la consapevolezza dei propri limiti per una resa. Da qui la prudenza che oggi prevale: intervenire il meno possibile, documentare ogni scelta e preferire soluzioni reversibili, nella consapevolezza che altri, domani, giudicheranno con strumenti che noi non possediamo.",
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => "Che cosa rimprovera il testo all'idea di restituire l'aspetto originario?",
                    'options' => [
                        'Di essere troppo costosa da realizzare.',
                        'Di dare per scontato che un aspetto originario esista e sia recuperabile.',
                        'Di trascurare il parere del pubblico.',
                        'Di essere stata abbandonata dai restauratori.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'Le texte parle d’une idée qui « presuppone proprio ciò che andrebbe dimostrato » : elle tient pour acquis ce qui reste à prouver. Ni le coût ni le public ne sont en cause.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => 'Che funzione ha l’elenco « le vernici si sono ossidate, i colori si sono alterati, interventi precedenti hanno aggiunto e tolto »?',
                    'options' => [
                        'Mostra quanto siano abili i restauratori moderni.',
                        'Elenca gli errori da evitare durante una pulitura.',
                        "Illustra perché l'opera ha avuto molti aspetti diversi nel tempo.",
                        'Descrive le tappe di un singolo restauro.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'L’énumération illustre la phrase qui la précède : la fresque « ha cambiato volto molte volte ». Elle montre pourquoi il n’y a pas un seul état d’origine évident.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => 'Quale conclusione respinge esplicitamente il testo?',
                    'options' => [
                        "Che ogni restauro comporti un'interpretazione",
                        'Che una pulitura sia irreversibile',
                        'Che i colori si alterino nel tempo',
                        'Che il restauro sia mera questione di gusto del momento',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => 'Le texte admet que restaurer, c’est interpréter, mais refuse le relativisme qu’on en tire : « non ne consegue che un intervento valga l’altro ».',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => 'Che cosa significa « scambia la consapevolezza dei propri limiti per una resa »?',
                    'options' => [
                        'Confonde il riconoscere un limite con il rinunciare a ogni criterio.',
                        'Ammette di non saper restaurare.',
                        'Rinuncia a documentare le proprie scelte.',
                        'Si arrende davanti al giudizio dei posteri.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Scambiare A per B » signifie prendre A pour B. Reconnaître ses limites n’est pas capituler : la confusion consiste à abandonner tout critère.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => 'Quale atteggiamento raccomanda il testo nel complesso?',
                    'options' => [
                        'Rinunciare a ogni restauro.',
                        'Intervenire poco, documentare e preferire soluzioni reversibili.',
                        "Riportare sempre l'opera allo strato più antico.",
                        'Affidare tutte le scelte alle generazioni future.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La dernière phrase résume la prudence retenue : intervenir le moins possible, documenter, privilégier le réversible. Les générations futures jugeront, mais on ne leur délègue pas les choix.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Italien C2 · Charnières de l’argumentation',
            'description' => 'Entraînement général aux articulations qui portent la nuance d’un raisonnement écrit.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot. La bonne réponse dépend de la tournure figée ou du rapport logique exact entre les deux propositions.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Il dato è inequivocabile; ciò ___ toglie che resti da spiegare come ci si sia arrivati.',
                    'correct_answer' => 'non',
                    'explanation' => 'La tournure figée « ciò non toglie che » (cela n’empêche pas que) concède un point pour en introduire un autre, suivi du subjonctif « resti ».',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Le prove sono deboli, senza ___ la tesi crolli del tutto.',
                    'correct_answer' => 'che',
                    'explanation' => '« Senza che » + subjonctif nie une conséquence attendue : preuves faibles, sans que la thèse s’effondre pour autant.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Lungi ___ chiudere il dibattito, lo studio solleva nuove domande.',
                    'correct_answer' => 'dal',
                    'explanation' => '« Lungi dal » + infinitif signifie loin de : l’étude, loin de clore le débat, l’alimente. La préposition est contractée avec l’article : « dal ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'Resta da stabilire ___ la regola si applichi o meno ai casi precedenti.',
                    'correct_answer' => 'se',
                    'explanation' => 'Une interrogation indirecte totale s’introduit par « se », que confirme « o meno » (ou non). « Che » affirmerait au lieu de laisser la question ouverte.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => "Quand'anche la tesi ___ vera, non basterebbe a giustificare la decisione. (essere)",
                    'correct_answer' => 'fosse',
                    'explanation' => '« Quand’anche » (quand bien même) pose une hypothèse concessive et exige le subjonctif imparfait : « fosse », en écho au conditionnel « basterebbe ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Italien C2 · Ce que la formule concède',
            'description' => 'Entraînement général à la lecture des atténuations et des sous-entendus de l’écrit savant.',
            'content' => [
                'instructions' => 'Choisis la reformulation qui restitue exactement ce que l’énoncé concède — et ce qu’il refuse.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Difficilmente si potrà rimproverare allo studio una scarsa accuratezza.',
                    'options' => [
                        'Lo studio viene criticato per la sua negligenza.',
                        "L'accuratezza dello studio è fuori discussione, altro forse no.",
                        'Lo studio è convincente sotto ogni aspetto.',
                        'Lo studio non è mai stato verificato.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La litote concède un point précis — le soin — et, par son insistance, laisse entendre que la critique porte ailleurs.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Se ne sia valsa la pena, lo giudichi ciascuno per conto proprio.',
                    'options' => [
                        "L'autore si astiene dal giudicare, non senza scetticismo.",
                        "L'autore ritiene che lo sforzo fosse giustificato.",
                        'Lo sforzo non è mai stato quantificato.',
                        "Tutti i partecipanti erano d'accordo.",
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'Renvoyer chacun à son jugement est une abstention de façade : le ton laisse transparaître le doute sans l’assumer frontalement.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Il ragionamento è coerente, purché se ne condividano le premesse.',
                    'options' => [
                        'Il ragionamento vale indipendentemente dalle premesse.',
                        'Il ragionamento contiene un errore formale.',
                        'Il ragionamento sta in piedi solo se si accettano le premesse.',
                        'Le premesse non sono mai state esplicitate.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'La cohérence n’est accordée que sous condition. « Purché » déplace le débat vers les prémisses, où se joue le désaccord.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Che un legame esista, sarebbe difficile negarlo.',
                    'options' => [
                        'Il legame è considerato difficilmente contestabile.',
                        'Il legame è stato smentito.',
                        'Il legame è pura ipotesi.',
                        'La ricerca tace sul legame.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Sarebbe difficile negarlo » affirme par la négative : contester serait peu tenable, donc le lien est tenu pour acquis.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Chiamarla una riforma sarebbe forse eccessivo.',
                    'options' => [
                        'La riforma è stata approvata da tutti.',
                        'Il cambiamento è giudicato troppo modesto per meritare quel nome.',
                        'Il cambiamento è giudicato troppo radicale.',
                        'Nessuno ha mai parlato del cambiamento.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'L’euphémisme « forse eccessivo » vise le mot, non la chose : le changement existe, mais il est trop limité pour être appelé réforme.',
                ],
            ],
        ],
    ],
];
