<?php

namespace App\Services\TTS;

/**
 * Qui parle, et avec quelle voix.
 *
 * Retour du FSZ : dans certaines ecoutes la voix disait « Personne 1 », lisait la
 * replique, puis « Personne 2 », sans jamais changer. Le decoupage ne connaissait
 * qu'un nom d'un seul mot en debut de ligne (« Anna: »), et deux voix par langue.
 *
 * On reconnait ici tous les locuteurs (« Person 1 », « Professoressa Rossi »,
 * « 男 »...), meme quand les repliques se suivent sur une seule ligne, et chacun
 * recoit une voix native de son genre. Les etiquettes ne sont jamais lues, sauf
 * quand il faut les entendre pour repondre (« Person 1 », « Person 2 »... a
 * associer a une phrase) : une voix de narration les annonce alors une fois.
 *
 * Les textes deja en service ont ete relus un par un ; leur distribution est
 * rangee dans database/data/voix-dialogues.json, par empreinte du texte. Les
 * autres passent par les regles de ce fichier.
 */
class RepartitionDesVoix
{
    // Hauteur mesuree le 24/12 : la voix d'homme la plus franche d'abord, pour que
    // l'oreille distingue tout de suite les deux personnages.
    /** @var array<string, array{F: list<string>, M: list<string>}> */
    public const VOIX = [
        'de' => ['F' => ['aura-2-viktoria-de', 'flux-janine-de', 'aura-2-lara-de', 'flux-verena-de'],
            'M' => ['aura-2-julius-de', 'flux-moritz-de', 'aura-2-fabian-de', 'flux-rolf-de']],
        'fr' => ['F' => ['aura-2-agathe-fr', 'flux-camille-fr', 'flux-chloe-fr'],
            'M' => ['flux-thierry-fr', 'flux-julien-fr', 'aura-2-hector-fr']],
        'en' => ['F' => ['aura-2-thalia-en', 'aura-2-pandora-en', 'aura-2-helena-en', 'aura-2-cora-en'],
            'M' => ['aura-2-orion-en', 'aura-2-arcas-en', 'aura-2-draco-en', 'aura-2-apollo-en']],
        'es' => ['F' => ['aura-2-carina-es', 'flux-pilar-es', 'aura-2-silvia-es', 'flux-aina-es'],
            'M' => ['aura-2-nestor-es', 'flux-rafael-es', 'aura-2-alvaro-es', 'flux-jaime-es']],
        'it' => ['F' => ['aura-2-livia-it', 'flux-chiara-it', 'aura-2-cinzia-it', 'flux-paola-it', 'aura-2-maia-it'],
            'M' => ['flux-matteo-it', 'aura-2-dionisio-it', 'aura-2-cesare-it', 'flux-rocco-it', 'aura-2-elio-it', 'flux-vincenzo-it']],
        'zh' => ['F' => ['flux-wenjing-zh', 'flux-lijuan-zh', 'flux-zhen-zh'],
            'M' => ['flux-bo-zh', 'flux-haoran-zh', 'flux-jian-zh']],
        'ja' => ['F' => ['aura-2-izanami-ja', 'flux-nozomi-ja', 'flux-sayaka-ja'],
            'M' => ['aura-2-fujin-ja', 'flux-hayato-ja', 'aura-2-ebisu-ja']],
        'pt' => ['F' => ['flux-claudia-pt', 'flux-marcia-pt', 'flux-bianca-pt'],
            'M' => ['flux-leandro-pt', 'flux-renato-pt', 'flux-mateus-pt']],
        'ru' => ['F' => ['flux-olga-ru', 'flux-natalia-ru', 'flux-polina-ru'],
            'M' => ['flux-andrei-ru', 'flux-nikolai-ru', 'flux-mikhail-ru']],
        'ko' => ['F' => ['flux-mikyung-ko', 'flux-eunji-ko', 'flux-soojin-ko'],
            'M' => ['flux-hyunwoo-ko', 'flux-minjun-ko', 'flux-sungmin-ko']],
    ];

