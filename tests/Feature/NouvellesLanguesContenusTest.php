<?php

use App\Models\Exam;
use App\Models\ExamSection;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\Language;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\AI\ExerciseGeneratorService;
use App\Services\AI\GrilleOfficielleEcrit;
use App\Services\AI\MistralService;
use App\Services\AI\PlacementTestService;
use App\Services\Content\ExerciseSchemaRegistry;
use App\Services\Content\OralStarter;
use App\Services\Content\PracticeAvailability;
use App\Services\Content\StarterPracticeLibrary;
use App\Services\ExerciseScoringService;
use Illuminate\Support\Facades\Http;

/**
 * Espagnol, italien et chinois : le test de niveau de secours, la serie
 * preparee (A1 a C2), l'oral des debutants et le generateur. Aucun appel a
 * une vraie IA : le fournisseur est remplace quand il le faut.
 */
beforeEach(function () {
    Http::preventStrayRequests();
    Http::fake();
});

const NLC_NOMS = [
    'spanish' => ['Espagnol', 'Español', 'es'],
    'italian' => ['Italien', 'Italiano', 'it'],
    'chinese' => ['Chinois', '中文', 'cn'],
];

function nlcLangue(string $slug): Language
{
    [$nom, $natif, $drapeau] = NLC_NOMS[$slug];

    return Language::firstOrCreate(['slug' => $slug], ['name' => $nom, 'native_name' => $natif, 'flag' => $drapeau]);
}

/** Un examen, une section, un type, dans la langue donnee. */
function nlcType(string $slug, string $composant = 'mcq', string $competence = 'reading'): array
{
    $exam = Exam::create(['language_id' => nlcLangue($slug)->id, 'slug' => 'nlc-'.Exam::count(), 'name' => 'Examen '.$slug]);
    $section = ExamSection::create([
        'exam_id' => $exam->id, 'slug' => $competence, 'name' => ucfirst($competence), 'skill_type' => $competence,
    ]);
    $type = ExerciseType::create([
        'section_id' => $section->id, 'slug' => $composant, 'name' => $composant,
        'skill_type' => $competence, 'component_key' => $composant,
    ]);

    return [$exam, $type];
}

function nlcPrive(object $objet, string $methode, mixed ...$arguments): mixed
{
    $m = new ReflectionMethod($objet, $methode);
    $m->setAccessible(true);

    return $m->invoke($objet, ...$arguments);
}

// ── Test de niveau de secours ─────────────────────────────────────────────

test('le test de niveau est servable par slug, code ISO et nom pour les trois langues', function () {
    $service = app(PlacementTestService::class);

    foreach (['spanish', 'es', 'Espagnol', 'Español', 'Spanish',
        'italian', 'it', 'Italien', 'Italiano', 'Italian',
        'chinese', 'zh', 'Chinois', '中文', 'Chinese', 'Chinois Mandarin'] as $nom) {
        expect($service->estServable($nom))->toBeTrue("langue : {$nom}");
    }
    expect($service->estServable('Portugais'))->toBeFalse();
});

test('le test de secours est entier et dans la langue visee', function (string $nom, string $slug) {
    $service = app(PlacementTestService::class);
    $test = nlcPrive($service, 'getFallbackFullTest', $nom, 'Examen');

    expect(array_column($test['section_a'], 'level'))
        ->toBe(['A0', 'A1', 'A1', 'A2', 'A2', 'B1', 'B1', 'B2', 'C1', 'C2']);

    $questions = array_merge($test['section_a'], $test['section_b']['questions']);
    foreach ($questions as $q) {
        expect($q['options'])->toHaveCount(4)
            ->and(array_unique($q['options']))->toHaveCount(4)
            ->and($q['correct_answer'])->toBeIn(['A', 'B', 'C', 'D']);
    }

    $lecture = array_values(array_filter($test['section_b']['questions'], fn ($q) => $q['skill'] === 'reading'));
    $ecoute = array_values(array_filter($test['section_b']['questions'], fn ($q) => $q['skill'] === 'listening'));
    expect($lecture)->toHaveCount(3)
        ->and($ecoute)->toHaveCount(3)
        ->and(trim($test['section_b']['passage']))->not->toBe('')
        ->and(trim($test['section_c']['prompt']))->not->toBe('');

    // Pas l'anglais du repli par defaut.
    expect($test['section_b']['passage'])->not->toContain('Technology')
        ->and($test['section_c']['prompt'])->not->toContain('Write about');

    if ($slug === 'chinese') {
        // Simplifie, et des nombres en caracteres dans le texte synthetise.
        expect(preg_match('/\p{Han}/u', $test['section_b']['passage']))->toBe(1)
            ->and(preg_match('/[0-9]/', $ecoute[0]['audio_text']))->toBe(0)
            ->and($test['section_b']['passage'])->not->toContain('們')
            ->and($test['section_b']['passage'])->not->toContain('過');
    }
})->with([
    'espagnol' => ['Espagnol', 'spanish'],
    'italien' => ['Italien', 'italian'],
    'chinois' => ['Chinois', 'chinese'],
]);

