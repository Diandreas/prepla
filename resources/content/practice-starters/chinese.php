<?php

// Chinois mandarin (putonghua), caracteres simplifies. Les niveaux A1 a C2
// recouvrent les paliers HSK 1 a 6.
return [
    'A1' => [
        'mcq' => [
            'title' => 'Chinois A1 · La journée de Xiaoming',
            'description' => 'Entraînement général à la lecture de phrases du quotidien, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis choisis la réponse qui correspond à chaque information.',
                'passage' => '我叫王小明，我是学生。我家在北京。我每天七点起床，八点去学校。我坐公共汽车去学校。中午我在学校吃米饭。下午四点我回家。晚上我和妈妈一起看电视。',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '王小明的家在哪儿？',
                    'options' => ['在上海', '在北京', '在南京', '在香港'],
                    'correct_answer' => 'B',
                    'explanation' => 'Xiaoming écrit « 我家在北京 » (wǒ jiā zài Běijīng) : ma maison est à Pékin. « 在 » (zài) indique le lieu.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '他几点去学校？',
                    'options' => ['七点', '四点', '九点', '八点'],
                    'correct_answer' => 'D',
                    'explanation' => '« 八点去学校 » (bā diǎn qù xuéxiào) : il va à l’école à huit heures. À sept heures (« 七点 »), il se lève seulement.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '他怎么去学校？',
                    'options' => ['坐公共汽车', '坐出租车', '开车', '走路'],
                    'correct_answer' => 'A',
                    'explanation' => 'Le texte dit « 我坐公共汽车去学校 » : il prend le bus (« 公共汽车 », gōnggòng qìchē). « 坐 » (zuò) s’emploie pour un moyen de transport.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '中午他吃什么？',
                    'options' => ['面条', '饺子', '米饭', '面包'],
                    'correct_answer' => 'C',
                    'explanation' => '« 中午我在学校吃米饭 » : à midi, il mange du riz (« 米饭 », mǐfàn) à l’école.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '晚上他做什么？',
                    'options' => ['他去学校。', '他和妈妈一起看电视。', '他起床。', '他坐公共汽车。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 晚上我和妈妈一起看电视 » : le soir (« 晚上 », wǎnshang), il regarde la télévision avec sa mère. « 一起 » (yìqǐ) signifie ensemble.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Chinois A1 · Les classificateurs',
            'description' => 'Entraînement général aux mots de mesure dans de courtes phrases écrites, sans génération IA.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul caractère : le classificateur (mot de mesure) qui se place entre le nombre et le nom.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => '我有三___书。', 'correct_answer' => '本',
                    'explanation' => 'Les livres et les cahiers se comptent avec « 本 » (běn) : « 三本书 », trois livres. En chinois, on ne met jamais le nombre directement devant le nom.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => '我想喝一___茶。(une tasse)', 'correct_answer' => '杯',
                    'explanation' => '« 杯 » (bēi) signifie tasse ou verre et sert de mot de mesure pour les boissons : « 一杯茶 », une tasse de thé.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => '桌子上有两___纸。', 'correct_answer' => '张',
                    'explanation' => 'Les objets plats comme le papier, les tables ou les billets se comptent avec « 张 » (zhāng) : « 两张纸 », deux feuilles de papier. Devant un classificateur, deux se dit « 两 » et non « 二 ».',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '他有一___自行车。', 'correct_answer' => '辆',
                    'explanation' => 'Les véhicules (vélo, voiture, bus) se comptent avec « 辆 » (liàng) : « 一辆自行车 », un vélo.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '我家有一___小猫。', 'correct_answer' => '只',
                    'explanation' => 'La plupart des petits animaux se comptent avec « 只 » (zhī) : « 一只小猫 », un petit chat.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Chinois A1 · Trouver le bon lieu',
            'description' => 'Entraînement général pour associer une situation simple au lieu correspondant.',
            'content' => [
                'instructions' => 'Lis chaque situation et choisis le lieu qui convient. Une seule réponse est attendue par question.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '我在这儿买水果和面包。',
                    'options' => ['学校', '商店', '火车站', '医院'],
                    'correct_answer' => 'B',
                    'explanation' => '« 买 » (mǎi) signifie acheter. On achète des fruits et du pain dans un magasin : « 商店 » (shāngdiàn).',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '我在这儿坐火车。',
                    'options' => ['饭馆', '医院', '商店', '火车站'],
                    'correct_answer' => 'D',
                    'explanation' => '« 坐火车 » signifie prendre le train. Le lieu correspondant est la gare : « 火车站 » (huǒchēzhàn).',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => '我生病了，在这儿看医生。',
                    'options' => ['医院', '学校', '电影院', '饭馆'],
                    'correct_answer' => 'A',
                    'explanation' => '« 生病了 » veut dire être tombé malade, « 看医生 » consulter un médecin. Cela se passe à l’hôpital : « 医院 » (yīyuàn).',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => '我在这儿吃饭，服务员很热情。',
                    'options' => ['商店', '火车站', '饭馆', '医院'],
                    'correct_answer' => 'C',
                    'explanation' => 'On mange (« 吃饭 ») et un serveur (« 服务员 ») nous accueille : c’est un restaurant, « 饭馆 » (fànguǎn).',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => '我在这儿看电影。',
                    'options' => ['学校', '电影院', '医院', '商店'],
                    'correct_answer' => 'B',
                    'explanation' => '« 看电影 » signifie regarder un film. On le fait au cinéma : « 电影院 » (diànyǐngyuàn).',
                ],
            ],
        ],
    ],
    'A2' => [
        'mcq' => [
            'title' => 'Chinois A2 · Une sortie reportée',
            'description' => 'Entraînement général à la lecture d’un message d’organisation, sans lien avec un sujet officiel.',
            'content' => [
                'instructions' => 'Lis le message, puis repère le nouveau programme et les consignes.',
                'passage' => '小林，你好！我们的爬山活动不是星期六，是星期天，因为星期六会下大雨。我们早上九点在学校门口见面。请你带一件外套和一瓶水。我们先坐公共汽车到山下，然后一起爬山。下午四点左右回到学校。你能来吗？请星期五以前告诉我。王丽',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '爬山活动在哪天？',
                    'options' => ['星期五', '星期六', '星期天', '星期一'],
                    'correct_answer' => 'C',
                    'explanation' => 'La structure « 不是……，是…… » corrige une information : pas samedi, mais dimanche (« 星期天 », xīngqītiān).',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '为什么改了时间？',
                    'options' => ['星期六会下大雨。', '星期天没有公共汽车。', '小林星期天要上班。', '学校星期六不开门。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 因为 » (yīnwèi) introduit la raison : « 星期六会下大雨 », il va beaucoup pleuvoir samedi.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '他们在哪儿见面？',
                    'options' => ['王丽家', '山下', '饭馆', '学校门口'],
                    'correct_answer' => 'D',
                    'explanation' => '« 我们早上九点在学校门口见面 » donne le lieu du rendez-vous : devant l’entrée de l’école (« 学校门口 »).',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '他们怎么去山下？',
                    'options' => ['坐火车', '坐公共汽车', '开车', '骑自行车'],
                    'correct_answer' => 'B',
                    'explanation' => 'Le message précise « 先坐公共汽车到山下 » : ils vont d’abord en bus jusqu’au pied de la montagne, puis montent à pied.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '小林星期五以前要做什么？',
                    'options' => ['买车票', '给王丽买外套', '告诉王丽他能不能来', '在学校门口等'],
                    'correct_answer' => 'C',
                    'explanation' => '« 请星期五以前告诉我 » demande à Xiaolin de prévenir Wang Li avant vendredi (« 以前 », yǐqián) s’il peut venir.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Chinois A2 · Les petites particules',
            'description' => 'Entraînement général aux particules d’aspect et de structure (了, 过, 着, 得, 地).',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul caractère : la particule qui convient (了, 过, 着, 得 ou 地). Le contexte indique laquelle.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => '我从来没吃___北京烤鸭。', 'correct_answer' => '过',
                    'explanation' => '« 过 » (guo) marque une expérience vécue (ou jamais vécue). Avec « 从来没 » (jamais), seul « 过 » est possible : « 从来没吃过 », je n’en ai jamais mangé.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => '他笑___说：“欢迎你！”', 'correct_answer' => '着',
                    'explanation' => '« Verbe + 着 + verbe » indique la manière dont se fait la seconde action : « 笑着说 », dire en souriant.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => '我下___课就去找你。', 'correct_answer' => '了',
                    'explanation' => 'Dans « verbe + 了 + complément, 就 + verbe », « 了 » marque l’action accomplie avant la suivante : dès que j’aurai fini le cours, je viens te voir.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '她说汉语说___很好。', 'correct_answer' => '得',
                    'explanation' => 'Pour juger la manière dont on fait une action, on place « 得 » (de) après le verbe : « 说得很好 », elle le parle très bien.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '他慢慢___走进了教室。', 'correct_answer' => '地',
                    'explanation' => 'Un mot qui décrit la manière AVANT le verbe se relie avec « 地 » (de) : « 慢慢地走 », marcher lentement. « 得 » se place après le verbe, « 的 » devant un nom.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Chinois A2 · Les petites annonces utiles',
            'description' => 'Entraînement général à la compréhension d’annonces courtes de la vie quotidienne.',
            'content' => [
                'instructions' => 'Lis chaque annonce et choisis la phrase qui en reformule le sens.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '本店周一休息。',
                    'options' => ['星期一这家店不开门。', '这家店星期一很忙。', '这家店每天都开门。', '这家店周一打折。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 周一 » est une autre façon de dire lundi (« 星期一 »), et « 休息 » (se reposer) signifie ici que le magasin est fermé.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '请勿吸烟。',
                    'options' => ['这里可以抽烟。', '这里不能抽烟。', '这里卖烟。', '请在这里等。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 请勿 » (qǐng wù) est la formule écrite de « 请不要 » : ne pas. « 吸烟 » et « 抽烟 » veulent dire fumer. Il est donc interdit de fumer.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => '电梯坏了，请走楼梯。',
                    'options' => ['电梯很新。', '今天没有楼梯。', '不能坐电梯，要走楼梯。', '请坐电梯上楼。'],
                    'correct_answer' => 'C',
                    'explanation' => '« 电梯坏了 » : l’ascenseur est en panne. « 走楼梯 » signifie prendre l’escalier.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => '图书馆的书最多可以借两个星期。',
                    'options' => ['图书馆两个星期不开门。', '一次只能借两本书。', '借书要等两个星期。', '借的书两个星期内要还。'],
                    'correct_answer' => 'D',
                    'explanation' => '« 最多 » (au maximum) porte sur la durée : on garde un livre deux semaines au plus, il faut donc le rendre avant. Le nombre de livres n’est pas limité dans l’annonce.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => '明天上午停水，请提前准备。',
                    'options' => ['明天上午要下雨。', '明天上午没有水，要早点准备。', '明天水很贵。', '明天上午不上课。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 停水 » signifie que l’eau est coupée, et « 提前 » (tíqián) veut dire à l’avance : il faut prévoir de l’eau avant demain matin.',
                ],
            ],
        ],
    ],
    'B1' => [
        'mcq' => [
            'title' => 'Chinois B1 · Les vélos partagés en ville',
            'description' => 'Entraînement général à la lecture d’un court article de société, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis choisis la réponse qui correspond à ce qui est dit — pas à ce que tu penses toi-même.',
                'passage' => '近几年，很多城市出现了共享单车。用手机扫一下，就可以骑车出发，到了目的地再把车停好。一项对五百名市民的调查显示，大约百分之七十的人认为，共享单车让短距离出行更方便了，尤其是从地铁站到公司的这段路。不过，也有不少人提出了问题：有的车被随便停在人行道上，影响了行人；有的车坏了，却很长时间没有人修。为了解决这些问题，市政府决定在地铁站附近划出专门的停车区，并要求公司每天检查车辆。如果用户把车停在停车区以外，就要多付一块钱。',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '根据调查，大多数人怎么看共享单车？',
                    'options' => ['觉得太贵了', '觉得短距离出行更方便了', '觉得不安全', '觉得没有什么用'],
                    'correct_answer' => 'B',
                    'explanation' => 'Environ soixante-dix pour cent des personnes interrogées (« 百分之七十 ») estiment que les vélos partagés rendent les petits trajets plus pratiques (« 更方便了 »).',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '文中说共享单车特别适合哪段路？',
                    'options' => ['从家到机场', '城市和城市之间', '从地铁站到公司', '去外地旅游'],
                    'correct_answer' => 'C',
                    'explanation' => '« 尤其是 » (surtout) introduit le cas précis : « 从地铁站到公司的这段路 », le trajet de la station de métro au bureau.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '文中提到了什么问题？',
                    'options' => ['手机扫码太慢', '车太重了', '骑车的人太少', '有的车被随便停在人行道上'],
                    'correct_answer' => 'D',
                    'explanation' => 'Après « 不过 » (cependant), le texte cite deux problèmes : des vélos garés n’importe où sur le trottoir et des vélos en panne non réparés. Les autres propositions n’y figurent pas.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '市政府做了什么决定？',
                    'options' => ['在地铁站附近划出停车区', '禁止使用共享单车', '让市民自己修车', '免费提供单车'],
                    'correct_answer' => 'A',
                    'explanation' => 'La municipalité décide de « 在地铁站附近划出专门的停车区 » : délimiter des zones de stationnement près des stations de métro, et d’exiger un contrôle quotidien des vélos.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '如果把车停在停车区以外，会怎么样？',
                    'options' => ['车会被拿走', '要多付一块钱', '以后不能再用', '要给公司打电话'],
                    'correct_answer' => 'B',
                    'explanation' => 'La dernière phrase, construite avec « 如果……就…… » (si… alors…), dit qu’il faut payer un yuan de plus (« 多付一块钱 »).',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Chinois B1 · Structures et mots de liaison',
            'description' => 'Entraînement général aux structures en deux parties qui relient les propositions.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot. Repère d’abord la structure dont il fait partie (只要……就……, 越……越……). Une indication en français est donnée quand le sens doit être précisé.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => '只要你每天练习，你的汉语___会进步。',
                    'correct_answer' => '就',
                    'explanation' => '« 只要……就…… » exprime une condition suffisante : il suffit que tu t’entraînes chaque jour pour progresser. « 就 » se place après le sujet de la seconde proposition.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => '只有多听多说，___能学好口语。',
                    'correct_answer' => '才',
                    'explanation' => '« 只有……才…… » exprime une condition nécessaire : ce n’est qu’en écoutant et en parlant beaucoup qu’on maîtrise l’oral. Avec « 只有 », on emploie « 才 », jamais « 就 ».',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => '雨越下___大，我们只好回家了。',
                    'correct_answer' => '越',
                    'explanation' => 'La structure « 越……越…… » dit que deux choses augmentent ensemble : plus il pleuvait, plus la pluie était forte.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '你是什么时候来北京___？',
                    'correct_answer' => '的',
                    'explanation' => 'La structure « 是……的 » met en relief une circonstance (moment, lieu, manière) d’une action passée : ici le moment de l’arrivée. Elle se ferme par « 的 ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '___你已经决定了，我就不再说什么了。(puisque)',
                    'correct_answer' => '既然',
                    'explanation' => '« 既然 » (jìrán, puisque) pose un fait déjà admis, dont la principale tire la conséquence avec « 就 ». « 如果 » (si) ferait d’une décision prise une simple hypothèse.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Chinois B1 · Reformuler une consigne',
            'description' => 'Entraînement général à saisir l’intention d’un message professionnel ou administratif.',
            'content' => [
                'instructions' => 'Lis chaque message et choisis la phrase qui en rend le mieux le sens.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '报名只到三月十五日，以后的申请一律不再接受。',
                    'options' => ['三月十五日以后不能报名了。', '报名从三月十五日开始。', '晚报名要多交钱。', '报名时间还可以改。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 只到 » fixe une date limite, et « 一律不再接受 » signifie que toute demande plus tardive est refusée, sans exception.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '如有问题，请直接联系负责老师，不要打总机。',
                    'options' => ['问题只能写信回答。', '总机现在关门了。', '有问题应该找负责的老师。', '现在没有人负责。'],
                    'correct_answer' => 'C',
                    'explanation' => '« 直接联系负责老师 » : s’adresser directement à l’enseignant responsable. Le message écarte le standard (« 总机 »), sans dire qu’il est fermé.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => '报名人数达到八人，课程才会开。',
                    'options' => ['课程已经满了。', '报名的人够多，才会开课。', '已经有八个人报名了。', '课程已经取消了。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 才 » pose une condition : le cours n’ouvre que si l’on atteint huit inscrits. Rien n’indique que ce seuil est déjà atteint.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => '会议室使用完毕后，请恢复原样。',
                    'options' => ['会议室需要重新装修。', '会议室不能使用。', '使用会议室要付钱。', '用完会议室要整理好，跟用之前一样。'],
                    'correct_answer' => 'D',
                    'explanation' => '« 恢复原样 » signifie remettre dans l’état d’origine : il faut rendre la salle telle qu’on l’a trouvée, donc rangée.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => '由于天气原因，您的包裹预计推迟一周送达。',
                    'options' => ['包裹可能会晚一个星期到。', '包裹已经取消了。', '包裹已经到了。', '您要等一周才能下单。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 推迟 » signifie retarder, et « 预计 » marque une prévision, pas une certitude : le colis arrivera probablement avec une semaine de retard.',
                ],
            ],
        ],
    ],
    'B2' => [
        'mcq' => [
            'title' => 'Chinois B2 · Ce que mesure vraiment une note',
            'description' => 'Entraînement général à la lecture d’un texte argumentatif, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis distingue ce que l’auteur affirme de ce qu’il rapporte ou nuance.',
                'passage' => '人们常常把分数看作衡量学习成绩的客观标准。然而，这种看法经不起仔细推敲。有研究者把内容完全相同的作文交给不同的老师批改，只改变了作者的名字，结果分数出现了明显的差别。不过，如果因此得出“分数毫无价值”的结论，又未免太草率了。分数的问题不在于它是否准确，而在于人们往往期待它说明它本来说明不了的东西。一个分数可以反映学生在某一天、某一项任务上的表现，却很难说明他的潜力或者努力程度。因此，作者认为，与其完全取消分数，不如让老师在分数之外再写几句具体的评语，让学生知道自己哪里做得好，哪里还需要改进。',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '研究者是怎么做实验的？',
                    'options' => ['让学生给老师打分', '把相同的作文换上不同的名字交给老师', '让老师自己写作文', '比较不同学校的分数'],
                    'correct_answer' => 'B',
                    'explanation' => 'Le texte décrit le protocole : des copies identiques (« 内容完全相同的作文 »), seul le nom de l’auteur change (« 只改变了作者的名字 »).',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '作者怎么看“分数毫无价值”这个结论？',
                    'options' => ['完全同意', '认为有道理，但需要更多研究', '认为太草率了', '没有表明态度'],
                    'correct_answer' => 'C',
                    'explanation' => '« 未免太草率了 » signifie que ce serait vraiment trop hâtif. Après avoir montré la faiblesse des notes, l’auteur refuse d’en conclure qu’elles ne valent rien.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '作者认为分数真正的问题是什么？',
                    'options' => ['分数总是不准确', '老师打分太严格', '学生不重视分数', '人们期待分数说明它本来说明不了的东西'],
                    'correct_answer' => 'D',
                    'explanation' => 'La structure « 不在于……，而在于…… » déplace le problème : ce n’est pas l’exactitude, c’est ce qu’on attend de la note.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '根据文章，一个分数能反映什么？',
                    'options' => ['学生某一天在某项任务上的表现', '学生的潜力', '学生有多努力', '学生将来适合什么工作'],
                    'correct_answer' => 'A',
                    'explanation' => 'Le texte accorde à la note une portée limitée : la performance d’un jour, sur une tâche. « 却很难说明 » exclut le potentiel et l’effort.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '作者提出了什么建议？',
                    'options' => ['完全取消分数', '在分数之外加上具体的评语', '只给学生写评语', '让学生自己打分'],
                    'correct_answer' => 'B',
                    'explanation' => '« 与其……不如…… » (plutôt que… mieux vaut…) écarte la suppression des notes et propose d’y ajouter des commentaires précis. Les notes sont donc conservées.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Chinois B2 · Connecteurs et voix passive',
            'description' => 'Entraînement général aux connecteurs logiques et à la construction passive.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot. Cherche d’abord quel lien logique ou quelle construction la phrase exige.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => '___在家看电视，不如出去走走。',
                    'correct_answer' => '与其',
                    'explanation' => '« 与其……不如…… » compare deux options et retient la seconde : plutôt que de regarder la télévision, mieux vaut sortir se promener.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => '真倒霉，我的钱包在地铁上___偷了。',
                    'correct_answer' => '被',
                    'explanation' => 'Le passif se construit avec « 被 », qui peut s’employer sans agent : « 钱包被偷了 », le portefeuille a été volé. « 叫 » et « 让 » exigeraient un agent après eux.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => '他之所以迟到，___因为路上出了交通事故。',
                    'correct_answer' => '是',
                    'explanation' => '« 之所以……，是因为…… » présente d’abord le fait, puis sa cause : s’il est en retard, c’est parce qu’il y a eu un accident.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '我宁可走路去，___不坐他开的车。',
                    'correct_answer' => '也',
                    'explanation' => '« 宁可……也不…… » exprime une préférence résolue : je préfère encore marcher plutôt que de monter dans sa voiture. La structure est figée avec « 也 ».',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '这道题连老师都觉得难，更___是刚开始学的学生呢？',
                    'correct_answer' => '何况',
                    'explanation' => '« 更何况 » (à plus forte raison) renchérit après « 连……都…… » : si même l’enseignant la trouve difficile, a fortiori un débutant.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Chinois B2 · Ce que le ton laisse entendre',
            'description' => 'Entraînement général à percevoir l’intention réelle derrière une formulation.',
            'content' => [
                'instructions' => 'Lis chaque énoncé et choisis ce qu’il veut réellement dire, au-delà des mots.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '你的报告写得挺有意思的，就是长了点儿。',
                    'options' => ['报告完全没有问题。', '报告内容不错，但太长了。', '报告很无聊。', '报告太短了。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 就是 » introduit ici la réserve après le compliment : le rapport est intéressant, mais un peu trop long. C’est une critique adoucie.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '这件事我再考虑考虑吧。',
                    'options' => ['我马上同意。', '我已经完全拒绝了。', '我暂时不想马上做决定。', '我完全不明白这件事。'],
                    'correct_answer' => 'C',
                    'explanation' => 'Le verbe redoublé « 考虑考虑 » et la particule « 吧 » diffèrent poliment la réponse : la personne ne s’engage pas maintenant, sans refuser ouvertement.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => '你要是有空的话，能不能帮我看一下这份材料？',
                    'options' => ['很客气地请对方帮忙。', '命令对方马上看材料。', '抱怨对方没有时间。', '告诉对方材料已经看完了。'],
                    'correct_answer' => 'A',
                    'explanation' => 'La condition « 要是有空的话 » et la question « 能不能 » adoucissent la demande, tout comme « 一下 » qui la présente comme légère.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => '都几点了，你怎么才来？',
                    'options' => ['说话人在问现在几点。', '说话人很高兴对方来了。', '说话人想知道对方是怎么来的。', '说话人不满意对方来晚了。'],
                    'correct_answer' => 'D',
                    'explanation' => '« 都几点了 » n’est pas une vraie question sur l’heure, et « 怎么才来 » signifie « pourquoi seulement maintenant » : c’est un reproche.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => '这个价格嘛，倒也不是不能商量。',
                    'options' => ['价格绝对不能改。', '价格还有讨论的余地。', '价格已经降低了。', '说话人不想卖了。'],
                    'correct_answer' => 'B',
                    'explanation' => 'La double négation « 不是不能 » ouvre prudemment une possibilité : le prix peut encore se négocier, sans promesse de baisse.',
                ],
            ],
        ],
    ],
    'C1' => [
        'mcq' => [
            'title' => 'Chinois C1 · L’ennui, une ressource ?',
            'description' => 'Entraînement général à la lecture d’un texte de vulgarisation savante, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis repère la thèse, les réserves et ce qui reste ouvert.',
                'passage' => '无聊常被视为一种需要尽快摆脱的状态。手机的普及更让这种看法显得理所当然：只要有几分钟空闲，人们便会下意识地拿起屏幕；排队、等车，甚至吃饭的间隙，都很少有人愿意让自己闲下来。然而，一些心理学研究提出了不同的看法：无聊未必是在浪费时间，它可能恰恰为思考留出了空间。在一项实验中，研究者先让一部分参与者花二十分钟抄写电话号码，另一部分人则直接进入测试。结果，先完成这项单调任务的参与者，在随后的创意测试中提出的想法明显更多。研究者据此推测，当外界刺激减少时，大脑会转向内部，把零散的经验重新组合起来。不过，这一结论尚需谨慎看待。批评者指出，实验时间很短，参与者又多为大学生，结论能否推广到其他人群还很难说；况且，长期的、无法摆脱的无聊往往与焦虑和抑郁相伴，谈不上有什么益处。可以肯定的是，把每一分钟空闲都填满，未必就是我们以为的那种高效。',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '心理学研究对无聊提出了什么看法？',
                    'options' => ['无聊是一种疾病。', '无聊可能为思考留出空间。', '无聊只出现在年轻人身上。', '手机能有效消除无聊。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 然而 » marque le renversement par rapport à l’idée reçue, et « 未必……，可能恰恰…… » formule la thèse : l’ennui laisse peut-être justement de la place à la réflexion.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '实验发现了什么？',
                    'options' => ['先做单调任务的人后来提出的想法更多。', '大学生比其他人更容易感到无聊。', '使用手机的人创意更多。', '单调任务让人更加焦虑。'],
                    'correct_answer' => 'A',
                    'explanation' => 'Le résultat est donné mot pour mot : les participants passés par une tâche monotone proposent ensuite « 明显更多 » d’idées. L’anxiété n’apparaît que plus loin, à propos de l’ennui durable.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '研究者怎样解释这个结果？',
                    'options' => ['参与者休息得更好。', '任务本身很有创意。', '外界刺激减少时，大脑会把零散的经验重新组合。', '参与者事先知道了测试内容。'],
                    'correct_answer' => 'C',
                    'explanation' => '« 据此推测 » introduit l’hypothèse des chercheurs : moins de stimulations extérieures, et le cerveau se tourne vers l’intérieur pour recombiner les expériences.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '批评者提出了什么疑问？',
                    'options' => ['实验结果是编造的。', '无聊根本无法测量。', '研究者没有考虑手机的作用。', '实验时间短、参与者单一，结论不一定能推广。'],
                    'correct_answer' => 'D',
                    'explanation' => 'L’objection porte sur la portée : durée courte et échantillon d’étudiants (« 能否推广……还很难说 »). Personne n’accuse l’étude d’être truquée.',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '文章最后的态度是什么？',
                    'options' => ['无聊对所有人都有好处。', '应该完全放弃手机。', '把空闲时间全部填满不一定高效。', '无聊的问题已经研究清楚了。'],
                    'correct_answer' => 'C',
                    'explanation' => '« 可以肯定的是 » ne retient qu’un point minimal, formulé avec prudence (« 未必 ») : remplir chaque minute libre n’est pas forcément efficace. Le reste du débat demeure ouvert.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Chinois C1 · Registre écrit et nuance',
            'description' => 'Entraînement général aux tournures du chinois écrit soutenu.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul mot, en respectant le registre écrit et la nuance attendue.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => '该方案尚___经过专家论证，暂时不能实施。',
                    'correct_answer' => '未',
                    'explanation' => '« 尚未 » est la forme écrite de « 还没 » : pas encore. Après « 尚 », la négation écrite est « 未 » ; « 尚没 » n’existe pas.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => '本文___城市交通为研究对象，分析了近十年的变化。',
                    'correct_answer' => '以',
                    'explanation' => 'La structure écrite « 以……为…… » signifie prendre quelque chose comme : ici, prendre les transports urbains comme objet d’étude.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => '他的说法虽有夸张之处，但也___无道理。',
                    'correct_answer' => '不',
                    'explanation' => '« 不无 » (non sans) est une double négation atténuée : « 不无道理 », ce n’est pas sans fondement. Le « 但 » concessif exige ce sens positif.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '这一现象早已为人们___熟知。',
                    'correct_answer' => '所',
                    'explanation' => 'Le passif écrit « 为……所 + verbe » introduit l’agent par « 为 » et place « 所 » devant le verbe : ce phénomène est depuis longtemps bien connu de tous.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '___此类的问题，我们留到下次会议再讨论。',
                    'correct_answer' => '诸如',
                    'explanation' => '« 诸如此类 » est une expression figée de l’écrit : ce genre de choses, et ainsi de suite. « 诸如 » signifie tel que.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Chinois C1 · Distinguer des formulations proches',
            'description' => 'Entraînement général à la discrimination fine entre énoncés voisins.',
            'content' => [
                'instructions' => 'Choisis la reformulation qui conserve exactement la portée de l’énoncé, ni plus ni moins.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '不能排除两者之间存在联系的可能。',
                    'options' => ['两者之间的联系已被证实。', '两者之间可能有联系，但尚无证据。', '两者之间的联系已被否定。', '两者之间很可能有联系。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 不能排除……的可能 » (on ne peut exclure) ouvre une simple possibilité. Cela n’avance ni preuve ni probabilité élevée.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '这项措施并未被证明有效。',
                    'options' => ['这项措施被证明有害。', '这项措施从未实施过。', '这项措施的效果没有得到证明。', '这项措施只在长期内有效。'],
                    'correct_answer' => 'C',
                    'explanation' => 'L’absence de preuve d’efficacité n’est pas une preuve de nocivité. La phrase reste au niveau du constat.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => '这种解读至少说得过去。',
                    'options' => ['这是唯一可能的解读。', '这种解读显然是错的。', '大家都同意这种解读。', '这种解读有一定道理，但不是唯一的。'],
                    'correct_answer' => 'D',
                    'explanation' => '« 至少说得过去 » accorde le minimum : défendable, sans prétendre être la seule lecture ni faire consensus.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => '作者并不打算拿出自己的证据。',
                    'options' => ['作者有意不提供自己的证据。', '作者找不到任何证据。', '作者否认别人的证据。', '作者只引用自己的话。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 不打算 » (ne pas avoir l’intention de) exprime un choix, non une impossibilité. La nuance sépare la décision de l’échec.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => '这一批评只在一定程度上抓住了问题的要害。',
                    'options' => ['这一批评完全没有根据。', '这一批评部分成立。', '这一批评一针见血。', '这一批评已被撤回。'],
                    'correct_answer' => 'B',
                    'explanation' => '« 只在一定程度上 » limite la validité : la critique porte en partie, sans atteindre pleinement le cœur du problème (« 要害 »).',
                ],
            ],
        ],
    ],
    'C2' => [
        'mcq' => [
            'title' => 'Chinois C2 · Ce que « fidèle » veut dire',
            'description' => 'Entraînement général à la lecture critique d’une argumentation dense, indépendant de tout examen officiel.',
            'content' => [
                'instructions' => 'Lis le texte, puis distingue l’argument de l’illustration, et la portée réelle de chaque affirmation.',
                'passage' => '谈到翻译，人们最常提出的标准是“忠实”。这个词听起来无可挑剔，仔细推敲却并不简单。忠实于什么？是原文的字面，是作者的意图，还是读者在原文语境中所获得的感受？三者往往无法兼得。以一句俗语为例：照字面译出，读者或许不知所云；换成目的语中意思相近的说法，又可能抹去原文的地方色彩。逐字对应的译文看似最忠实，却可能让读者觉得生硬，甚至误解原意；而为了照顾读者的阅读习惯大幅改写，又难免把译者自己的理解强加于人。由此可见，所谓忠实，从来不是一个可以直接执行的指令，而是在多种要求之间不断权衡的结果。但这并不意味着翻译可以随心所欲。如果因为没有绝对的标准，就认为一切译法都同样可取，那无异于把对标准的反思当成了放弃标准的理由。更合理的结论或许是：译者无法回避选择，但必须对自己的选择有所交代——这份责任，既不能推给原文，也不能推给读者。',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'mcq',
                    'text' => '作者认为“忠实”这一标准的难点在哪里？',
                    'options' => ['这个词太难理解。', '不清楚究竟应该忠实于什么。', '译者大多不愿意忠实。', '读者并不需要忠实的译文。'],
                    'correct_answer' => 'B',
                    'explanation' => 'La question « 忠实于什么？ » ouvre trois réponses possibles (la lettre, l’intention, l’effet sur le lecteur). La difficulté tient à l’objet de la fidélité, pas au mot lui-même.',
                ],
                [
                    'id' => 'q2', 'type' => 'mcq',
                    'text' => '“三者往往无法兼得”说明了什么？',
                    'options' => ['这三种要求常常互相冲突。', '这三种要求都不重要。', '只有一种要求是正确的。', '译者通常只懂其中一种。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 无法兼得 » signifie qu’on ne peut tout obtenir à la fois : satisfaire une exigence se fait souvent aux dépens d’une autre. Aucune n’est déclarée seule valable.',
                ],
                [
                    'id' => 'q3', 'type' => 'mcq',
                    'text' => '作者如何评价逐字对应的译文？',
                    'options' => ['它是最理想的译法。', '它只适合文学作品。', '它看似忠实，却可能生硬，甚至造成误解。', '它比改写更受读者欢迎。'],
                    'correct_answer' => 'C',
                    'explanation' => 'Le couple « 看似……，却…… » (en apparence…, mais…) oppose l’apparence de fidélité à ses effets réels : raideur et contresens possibles.',
                ],
                [
                    'id' => 'q4', 'type' => 'mcq',
                    'text' => '作者明确反对的推论是什么？',
                    'options' => ['翻译需要在多种要求之间权衡。', '译者应该照顾读者。', '忠实是翻译的标准之一。', '既然没有绝对标准，一切译法就同样可取。'],
                    'correct_answer' => 'D',
                    'explanation' => 'L’auteur admet la mise en balance des exigences, mais nomme la confusion : prendre la réflexion sur les critères pour une raison de les abandonner (« 无异于…… »).',
                ],
                [
                    'id' => 'q5', 'type' => 'mcq',
                    'text' => '“这份责任，既不能推给原文，也不能推给读者”是什么意思？',
                    'options' => ['译者必须自己为选择负责。', '原文作者应该承担责任。', '读者应该自己做出判断。', '这份责任可以交给编辑。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 推给 » signifie rejeter sur quelqu’un. Les deux échappatoires sont niées (« 既不能……也不能…… ») : la responsabilité revient au traducteur lui-même.',
                ],
            ],
        ],
        'gap-fill' => [
            'title' => 'Chinois C2 · Formules figées de l’écrit argumentatif',
            'description' => 'Entraînement général aux expressions figées qui portent la nuance d’un raisonnement écrit.',
            'content' => [
                'instructions' => 'Complète chaque phrase avec un seul caractère, qui achève une formule figée de l’écrit (非……不可, 不失为……). Le sens de la phrase indique laquelle.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'gap-fill',
                    'text' => '在证据不足的情况下仓促下结论，无___于自欺欺人。',
                    'correct_answer' => '异',
                    'explanation' => '« 无异于 » signifie ne pas différer de, revenir à : conclure à la hâte sans preuves revient à se mentir à soi-même.',
                ],
                [
                    'id' => 'q2', 'type' => 'gap-fill',
                    'text' => '在双方都不肯让步的时候，这不___为一个折中的办法。',
                    'correct_answer' => '失',
                    'explanation' => '« 不失为 » (ne pas manquer d’être) concède une valeur réelle mais modeste : c’est tout de même une solution de compromis acceptable.',
                ],
                [
                    'id' => 'q3', 'type' => 'gap-fill',
                    'text' => '这件事牵涉的部门太多，非他亲自出面___可。',
                    'correct_answer' => '不',
                    'explanation' => 'La structure « 非……不可 » exprime une nécessité absolue : il faut impérativement qu’il intervienne en personne.',
                ],
                [
                    'id' => 'q4', 'type' => 'gap-fill',
                    'text' => '至于他当初为什么这样做，我们已不___而知。',
                    'correct_answer' => '得',
                    'explanation' => '« 不得而知 » signifie qu’on n’a aucun moyen de le savoir : l’information est hors d’atteinte, pas seulement inconnue pour l’instant.',
                ],
                [
                    'id' => 'q5', 'type' => 'gap-fill',
                    'text' => '对于这种过于乐观的预测，许多专家颇不以为___。',
                    'correct_answer' => '然',
                    'explanation' => '« 不以为然 » signifie ne pas approuver, être sceptique. « 颇 » (assez) en module l’intensité, comme il convient à l’écrit.',
                ],
            ],
        ],
        'matching' => [
            'title' => 'Chinois C2 · Ce que la formule concède',
            'description' => 'Entraînement général à la lecture des atténuations et des sous-entendus de l’écrit savant.',
            'content' => [
                'instructions' => 'Choisis la reformulation qui restitue exactement ce que l’énoncé concède — et ce qu’il refuse.',
            ],
            'questions' => [
                [
                    'id' => 'q1', 'type' => 'matching',
                    'text' => '很难说这项研究做得不够严谨。',
                    'options' => ['这项研究因不严谨而受到批评。', '研究的严谨性无可指摘，别的方面却未必如此。', '这项研究在各方面都令人信服。', '这项研究从未被认真审查过。'],
                    'correct_answer' => 'B',
                    'explanation' => 'La litote concède un point précis — la rigueur — et, en s’y limitant, laisse entendre que la critique porte ailleurs.',
                ],
                [
                    'id' => 'q2', 'type' => 'matching',
                    'text' => '这番投入值不值得，就留给各位自己判断吧。',
                    'options' => ['作者认为投入完全值得。', '投入的数额从未公开。', '作者不明确表态，但语气中带着怀疑。', '所有人的意见都一致。'],
                    'correct_answer' => 'C',
                    'explanation' => 'Renvoyer chacun à son propre jugement est une abstention de façade : le ton laisse transparaître le doute sans l’assumer ouvertement.',
                ],
                [
                    'id' => 'q3', 'type' => 'matching',
                    'text' => '只要接受其前提，这一论证便无懈可击。',
                    'options' => ['这一论证不依赖任何前提。', '这一论证有形式上的错误。', '论证的前提从未被提出。', '这一论证能否成立，取决于其前提。'],
                    'correct_answer' => 'D',
                    'explanation' => 'La solidité n’est accordée que sous condition (« 只要……便…… »). Le désaccord se déplace vers les prémisses.',
                ],
                [
                    'id' => 'q4', 'type' => 'matching',
                    'text' => '此处存在关联，恐怕没有人会否认。',
                    'options' => ['这种关联几乎无可争辩。', '这种关联已被推翻。', '这种关联纯属猜测。', '学术界对此保持沉默。'],
                    'correct_answer' => 'A',
                    'explanation' => '« 恐怕没有人会否认 » affirme par la négative : contester serait malvenu, le lien est donc tenu pour acquis.',
                ],
                [
                    'id' => 'q5', 'type' => 'matching',
                    'text' => '这篇文章贡献不小——只不过是在它自己划定的范围之内。',
                    'options' => ['文章得到了毫无保留的赞扬。', '文章讨论的是别的学科。', '赞扬是真的，但对其研究范围的划定有所保留。', '文章已被撤回。'],
                    'correct_answer' => 'C',
                    'explanation' => 'Le tiret introduit la réserve : le mérite est réel, mais sur un terrain que l’article a lui-même délimité, ce qui en met la portée en doute.',
                ],
            ],
        ],
    ],
];