    /** Une etiquette au debut d'une ligne, ou juste apres la fin d'une phrase. */
    private const DEBUT = '(?:^|\R|(?<=[.!?…»"”’\'。！？)\]])\s*|\s[-–—]\s*)[ \t]*(?:[-–—*•]\s*)?(?:\d{1,2}[.)]\s*)?\**';

    private const FIN = '\**\s*[:：]\**\s*';

    /** Des roles et des prenoms courants, en minuscules, pour les textes jamais relus. */
    private const FEMMES = ['frau', 'mutter', 'mama', 'tochter', 'schwester', 'oma', 'kundin', 'verkäuferin', 'ärztin', 'lehrerin',
        'studentin', 'passantin', 'moderatorin', 'kollegin', 'woman', 'mother', 'mum', 'mom', 'daughter', 'sister', 'girl', 'wife', 'mrs', 'ms', 'miss',
        'femme', 'mère', 'maman', 'fille', 'soeur', 'sœur', 'cliente', 'vendeuse', 'étudiante', 'directrice', 'animatrice', 'mme', 'madame',
        'mujer', 'madre', 'mamá', 'hija', 'hermana', 'chica', 'señora', 'profesora', 'doctora', 'vendedora', 'entrevistadora', 'moderadora', 'locutora', 'camarera',
        'donna', 'mamma', 'figlia', 'sorella', 'ragazza', 'bambina', 'signora', 'professoressa', 'dottoressa', 'commessa', 'studentessa', 'psicologa', 'giornalista', 'conduttrice', 'intervistatrice', 'impiegata', 'cameriera', 'nonna',
        '女', '女士', '女的', '妈妈', '姐姐', '妹妹', '女儿', '小红', '小丽', '玛丽', '女の人', '女の子', '母', 'женщина', 'мама', 'mulher', 'mãe', 'senhora', '여자', '엄마',
        'anna', 'lena', 'lisa', 'maria', 'marie', 'sophie', 'julia', 'laura', 'emma', 'sarah', 'nina', 'petra', 'sabine', 'claudia', 'mia', 'lea', 'hannah', 'katharina', 'susanne',
        'claire', 'camille', 'julie', 'chloé', 'léa', 'nathalie', 'isabelle', 'aïcha', 'fatou', 'amina', 'kate', 'jane', 'mary', 'alice', 'emily', 'lucy', 'susan', 'helen', 'olivia',
        'ana', 'maría', 'lucía', 'elena', 'sofía', 'marta', 'carmen', 'isabel', 'paula', 'giulia', 'sara', 'chiara', 'francesca', 'lucia', 'martina', 'silvia', 'elisa', 'анна', 'ольга', 'мария', 'sabrina', 'eva'];

    private const HOMMES = ['mann', 'herr', 'vater', 'papa', 'sohn', 'bruder', 'opa', 'kunde', 'verkäufer', 'arzt', 'lehrer', 'student', 'passant', 'passagier', 'mitarbeiter',
        'moderator', 'kollege', 'kellner', 'man', 'father', 'dad', 'son', 'brother', 'boy', 'husband', 'mr', 'homme', 'père', 'fils', 'frère', 'client', 'vendeur', 'étudiant', 'directeur', 'animateur', 'monsieur', 'm',
        'hombre', 'padre', 'papá', 'hijo', 'hermano', 'chico', 'señor', 'profesor', 'doctor', 'vendedor', 'entrevistador', 'moderador', 'locutor', 'camarero',
        'uomo', 'papà', 'figlio', 'fratello', 'ragazzo', 'bambino', 'signor', 'signore', 'professore', 'professor', 'dottor', 'dottore', 'commesso', 'studente', 'conduttore', 'intervistatore', 'impiegato', 'barista', 'cassiere', 'venditore', 'cameriere', 'nonno', 'relatore',
        '男', '男士', '男的', '爸爸', '哥哥', '弟弟', '儿子', '小明', '小王', '小李', '男の人', '男の子', '父', 'мужчина', 'папа', 'homem', 'pai', 'senhor', '남자', '아빠',
        'paul', 'peter', 'max', 'tom', 'thomas', 'lukas', 'jan', 'felix', 'markus', 'stefan', 'michael', 'jonas', 'leon', 'tim', 'ben', 'marc', 'pierre', 'jean', 'nicolas', 'julien', 'antoine', 'samuel', 'karim',
        'john', 'james', 'david', 'mark', 'jack', 'daniel', 'robert', 'peter', 'carlos', 'luis', 'pedro', 'pablo', 'jorge', 'diego', 'javier', 'miguel', 'juan', 'antonio',
        'marco', 'luca', 'giovanni', 'paolo', 'carlo', 'stefano', 'andrea', 'matteo', 'francesco', 'alessandro', 'павел', 'иван', 'борис'];

