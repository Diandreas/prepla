<?php

return [
    'languages' => [
        [
            'slug' => 'english',
            'name' => 'English',
            'native_name' => 'English',
            'flag' => '🇬🇧',
            'exams' => [
                ['slug' => 'ielts', 'name' => 'IELTS', 'levels' => null],
                ['slug' => 'toefl', 'name' => 'TOEFL', 'levels' => null],
                ['slug' => 'cambridge', 'name' => 'Cambridge', 'levels' => ['A2 Key', 'B1 Preliminary', 'B2 First', 'C1 Advanced', 'C2 Proficiency']],
            ],
        ],
        [
            'slug' => 'french',
            'name' => 'Français',
            'native_name' => 'Français',
            'flag' => '🇫🇷',
            'exams' => [
                ['slug' => 'tcf', 'name' => 'TCF', 'levels' => null],
                ['slug' => 'tef', 'name' => 'TEF', 'levels' => null],
                ['slug' => 'delf-dalf', 'name' => 'DELF/DALF', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
            ],
        ],
        [
            'slug' => 'german',
            'name' => 'Allemand',
            'native_name' => 'Deutsch',
            'flag' => '🇩🇪',
            'exams' => [
                ['slug' => 'goethe', 'name' => 'Goethe-Zertifikat', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
                // Les six niveaux sont decrits, chacun verifie sur ses
                // Durchfuehrungsbestimmungen officielles (voir config/exams/osd.php).
                ['slug' => 'osd', 'name' => 'ÖSD Zertifikat', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
                ['slug' => 'testdaf', 'name' => 'TestDaF', 'levels' => null],
                // L'echelle generale de telc, A1 a C2, verifiee page par page sur
                // telc.net le 2026-10-10. Les vingt-quatre epreuves specialisees
                // (Beruf, Pflege, Medizin, Hochschule...) ne sont pas decrites.
                ['slug' => 'telc', 'name' => 'telc Deutsch', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
            ],
        ],
        // Rouvertes le 2026-12-12 (espagnol, chinois) et ajoutee (italien), avec
        // leur structure d'examen dans config/exams/. Les noms sont en francais,
        // comme « Allemand » : le code compare les SLUGS, jamais les noms.
        [
            'slug' => 'spanish',
            'name' => 'Espagnol',
            'native_name' => 'Español',
            'flag' => '🇪🇸',
            'exams' => [
                ['slug' => 'dele', 'name' => 'DELE', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
                ['slug' => 'siele', 'name' => 'SIELE', 'levels' => null],
            ],
        ],
        [
            'slug' => 'italian',
            'name' => 'Italien',
            'native_name' => 'Italiano',
            'flag' => '🇮🇹',
            'exams' => [
                ['slug' => 'cils', 'name' => 'CILS', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
                ['slug' => 'celi', 'name' => 'CELI', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
            ],
        ],
        [
            'slug' => 'chinese',
            'name' => 'Chinois',
            'native_name' => '中文',
            'flag' => '🇨🇳',
            'exams' => [
                // Les six niveaux du HSK, ranges sur A1..C2 (voir config/exams/hsk.php).
                ['slug' => 'hsk', 'name' => 'HSK', 'levels' => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']],
            ],
        ],
    ],
];
