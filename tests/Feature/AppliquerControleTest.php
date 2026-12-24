<?php

use App\Console\Commands\AppliquerControle;
use App\Models\Exam;
use App\Models\ExamSection;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\Language;
use App\Models\LanguageCenter;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    $langue = Language::create(['slug' => 'spanish', 'name' => 'Spanish', 'native_name' => 'Español', 'flag' => 'es']);
    $this->exam = Exam::create(['language_id' => $langue->id, 'slug' => 'dele', 'name' => 'DELE']);
    $section = ExamSection::create(['exam_id' => $this->exam->id, 'slug' => 'oral', 'name' => 'Oral', 'skill_type' => 'speaking']);
    $this->type = ExerciseType::create(['section_id' => $section->id, 'slug' => 'oral', 'name' => 'Oral', 'skill_type' => 'speaking', 'component_key' => 'speaking-recorder']);
    $this->exercice = Exercise::create([
        'exam_id' => $this->exam->id, 'exercise_type_id' => $this->type->id, 'center_id' => null, 'difficulty' => 'B1',
        'content' => ['instructions' => 'Ancienne'], 'questions' => [['id' => 'q', 'text' => 'Ancien texte', 'image_url' => 'https://example.com/a.jpg']],
    ]);
    $this->plan = fn (array $plan) => file_put_contents(database_path('data/controles/essai-test.json'), json_encode($plan));
    if (! is_dir(database_path('data/controles'))) {
        mkdir(database_path('data/controles'), 0755, true);
    }
});

afterEach(fn () => @unlink(database_path('data/controles/essai-test.json')));

test('une correction s applique une seule fois et garde l ancien etat', function () {
    ($this->plan)(['corrections' => [$this->exercice->id => [
        ['chemin' => 'questions.0.text', 'avant' => AppliquerControle::empreinte('Ancien texte'), 'apres' => 'Bon texte'],
        ['chemin' => 'questions.0.image_url', 'avant' => 'x', 'apres' => '/storage/a.webp', 'force' => true],
        ['chemin' => 'content.instructions', 'avant' => 'autre empreinte', 'apres' => 'Jamais'],
    ]]]);

    $this->artisan('prepla:appliquer-controle', ['nom' => 'essai-test', '--sec' => true])->assertSuccessful();
    expect($this->exercice->fresh()->questions[0]['text'])->toBe('Ancien texte');

    $this->artisan('prepla:appliquer-controle', ['nom' => 'essai-test'])->assertSuccessful();
    $frais = $this->exercice->fresh();
    expect($frais->questions[0]['text'])->toBe('Bon texte')
        ->and($frais->questions[0]['image_url'])->toBe('/storage/a.webp')
        ->and($frais->content['instructions'])->toBe('Ancienne')
        ->and(Storage::disk('local')->allFiles('sauvegardes'))->toHaveCount(1);

    $this->artisan('prepla:appliquer-controle', ['nom' => 'essai-test'])->expectsOutputToContain('0 correction(s)')->assertSuccessful();
});

test('un exercice de centre reste intact et un retrait marque le contenu', function () {
    $centre = LanguageCenter::create(['name' => 'Akwa', 'slug' => 'akwa', 'owner_email' => 'akwa@exemple.test', 'is_active' => true]);
    $prive = Exercise::create(['exam_id' => $this->exam->id, 'exercise_type_id' => $this->type->id, 'center_id' => $centre->id, 'difficulty' => 'B1', 'questions' => [], 'content' => ['instructions' => 'A nous']]);
    ($this->plan)(['retraits' => [$this->exercice->id => 'doublon', $prive->id => 'doublon']]);

    $this->artisan('prepla:appliquer-controle', ['nom' => 'essai-test'])->assertSuccessful();

    expect($this->exercice->fresh()->content[Exercise::CLE_RETRAIT]['raison'])->toBe('doublon')
        ->and($prive->fresh()->content)->toBe(['instructions' => 'A nous']);
});

test('un nouvel exercice reprend le type de ses freres et n est cree qu une fois', function () {
    ($this->plan)(['nouveaux' => [[
        'cle' => 'dele-essai', 'exam' => 'dele', 'component_key' => 'speaking-recorder', 'skill_type' => 'speaking', 'difficulty' => 'B1',
        'content' => ['instructions' => 'Describe la foto.'], 'questions' => [['id' => 'n1', 'text' => 'Describe']],
    ]]]);

    $this->artisan('prepla:appliquer-controle', ['nom' => 'essai-test'])->assertSuccessful();
    $this->artisan('prepla:appliquer-controle', ['nom' => 'essai-test'])->assertSuccessful();

    $neufs = Exercise::where('content', 'like', '%dele-essai%')->get();
    expect($neufs)->toHaveCount(1)->and($neufs[0]->exercise_type_id)->toBe($this->type->id);
});