    /** Des roles sans genre : ils suffisent a reconnaitre un locuteur. */
    private const ROLES = ['person', 'personne', 'persona', 'sprecher', 'sprecherin', 'speaker', 'locuteur', 'hablante', 'parlante', 'colleague', 'agent', 'guest', 'receptionist',
        'customer', 'caller', 'interviewer', 'host', 'teacher', 'doctor', 'nurse', 'waiter', 'clerk', 'assistant', 'radio', 'ansage', 'kind', 'einheimischer', 'bahnangestellter',
        '甲', '乙', '丙', '老师', '学生', '医生', '服务员', '经理', '记者', '顾客'];

    /** @var array<string, array<string, mixed>>|null */
    private static ?array $relus = null;

    /**
     * Les repliques d'un texte, avec la voix de chacune. Null quand personne n'est
     * designe : c'est un monologue, lu tel quel par la voix ordinaire.
     *
     * @return list<array{voix: string, texte: string}>|null
     */
    public function repartir(string $texte, string $langue): ?array
    {
        $voix = self::VOIX[$langue] ?? null;
        $distribution = $voix === null ? null : $this->distribution($texte);
        if ($distribution === null) {
            return null;
        }

        $tours = $distribution['tirets']
            ? $this->parTirets($texte)
            : $this->parEtiquettes($texte, array_keys($distribution['genres']));
        // « Audios para la tarea 1 (transcripción): » est un titre, pas une replique.
        if (! empty($distribution['sans_titre']) && ($tours[0]['qui'] ?? '') === null) {
            array_shift($tours);
        }
        if ($tours === []) {
            return null;
        }

        // Une voix differente par personne, dans l'ordre d'apparition. Quand les
        // voix du genre manquent, on reprend la premiere : mieux vaut une voix
        // deja entendue qu'une voix du mauvais genre.
        $attribuees = [];
        $rang = ['F' => 0, 'M' => 0];
        foreach ($tours as $tour) {
            $qui = $tour['qui'];
            if ($qui === null || isset($attribuees[$qui])) {
                continue;
            }
            $genre = $distribution['genres'][$qui] ?? 'F';
            if ($genre === 'NARRATOR') {
                continue;
            }
            $genre = in_array($genre, ['M', 'BOY'], true) ? 'M' : 'F';
            $attribuees[$qui] = $voix[$genre][$rang[$genre]++ % count($voix[$genre])];
        }

        // La narration prend une voix que personne n'a dans ce texte.
        $libres = array_values(array_diff(array_reverse([...$voix['M'], ...$voix['F']]), $attribuees));
        $narration = $libres[0] ?? $voix['F'][0];

        $sortie = [];
        $annonces = [];
        foreach ($tours as $tour) {
            $qui = $tour['qui'];
            if ($distribution['annoncer'] && $qui !== null && isset($attribuees[$qui]) && ! isset($annonces[$qui])) {
                $annonces[$qui] = true;
                $sortie[] = ['voix' => $narration, 'texte' => $this->annonce((string) $qui, $langue)];
            }
            $sortie[] = ['voix' => $attribuees[$qui ?? ''] ?? $narration, 'texte' => $tour['texte']];
        }

        return $sortie;
    }

