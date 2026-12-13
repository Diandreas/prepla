<?php

namespace App\Http\Controllers;

use App\Models\CurriculumSkeleton;
use App\Models\Exercise;
use App\Models\ExamSection;
use App\Models\ExerciseType;
use App\Models\LearningPathNode;
use App\Services\AI\ExerciseGeneratorService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use App\Support\Traduction;

/**
 * Examen de fin de palier.
 *
 * Un niveau s'achevait sans rien pour le consolider : on enchaînait sur le palier
 * suivant sans jamais vérifier que le précédent tenait. La promotion existait dans
 * le code depuis l'origine, mais rien ne l'appelait — la table des évaluations de
 * niveau est restée vide depuis l'ouverture, et un apprenant a pu boucler trente
 * objectifs en restant marqué débutant.
 *
 * L'examen est partagé par examen et par niveau : il porte sur le palier, pas sur le
 * parcours particulier d'un apprenant. Il est donc écrit une fois, puis resservi.
 */
class LevelExamController extends Controller
{
    /** Trois exercices, comme une séance ordinaire : assez pour juger, pas de quoi décourager. */
    private const TYPES = ['mcq', 'gap-fill', 'sentence-completion'];

    public function start(string $level, ExerciseGeneratorService $generator): RedirectResponse
    {
        $user = auth()->user();
        $profile = $user->profile?->load('targetExam.language');
        $exam = $profile?->targetExam;

        if (!$exam) {
            return redirect()->route('dashboard')->with('error', Traduction::t('Choisis d\'abord l\'examen que tu prépares.'));
        }

        $level = strtoupper($level);
        if (!in_array($level, CurriculumSkeleton::CEFR_LEVELS, true)) {
            return redirect()->route('dashboard');
        }

        $skeleton = CurriculumSkeleton::where('user_id', $user->id)->where('exam_id', $exam->id)->first();
        $pending = $skeleton?->pendingLevelExam();

        // On n'ouvre pas un examen dont le palier n'est pas fini : il sanctionnerait
        // un travail pas encore fait.
        if (!$pending || ($pending['level'] ?? null) !== $level) {
            return redirect()->route('dashboard')
                ->with('error', Traduction::t('Termine d\'abord les objectifs de ce niveau — l\'examen vient après.'));
        }

        $node = LearningPathNode::firstOrCreate(
            ['exam_id' => $exam->id, 'title' => "Examen de niveau {$level}"],
            [
                'chapter_name' => "Palier {$level}",
                'chapter_order' => 99,
                'sort_order' => 0,
                'description' => "Consolide tout le niveau {$level} avant de passer au suivant.",
                'node_type' => 'level_exam',
                'skill_type' => 'grammar',
                'xp_reward' => 60,
                'level' => $level,
            ]
        );

        if (Exercise::where('node_id', $node->id)->whereHas('exerciseType', fn ($q) => $q->where('skill_type', 'grammar'))->count() < count(self::TYPES)) {
            $this->writeExam($node, $exam, $level, $profile->native_language ?? 'Français', $generator);
        }

        if (Exercise::where('node_id', $node->id)->whereHas('exerciseType', fn ($q) => $q->where('skill_type', 'grammar'))->count() < count(self::TYPES)) {
            return redirect()->route('dashboard')
                ->with('error', Traduction::t('L\'examen de niveau n\'a pas pu être écrit. Réessaie dans quelques minutes.'));
        }

        return redirect()->route('node.start', $node);
    }

    /**
     * Répare uniquement les parties manquantes, sous verrou : jamais un examen partiel.
     */
    private function writeExam(LearningPathNode $node, $exam, string $level, string $nativeLanguage, ExerciseGeneratorService $generator): void
    {
        $verrou = Cache::lock("level-exam:{$exam->id}:{$level}", 360);
        if (!$verrou->get()) {
            return;
        }

        try {
            $skeleton = CurriculumSkeleton::where('user_id', auth()->id())->where('exam_id', $exam->id)->first();
            $concepts = collect($skeleton?->objectives ?? [])
                ->where('level', $level)->reject(fn ($o) => $o['is_level_exam'] ?? false)
                ->pluck('concept')->filter()->unique()->values()->all();
            foreach (self::TYPES as $index => $componentKey) {
                $order = $index + 1;
                $existingPart = Exercise::where('node_id', $node->id)->where('order_in_node', $order)->first();
                if ($existingPart?->exerciseType?->skill_type === 'grammar') {
                    continue;
                }
                $type = ExerciseType::where('component_key', $componentKey)
                    ->where('skill_type', 'grammar')
                    ->whereHas('section', fn ($q) => $q->where('exam_id', $exam->id))->first();
                if (!$type) {
                    // CEFR mastery checks are not a mock IELTS listening paper.
                    // Give every exam its own neutral, concept-focused types.
                    $section = ExamSection::firstOrCreate(
                        ['exam_id' => $exam->id, 'slug' => 'level-assessment'],
                        ['name' => 'Validation de niveau', 'skill_type' => 'grammar']
                    );
                    $type = ExerciseType::firstOrCreate(
                        ['section_id' => $section->id, 'component_key' => $componentKey],
                        ['slug' => $componentKey, 'name' => $componentKey, 'skill_type' => 'grammar']
                    );
                }

                try {
                    if (!$existingPart && app(\App\Services\Content\LevelExamLibrary::class)->ensure($node, $type, $order)) {
                        continue;
                    }
                    $exercise = $generator->generate($type, $exam, $level, [
                        'title' => "Examen de niveau {$level}",
                        'concept' => 'level_exam.' . strtolower($level),
                        'native_language' => $nativeLanguage,
                        'is_synthesis' => true,
                        'concepts_to_mix' => $concepts,
                    ]);
                    \Illuminate\Support\Facades\DB::transaction(function () use ($exercise, $node, $order, $existingPart) {
                        $exercise->update(['node_id' => $node->id, 'order_in_node' => $order]);
                        // Keep historical answers intact; only detach the legacy
                        // listening/reading part after its replacement succeeded.
                        $existingPart?->update(['node_id' => null]);
                    });
                } catch (\Throwable $e) {
                    // Un type qui échoue ne doit pas emporter l'examen entier.
                    Log::warning('Examen de niveau : un exercice manque', [
                        'level' => $level,
                        'type' => $componentKey,
                        'error' => $e->getMessage(),
                    ]);
                }
            }
        } finally {
            $verrou->release();
        }
    }
}
