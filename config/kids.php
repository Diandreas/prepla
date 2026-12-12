<?php

/*
 * PrePla Kids : le contenu des themes, pour les enfants de 6 a 12 ans.
 *
 * Chaque mot a une image (emoji, lisible par tous et sans droits), et sa forme
 * dans les six langues : [emoji, en, fr, de, es, it, zh, pinyin]. En anglais le
 * mot seul ; en francais, allemand, espagnol et italien avec son article, parce
 * qu'un enfant apprend « der Hund » et non « Hund » (les couleurs et les
 * nombres n'en ont pas). En chinois les caracteres simplifies seuls : c'est ce
 * que la voix lit et ce que la transcription ecrit. Le pinyin, a part, n'est
 * qu'une aide de lecture affichee sous le mot : la voix ne le lit jamais.
 *
 * L'ordre des themes est l'ordre de la carte : un theme se debloque quand le
 * precedent a recu assez d'etoiles. Les GRATUITS premiers sont ouverts a tous,
 * la suite demande l'acces PrePla Plus du parent.
 */

return [
    'gratuits' => 3,

    // Etoiles qu'il faut sur un theme (sur 12) pour ouvrir le suivant.
    'etoiles_pour_debloquer' => 4,

    // tts : la langue de la voix (le serveur pour en/fr/de, sinon la voix du
    // navigateur). stt : le code donne a la transcription de « Dis-le ! » quand
    // le service ne connait pas le nom de la langue (sinon le nom suffit).
    'langues' => [
        'english' => ['nom' => 'Anglais', 'nom_en' => 'English', 'drapeau' => '🇬🇧', 'tts' => 'en'],
        'french' => ['nom' => 'Français', 'nom_en' => 'French', 'drapeau' => '🇫🇷', 'tts' => 'fr'],
        'german' => ['nom' => 'Allemand', 'nom_en' => 'German', 'drapeau' => '🇩🇪', 'tts' => 'de'],
        'spanish' => ['nom' => 'Espagnol', 'nom_en' => 'Spanish', 'natif' => 'Español', 'drapeau' => '🇪🇸', 'tts' => 'es-ES', 'stt' => 'es'],
        'italian' => ['nom' => 'Italien', 'nom_en' => 'Italian', 'natif' => 'Italiano', 'drapeau' => '🇮🇹', 'tts' => 'it-IT', 'stt' => 'it'],
        'chinese' => ['nom' => 'Chinois', 'nom_en' => 'Chinese', 'natif' => '中文', 'drapeau' => '🇨🇳', 'tts' => 'zh-CN', 'stt' => 'zh'],
    ],

    'avatars' => ['🦊', '🐼', '🐯', '🐸', '🐵', '🦁', '🐰', '🐨', '🦄', '🐧', '🐶', '🐱'],

    'themes' => [
        'animaux' => [
            'fr' => 'Les animaux', 'en' => 'Animals', 'icone' => '🐶', 'couleur' => '#F59E0B',
            'mots' => [
                ['🐶', 'dog', 'le chien', 'der Hund', 'el perro', 'il cane', '狗', 'gǒu'],
                ['🐱', 'cat', 'le chat', 'die Katze', 'el gato', 'il gatto', '猫', 'māo'],
                ['🐦', 'bird', "l'oiseau", 'der Vogel', 'el pájaro', "l'uccello", '鸟', 'niǎo'],
                ['🐟', 'fish', 'le poisson', 'der Fisch', 'el pez', 'il pesce', '鱼', 'yú'],
                ['🐴', 'horse', 'le cheval', 'das Pferd', 'el caballo', 'il cavallo', '马', 'mǎ'],
                ['🐮', 'cow', 'la vache', 'die Kuh', 'la vaca', 'la mucca', '奶牛', 'nǎiniú'],
                ['🦁', 'lion', 'le lion', 'der Löwe', 'el león', 'il leone', '狮子', 'shīzi'],
                ['🐘', 'elephant', "l'éléphant", 'der Elefant', 'el elefante', "l'elefante", '大象', 'dàxiàng'],
            ],
        ],
        'couleurs' => [
            'fr' => 'Les couleurs', 'en' => 'Colours', 'icone' => '🎨', 'couleur' => '#EF4444',
            'mots' => [
                ['🔴', 'red', 'rouge', 'rot', 'rojo', 'rosso', '红色', 'hóngsè'],
                ['🔵', 'blue', 'bleu', 'blau', 'azul', 'blu', '蓝色', 'lánsè'],
                ['🟢', 'green', 'vert', 'grün', 'verde', 'verde', '绿色', 'lǜsè'],
                ['🟡', 'yellow', 'jaune', 'gelb', 'amarillo', 'giallo', '黄色', 'huángsè'],
                ['🟠', 'orange', 'orange', 'orange', 'naranja', 'arancione', '橙色', 'chéngsè'],
                ['🟣', 'purple', 'violet', 'lila', 'morado', 'viola', '紫色', 'zǐsè'],
                ['⚫', 'black', 'noir', 'schwarz', 'negro', 'nero', '黑色', 'hēisè'],
                ['⚪', 'white', 'blanc', 'weiß', 'blanco', 'bianco', '白色', 'báisè'],
            ],
        ],
        'nombres' => [
            'fr' => 'Les nombres', 'en' => 'Numbers', 'icone' => '🔢', 'couleur' => '#3B82F6',
            'mots' => [
                ['1️⃣', 'one', 'un', 'eins', 'uno', 'uno', '一', 'yī'],
                ['2️⃣', 'two', 'deux', 'zwei', 'dos', 'due', '二', 'èr'],
                ['3️⃣', 'three', 'trois', 'drei', 'tres', 'tre', '三', 'sān'],
                ['4️⃣', 'four', 'quatre', 'vier', 'cuatro', 'quattro', '四', 'sì'],
                ['5️⃣', 'five', 'cinq', 'fünf', 'cinco', 'cinque', '五', 'wǔ'],
                ['6️⃣', 'six', 'six', 'sechs', 'seis', 'sei', '六', 'liù'],
                ['7️⃣', 'seven', 'sept', 'sieben', 'siete', 'sette', '七', 'qī'],
                ['🔟', 'ten', 'dix', 'zehn', 'diez', 'dieci', '十', 'shí'],
            ],
        ],
        'famille' => [
            'fr' => 'La famille', 'en' => 'Family', 'icone' => '👨‍👩‍👧', 'couleur' => '#EC4899',
            'mots' => [
                ['👩', 'mother', 'la mère', 'die Mutter', 'la madre', 'la madre', '妈妈', 'māma'],
                ['👨', 'father', 'le père', 'der Vater', 'el padre', 'il padre', '爸爸', 'bàba'],
                ['👶', 'baby', 'le bébé', 'das Baby', 'el bebé', 'il bebè', '宝宝', 'bǎobao'],
                ['👧', 'sister', 'la sœur', 'die Schwester', 'la hermana', 'la sorella', '姐姐', 'jiějie'],
                ['👦', 'brother', 'le frère', 'der Bruder', 'el hermano', 'il fratello', '哥哥', 'gēge'],
                ['👵', 'grandmother', 'la grand-mère', 'die Großmutter', 'la abuela', 'la nonna', '奶奶', 'nǎinai'],
                ['👴', 'grandfather', 'le grand-père', 'der Großvater', 'el abuelo', 'il nonno', '爷爷', 'yéye'],
                ['👨‍👩‍👧‍👦', 'family', 'la famille', 'die Familie', 'la familia', 'la famiglia', '家庭', 'jiātíng'],
            ],
        ],
        'fruits' => [
            'fr' => 'Les fruits', 'en' => 'Fruit', 'icone' => '🍎', 'couleur' => '#22C55E',
            'mots' => [
                ['🍎', 'apple', 'la pomme', 'der Apfel', 'la manzana', 'la mela', '苹果', 'píngguǒ'],
                ['🍌', 'banana', 'la banane', 'die Banane', 'el plátano', 'la banana', '香蕉', 'xiāngjiāo'],
                ['🍊', 'orange', "l'orange", 'die Orange', 'la naranja', "l'arancia", '橙子', 'chéngzi'],
                ['🍍', 'pineapple', "l'ananas", 'die Ananas', 'la piña', "l'ananas", '菠萝', 'bōluó'],
                ['🍓', 'strawberry', 'la fraise', 'die Erdbeere', 'la fresa', 'la fragola', '草莓', 'cǎoméi'],
                ['🥭', 'mango', 'la mangue', 'die Mango', 'el mango', 'il mango', '芒果', 'mángguǒ'],
                ['🍉', 'watermelon', 'la pastèque', 'die Wassermelone', 'la sandía', "l'anguria", '西瓜', 'xīguā'],
                ['🍇', 'grapes', 'le raisin', 'die Trauben', 'las uvas', "l'uva", '葡萄', 'pútao'],
            ],
        ],
        'corps' => [
            'fr' => 'Le corps', 'en' => 'My body', 'icone' => '✋', 'couleur' => '#A855F7',
            'mots' => [
                ['👁️', 'eye', "l'œil", 'das Auge', 'el ojo', "l'occhio", '眼睛', 'yǎnjing'],
                ['👂', 'ear', "l'oreille", 'das Ohr', 'la oreja', "l'orecchio", '耳朵', 'ěrduo'],
                ['👃', 'nose', 'le nez', 'die Nase', 'la nariz', 'il naso', '鼻子', 'bízi'],
                ['👄', 'mouth', 'la bouche', 'der Mund', 'la boca', 'la bocca', '嘴巴', 'zuǐba'],
                ['✋', 'hand', 'la main', 'die Hand', 'la mano', 'la mano', '手', 'shǒu'],
                ['🦶', 'foot', 'le pied', 'der Fuß', 'el pie', 'il piede', '脚', 'jiǎo'],
                ['🦵', 'leg', 'la jambe', 'das Bein', 'la pierna', 'la gamba', '腿', 'tuǐ'],
                ['🦷', 'tooth', 'la dent', 'der Zahn', 'el diente', 'il dente', '牙齿', 'yáchǐ'],
            ],
        ],
        'ecole' => [
            'fr' => "L'école", 'en' => 'School', 'icone' => '🎒', 'couleur' => '#0EA5E9',
            'mots' => [
                ['🏫', 'school', "l'école", 'die Schule', 'la escuela', 'la scuola', '学校', 'xuéxiào'],
                ['📚', 'book', 'le livre', 'das Buch', 'el libro', 'il libro', '书', 'shū'],
                ['✏️', 'pencil', 'le crayon', 'der Bleistift', 'el lápiz', 'la matita', '铅笔', 'qiānbǐ'],
                ['🎒', 'school bag', 'le cartable', 'die Schultasche', 'la mochila', 'lo zaino', '书包', 'shūbāo'],
                ['👩‍🏫', 'teacher', 'la maîtresse', 'die Lehrerin', 'la maestra', 'la maestra', '老师', 'lǎoshī'],
                ['✂️', 'scissors', 'les ciseaux', 'die Schere', 'las tijeras', 'le forbici', '剪刀', 'jiǎndāo'],
                ['📏', 'ruler', 'la règle', 'das Lineal', 'la regla', 'il righello', '尺子', 'chǐzi'],
                ['💻', 'computer', "l'ordinateur", 'der Computer', 'el ordenador', 'il computer', '电脑', 'diànnǎo'],
            ],
        ],
        'nourriture' => [
            'fr' => 'À table !', 'en' => 'Food', 'icone' => '🍞', 'couleur' => '#F97316',
            'mots' => [
                ['🍞', 'bread', 'le pain', 'das Brot', 'el pan', 'il pane', '面包', 'miànbāo'],
                ['🥛', 'milk', 'le lait', 'die Milch', 'la leche', 'il latte', '牛奶', 'niúnǎi'],
                ['💧', 'water', "l'eau", 'das Wasser', 'el agua', "l'acqua", '水', 'shuǐ'],
                ['🍚', 'rice', 'le riz', 'der Reis', 'el arroz', 'il riso', '米饭', 'mǐfàn'],
                ['🥚', 'egg', "l'œuf", 'das Ei', 'el huevo', "l'uovo", '鸡蛋', 'jīdàn'],
                ['🧀', 'cheese', 'le fromage', 'der Käse', 'el queso', 'il formaggio', '奶酪', 'nǎilào'],
                ['🍰', 'cake', 'le gâteau', 'der Kuchen', 'el pastel', 'la torta', '蛋糕', 'dàngāo'],
                ['🍗', 'chicken', 'le poulet', 'das Hähnchen', 'el pollo', 'il pollo', '鸡肉', 'jīròu'],
            ],
        ],
        'vetements' => [
            'fr' => 'Les vêtements', 'en' => 'Clothes', 'icone' => '👕', 'couleur' => '#14B8A6',
            'mots' => [
                ['👕', 'T-shirt', 'le t-shirt', 'das T-Shirt', 'la camiseta', 'la maglietta', 'T恤', 'T xù'],
                ['👖', 'trousers', 'le pantalon', 'die Hose', 'el pantalón', 'i pantaloni', '裤子', 'kùzi'],
                ['👗', 'dress', 'la robe', 'das Kleid', 'el vestido', 'il vestito', '裙子', 'qúnzi'],
                ['👟', 'shoes', 'les chaussures', 'die Schuhe', 'los zapatos', 'le scarpe', '鞋子', 'xiézi'],
                ['👒', 'hat', 'le chapeau', 'der Hut', 'el sombrero', 'il cappello', '帽子', 'màozi'],
                ['🧦', 'socks', 'les chaussettes', 'die Socken', 'los calcetines', 'i calzini', '袜子', 'wàzi'],
                ['🧥', 'coat', 'le manteau', 'der Mantel', 'el abrigo', 'il cappotto', '外套', 'wàitào'],
                ['👓', 'glasses', 'les lunettes', 'die Brille', 'las gafas', 'gli occhiali', '眼镜', 'yǎnjìng'],
            ],
        ],
        'meteo' => [
            'fr' => 'Le ciel et la météo', 'en' => 'Weather', 'icone' => '🌈', 'couleur' => '#6366F1',
            'mots' => [
                ['☀️', 'sun', 'le soleil', 'die Sonne', 'el sol', 'il sole', '太阳', 'tàiyáng'],
                ['🌧️', 'rain', 'la pluie', 'der Regen', 'la lluvia', 'la pioggia', '雨', 'yǔ'],
                ['☁️', 'cloud', 'le nuage', 'die Wolke', 'la nube', 'la nuvola', '云', 'yún'],
                ['🌬️', 'wind', 'le vent', 'der Wind', 'el viento', 'il vento', '风', 'fēng'],
                ['❄️', 'snow', 'la neige', 'der Schnee', 'la nieve', 'la neve', '雪', 'xuě'],
                ['🌈', 'rainbow', "l'arc-en-ciel", 'der Regenbogen', 'el arcoíris', "l'arcobaleno", '彩虹', 'cǎihóng'],
                ['🌙', 'moon', 'la lune', 'der Mond', 'la luna', 'la luna', '月亮', 'yuèliang'],
                ['⭐', 'star', "l'étoile", 'der Stern', 'la estrella', 'la stella', '星星', 'xīngxing'],
            ],
        ],
        'maison' => [
            'fr' => 'La maison', 'en' => 'My house', 'icone' => '🏠', 'couleur' => '#84CC16',
            'mots' => [
                ['🏠', 'house', 'la maison', 'das Haus', 'la casa', 'la casa', '房子', 'fángzi'],
                ['🚪', 'door', 'la porte', 'die Tür', 'la puerta', 'la porta', '门', 'mén'],
                ['🪟', 'window', 'la fenêtre', 'das Fenster', 'la ventana', 'la finestra', '窗户', 'chuānghu'],
                ['🛏️', 'bed', 'le lit', 'das Bett', 'la cama', 'il letto', '床', 'chuáng'],
                ['🪑', 'chair', 'la chaise', 'der Stuhl', 'la silla', 'la sedia', '椅子', 'yǐzi'],
                ['🛋️', 'sofa', 'le canapé', 'das Sofa', 'el sofá', 'il divano', '沙发', 'shāfā'],
                ['🔑', 'key', 'la clé', 'der Schlüssel', 'la llave', 'la chiave', '钥匙', 'yàoshi'],
                ['🛁', 'bath', 'la baignoire', 'die Badewanne', 'la bañera', 'la vasca da bagno', '浴缸', 'yùgāng'],
            ],
        ],
        'transports' => [
            'fr' => 'Les transports', 'en' => 'Transport', 'icone' => '🚗', 'couleur' => '#DC2626',
            'mots' => [
                ['🚗', 'car', 'la voiture', 'das Auto', 'el coche', 'la macchina', '汽车', 'qìchē'],
                ['🚌', 'bus', 'le bus', 'der Bus', 'el autobús', "l'autobus", '公交车', 'gōngjiāochē'],
                ['✈️', 'plane', "l'avion", 'das Flugzeug', 'el avión', "l'aereo", '飞机', 'fēijī'],
                ['🚲', 'bike', 'le vélo', 'das Fahrrad', 'la bicicleta', 'la bicicletta', '自行车', 'zìxíngchē'],
                ['⛵', 'boat', 'le bateau', 'das Boot', 'el barco', 'la barca', '船', 'chuán'],
                ['🚂', 'train', 'le train', 'der Zug', 'el tren', 'il treno', '火车', 'huǒchē'],
                ['🚕', 'taxi', 'le taxi', 'das Taxi', 'el taxi', 'il taxi', '出租车', 'chūzūchē'],
                ['🏍️', 'motorbike', 'la moto', 'das Motorrad', 'la moto', 'la moto', '摩托车', 'mótuōchē'],
            ],
        ],
    ],

    // Les jeux d'un theme, dans l'ordre. « lis » demande de savoir lire : il
    // vient apres les deux jeux d'ecoute ; « dis », le plus difficile, en dernier.
    'activites' => [
        'decouvrir' => ['fr' => 'Découvre', 'en' => 'Discover', 'icone' => '👀'],
        'ecoute' => ['fr' => 'Écoute et touche', 'en' => 'Listen and tap', 'icone' => '👂'],
        'lis' => ['fr' => 'Lis et trouve', 'en' => 'Read and find', 'icone' => '📖'],
        'paires' => ['fr' => 'Memory', 'en' => 'Memory', 'icone' => '🃏'],
        // L'enfant dit le mot au micro ; la transcription est comparee au mot attendu.
        'dis' => ['fr' => 'Dis-le !', 'en' => 'Say it!', 'icone' => '🎤'],
    ],
];