    /**
     * Qui parle dans ce texte ? La relecture si elle existe, sinon les regles.
     *
     * @return array{genres: array<string, string>, tirets: bool, annoncer: bool, sans_titre?: bool}|null
     */
    private function distribution(string $texte): ?array
    {
        $relu = self::relus()[md5(trim($texte))] ?? null;
        if (is_array($relu)) {
            return ($relu['genres'] ?? []) === [] && empty($relu['tirets']) ? null : [
                'genres' => $relu['genres'] ?? [],
                'tirets' => (bool) ($relu['tirets'] ?? false),
                'annoncer' => (bool) ($relu['annoncer'] ?? false),
                'sans_titre' => (bool) ($relu['sans_titre'] ?? false),
            ];
        }

        preg_match_all('/'.self::DEBUT.'(\p{L}[^\r\n:：!?。！？]{0,34}?)'.self::FIN.'/u', $texte, $trouves);
        $noms = array_count_values(array_map('trim', $trouves[1] ?? []));
        $genres = [];
        foreach ($noms as $nom => $fois) {
            $genre = $this->genreDe((string) $nom);
            if ($genre !== null) {
                $genres[(string) $nom] = $genre;
            }
        }

        if ($genres === []) {
            $tours = $this->parTirets($texte);

            return count($tours) > 1 ? ['genres' => ['tiret-0' => 'F', 'tiret-1' => 'M'], 'tirets' => true, 'annoncer' => false] : null;
        }

        // Une fois le dialogue etabli, un nom inconnu qui revient en est un aussi.
        foreach ($noms as $nom => $fois) {
            if (! isset($genres[$nom]) && $fois > 1 && count(preg_split('/\s+/u', (string) $nom) ?: []) <= 3) {
                $genres[(string) $nom] = '?';
            }
        }

        // Un seul nom, au milieu d'un recit (« Anna : ... ») : pas un dialogue.
        if (count($genres) === 1 && ! preg_match('/^\W*'.preg_quote((string) array_key_first($genres), '/').self::FIN.'/u', trim($texte))) {
            return null;
        }

        // Sans indice, on alterne pour que les voix s'opposent.
        $dernier = 'M';
        foreach ($genres as $nom => $genre) {
            $genres[$nom] = $dernier = $genre === '?' ? ($dernier === 'M' ? 'F' : 'M') : $genre;
        }

        $numerotes = count(array_filter(array_keys($genres), fn ($n) => preg_match('/\d$/u', (string) $n)));
        $separes = array_sum(array_intersect_key($noms, $genres)) === count($genres);

        return ['genres' => $genres, 'tirets' => false, 'annoncer' => $numerotes > 1 && $separes];
    }

