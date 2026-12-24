<?php

use App\Models\Exam;
use App\Models\ExamSection;
use App\Models\ExerciseType;
use App\Models\Language;
use App\Services\AI\ExerciseGeneratorService;
use App\Services\AI\MistralService;

/**
 * La validation écarte les questions structurellement cassées (options en double,
 * lettre de bonne réponse hors des options, texte-repère anglais). Restait qu'une
 * seule rescapée sur trois suffisait : l'apprenant recevait une série amputée sans
 * rien en savoir, et le second essai prévu pour ce cas n'était jamais tenté.
 */
function generationFixture(): array
{
    $language = Language::firstOrCreate(['slug' => 'german'], [
        'name' => 'German', 'native_name' => 'Deutsch', 'flag' => 'de',
    ]);
    $exam = Exam::create(['language_id' => $language->id, 'slug' => 'gen-quality', 'name' => 'Gen exam']);
    $section = ExamSection::create([
        'exam_id' => $exam->id, 'slug' => 'reading', 'name' => 'Reading', 'skill_type' => 'reading',
    ]);
    $type = ExerciseType::create([
        'section_id' => $section->id, 'slug' => 'mcq', 'name' => 'QCM',
        'skill_type' => 'reading', 'component_key' => 'mcq',
    ]);

    return [$exam, $type];
}

test('notes without editable blanks are rejected and regenerated', function () {
    [$exam, $type] = generationFixture();
    $type->update(['component_key' => 'note-completion']);
    $bad = ['id' => 'q1', 'type' => 'note-completion', 'notes' => [['label' => 'Routine', 'value' => 'Sarah wakes up']], 'correct_answers' => ['0' => 'wakes up'], 'explanations' => ['0' => 'Le texte le dit.']];
    $good = $bad;
    $good['notes'][0]['value'] = '';
    $this->mock(MistralService::class, function ($mock) use ($bad, $good) {
        $mock->shouldReceive('chat')->once()->ordered()->andReturn(mcqPayload([$bad]));
        $mock->shouldReceive('chat')->once()->ordered()->andReturn(mcqPayload([$good]));
    });
    expect(app(ExerciseGeneratorService::class)->generate($type, $exam)->questions[0]['notes'][0]['value'])->toBe('');
});

test('sentence tiles must match the answer including duplicate counts', function () {
    [$exam, $type] = generationFixture();
    $type->update(['component_key' => 'build-a-sentence']);
    $bad = ['id' => 'q1', 'type' => 'build-a-sentence', 'words' => ['I', 'finish', 'finish', 'early'], 'correct_answer' => 'I finish early.', 'explanation' => 'Sujet, verbe, puis adverbe.'];
    $good = $bad;
    $good['words'] = ['I', 'finish', 'early'];
    $this->mock(MistralService::class, function ($mock) use ($bad, $good) {
        $mock->shouldReceive('chat')->once()->ordered()->andReturn(mcqPayload([$bad]));
        $mock->shouldReceive('chat')->once()->ordered()->andReturn(mcqPayload([$good]));
    });
    expect(app(ExerciseGeneratorService::class)->generate($type, $exam)->questions[0]['words'])->toBe($good['words']);
});

function mcqPayload(array $questions): string
{
    return json_encode([
        // Un texte a la longueur d'un A2 (120 a 180 mots) : le generateur
        // refuse desormais un texte trop court pour le niveau.
        'content' => ['passage' => trim(str_repeat('Anna wohnt in Bonn und arbeitet jeden Tag im Büro. ', 14)), 'instructions' => 'Lies und antworte.'],
        'questions' => $questions,
    ]);
}

function goodQuestion(string $id): array
{
    return [
        'id' => $id, 'type' => 'mcq', 'text' => "Frage {$id}?",
        'options' => ['Bonn', 'Berlin', 'Hamburg', 'Köln'],
        'correct_answer' => 'A', 'explanation' => 'Der Text nennt Bonn.',
    ];
}

/** Lettre de bonne réponse hors des options : la question est insoluble. */
function brokenQuestion(string $id): array
{
    return [
        'id' => $id, 'type' => 'mcq', 'text' => "Frage {$id}?",
        'options' => ['Bonn', 'Berlin'],
        'correct_answer' => 'D', 'explanation' => 'Erklärung.',
    ];
}

test('le mélange conserve les images, les recherches et les crédits de chaque choix', function () {
    $service = app(ExerciseGeneratorService::class);
    $reorder = new ReflectionMethod($service, 'reorderChoices');
    $question = goodQuestion('q1');
    $keys = ['image_prompts', 'image_options', 'image_queries', 'image_prompts_urls', 'image_options_urls', 'image_credits'];
    foreach ($keys as $key) {
        $question[$key] = array_map(fn ($city) => $key.'-'.$city, $question['options']);
    }

    $mixed = $reorder->invoke($service, $question, [3, 2, 0, 1], 0);
    expect($mixed['correct_answer'])->toBe('C')
        ->and($mixed['options'][2])->toBe('Bonn');
    foreach ($keys as $key) {
        expect($mixed[$key])->toBe(array_map(fn ($city) => $key.'-'.$city, $mixed['options']));
    }

    array_pop($question['image_credits']);
    $mixed = $reorder->invoke($service, $question, [3, 2, 0, 1], 0);
    expect($mixed['image_credits'])->toBe(['', 'image_credits-Hamburg', 'image_credits-Bonn', 'image_credits-Berlin']);

    array_pop($question['image_prompts_urls']);
    $shuffled = (new ReflectionMethod($service, 'shuffleOptions'))->invoke($service, [$question]);
    expect($shuffled)->toBe([$question]);
});