test('une redaction chinoise se compte en caracteres, sans plafonner le niveau au A2', function () {
    $service = app(PlacementTestService::class);
    $test = nlcPrive($service, 'getFallbackFullTest', 'Chinois', 'HSK');
    $questions = array_merge($test['section_a'], $test['section_b']['questions']);
    $justes = array_column($questions, 'correct_answer', 'id');

    // Environ deux cents caracteres, sans un seul espace.
    $copie = str_repeat('我认为社交媒体让我们和朋友保持联系，但是也浪费了很多时间。', 7);
    expect($service->evaluateFullLevel($questions, $justes, $copie))->toBe('C2');

    // Une copie trop courte reste plafonnee, comme dans les autres langues.
    expect($service->evaluateFullLevel($questions, $justes, '我喜欢手机。'))->toBe('A2');
});

test('le compte des mots d une redaction ne change pas pour les langues a espaces', function () {
    $service = app(PlacementTestService::class);

    expect(nlcPrive($service, 'nombreDeMots', 'Uno dos  tres cuatro'))->toBe(4)
        ->and(nlcPrive($service, 'nombreDeMots', ''))->toBe(0)
        ->and(nlcPrive($service, 'nombreDeMots', '我们明天去北京。'))->toBe(5);
});

test('une ecoute chinoise ecrite par l IA est gardee, et non remplacee par le secours', function () {
    $son = '喂，小李，我是王老师。明天上午的课改到下午两点了，地点不变，还是在三楼的教室。请你告诉班上的其他同学，谢谢！';
    $mock = Mockery::mock(MistralService::class);
    $mock->shouldReceive('chat')->once()->andReturn(json_encode([
        'section_a' => array_map(fn ($i) => ['id' => "a{$i}", 'level' => 'A1', 'text' => '选择', 'sentence' => "我___学生{$i}。",
            'options' => ['是', '有', '在', '很'], 'correct_answer' => 'A'], range(1, 10)),
        'section_b' => ['passage' => '科技改变了工作。', 'questions' => [
            ['id' => 'b1', 'level' => 'A2', 'text' => '这段话讲什么？', 'options' => ['科技', '做饭', '旅行', '体育'], 'correct_answer' => 'A'],
            ['id' => 'b2', 'level' => 'B1', 'text' => '什么改变了？', 'options' => ['工作', '天气', '学校', '家'], 'correct_answer' => 'A'],
        ]],
        'listening' => ['audio_text' => $son, 'questions' => [
            ['id' => 'l1', 'level' => 'A1', 'text' => '谁打的电话？', 'options' => ['小李', '王老师', '同学', '校长'], 'correct_answer' => 'B'],
            ['id' => 'l2', 'level' => 'A2', 'text' => '课改到几点？', 'options' => ['上午九点', '下午两点', '下午三点', '晚上七点'], 'correct_answer' => 'B'],
        ]],
        'section_c' => ['prompt' => '请写一篇短文。'],
    ], JSON_UNESCAPED_UNICODE));
    app()->instance(MistralService::class, $mock);

    $test = app(PlacementTestService::class)->generateFullTest('Chinois', '中文', 'HSK', 'Français');
    $ecoute = array_values(array_filter($test['section_b']['questions'], fn ($q) => $q['skill'] === 'listening'));

    expect($ecoute)->toHaveCount(2)
        ->and($ecoute[0]['audio_text'])->toBe($son);
});

