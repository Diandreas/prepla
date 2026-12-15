<?php

namespace App\Http\Controllers;

use App\Models\Exam;
use App\Models\ExerciseType;
use App\Services\AI\ExerciseGeneratorService;
use App\Services\AI\WritingCorrectorService;
use App\Services\AI\ExplainerService;
use App\Services\AI\MistralService;
use App\Support\Traduction;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AiToolsController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('ai-tools/index');
    }

    public function generator(): Response
    {
        // Les examens du centre de la personne, s'il en a retenu.
        $exams = Exam::proposables(auth()->user()->center())->with(['language', 'sections.exerciseTypes'])->get();
        $profile = auth()->user()->profile;

        return Inertia::render('ai-tools/generator', [
            'exams' => $exams,
            'targetExamId' => $profile?->target_exam_id,
            'userLevel' => $profile?->current_level,
        ]);
    }

    public function generateExercise(Request $request, ExerciseGeneratorService $generator)
    {
        $validated = $request->validate([
            'exam_id' => 'required|exists:exams,id',
            'exercise_type_ids' => 'required|array',
            'exercise_type_ids.*' => 'exists:exercise_types,id',
            'difficulty' => 'required|in:A1,A2,B1,B2,C1,C2',
        ]);

        $exam = Exam::findOrFail($validated['exam_id']);
        $exercises = $generator->generateBatch($validated['exercise_type_ids'], $exam, $validated['difficulty']);

        \App\Services\Billing\OffrePrePla::noter($request->user(), \App\Services\Billing\OffrePrePla::OUTIL);

        // Load relationships for the results page
        foreach($exercises as $ex) {
            $ex->load('exerciseType');
        }

        return Inertia::render('ai-tools/batch-results', [
            'exercises' => $exercises,
            'exam' => $exam->load('language'),
            'difficulty' => $validated['difficulty'],
        ]);
    }

    public function writingCorrector(): Response
    {
        return Inertia::render('ai-tools/writing-corrector');
    }

    public function submitWriting(Request $request, WritingCorrectorService $corrector)
    {
        $validated = $request->validate([
            'text' => 'required|string|min:10',
            'task_description' => 'nullable|string',
        ]);

        $profile = $request->user()->profile?->loadMissing('targetExam');
        $nativeLanguage = $profile?->native_language ?: 'Français';
        $examType = $profile?->targetExam?->name ?: 'language proficiency';

        $result = $corrector->correct(
            $validated['text'],
            $validated['task_description'] ?? '',
            $examType,
            $nativeLanguage,
            $profile?->current_level,
        );

        // Keep the submitted text so the result page can render it with inline
        // highlights on each corrected span.
        $result['submitted_text'] = $validated['text'];

        // CE QUE LA REDACTION APPREND SUR L'APPRENANT. Un enseignant qui voit
        // un vocabulaire pauvre dans une copie met du vocabulaire au programme ;
        // l'application affichait la correction puis l'oubliait. Les fautes
        // deviennent des erreurs memorisees, qui rejoignent la revision espacee
        // et les reprises que le parcours insere deja a partir des categories.
        $categories = app(\App\Services\Content\ErreursDeRedaction::class)
            ->memoriser($request->user(), $result['corrections'] ?? [], $validated['text']);

        if ($categories !== []) {
            app(\App\Services\Curriculum\CurriculumPlannerService::class)->reassess($request->user());
        }

        \App\Services\Billing\OffrePrePla::noter($request->user(), \App\Services\Billing\OffrePrePla::OUTIL);

        return back()->with('correction', $result);
    }

    public function extractWritingImage(Request $request, MistralService $mistral)
    {
        $validated = $request->validate([
            'image' => 'required|image|mimes:jpeg,jpg,png,webp|max:8192',
        ]);

        $file = $request->file('image');
        $dataUrl = 'data:' . $file->getMimeType() . ';base64,' . base64_encode(
            file_get_contents($file->getRealPath())
        );

        $text = $mistral->ocr($dataUrl);

        if ($text === null) {
            return response()->json([
                'error' => Traduction::t('Impossible de lire le texte sur l\'image. Réessayez avec une photo plus nette et bien cadrée.'),
            ], 422);
        }

        return response()->json(['text' => $text]);
    }

    public function explainer(): Response
    {
        $user = auth()->user();
        $profile = $user->profile?->loadMissing('targetExam.language');
        return Inertia::render('ai-tools/explainer', [
            'tutorContext' => [
                'userId' => $user->id,
                'examId' => $profile?->target_exam_id,
                'practiceLanguage' => $profile?->targetExam?->language?->name,
                'explanationLanguage' => $profile?->native_language ?: 'Français',
                'level' => $profile?->current_level,
            ],
        ]);
    }

    public function askExplainer(Request $request, ExplainerService $explainer)
    {
        $validated = $request->validate([
            'messages' => 'required|array',
            'messages.*.role' => 'required|in:user,assistant',
            'messages.*.content' => 'required|string',
        ]);

        $response = $explainer->chat($validated['messages'], $request->user());

        if ($response === null) {
            return response()->json([
                'error' => Traduction::t('Le tuteur est temporairement indisponible. Réessaie dans quelques instants.'),
            ], 503);
        }

        \App\Services\Billing\OffrePrePla::noter($request->user(), \App\Services\Billing\OffrePrePla::OUTIL);

        return response()->json(['reply' => $response]);
    }

    public function transcribeTutor(Request $request, \App\Services\AI\DeepgramSttService $stt)
    {
        $request->validate(['audio' => 'required|file|mimes:mp3,wav,webm,ogg,m4a,mp4,mpga|max:10240']);
        // The learner may explain a problem in their native OR target language.
        $text = $stt->transcribe($request->file('audio'), null);
        if ($text === null) return response()->json(['error' => Traduction::t('La transcription est indisponible. Réessaie ou écris ta question.')], 503);
        if (trim($text) === '') return response()->json(['error' => Traduction::t('Aucune parole reconnue. Rapproche-toi du micro et réessaie.')], 422);
        return response()->json(['text' => $text]);
    }

    public function recommendations(): Response
    {
        $profile = auth()->user()->profile?->load('targetExam.language');
        $recentAttempts = auth()->user()->exerciseAttempts()
            ->with('exercise.exerciseType')
            ->latest()
            ->take(10)
            ->get();

        return Inertia::render('ai-tools/recommendations', [
            'profile' => $profile,
            'recentAttempts' => $recentAttempts,
        ]);
    }
}
