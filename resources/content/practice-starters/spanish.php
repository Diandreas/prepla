<?php

return [
    'A1' => [
        'mcq' => [
            'title' => 'Espagnol A1 · La journée de Lucía',
            'description' => 'Entraînement général à la lecture de phrases du quotidien, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis choisis la réponse qui correspond à chaque information.',
                'passage' => 'Me llamo Lucía y vivo en Valencia. Trabajo en una farmacia cerca de mi casa. Empiezo a trabajar a las ocho de la mañana. Voy al trabajo a pie porque la farmacia está muy cerca. A mediodía como en casa con mi hermano. Por la tarde, dos días a la semana, estudio inglés en una academia.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '¿Dónde vive Lucía?',
                    'options' => ['En Valencia', 'En Sevilla', 'En Madrid', 'En Bilbao'],
                    'correct_answer' => 'A',
                    'explanation' => 'Lucía écrit « vivo en Valencia ». Le verbe « vivir » signifie habiter, vivre.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '¿Dónde trabaja Lucía?',
                    'options' => ['En un hotel', 'En una escuela', 'En una farmacia', 'En un banco'],
                    'correct_answer' => 'C',
                    'explanation' => '« Trabajo en una farmacia » indique que Lucía travaille dans une pharmacie.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '¿A qué hora empieza a trabajar?',
                    'options' => ['A las siete', 'A las ocho', 'A las nueve', 'A las diez'],
                    'correct_answer' => 'B',
                    'explanation' => '« Empiezo a trabajar a las ocho » signifie je commence à travailler à huit heures. On utilise « a las » pour une heure précise.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '¿Cómo va Lucía al trabajo?',
                    'options' => ['En coche', 'En autobús', 'En metro', 'A pie'],
                    'correct_answer' => 'D',
                    'explanation' => 'Le texte dit « voy al trabajo a pie » : elle va au travail à pied, car la pharmacie est tout près.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '¿Qué hace Lucía dos tardes a la semana?',
                    'options' => ['Trabaja en la farmacia.', 'Estudia inglés.', 'Come con su hermano.', 'Va a la playa.'],
                    'correct_answer' => 'B',
                    'explanation' => '« Por la tarde, dos días a la semana, estudio inglés » décrit son activité de ces après-midi : apprendre l’anglais. Elle déjeune avec son frère à midi, pas le soir.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Espagnol A1 · Se présenter au présent',
            'description' => 'Entraînement général à la conjugaison dans de courtes phrases écrites, sans génération IA.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot : le verbe entre parenthèses conjugué au présent.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Yo ___ estudiante de medicina. (ser)', 'correct_answer' => 'soy',
                    'explanation' => 'Avec « yo », « ser » devient « soy ». On utilise « ser » pour dire sa profession ou ses études.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Tú ___ dos hermanos. (tener)', 'correct_answer' => 'tienes',
                    'explanation' => '« Tener » est irrégulier : le -e- du radical devient -ie- avec « tú », d’où « tienes ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Nosotros ___ en Madrid. (vivir)', 'correct_answer' => 'vivimos',
                    'explanation' => 'Avec « nosotros », un verbe en -ir prend la terminaison -imos : « vivimos ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'Ella ___ español todos los días. (estudiar)', 'correct_answer' => 'estudia',
                    'explanation' => 'Avec « ella », un verbe régulier en -ar prend la terminaison -a : estudi- + -a donne « estudia ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Ellos ___ café por la mañana. (beber)', 'correct_answer' => 'beben',
                    'explanation' => 'Avec « ellos », un verbe régulier en -er prend la terminaison -en : « beben ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Espagnol A1 · Trouver le bon lieu',
            'description' => 'Entraînement général pour associer une situation simple au lieu correspondant.',
            'content' => [
                'instructions' => 'Lis chaque situation et choisis le lieu qui convient. Une seule réponse est attendue par question.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Aquí compro pan y cruasanes.',
                    'options' => ['El colegio', 'La panadería', 'La estación', 'El cine'],
                    'correct_answer' => 'B',
                    'explanation' => '« Pan y cruasanes » désigne le pain et les croissants. On les achète à « la panadería », la boulangerie.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Aquí tomo el tren.',
                    'options' => ['La biblioteca', 'La piscina', 'La panadería', 'La estación'],
                    'correct_answer' => 'D',
                    'explanation' => '« Tomar el tren » signifie prendre le train. Le lieu correspondant est « la estación », la gare.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Aquí pido un café y un bocadillo.',
                    'options' => ['La cafetería', 'El colegio', 'La farmacia', 'La estación'],
                    'correct_answer' => 'A',
                    'explanation' => '« Pedir un café y un bocadillo » signifie commander un café et un sandwich : cela se fait à « la cafetería ».',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Aquí nado en el agua.',
                    'options' => ['La panadería', 'La biblioteca', 'La piscina', 'El cine'],
                    'correct_answer' => 'C',
                    'explanation' => '« Nadar » signifie nager. « La piscina » est la piscine.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Aquí compro medicinas para el dolor de cabeza.',
                    'options' => ['La estación', 'La farmacia', 'La panadería', 'La piscina'],
                    'correct_answer' => 'B',
                    'explanation' => '« Medicinas » signifie médicaments, et « dolor de cabeza » mal de tête. On les achète à « la farmacia », la pharmacie.',
                ],
            ],
        ],
    ],
    'A2' => [
        'mcq' => [
            'title' => 'Espagnol A2 · Une fête déplacée',
            'description' => 'Entraînement général à la lecture d’un message d’organisation, sans lien avec un sujet officiel.',
            'content' => [
                'instructions' => 'Lis le message, puis repère le nouveau programme et les consignes.',
                'passage' => 'Hola, Marta: te escribo porque hemos cambiado la fiesta de cumpleaños de Pablo. No va a ser el viernes, sino el sábado, porque el viernes él tiene que trabajar hasta tarde. Nos vemos a las ocho y media en el restaurante italiano de la plaza Mayor. Hemos reservado una mesa para doce personas. Cada uno paga su cena y, entre todos, le compramos un regalo: unos auriculares nuevos. Si quieres participar, mándame diez euros antes del jueves. Un abrazo, Andrés',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '¿Qué día es la fiesta?',
                    'options' => ['El jueves', 'El viernes', 'El sábado', 'El domingo'],
                    'correct_answer' => 'C',
                    'explanation' => 'La structure « no ... , sino ... » corrige une information : pas vendredi, mais samedi.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '¿Por qué han cambiado el día?',
                    'options' => ['Pablo tiene que trabajar hasta tarde el viernes.', 'El restaurante cierra el viernes.', 'Marta está de viaje.', 'Andrés está enfermo.'],
                    'correct_answer' => 'A',
                    'explanation' => '« Porque » introduit la raison : vendredi, Pablo doit travailler tard (« tiene que trabajar hasta tarde »).',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '¿Dónde es la fiesta?',
                    'options' => ['En casa de Pablo', 'En una cafetería del centro', 'En casa de Andrés', 'En un restaurante italiano'],
                    'correct_answer' => 'D',
                    'explanation' => '« Nos vemos ... en el restaurante italiano de la plaza Mayor » donne le lieu : un restaurant italien.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '¿Qué le van a regalar a Pablo?',
                    'options' => ['Un libro', 'Unos auriculares', 'La cena', 'Un viaje a Italia'],
                    'correct_answer' => 'B',
                    'explanation' => 'Le message précise « le compramos un regalo: unos auriculares nuevos ». Le dîner n’est pas offert : « cada uno paga su cena ».',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '¿Qué tiene que hacer Marta antes del jueves si quiere participar?',
                    'options' => ['Reservar la mesa', 'Comprar los auriculares', 'Mandar diez euros a Andrés', 'Llamar a Pablo'],
                    'correct_answer' => 'C',
                    'explanation' => '« Si quieres participar, mándame diez euros antes del jueves » : Marta doit envoyer dix euros à Andrés avant jeudi.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Espagnol A2 · Raconter au passé',
            'description' => 'Entraînement général au passé simple espagnol (pretérito indefinido) dans des phrases courtes.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot : le verbe entre parenthèses au pretérito indefinido (passé simple), à la personne qui convient.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Ayer yo ___ con mis padres por teléfono. (hablar)', 'correct_answer' => 'hablé',
                    'explanation' => 'Pour un verbe régulier en -ar, la forme de « yo » au pretérito indefinido se termine par -é accentué : « hablé ».',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'El sábado pasado nosotros ___ al cine. (ir)', 'correct_answer' => 'fuimos',
                    'explanation' => '« Ir » est très irrégulier au passé : avec « nosotros », il donne « fuimos » (même forme que « ser »).',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Anoche Clara ___ una pizza entera. (comer)', 'correct_answer' => 'comió',
                    'explanation' => 'Pour un verbe en -er, la troisième personne du singulier se termine par -ió accentué : « comió ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'La semana pasada mis amigos ___ a mi casa. (venir)', 'correct_answer' => 'vinieron',
                    'explanation' => '« Venir » a un radical irrégulier au passé, « vin- ». Avec « mis amigos » (ellos), on obtient « vinieron ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '¿Qué ___ tú el domingo pasado por la mañana? (hacer)', 'correct_answer' => 'hiciste',
                    'explanation' => '« Hacer » a pour radical irrégulier « hic- » au passé. Avec « tú », la forme est « hiciste », sans accent.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Espagnol A2 · Les petites annonces utiles',
            'description' => 'Entraînement général pour comprendre le sens pratique de courtes annonces.',
            'content' => [
                'instructions' => 'Lis chaque annonce et choisis la phrase qui en reformule le sens.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Prohibido aparcar delante de la puerta del garaje.',
                    'options' => ['Se puede aparcar delante del garaje.', 'No se puede dejar el coche delante del garaje.', 'El garaje está cerrado hoy.', 'El aparcamiento es gratis.'],
                    'correct_answer' => 'B',
                    'explanation' => '« Prohibido » signifie interdit, et « aparcar » se garer. On ne doit donc pas laisser sa voiture devant le garage.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Las clases de yoga empiezan el lunes 3 de octubre. Inscripción en recepción.',
                    'options' => ['Las clases ya han terminado.', 'Hay que inscribirse por internet.', 'Las clases son solo los domingos.', 'Para apuntarse hay que ir a recepción.'],
                    'correct_answer' => 'D',
                    'explanation' => '« Inscripción en recepción » indique où s’inscrire : à l’accueil. « Apuntarse » est un synonyme courant de « inscribirse ».',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Tienda cerrada por vacaciones del 1 al 15 de agosto.',
                    'options' => ['La tienda abre solo en agosto.', 'La tienda cierra a las quince horas.', 'La tienda no abre durante la primera mitad de agosto.', 'La tienda tiene ofertas de vacaciones.'],
                    'correct_answer' => 'C',
                    'explanation' => '« Cerrada ... del 1 al 15 de agosto » : la boutique est fermée du 1er au 15 août, soit la première moitié du mois. « 15 » est une date, pas une heure.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Solo se aceptan pagos con tarjeta.',
                    'options' => ['Aquí no se puede pagar en efectivo.', 'Aquí todo es gratis.', 'Aquí solo se paga en efectivo.', 'Aquí venden tarjetas de regalo.'],
                    'correct_answer' => 'A',
                    'explanation' => '« Solo » signifie seulement : on ne peut payer que par carte. Le paiement en espèces (« en efectivo ») n’est donc pas possible.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Por obras, hoy la biblioteca abrirá a las doce en lugar de a las nueve.',
                    'options' => ['La biblioteca está cerrada todo el día.', 'Hoy la biblioteca abre más temprano.', 'Hoy la biblioteca abre más tarde por unas obras.', 'Las obras empiezan a las nueve.'],
                    'correct_answer' => 'C',
                    'explanation' => '« Por obras » donne la cause : des travaux. « A las doce en lugar de a las nueve » indique une ouverture plus tardive que d’habitude.',
                ],
            ],
        ],
    ],
    'B1' => [
        'mcq' => [
            'title' => 'Espagnol B1 · Le vélo en libre-service',
            'description' => 'Entraînement général à la lecture d’un texte informatif, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis choisis la réponse qui correspond à ce qui est dit — pas à ce que tu penses toi-même.',
                'passage' => 'Hace tres años, el ayuntamiento de una ciudad mediana puso en marcha un servicio de bicicletas compartidas. Una encuesta reciente entre 600 usuarios muestra resultados variados. Casi el setenta por ciento afirma que ahora usa menos el coche para los trayectos cortos, sobre todo para ir al trabajo. Sin embargo, muchos se quejan de que por la mañana es difícil encontrar una bicicleta libre en los barrios de las afueras. Las personas mayores, por su parte, dicen que no se sienten seguras porque faltan carriles bici en el centro. Por eso, el ayuntamiento no piensa aumentar el número de bicicletas este año, sino construir primero nuevos carriles. Quien tenga sugerencias puede enviarlas a través de la página web municipal hasta finales de mes.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '¿Cuál es el resultado principal de la encuesta?',
                    'options' => [
                        'Los usuarios rechazan el servicio.',
                        'Los usuarios ven ventajas e inconvenientes.',
                        'Todos los usuarios han dejado de usar el coche.',
                        'La encuesta se canceló antes de terminar.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'Le texte annonce des « resultados variados » : moins de voiture pour beaucoup, mais des plaintes sur le manque de vélos et de pistes. Ni rejet ni adhésion totale.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '¿Para qué usan menos el coche muchos usuarios?',
                    'options' => [
                        'Para los viajes largos',
                        'Para salir los fines de semana',
                        'Para los trayectos cortos, como ir al trabajo',
                        'Para llevar a los niños al colegio',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'Le texte précise « para los trayectos cortos, sobre todo para ir al trabajo ». Les autres usages ne sont pas mentionnés.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '¿De qué se quejan muchos usuarios?',
                    'options' => [
                        'De que las bicicletas son caras',
                        'De que las bicicletas están sucias',
                        'De que la página web no funciona',
                        'De que por la mañana faltan bicicletas libres en las afueras',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« Se quejan de que ... es difícil encontrar una bicicleta libre en los barrios de las afueras » : le problème est le manque de vélos disponibles le matin, en périphérie.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '¿Qué va a hacer el ayuntamiento este año?',
                    'options' => [
                        'Construir nuevos carriles bici',
                        'Comprar más bicicletas',
                        'Cerrar el servicio',
                        'Hacer otra encuesta',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'La tournure « no ... , sino ... » écarte l’achat de vélos et pose la priorité : construire d’abord de nouvelles pistes cyclables.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '¿Cómo se pueden enviar sugerencias?',
                    'options' => [
                        'Por carta al alcalde',
                        'A través de la página web municipal',
                        'En una reunión en el ayuntamiento',
                        'Por teléfono',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La dernière phrase le dit : « puede enviarlas a través de la página web municipal ». « Hasta finales de mes » fixe la date limite.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Espagnol B1 · Subjonctif et conditionnel',
            'description' => 'Entraînement général aux modes et aux temps que la phrase impose.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot : le verbe entre parenthèses au mode et au temps qui conviennent.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Espero que mañana ___ buen tiempo. (hacer)',
                    'correct_answer' => 'haga',
                    'explanation' => 'Après « esperar que », qui exprime un souhait, l’espagnol emploie le subjonctif présent : « hacer » donne « haga ».',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'Cuando yo ___ a Madrid, te llamaré. (llegar)',
                    'correct_answer' => 'llegue',
                    'explanation' => '« Cuando » suivi d’une action future demande le subjonctif présent, jamais le futur : « cuando llegue ». Le -g- devient -gu- pour garder le son.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Si tuviera más tiempo, yo ___ a tocar la guitarra. (aprender)',
                    'correct_answer' => 'aprendería',
                    'explanation' => 'Dans l’hypothèse irréelle, la principale se met au conditionnel : « aprendería », avec un accent sur le -í-.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'Mientras yo ___ la cena, sonó el teléfono. (preparar)',
                    'correct_answer' => 'preparaba',
                    'explanation' => 'L’action en cours, interrompue par un événement ponctuel (« sonó »), se met à l’imparfait : « preparaba ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Es importante que todos ___ a la reunión del lunes. (venir)',
                    'correct_answer' => 'vengan',
                    'explanation' => '« Es importante que » exige le subjonctif. Avec « todos » (ellos), « venir » donne « vengan ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Espagnol B1 · Reformuler une consigne',
            'description' => 'Entraînement général à saisir l’intention d’un message professionnel ou administratif.',
            'content' => [
                'instructions' => 'Lis chaque message et choisis la phrase qui en rend le mieux le sens.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'El plazo de inscripción termina el 15 de marzo; no se admitirán solicitudes fuera de plazo.',
                    'options' => [
                        'Después del 15 de marzo ya no es posible inscribirse.',
                        'La inscripción empieza el 15 de marzo.',
                        'Las solicitudes tardías cuestan más.',
                        'El plazo se puede ampliar.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Termina el 15 de marzo » fixe une limite, et « no se admitirán solicitudes fuera de plazo » signifie que les demandes tardives seront refusées.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Para cualquier consulta, diríjase directamente a su tutor y no a la secretaría.',
                    'options' => [
                        'Las consultas solo se responden por escrito.',
                        'La secretaría está cerrada.',
                        'Hay que hacer las preguntas a la persona responsable.',
                        'Ya no hay nadie a quien preguntar.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Dirigirse a » veut dire s’adresser à. Le message désigne la personne compétente, le tuteur, et écarte le secrétariat.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'El taller se celebrará siempre que haya un mínimo de diez inscritos.',
                    'options' => [
                        'El taller está completo.',
                        'El taller solo se hará si se apuntan suficientes personas.',
                        'Ya se han inscrito diez personas.',
                        'El taller se ha cancelado.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Siempre que » suivi du subjonctif pose une condition : l’atelier n’a lieu que si dix personnes s’inscrivent. Rien ne dit qu’elles le sont déjà.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Les recordamos que no está permitido comer ni beber en la sala de lectura.',
                    'options' => [
                        'La sala de lectura tiene una cafetería.',
                        'Se puede comer en la sala si no se hace ruido.',
                        'La sala de lectura está cerrada por la tarde.',
                        'En la sala de lectura no se puede comer ni beber.',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« No está permitido » signifie qu’il est interdit de manger ou de boire en salle de lecture. Aucune exception n’est prévue.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Es probable que el pedido llegue con una semana de retraso. Disculpe las molestias.',
                    'options' => [
                        'Seguramente el pedido llegará más tarde de lo previsto.',
                        'El pedido se ha anulado.',
                        'El pedido ya ha llegado.',
                        'Hay que esperar una semana antes de hacer el pedido.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Llegar con retraso » signifie arriver en retard, et « es probable que » marque une prévision, pas une certitude. En espagnol, « seguramente » veut dire probablement.',
                ],
            ],
        ],
    ],
    'B2' => [
        'mcq' => [
            'title' => 'Espagnol B2 · À quoi servent les devoirs ?',
            'description' => 'Entraînement général à la lecture argumentative, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis distingue ce que l’auteur affirme de ce qu’il rapporte ou nuance.',
                'passage' => 'Los deberes escolares se consideran a menudo una herramienta indispensable para consolidar lo aprendido en clase. Esta idea, sin embargo, merece matizarse. Varios estudios han observado que, en primaria, el tiempo dedicado a las tareas en casa apenas guarda relación con los resultados académicos, mientras que en secundaria el efecto es positivo, aunque modesto. Concluir de ello que habría que suprimirlos sería precipitado: los deberes también enseñan a organizarse y a trabajar de forma autónoma. El problema surge cuando dependen en exceso de la ayuda familiar, porque entonces amplían las diferencias entre los alumnos que cuentan con apoyo en casa y los que no. Por eso, más que discutir sobre su cantidad, convendría revisar su diseño, aunque eso exija más trabajo al profesorado.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '¿Qué idea pone en duda el texto?',
                    'options' => [
                        'Que los profesores ponen pocos deberes',
                        'Que los deberes son siempre indispensables para consolidar lo aprendido',
                        'Que los alumnos de primaria trabajan poco',
                        'Que las familias no ayudan a sus hijos',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La première phrase pose l’idée reçue, la deuxième la nuance : « Esta idea, sin embargo, merece matizarse ». C’est le caractère indispensable des devoirs qui est discuté.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '¿Qué han observado los estudios en primaria?',
                    'options' => [
                        'El tiempo de deberes apenas se relaciona con los resultados.',
                        'Los deberes mejoran mucho las notas.',
                        'Los alumnos no hacen los deberes.',
                        'Los deberes empeoran los resultados.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Apenas guarda relación » signifie qu’il n’y a presque aucun lien. Le texte ne parle ni d’amélioration nette ni de dégradation.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '¿Cómo valora el texto la idea de suprimir los deberes?',
                    'options' => [
                        'La defiende abiertamente.',
                        'La considera precipitada.',
                        'La da por demostrada.',
                        'No la menciona.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Sería precipitado » signale un contre-argument : l’auteur refuse d’aller jusque-là, car les devoirs apprennent aussi l’autonomie.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '¿Cuándo se vuelven problemáticos los deberes, según el texto?',
                    'options' => [
                        'Cuando son demasiado cortos',
                        'Cuando se corrigen en clase',
                        'Cuando dependen demasiado de la ayuda familiar',
                        'Cuando se ponen solo en secundaria',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« El problema surge cuando dependen en exceso de la ayuda familiar » délimite précisément le cas : les inégalités entre élèves aidés et non aidés se creusent.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '¿Qué propone el texto al final?',
                    'options' => [
                        'Revisar el diseño de los deberes, aunque suponga más trabajo para los docentes.',
                        'Aumentar la cantidad de deberes.',
                        'Dejar que cada familia decida.',
                        'Eliminar los deberes en secundaria.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Más que discutir sobre su cantidad, convendría revisar su diseño » est une recommandation, et la concession « aunque eso exija más trabajo al profesorado » en reconnaît le coût.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Espagnol B2 · Connecteurs, passif et subjonctif',
            'description' => 'Entraînement général aux articulations logiques et aux constructions de l’écrit soutenu.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot. Cherche d’abord quel lien logique ou quelle construction la phrase exige.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Siguió trabajando hasta medianoche, ___ estaba agotado.',
                    'correct_answer' => 'aunque',
                    'explanation' => 'La subordonnée exprime une concession : il a continué malgré sa fatigue. « Aunque » suivi de l’indicatif présente l’obstacle comme un fait réel.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'El nuevo puente ___ inaugurado el año pasado por la alcaldesa. (ser)',
                    'correct_answer' => 'fue',
                    'explanation' => 'La voix passive se forme avec « ser » + participe. « El año pasado » situe une action ponctuelle et achevée : pretérito indefinido, « fue ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'No es que yo no ___ ganas, es que no tengo tiempo. (tener)',
                    'correct_answer' => 'tenga',
                    'explanation' => '« No es que » rejette une explication et impose le subjonctif : « tener » donne « tenga ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '___ hubiera sabido que venías, habría preparado algo especial.',
                    'correct_answer' => 'Si',
                    'explanation' => 'L’irréel du passé se construit « si + plus-que-parfait du subjonctif, conditionnel passé ». « Si » ne porte pas d’accent ici : c’est la conjonction, pas « sí » (oui).',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Te lo explico otra vez para que lo ___ bien. (entender)',
                    'correct_answer' => 'entiendas',
                    'explanation' => '« Para que » exprime le but et exige le subjonctif. Avec « tú », « entender » diphtongue : « entiendas ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Espagnol B2 · Ce que le ton laisse entendre',
            'description' => 'Entraînement général à la lecture de l’implicite dans des échanges du quotidien.',
            'content' => [
                'instructions' => 'Lis chaque énoncé et choisis ce qu’il veut réellement dire, au-delà des mots.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '—¿Te gustó la película? —Bueno… la música estaba bien.',
                    'options' => [
                        'Tiene una opinión más bien negativa de la película.',
                        'Le encantó la película.',
                        'Todavía no ha visto la película.',
                        'Quiere comprar la banda sonora.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'Répondre sur un détail (la musique) au lieu de la question posée, après un « bueno » hésitant, laisse entendre que le film, lui, n’a pas plu.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '¡Qué puntual! Solo llegas una hora tarde.',
                    'options' => [
                        'Le felicita por llegar a tiempo.',
                        'Le reprocha con ironía su gran retraso.',
                        'Le pregunta a qué hora va a llegar.',
                        'Le dice que ha llegado antes de lo previsto.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'L’éloge « ¡Qué puntual! » est contredit par « una hora tarde » : c’est de l’ironie, donc un reproche.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Ya que estás de pie, ¿me traes un vaso de agua?',
                    'options' => [
                        'Le ordena que se levante.',
                        'Le reprocha que esté de pie.',
                        'Le pide un favor aprovechando que ya está levantado.',
                        'Le pregunta si queda agua.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Ya que » présente une circonstance déjà acquise : la personne est debout. La question est en réalité une demande polie qui en profite.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Si no es mucha molestia, ¿podría bajar un poco la música?',
                    'options' => [
                        'Le exige que apague la música.',
                        'Le pregunta si la música le molesta.',
                        'Le felicita por su música.',
                        'Le pide educadamente que baje el volumen.',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => 'La formule « si no es mucha molestia » et le conditionnel « podría » adoucissent une demande : baisser un peu le son, pas l’éteindre.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'Menos mal que llevaba el paraguas.',
                    'options' => [
                        'Lamenta no haber llevado el paraguas.',
                        'Se alegra de haber tenido el paraguas consigo.',
                        'Ha perdido el paraguas.',
                        'El paraguas no le sirvió para nada.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Menos mal que » exprime le soulagement : heureusement qu’il avait son parapluie. L’expression suppose qu’il lui a été utile.',
                ],
            ],
        ],
    ],
    'C1' => [
        'mcq' => [
            'title' => 'Espagnol C1 · L’ennui comme signal',
            'description' => 'Entraînement général à la lecture d’un texte de vulgarisation savante, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis repère la thèse, les réserves et ce qui reste ouvert.',
                'passage' => 'El aburrimiento tiene mala fama. Se lo asocia con la pereza o con la falta de curiosidad, como si fuera un fallo de quien lo padece. Algunas investigaciones recientes en psicología proponen, no obstante, otra lectura: el aburrimiento no sería un vacío, sino una señal que advierte de que la actividad en curso ha dejado de tener sentido para nosotros. Lejos de ser inútil, nos empujaría a buscar metas más satisfactorias. Lo decisivo, desde esta perspectiva, no es evitarlo a toda costa, sino interpretar bien lo que indica. Esta tesis no ha convencido a todos. Sus críticos sostienen que del hecho de que una emoción pueda resultar útil no se deduce que esa sea su función, y recuerdan que el aburrimiento crónico se asocia con conductas perjudiciales. Lo que ya nadie discute es que merece estudiarse como un fenómeno con entidad propia.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '¿Qué tesis defienden las investigaciones recientes?',
                    'options' => [
                        'El aburrimiento es un defecto de carácter.',
                        'El aburrimiento es una señal sobre el sentido de lo que hacemos.',
                        'El aburrimiento desaparece con la edad.',
                        'El aburrimiento solo afecta a las personas perezosas.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« No sería un vacío, sino una señal » oppose explicitement les deux lectures. « No obstante » signale le renversement par rapport à la mauvaise réputation initiale.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '¿Para qué serviría el aburrimiento, según esta perspectiva?',
                    'options' => [
                        'Para descansar de una actividad intensa',
                        'Para recordar experiencias pasadas',
                        'Para empujarnos a buscar metas más satisfactorias',
                        'Para concentrarnos mejor en la tarea actual',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'La fonction est donnée mot pour mot : « nos empujaría a buscar metas más satisfactorias ». Le conditionnel « empujaría » rapporte la thèse sans la reprendre à son compte.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '¿Qué es lo decisivo, según este enfoque?',
                    'options' => [
                        'Evitar el aburrimiento a toda costa',
                        'Reducir el tiempo libre',
                        'Medir cuánto dura el aburrimiento',
                        'Interpretar bien lo que el aburrimiento indica',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => 'La structure « no es ..., sino ... » écarte l’évitement au profit de l’interprétation. C’est le critère que le texte retient.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '¿Qué objeción plantean los críticos?',
                    'options' => [
                        'Que la utilidad de una emoción no demuestra que esa sea su función.',
                        'Que los estudios usan muestras demasiado pequeñas.',
                        'Que el aburrimiento no se puede medir.',
                        'Que la psicología ignora los trabajos filosóficos.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'L’objection est d’ordre logique : passer de l’utile au fonctionnel est un glissement. Aucune critique de méthode ou d’échantillon n’est formulée.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '¿Qué se considera indiscutible al final?',
                    'options' => [
                        'Que el aburrimiento es siempre perjudicial',
                        'Que los críticos tienen razón',
                        'Que el aburrimiento merece estudiarse como un fenómeno propio',
                        'Que el debate está cerrado',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => '« Lo que ya nadie discute » ne concède qu’un point minimal : le sujet mérite d’être étudié pour lui-même. Le débat sur sa fonction, lui, reste ouvert.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Espagnol C1 · Registre écrit et nuance',
            'description' => 'Entraînement général aux tournures de l’espagnol écrit soigné.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot, en respectant le registre écrit et la construction attendue.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Por mucho que ___ los datos, no encontrarás una conclusión distinta. (revisar, tú)',
                    'correct_answer' => 'revises',
                    'explanation' => '« Por mucho que » introduit une concession portant sur une hypothèse : il demande le subjonctif. La principale au futur impose le présent : « revises ».',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'No existe ningún estudio que ___ esa hipótesis de forma concluyente. (confirmar)',
                    'correct_answer' => 'confirme',
                    'explanation' => 'Une relative dont l’antécédent est nié (« ningún estudio ») se met au subjonctif : « confirme ». L’indicatif supposerait que ce travail existe.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'El comité exige que se ___ las fuentes de todos los datos. (citar)',
                    'correct_answer' => 'citen',
                    'explanation' => '« Exigir que » impose le subjonctif. Dans la passive réfléchie, le verbe s’accorde avec le sujet pluriel « las fuentes » : « se citen ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '___ la falta de datos fiables, el estudio no permite extraer conclusiones firmes. (dar)',
                    'correct_answer' => 'Dada',
                    'explanation' => 'Le participe « dado » employé en tête de phrase au sens de « étant donné » s’accorde avec le nom qui suit, en registre soigné : « dada la falta ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => 'Este enfoque, ___ ventajas son evidentes, plantea también dudas éticas.',
                    'correct_answer' => 'cuyas',
                    'explanation' => 'Le relatif possessif « cuyo » s’accorde avec la chose possédée, non avec le possesseur : « ventajas » est féminin pluriel, d’où « cuyas ».',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Espagnol C1 · Distinguer des formulations proches',
            'description' => 'Entraînement général à la discrimination fine entre énoncés voisins.',
            'content' => [
                'instructions' => 'Choisis la reformulation qui conserve exactement la portée de l’énoncé, ni plus ni moins.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'No cabe descartar que exista una relación entre ambos factores.',
                    'options' => [
                        'La relación está demostrada.',
                        'La relación es posible, pero no está demostrada.',
                        'La relación ha sido refutada.',
                        'La relación es muy probable.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La double négation « no cabe descartar » ouvre une simple possibilité. Elle n’avance ni preuve ni probabilité.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'La medida no ha demostrado ser eficaz.',
                    'options' => [
                        'La medida resultó claramente perjudicial.',
                        'La medida nunca llegó a aplicarse.',
                        'No se ha probado que la medida funcione.',
                        'La medida solo funciona a largo plazo.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'L’absence de preuve d’efficacité n’équivaut pas à une preuve de nocivité. La formulation reste au niveau du constat.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'Esta interpretación es, como mínimo, defendible.',
                    'options' => [
                        'Es la única interpretación posible.',
                        'Es una interpretación claramente errónea.',
                        'Es una interpretación que todos comparten.',
                        'Es una interpretación argumentable, aunque no se impone.',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« Como mínimo, defendible » accorde le minimum : défendable, sans prétendre à l’exclusivité ni au consensus.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Los autores se abstienen de pronunciarse sobre las causas.',
                    'options' => [
                        'Los autores prefieren no opinar sobre las causas.',
                        'Los autores desconocen por completo las causas.',
                        'Los autores niegan que haya causas.',
                        'Los autores atribuyen las causas a otros.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Abstenerse de » dit un choix, non une ignorance. La nuance sépare la retenue volontaire de l’incapacité.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'El cambio fue menos acusado de lo que se temía.',
                    'options' => [
                        'El cambio no llegó a producirse.',
                        'El cambio fue más leve de lo que se temía.',
                        'El cambio fue mayor de lo previsto.',
                        'El cambio fue exactamente el previsto.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Menos acusado » signifie moins marqué : le changement a bien eu lieu, mais avec une ampleur inférieure aux craintes.',
                ],
            ],
        ],
    ],
    'C2' => [
        'mcq' => [
            'title' => 'Espagnol C2 · Ce que la transparence ne montre pas',
            'description' => 'Entraînement général à la lecture critique d’une argumentation dense, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis distingue l’argument de l’illustration, et la portée réelle de chaque affirmation.',
                'passage' => 'Pocas palabras gozan hoy de tanto prestigio como «transparencia». Quien la invoca parece situarse por encima de toda sospecha, como si bastara con mostrarlo todo para que la verdad se impusiera por sí sola. Ahí reside precisamente el equívoco. Un dato expuesto no se interpreta solo: llega acompañado de un orden, de una selección y de un formato que alguien decidió, y esas decisiones rara vez se exhiben junto con el dato. Publicar miles de documentos sin criterio puede, de hecho, oscurecer más de lo que aclara. Nada de ello justifica, sin embargo, la opacidad. Quien deduce de los límites de la transparencia que lo mejor es no rendir cuentas confunde la crítica de una promesa con su abandono. La conclusión razonable resulta más exigente: la transparencia sigue siendo imprescindible, pero obliga a hacer visibles también los criterios con los que se muestra, una tarea que no admite atajos ni puede encomendarse a otros.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '¿En qué consiste, según el texto, el equívoco?',
                    'options' => [
                        'En pensar que los datos públicos son siempre falsos.',
                        'En creer que basta con mostrarlo todo para que la verdad se imponga.',
                        'En exigir demasiados documentos a las instituciones.',
                        'En confundir la transparencia con el secreto profesional.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Ahí reside precisamente el equívoco » renvoie à la phrase précédente : l’illusion que tout montrer suffit. Ni fausseté des données ni excès de documents ne sont en cause.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '¿Qué función cumple la mención de «un orden, una selección y un formato»?',
                    'options' => [
                        'Demuestra la precisión de los datos publicados.',
                        'Enumera errores técnicos que conviene evitar.',
                        'Señala decisiones invisibles que condicionan la lectura del dato.',
                        'Describe las partes de un informe oficial.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'L’énumération illustre la thèse : ce sont autant de choix faits en amont, qui « rara vez se exhiben junto con el dato ».',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '¿Qué razonamiento rechaza expresamente el texto?',
                    'options' => [
                        'Que todo dato llegue acompañado de decisiones',
                        'Que publicar sin criterio pueda oscurecer',
                        'Que la transparencia sea una palabra prestigiosa',
                        'Que de los límites de la transparencia se deduzca que es mejor no rendir cuentas',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => 'Le texte nomme la confusion : critiquer une promesse n’est pas y renoncer. Il admet les limites de la transparence, mais refuse l’opacité qu’on voudrait en tirer.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '¿Qué significa «una tarea que no admite atajos ni puede encomendarse a otros»?',
                    'options' => [
                        'Es un trabajo que no se puede abreviar ni delegar.',
                        'Es un trabajo reservado a los especialistas.',
                        'Es un trabajo que no compensa el esfuerzo.',
                        'Es un trabajo que la tecnología hará innecesario.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => '« Atajos » (raccourcis) et « encomendarse a otros » (confier à d’autres) sont tous deux niés : ni abréviation ni délégation possible.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '¿Qué postura adopta el texto en conjunto?',
                    'options' => [
                        'Rechaza la transparencia como valor.',
                        'Considera la transparencia imprescindible, pero exigente.',
                        'Defiende cierta opacidad en las instituciones.',
                        'Propone confiar la transparencia a expertos.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => '« Sigue siendo imprescindible, pero obliga a ... » tient les deux bouts : maintien du principe, exigence de rendre visibles les critères. Ni rejet ni délégation.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Espagnol C2 · Charnières de l’argumentation',
            'description' => 'Entraînement général aux articulations qui portent la nuance d’un raisonnement écrit.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot. La bonne réponse dépend de la construction exacte qui relie les deux propositions.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => 'Las pruebas son escasas, sin ___ la tesis se derrumbe por completo.',
                    'correct_answer' => 'que',
                    'explanation' => 'La locution « sin que » + subjonctif nie une conséquence attendue : des preuves minces, sans que la thèse s’effondre pour autant.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => 'No son tanto los resultados ___ el método lo que hace valioso el estudio.',
                    'correct_answer' => 'como',
                    'explanation' => 'Le corrélatif « no tanto ... como ... » déplace l’accent : moins les résultats que la méthode. « Que » serait fautif après « tanto ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => 'Queda por ver ___ la norma es aplicable o no a los casos anteriores.',
                    'correct_answer' => 'si',
                    'explanation' => 'Une interrogation indirecte totale, que confirme « o no », s’introduit par « si », sans accent. « Que » affirmerait au lieu de laisser la question ouverte.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => 'La crítica sería legítima ___ y cuando se refiriera al texto publicado.',
                    'correct_answer' => 'siempre',
                    'explanation' => 'La locution « siempre y cuando » pose une condition restrictive et appelle le subjonctif : la critique ne vaudrait qu’à cette réserve près.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '___ que sea la interpretación que se adopte, el documento plantea más preguntas de las que resuelve.',
                    'correct_answer' => 'Cualquiera',
                    'explanation' => 'Devant « que » + subjonctif, la forme pleine « cualquiera » s’impose : « cualquier » ne s’emploie que devant un nom.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Espagnol C2 · Ce que la formule concède',
            'description' => 'Entraînement général à la lecture des atténuations et des sous-entendus de l’écrit savant.',
            'content' => [
                'instructions' => 'Choisis la reformulation qui restitue exactement ce que l’énoncé concède — et ce qu’il refuse.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => 'Difícilmente podrá reprochársele al estudio falta de rigor.',
                    'options' => [
                        'Se critica el estudio por su falta de rigor.',
                        'El rigor del estudio está fuera de duda; otros aspectos, quizá no.',
                        'El estudio es convincente en todos los sentidos.',
                        'El estudio nunca ha sido evaluado.',
                    ],
                    'correct_answer' => 'B',
                    'explanation' => 'La tournure concède un point précis — la rigueur — et, en le soulignant, laisse entendre que la critique porte ailleurs.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => 'Si el esfuerzo mereció la pena, que lo juzgue cada cual.',
                    'options' => [
                        'El autor considera que el esfuerzo estaba justificado.',
                        'Nunca se calculó el esfuerzo realizado.',
                        'El autor se abstiene de juzgar, no sin cierto escepticismo.',
                        'Todos los participantes estaban de acuerdo.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'Renvoyer chacun à son propre jugement est une abstention de façade : le ton laisse transparaître le doute sans l’assumer franchement.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => 'El razonamiento es coherente, siempre que se acepten sus premisas.',
                    'options' => [
                        'La validez del razonamiento depende por entero de sus premisas.',
                        'El razonamiento es válido con independencia de sus premisas.',
                        'El razonamiento contiene un error formal.',
                        'Las premisas nunca se enuncian.',
                    ],
                    'correct_answer' => 'A',
                    'explanation' => 'La cohérence n’est accordée que sous condition. « Siempre que » déplace la discussion vers les prémisses, où se joue le désaccord.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => 'Nadie querrá negar, a estas alturas, que existe una relación.',
                    'options' => [
                        'La relación ha sido refutada.',
                        'La relación es pura especulación.',
                        'La investigación guarda silencio sobre la relación.',
                        'La relación se da por difícilmente discutible.',
                    ],
                    'correct_answer' => 'D',
                    'explanation' => '« Nadie querrá negar » affirme par la négative : contester serait malvenu, donc le lien est tenu pour acquis.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => 'La obra tiene méritos indudables, en un terreno que ella misma ha delimitado.',
                    'options' => [
                        'La obra recibe un elogio sin reservas.',
                        'La obra trata un campo ajeno a su autor.',
                        'El elogio es real, pero se cuestiona el alcance del objeto elegido.',
                        'La obra ha sido retirada.',
                    ],
                    'correct_answer' => 'C',
                    'explanation' => 'La seconde partie introduit la réserve : le mérite est réel, mais sur un terrain que l’œuvre s’est elle-même choisi — sa portée est donc mise en doute.',
                ],
            ],
        ],
    ],
];