// ── Serie preparee (A1 a C2) ───────────────────────────────────────────────

$casNouveaux = [];
foreach (['spanish', 'italian', 'chinese'] as $langue) {
    foreach (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as $niveau) {
        foreach (['mcq', 'gap-fill', 'matching'] as $composant) {
            $casNouveaux["{$langue} {$niveau} {$composant}"] = [$langue, $niveau, $composant];
        }
    }
}

test('la serie preparee couvre chaque niveau, avec une seule bonne reponse par question', function (string $langue, string $niveau, string $composant) {
    [$exam, $type] = nlcType($langue, $composant);
    $bibliotheque = app(StarterPracticeLibrary::class);
    $modele = $bibliotheque->template($exam, $type, $niveau);

    expect($modele)->toBeArray()
        ->and(trim($modele['title']))->not->toBe('')
        ->and(trim($modele['description']))->not->toBe('')
        ->and(trim($modele['content']['instructions']))->not->toBe('')
        ->and($modele['questions'])->toHaveCount(5);
    if ($composant === 'mcq') {
        expect(trim($modele['content']['passage'] ?? ''))->not->toBe('');
    }

    [$valide, $erreur, $questions] = ExerciseSchemaRegistry::validateQuestions($composant, $modele['questions']);
    expect($valide)->toBeTrue($erreur ?? '')
        ->and(array_unique(array_column($questions, 'id')))->toHaveCount(5);

    foreach ($questions as $q) {
        expect($q['type'])->toBe($composant)
            ->and(trim($q['explanation']))->not->toBe('');
        if ($composant === 'gap-fill') {
            expect(substr_count($q['text'], '___'))->toBe(1)
                ->and(preg_match('/\s/u', trim($q['correct_answer'])))->toBe(0)
                ->and(trim($q['correct_answer']))->not->toBe('');
        } else {
            expect($q['options'])->toHaveCount(4)
                ->and(array_unique($q['options']))->toHaveCount(4)
                ->and($q['correct_answer'])->toBeIn(['A', 'B', 'C', 'D']);
        }
    }

    // Corrigee sur place : tout juste vaut 5, tout faux vaut 0.
    $exercice = $bibliotheque->ensure($exam, $type, $niveau);
    $justes = [];
    $fausses = [];
    foreach ($exercice->questions as $q) {
        $justes[$q['id']] = $q['correct_answer'];
        $fausses[$q['id']] = $composant === 'gap-fill' ? 'reponse-fausse' : ($q['correct_answer'] === 'A' ? 'B' : 'A');
    }
    $correcteur = app(ExerciseScoringService::class);
    expect($correcteur->score($exercice, $justes)['score'])->toBe(5)
        ->and($correcteur->score($exercice, $fausses)['score'])->toBe(0)
        ->and($exercice->difficulty)->toBe($niveau)
        ->and($exercice->is_ai_generated)->toBeFalse();
})->with($casNouveaux);

test('la serie chinoise est en caracteres simplifies', function () {
    $catalogue = require resource_path('content/practice-starters/chinese.php');
    $tout = json_encode($catalogue, JSON_UNESCAPED_UNICODE);

    // Quelques caracteres traditionnels courants dont la forme simplifiee differe.
    foreach (['們', '這', '說', '學', '會', '過', '時', '國', '書', '車', '電', '話', '問', '題', '為', '對'] as $traditionnel) {
        expect($tout)->not->toContain($traditionnel);
    }
});

