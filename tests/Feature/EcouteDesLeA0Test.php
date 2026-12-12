<?php

use App\Models\Exam;
use App\Models\ExamSection;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\Language;
use App\Models\LearningPathNode;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\AI\ExerciseGeneratorService;
use App\Services\AI\TtsAudioGenerator;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;

/*
 * Un debutant doit entendre la langue a chaque seance de son parcours, des le
 * A0 : les exercices deja ecrits du noeud sortaient souvent tous en lecture.
 */
function noeudDebutantAvecTroisLectures(bool $avecEcouteDisponible): array
{
    $langue = Language::create(['slug' => 'spanish', 'name' => 'Espagnol', 'native_name' => 'Español', 'flag' => '🇪🇸']);
    $examen = Exam::create(['language_id' => $langue->id, 'slug' => 'dele-test', 'name' => 'DELE']);
    $section = ExamSection::create(['exam_id' => $examen->id, 'slug' => 'comprension', 'name' => 'Comprensión', 'skill_type' => 'reading']);
    $lecture = ExerciseType::create(['section_id' => $section->id, 'slug' => 'mcq', 'name' => 'QCM', 'skill_type' => 'reading', 'component_key' => 'mcq']);
    $ecoute = ExerciseType::create(['section_id' => $section->id, 'slug' => 'mcq-ecoute', 'name' => 'Écoute', 'skill_type' => 'listening', 'component_key' => 'mcq']);
    $noeud = LearningPathNode::create(['exam_id' => $examen->id, 'sort_order' => 1, 'title' => 'Saludos', 'node_type' => 'lesson', 'level' => 'A1']);

    $qcm = [['id' => 'q1', 'type' => 'mcq', 'text' => '¿Hola?', 'options' => ['Sí', 'No'], 'correct_answer' => 'A', 'explanation' => 'Oui.']];
    foreach ([1, 2, 3] as $ordre) {
        Exercise::create([
            'exam_id' => $examen->id, 'exercise_type_id' => $lecture->id, 'exam_section_id' => $section->id,
            'node_id' => $noeud->id, 'order_in_node' => $ordre, 'difficulty' => 'A1', 'content' => [], 'questions' => $qcm,
        ]);
    }

    $exerciceEcoute = $avecEcouteDisponible ? Exercise::create([
        'exam_id' => $examen->id, 'exercise_type_id' => $ecoute->id, 'exam_section_id' => $section->id,
        'difficulty' => 'A1', 'content' => ['audio_text' => 'Hola, me llamo Ana.', 'audio_url' => 'https://exemple.test/a.mp3'],
        'questions' => $qcm,
    ]) : null;

    return [$examen, $noeud, $exerciceEcoute];
}

function apprenantDebutant(Exam $examen, array $preferences = []): User
{
    $user = User::factory()->create();
    UserProfile::factory()->for($user)->create([
        'target_exam_id' => $examen->id, 'current_level' => 'A0', 'onboarding_completed_at' => now(),
        'learning_preferences' => $preferences ?: null,
    ]);

    return $user;
}

beforeEach(function () {
    Http::preventStrayRequests();
    $this->mock(ExerciseGeneratorService::class, fn ($mock) => $mock->shouldNotReceive('generate'));
    $this->mock(TtsAudioGenerator::class, function ($mock) {
        $mock->shouldReceive('generate')->andReturnNull();
        $mock->shouldReceive('generateForQuestion')->andReturnNull();
        $mock->shouldReceive('defaultVoiceFor')->andReturn('aura-2-carina-es');
    });
});

test('une seance de debutant sans ecoute recoit une ecoute prete du meme niveau', function () {
    [$examen, $noeud, $ecoute] = noeudDebutantAvecTroisLectures(true);

    $this->actingAs(apprenantDebutant($examen))->get(route('node.start', $noeud))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->has('exercises', 3)
            ->where('exercises', fn ($exercices) => collect($exercices)->pluck('id')->contains($ecoute->id)));
});

test('l apprenant qui a coupe le son ne recoit pas d ecoute', function () {
    [$examen, $noeud, $ecoute] = noeudDebutantAvecTroisLectures(true);

    $this->actingAs(apprenantDebutant($examen, ['audio_enabled' => false]))->get(route('node.start', $noeud))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('exercises', fn ($exercices) => ! collect($exercices)->pluck('id')->contains($ecoute->id)));
});

test('sans ecoute prete, la seance reste celle du noeud', function () {
    [$examen, $noeud] = noeudDebutantAvecTroisLectures(false);

    $this->actingAs(apprenantDebutant($examen))->get(route('node.start', $noeud))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->has('exercises', 3));
});
