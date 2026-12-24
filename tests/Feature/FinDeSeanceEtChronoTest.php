<?php

use App\Models\Exam;
use App\Models\ExamSection;
use App\Models\Exercise;
use App\Models\ExerciseType;
use App\Models\Language;
use App\Models\LearningPathNode;
use App\Models\User;
use App\Models\UserProfile;
use App\Support\TempsReglementaire;

/**
 * Retours du centre FSZ : « Terminer la session » renvoyait a la derniere question
 * sans fin possible, et le chrono manquait ou etait trop court pour lire le texte.
 */
function seanceAllemande(array $section = []): array
{
    $language = Language::create(['slug' => 'german', 'name' => 'German', 'native_name' => 'Deutsch', 'flag' => 'de']);
    $exam = Exam::create(['language_id' => $language->id, 'slug' => 'goethe-b1', 'name' => 'Goethe B1']);
    $sec = ExamSection::create(array_merge(['exam_id' => $exam->id, 'slug' => 'lesen', 'name' => 'Lesen', 'skill_type' => 'reading'], $section));
    $type = ExerciseType::create(['section_id' => $sec->id, 'slug' => 'mcq', 'name' => 'MCQ', 'skill_type' => 'reading', 'component_key' => 'mcq']);
    $node = LearningPathNode::create(['exam_id' => $exam->id, 'sort_order' => 1, 'title' => 'Lesen', 'node_type' => 'lesson', 'level' => 'B1']);
    $exercise = Exercise::create([
        'exam_id' => $exam->id, 'exercise_type_id' => $type->id, 'exam_section_id' => $sec->id,
        'node_id' => $node->id, 'order_in_node' => 1, 'difficulty' => 'B1',
        'content' => ['passage' => trim(str_repeat('Das ist ein langer Text über die Stadt. ', 45))],
        'questions' => [
            ['id' => 'q1', 'type' => 'mcq', 'text' => 'Frage 1', 'options' => ['Ja', 'Nein'], 'correct_answer' => 'A'],
            ['id' => 'q2', 'type' => 'mcq', 'text' => 'Frage 2', 'options' => ['Ja', 'Nein'], 'correct_answer' => 'B'],
        ],
    ]);
    $user = User::factory()->create();
    UserProfile::factory()->for($user)->create(['target_exam_id' => $exam->id, 'current_level' => 'B1', 'onboarding_completed_at' => now()]);

    return [$user, $node, $exercise];
}

test('une seance terminee sans aucune reponse est enregistree au lieu de bloquer l eleve', function () {
    [$user, $node, $exercise] = seanceAllemande();

    $this->actingAs($user)->post(route('exercise.submit_session', $node), [
        'exercise_ids' => [$exercise->id],
        'time_spent' => 30,
    ])->assertSessionHasNoErrors()->assertRedirect();
});

test('le chrono suit le temps officiel et laisse le temps de lire le texte', function () {
    // 65 minutes pour 30 questions : environ 130 s par question.
    [, , $exercise] = seanceAllemande(['time_limit' => 65, 'question_count' => 30]);
    $chrono = TempsReglementaire::pour($exercise->load('exerciseType.section'));

    expect($chrono['officiel'])->toBeTrue()
        ->and($chrono['par_question'])->toBe(130)
        // 360 mots a 90 mots/min : 4 minutes de lecture.
        ->and($chrono['lecture'])->toBe(240)
        ->and($chrono['total'])->toBe(240 + 2 * 130);
});

test('sans temps officiel, le chrono garde un temps par defaut et le temps de lecture', function () {
    [, , $exercise] = seanceAllemande();
    $chrono = TempsReglementaire::pour($exercise->load('exerciseType.section'));

    expect($chrono['officiel'])->toBeFalse()
        ->and($chrono['par_question'])->toBe(75)
        ->and($chrono['lecture'])->toBe(240);
});

test('le chrono laisse entendre deux fois l enregistrement, compte une seule fois', function () {
    [, , $exercise] = seanceAllemande();
    $texte = trim(str_repeat('Wort ', 130));
    $exercise->content = [];
    $exercise->questions = [['id' => 'q1', 'audio_text' => $texte], ['id' => 'q2', 'audio_text' => $texte]];

    // 130 mots a 130 mots/min : une minute, entendue deux fois.
    expect(TempsReglementaire::pour($exercise->load('exerciseType.section'))['lecture'])->toBe(120);
});