    /** F, M, « ? » pour un locuteur sans genre connu, null si ce n'est pas un locuteur. */
    private function genreDe(string $nom): ?string
    {
        $bas = mb_strtolower(trim($nom));
        if (preg_match('/^[a-h]$/u', $bas)) {
            return '?';
        }
        $mots = preg_split('/[\s.]+/u', $bas, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        if ($mots === [] || count($mots) > 3) {
            return null;
        }
        // « Anna sagt », « Marco dice » : du recit. Le deuxieme mot d'un locuteur
        // est un nom propre, une lettre ou un numero.
        $ecrits = preg_split('/[\s.]+/u', trim($nom), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        foreach (array_slice($ecrits, 1) as $mot) {
            if (! preg_match('/^(\p{Lu}|\d)/u', $mot)) {
                return null;
            }
        }

        return match (true) {
            in_array($mots[0], self::FEMMES, true) => 'F',
            in_array($mots[0], self::HOMMES, true) => 'M',
            in_array($mots[0], self::ROLES, true) => '?',
            default => null,
        };
    }

    /**
     * @param  list<string|int>  $noms
     * @return list<array{qui: ?string, texte: string}>
     */
    private function parEtiquettes(string $texte, array $noms): array
    {
        // Des messages numerotes (« 1. Atención… ») : le numero ouvre la ligne.
        if (array_filter($noms, fn ($n) => ! preg_match('/^\d+$/', (string) $n)) === []) {
            $morceaux = preg_split('/^\s*('.implode('|', $noms).')[.):]\s+/mu', trim($texte), -1, PREG_SPLIT_DELIM_CAPTURE) ?: [];

            return $this->enTours($morceaux);
        }

        // Les plus longs d'abord : « Signora Rossi » avant « Signora ».
        $noms = array_map('strval', $noms);
        usort($noms, fn ($a, $b) => mb_strlen($b) <=> mb_strlen($a));
        $motif = '/'.self::DEBUT.'('.implode('|', array_map(fn ($n) => preg_quote($n, '/'), $noms)).')'.self::FIN.'/u';

        return $this->enTours(preg_split($motif, trim($texte), -1, PREG_SPLIT_DELIM_CAPTURE) ?: []);
    }

    /**
     * @param  list<string>  $morceaux  texte, etiquette, texte, etiquette, texte...
     * @return list<array{qui: ?string, texte: string}>
     */
    private function enTours(array $morceaux): array
    {
        $tours = [];
        foreach ($morceaux as $i => $morceau) {
            if ($i % 2 === 1) {
                continue;
            }
            $dit = $this->propre($morceau);
            if ($dit !== '') {
                $tours[] = ['qui' => $i === 0 ? null : $morceaux[$i - 1], 'texte' => $dit];
            }
        }

        return count($morceaux) > 1 ? $tours : [];
    }

    /** @return list<array{qui: ?string, texte: string}> */
    private function parTirets(string $texte): array
    {
        $tours = [];
        $rang = 0;
        foreach (preg_split('/\R+/u', trim($texte)) ?: [] as $ligne) {
            if (preg_match('/^\s*[-—–]\s*(.+)$/u', $ligne, $trouve)) {
                $tours[] = ['qui' => 'tiret-'.($rang++ % 2), 'texte' => $this->propre($trouve[1])];
            } elseif (($dit = $this->propre($ligne)) !== '') {
                if ($tours !== []) {
                    $tours[count($tours) - 1]['texte'] .= ' '.$dit;
                } else {
                    $tours[] = ['qui' => null, 'texte' => $dit];
                }
            }
        }

        return $rang > 1 ? array_values(array_filter($tours, fn ($t) => $t['texte'] !== '')) : [];
    }

    /** Ce que dit la narration : « Nummer 1 », « Person A », ou le nom tel quel. */
    private function annonce(string $qui, string $langue): string
    {
        $mots = [
            'de' => ['Nummer', 'Person'], 'fr' => ['Numéro', 'Personne'], 'en' => ['Number', 'Person'],
            'es' => ['Número', 'Persona'], 'it' => ['Numero', 'Persona'], 'pt' => ['Número', 'Pessoa'],
        ][$langue] ?? null;

        return match (true) {
            in_array($langue, ['zh', 'ja'], true) => $qui.'。',
            $mots !== null && ctype_digit($qui) => $mots[0].' '.$qui.'.',
            $mots !== null && mb_strlen($qui) === 1 => $mots[1].' '.$qui.'.',
            default => $qui.'.',
        };
    }

    /** Sans didascalie (« (lacht) ») ni gras, sur une seule ligne. */
    private function propre(string $texte): string
    {
        $texte = preg_replace(['/^\s*[(\[][^)\]]{1,40}[)\]]\s*/u', '/\*\*/u', '/\s+/u'], ['', '', ' '], $texte) ?? $texte;
        $texte = trim($texte);

        return preg_match('/[\p{L}\p{N}]/u', $texte) ? $texte : '';
    }

    /** @return array<string, array<string, mixed>> */
    private static function relus(): array
    {
        if (self::$relus === null) {
            $fichier = database_path('data/voix-dialogues.json');
            self::$relus = is_file($fichier) ? (json_decode((string) file_get_contents($fichier), true) ?: []) : [];
        }

        return self::$relus;
    }
}