test('une lettre citée reste celle du choix après normalisation et mélange', function (string $explication) {
    $service = app(ExerciseGeneratorService::class);
    $question = [
        'options' => ['B. Berlin', 'A. Bonn'],
        'image_prompts_urls' => ['/berlin.webp', '/bonn.webp'],
        'image_credits' => ['Berlin'],
        'correct_answer' => 'A',
        'explanation' => $explication,
    ];
    $normalized = (new ReflectionMethod($service, 'normalizeOptionLetters'))->invoke($service, [$question]);
    $shuffled = (new ReflectionMethod($service, 'shuffleOptions'))->invoke($service, $normalized);
    expect($shuffled[0]['options'])->toBe(['Bonn', 'Berlin'])
        ->and($shuffled[0]['image_prompts_urls'])->toBe(['/bonn.webp', '/berlin.webp'])
        ->and($shuffled[0]['image_credits'])->toBe(['', 'Berlin'])
        ->and($shuffled[0]['correct_answer'])->toBe('A')
        ->and($shuffled[0]['explanation'])->toBe($explication);
})->with(['La réponse A montre Bonn.', '选项A是正确的。', 'La opción B muestra Berlín.', 'A montre Bonn.', 'A es la respuesta correcta.', 'A corrisponde alla prima foto.']);

test('un niveau ou l’article anglais « A » ne passe pas pour une lettre de choix', function (string $texte, bool $lettre) {
    $service = app(ExerciseGeneratorService::class);
    $question = ['options' => ['un', 'deux', 'trois', 'quatre'], 'text' => $texte];
    expect((new ReflectionMethod($service, 'mentionsChoiceLetter'))->invoke($service, $question))->toBe($lettre);
})->with([
    ['A man is reading in the park.', false], ['Un texte de niveau A1 ou B2.', false],
    ['Option A is the best answer.', true], ['A is the right answer.', true], ['The answer is B.', true],
]);

test('une adresse d’image inventée ne compte pas comme une image', function () {
    $m = new ReflectionMethod(ExerciseGeneratorService::class, 'estUneVraieImage');
    $service = app(ExerciseGeneratorService::class);
    expect($m->invoke($service, 'https://example.com/photo.jpg'))->toBeFalse()
        ->and($m->invoke($service, null))->toBeFalse()
        ->and($m->invoke($service, '/storage/exercise-images/a.webp'))->toBeTrue();
});

test('une permutation nécessaire mais impossible écarte seulement la question ambiguë', function () {
    $service = app(ExerciseGeneratorService::class);
    $question = [
        'options' => ['B. Berlin', 'A. Bonn'],
        'image_prompts_urls' => ['/berlin.webp'],
        'correct_answer' => 'A',
        'explanation' => 'A montre Bonn.',
    ];
    $normalized = (new ReflectionMethod($service, 'normalizeOptionLetters'))->invoke($service, [$question, goodQuestion('q2')]);
    expect($normalized)->toBe([goodQuestion('q2')]);
});

test('une serie amputee declenche un second essai au lieu d etre servie telle quelle', function () {
    [$exam, $type] = generationFixture();

    $this->mock(MistralService::class, function ($mock) {
        // Premier essai : deux questions sur trois sont insolubles.
        $mock->shouldReceive('chat')->once()->andReturn(mcqPayload([
            goodQuestion('q1'), brokenQuestion('q2'), brokenQuestion('q3'),
        ]));
        // Second essai : série complète.
        $mock->shouldReceive('chat')->once()->andReturn(mcqPayload([
            goodQuestion('q1'), goodQuestion('q2'), goodQuestion('q3'),
        ]));
    });

    $exercise = app(ExerciseGeneratorService::class)->generate($type, $exam, 'A2');

    expect($exercise->questions)->toHaveCount(3);
});

test('au dernier essai, une seule question vaut mieux que rien', function () {
    [$exam, $type] = generationFixture();

    $this->mock(MistralService::class, function ($mock) {
        $mock->shouldReceive('chat')->twice()->andReturn(mcqPayload([
            goodQuestion('q1'), brokenQuestion('q2'), brokenQuestion('q3'),
        ]));
    });

    $exercise = app(ExerciseGeneratorService::class)->generate($type, $exam, 'A2');

    expect($exercise->questions)->toHaveCount(1);
});

test('une serie deja valide ne coute pas un appel de plus', function () {
    [$exam, $type] = generationFixture();

    $this->mock(MistralService::class, function ($mock) {
        $mock->shouldReceive('chat')->once()->andReturn(mcqPayload([
            goodQuestion('q1'), goodQuestion('q2'), goodQuestion('q3'),
        ]));
    });

    $exercise = app(ExerciseGeneratorService::class)->generate($type, $exam, 'A2');

    expect($exercise->questions)->toHaveCount(3);
});