test('les titres de la serie preparee nomment la bonne langue', function () {
    foreach (['spanish' => 'Espagnol', 'italian' => 'Italien', 'chinese' => 'Chinois'] as $slug => $nom) {
        $catalogue = require resource_path("content/practice-starters/{$slug}.php");
        expect(array_keys($catalogue))->toBe(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
        foreach ($catalogue as $niveau => $types) {
            expect(array_keys($types))->toBe(['mcq', 'gap-fill', 'matching']);
            foreach ($types as $modele) {
                expect($modele['title'])->toStartWith("{$nom} {$niveau}");
            }
        }
    }
});

// ── Oral des debutants et disponibilite ───────────────────────────────────

test('l oral guide des debutants s installe en espagnol, italien et chinois', function (string $langue, string $libelle) {
    [$exam] = nlcType($langue);
    app(OralStarter::class)->ensure($exam, 'A1');

    $exercice = Exercise::where('catalog_key', "oral-introduction-v1:{$exam->id}:A1")->sole();
    expect($exercice->questions)->toHaveCount(3)
        ->and($exercice->questions[0]['text'])->toContain($libelle);

    // Au-dela du A2, rien n'est installe.
    app(OralStarter::class)->ensure($exam, 'B1');
    expect(Exercise::where('exam_id', $exam->id)->count())->toBe(1);
})->with([
    ['spanish', 'espagnol'],
    ['italian', 'italien'],
    ['chinese', 'chinois'],
]);

test('l oral prepare est annonce disponible pour un debutant des trois langues', function (string $langue) {
    [$exam] = nlcType($langue);
    $user = User::factory()->create();
    UserProfile::factory()->for($user)->create([
        'target_exam_id' => $exam->id, 'current_level' => 'A1', 'onboarding_completed_at' => now(),
    ]);

    expect(app(PracticeAvailability::class)->forUser($user->fresh())['speaking'])->toBeTrue();
})->with(['spanish', 'italian', 'chinese']);

// ── Generateur ─────────────────────────────────────────────────────────────

test('le generateur compte les caracteres chinois sans rien changer aux autres langues', function () {
    $generateur = app(ExerciseGeneratorService::class);

    expect(nlcPrive($generateur, 'compterMots', 'Er wohnt in Köln seit 2019.'))->toBe(Exercise::nombreDeMots('Er wohnt in Köln seit 2019.'))
        ->and(nlcPrive($generateur, 'compterMots', 'Vivo en Madrid desde hace años.'))->toBe(6)
        ->and(nlcPrive($generateur, 'compterMots', str_repeat('我们', 150)))->toBe(200)
        ->and(nlcPrive($generateur, 'compterMots', '我在HSK考试中得了二百分。'))->toBe(8);
});

test('le prompt chinois donne les longueurs en caracteres et exige le simplifie', function () {
    [$exam, $type] = nlcType('chinese');
    $prompt = nlcPrive(app(ExerciseGeneratorService::class), 'buildPrompt', $type, $exam, 'B1', 'Chinois', '中文');

    expect($prompt)->toContain('200-300 words, i.e. about 300-450 Chinese characters')
        ->and($prompt)->toContain('SIMPLIFIED characters')
        ->and($prompt)->toContain('B1 = HSK 3');

    // Rien de tout cela pour une autre langue.
    [$examEs, $typeEs] = nlcType('spanish');
    $promptEs = nlcPrive(app(ExerciseGeneratorService::class), 'buildPrompt', $typeEs, $examEs, 'B1', 'Espagnol', 'Español');
    expect($promptEs)->toContain('(200-300 words)')
        ->and($promptEs)->not->toContain('Chinese characters')
        ->and($promptEs)->not->toContain('SIMPLIFIED');
});

test('le prompt du chinois debutant exige des explications en francais et des trous sans la reponse en indice', function () {
    $generateur = app(ExerciseGeneratorService::class);

    [$exam, $type] = nlcType('chinese');
    $a1 = nlcPrive($generateur, 'buildPrompt', $type, $exam, 'A1', 'Chinois', '中文');
    expect($a1)->toContain('BEGINNER who cannot read Chinois')
        ->and($a1)->toContain('NEVER in Chinois');

    [$examTrous, $typeTrous] = nlcType('chinese', 'gap-fill');
    expect(nlcPrive($generateur, 'buildPrompt', $typeTrous, $examTrous, 'A1', 'Chinois', '中文'))
        ->toContain('NEVER put the answer word in parentheses');

    // Au B1, on explique en chinois : pas de consigne de debutant.
    expect(nlcPrive($generateur, 'buildPrompt', $type, $exam, 'B1', 'Chinois', '中文'))
        ->not->toContain('BEGINNER who cannot read');

    // Rien pour une langue latine.
    [$examEs, $typeEs] = nlcType('spanish', 'gap-fill');
    expect(nlcPrive($generateur, 'buildPrompt', $typeEs, $examEs, 'A1', 'Espagnol', 'Español'))
        ->not->toContain('BEGINNER who cannot read')
        ->not->toContain('NEVER put the answer word in parentheses');
});

test('un texte chinois de la bonne longueur n est pas refuse comme trop court', function () {
    [$exam, $type] = nlcType('chinese');
    // Trois cent soixante caracteres : deux cent quarante mots, un B1.
    $passage = str_repeat('小明每天早上坐地铁去公司上班。', 24);
    $qcm = fn (string $id) => [
        'id' => $id, 'type' => 'mcq', 'text' => "小明怎么去公司（{$id}）？",
        'options' => ['坐地铁', '开车', '骑自行车', '走路'], 'correct_answer' => 'A',
        'explanation' => '文中说他每天坐地铁去公司上班，所以选坐地铁。',
    ];
    $mock = Mockery::mock(MistralService::class);
    $mock->shouldReceive('chat')->andReturn(json_encode([
        'content' => ['passage' => $passage, 'instructions' => '请阅读短文，然后回答问题。'],
        'questions' => [$qcm('q1'), $qcm('q2'), $qcm('q3')],
    ], JSON_UNESCAPED_UNICODE));
    app()->instance(MistralService::class, $mock);

    $exercice = app(ExerciseGeneratorService::class)->generate($type, $exam, 'B1');

    expect($exercice->content['passage'])->toBe($passage);
});

test('un court texte chinois de HSK 1 est accepte au A1, pas au B1', function () {
    $generateur = app(ExerciseGeneratorService::class);
    [$exam, $type] = nlcType('chinese');
    // Soixante-dix caracteres, une lecture de HSK 1 : quarante-sept mots.
    $passage = str_repeat('我早上七点起床，', 8).'晚上十点睡觉。';
    $candidat = ['content' => ['passage' => $passage], 'questions' => [[
        'id' => 'q1', 'type' => 'mcq', 'text' => '他几点起床？', 'options' => ['七点', '八点', '九点', '十点'],
        'correct_answer' => 'A', 'explanation' => 'Le texte dit « 七点起床 » : il se lève à sept heures.',
    ]]];
    $trop = fn (string $niveau, ?ExerciseType $t = null) => collect(nlcPrive($generateur, 'defautsDeQualite', $candidat, $t ?? $type, $niveau, 'reading', null, null, 'Français'))
        ->contains(fn ($d) => str_starts_with($d, 'texte de'));

    expect($trop('A1'))->toBeFalse()
        ->and($trop('B1'))->toBeTrue();

    // Comme garnir-vivier le charge : la section sans son examen.
    $partiel = ExerciseType::with('section:id,slug')->find($type->id);
    expect($trop('A1', $partiel))->toBeFalse()
        ->and($trop('B1', $partiel))->toBeTrue();
});

test('les explications attendues en chinois ou en francais sont reconnues', function () {
    $generateur = app(ExerciseGeneratorService::class);
    $enChinois = [['explanation' => '文中说他每天坐地铁去公司上班，所以选坐地铁。']];
    $enFrancais = [['explanation' => 'Le texte dit qu’il prend le métro pour aller au travail, et il le fait tous les jours.']];
    $citationChinoise = [['explanation' => 'Le mot 地铁 désigne le métro, et la phrase dit qu’il le prend chaque jour.']];

    expect(nlcPrive($generateur, 'codeDeLangue', 'Chinois'))->toBe('zh')
        ->and(nlcPrive($generateur, 'codeDeLangue', '中文'))->toBe('zh')
        ->and(nlcPrive($generateur, 'codeDeLangue', 'Espagnol'))->toBe('es')
        ->and(nlcPrive($generateur, 'explicationsDansUneAutreLangue', $enChinois, 'Chinois'))->toBeNull()
        ->and(nlcPrive($generateur, 'explicationsDansUneAutreLangue', $enFrancais, 'Chinois'))->not->toBeNull()
        ->and(nlcPrive($generateur, 'explicationsDansUneAutreLangue', $citationChinoise, 'Français'))->toBeNull()
        ->and(nlcPrive($generateur, 'explicationsDansUneAutreLangue', $enChinois, 'Français'))->toBeNull()
        ->and(nlcPrive($generateur, 'explicationsDansUneAutreLangue', [['explanation' => str_repeat('文中说他每天坐地铁去公司上班。', 3)]], 'Français'))->not->toBeNull();
});

test('le vrai faux suit la langue de l examen', function (string $langue, array $libelles) {
    [$exam, $type] = nlcType($langue, 'true-false-ng');
    $generateur = app(ExerciseGeneratorService::class);

    $obtenus = nlcPrive($generateur, 'libellesVraiFaux', $type, $exam, null);
    expect($obtenus)->toBe($libelles);

    // « True » ecrit par le modele est reporte sur le libelle de l'examen.
    $questions = nlcPrive($generateur, 'appliquerLibellesVraiFaux', [['id' => 'q1', 'correct_answer' => 'True']], $obtenus);
    expect($questions[0]['correct_answer'])->toBe($libelles[0]);
})->with([
    ['spanish', ['Verdadero', 'Falso', 'No se menciona']],
    ['italian', ['Vero', 'Falso', 'Non menzionato']],
    ['chinese', ['对', '错', '文中没有提到']],
]);

test('les nouveaux examens n ont pas de grille officielle et ne cassent rien', function () {
    foreach (['DELE', 'SIELE', 'CILS', 'CELI', 'HSK'] as $examen) {
        expect(GrilleOfficielleEcrit::famille($examen))->toBeNull()
            ->and(GrilleOfficielleEcrit::calculer($examen, 6, []))->toBeNull();
    }
});

test('un oral qui demande de regarder une image absente est refuse, pas celui qui a son image', function () {
    $generateur = app(ExerciseGeneratorService::class);
    [$exam, $type] = nlcType('italian', 'speaking-recorder', 'speaking');
    $oral = fn (array $q) => ['content' => ['instructions' => 'Guarda l’immagine e immagina la situazione.'], 'questions' => [$q + [
        'id' => 'q1', 'type' => 'speaking-recorder', 'text' => 'Descrivi quello che vedi.', 'correct_answer' => null,
    ]]];
    $defauts = fn (array $candidat) => nlcPrive($generateur, 'defautsDeQualite', $candidat, $type, 'A2', 'speaking', null, null, 'Français');

    expect($defauts($oral([])))->toContain('consigne qui renvoie a une image absente')
        ->and($defauts($oral(['image_prompt' => 'a family at the beach'])))->not->toContain('consigne qui renvoie a une image absente');

    // Sans image demandee, rien a redire.
    $presentation = ['content' => ['instructions' => 'Presentati.'], 'questions' => [['id' => 'q1', 'type' => 'speaking-recorder', 'text' => 'Come ti chiami?', 'correct_answer' => null]]];
    expect($defauts($presentation))->not->toContain('consigne qui renvoie a une image absente');
});

test('un oral qui demande de resumer un texte absent est refuse', function () {
    $generateur = app(ExerciseGeneratorService::class);
    [$exam, $type] = nlcType('italian', 'speaking-recorder', 'speaking');
    $candidat = fn (array $contenu) => ['content' => $contenu + ['instructions' => 'Leggi attentamente il seguente testo. Poi riassumilo.'], 'questions' => [[
        'id' => 'q1', 'type' => 'speaking-recorder', 'text' => 'Riassumi il testo che hai appena letto.', 'correct_answer' => null,
    ]]];
    $defauts = fn (array $c) => nlcPrive($generateur, 'defautsDeQualite', $c, $type, 'B1', 'speaking', null, null, 'Français');

    expect($defauts($candidat([])))->toContain('consigne qui renvoie a un texte absent')
        ->and($defauts($candidat(['passage' => str_repeat('Marco vive a Napoli e lavora in un ristorante vicino al porto. ', 4)])))
        ->not->toContain('consigne qui renvoie a un texte absent');
});

test('les fausses alertes : une photo racontee ou un texte ecrit dans la question ne sont pas refuses', function () {
    $generateur = app(ExerciseGeneratorService::class);
    [$exam, $type] = nlcType('chinese', 'essay-editor', 'writing');
    $defauts = fn (array $c, string $skill = 'writing') => nlcPrive($generateur, 'defautsDeQualite', $c, $type, 'A2', $skill, null, null, 'Français');

    // « Maman a pris beaucoup de photos » : aucune image a regarder.
    $photoRacontee = ['content' => ['instructions' => '请仔细阅读下面的短文，然后写一段话。'], 'questions' => [[
        'id' => 'q1', 'type' => 'essay-editor', 'text' => '假期里，小明和他的家人去了北京。妈妈拍了很多照片。请写一段话。', 'correct_answer' => null,
    ]]];
    expect($defauts($photoRacontee))->not->toContain('consigne qui renvoie a une image absente');

    // Le texte a corriger est dans la question.
    $texteDansLaQuestion = ['content' => ['instructions' => 'Lisez le texte suivant et corrigez les erreurs.'], 'questions' => [[
        'id' => 'q1', 'type' => 'essay-editor', 'text' => str_repeat('Le week-end dernier, moi et mes amis avons décidé d’aller à la montagne. ', 5), 'correct_answer' => null,
    ]]];
    expect($defauts($texteDansLaQuestion))->not->toContain('consigne qui renvoie a un texte absent');
});

test('un message court ecrit dans la question et le mot context ne declenchent pas l alerte texte', function () {
    $generateur = app(ExerciseGeneratorService::class);
    [$exam, $type] = nlcType('spanish', 'essay-editor', 'writing');
    $defauts = fn (array $c) => nlcPrive($generateur, 'defautsDeQualite', $c, $type, 'A1', 'writing', null, null, 'Français');
    $message = ['content' => ['instructions' => 'Escribe un mensaje corto para responder al texto siguiente.'], 'questions' => [[
        'id' => 'q1', 'type' => 'essay-editor', 'text' => 'Tu amigo Luis te escribe esto: ¡Hola! Mañana voy al parque con mi perro. ¿Quieres venir? Luis. Responde a Luis con un mensaje corto.', 'correct_answer' => null,
    ]]];
    $contexte = ['content' => ['instructions' => 'Pay attention to the context clues in each sentence.'], 'questions' => [['id' => 'q1', 'type' => 'essay-editor', 'text' => 'I ___ at 6:30.', 'correct_answer' => null]]];

    expect($defauts($message))->not->toContain('consigne qui renvoie a un texte absent')
        ->and($defauts($contexte))->not->toContain('consigne qui renvoie a un texte absent');
});

test('un court texte de debutant est accepte dans toutes les langues, pas au B1', function () {
    $generateur = app(ExerciseGeneratorService::class);
    [$exam, $type] = nlcType('italian');
    // Quarante-cinq mots : une lecture de CELI Impatto.
    $passage = trim(str_repeat('Marco abita a Roma con la sua famiglia e lavora in un bar. ', 4)).' Il sabato va al mare.';
    $candidat = ['content' => ['passage' => $passage], 'questions' => [[
        'id' => 'q1', 'type' => 'mcq', 'text' => 'Dove abita Marco?', 'options' => ['Roma', 'Milano', 'Napoli', 'Torino'],
        'correct_answer' => 'A', 'explanation' => 'Le texte dit « abita a Roma ».',
    ]]];
    $trop = fn (string $niveau) => collect(nlcPrive($generateur, 'defautsDeQualite', $candidat, $type, $niveau, 'reading', null, null, 'Français'))
        ->contains(fn ($d) => str_starts_with($d, 'texte de'));

    expect($trop('A1'))->toBeFalse()
        ->and($trop('B1'))->toBeTrue();
});

test('les controles de l ecrit s appliquent aussi quand la section arrive sans sa competence (garnir-vivier)', function () {
    [$exam, $type] = nlcType('italian', 'essay-editor', 'writing');
    $reponse = json_encode([
        'content' => ['instructions' => 'Guarda l’immagine e descrivila in 20-40 parole.'],
        'questions' => [['id' => 'q1', 'type' => 'essay-editor', 'text' => 'Descrivi questa immagine.', 'correct_answer' => null]],
    ], JSON_UNESCAPED_UNICODE);
    $mock = Mockery::mock(MistralService::class);
    $mock->shouldReceive('chat')->andReturn($reponse);
    app()->instance(MistralService::class, $mock);

    // Comme garnir-vivier le charge.
    $partiel = ExerciseType::with('section:id,slug')->find($type->id);

    expect(fn () => app(ExerciseGeneratorService::class)->generate($partiel, $exam, 'A1'))
        ->toThrow(RuntimeException::class, 'consigne qui renvoie a une image absente');
});
