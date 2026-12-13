<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\Exam;
use App\Models\LanguageCenter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Ouvrir son espace d'enseignant, sans passer par nous.
 *
 * L'espace enseignant existait déjà — classes, codes d'invitation, suivi des élèves,
 * devoirs — mais seul un super-administrateur pouvait créer le centre qui le porte.
 * Un professeur qui voulait suivre ses élèves devait donc nous écrire et attendre.
 * Il le crée maintenant lui-même, avec sa première classe et son code, en une étape.
 */
class TeacherSpaceController extends Controller
{
    public function show(Request $request): Response
    {
        abort_unless(\App\Support\MarqueInstance::ouvertureEspaces(), 404);
        $user = $request->user();

        return Inertia::render('teach/open', [
            // Un espace déjà ouvert : la page le dit. Un responsable peut en ouvrir
            // un autre — un second établissement, une autre ville —, un élève non.
            'existing' => $user->center()?->only(['id', 'name']),
            'peutOuvrirUnAutre' => $user->centerRole() === null || $user->isCenterStaff(),
            'role' => $user->centerRole(),
            // Sans le filtre d'un centre, a dessein : on ouvre ici un NOUVEL espace,
            // qui n'a encore retenu aucun examen. Les examens de l'espace courant
            // n'ont pas a limiter ceux du suivant.
            'exams' => Exam::proposables()->with('language:id,name')
                ->get(['id', 'name', 'language_id'])
                ->map(fn (Exam $exam) => [
                    'id' => $exam->id,
                    'name' => $exam->name,
                    'language' => $exam->language?->name,
                ]),
            'suggestedName' => trim(($user->name ? Str::of($user->name)->before(' ') . ' — ' : '') . 'Cours de langue'),
        ]);
    }

    public function store(Request $request)
    {
        abort_unless(\App\Support\MarqueInstance::ouvertureEspaces(), 404);
        $user = $request->user();

        // Un responsable ou un enseignant peut ouvrir un AUTRE espace — un second
        // établissement, une autre ville. Un élève non : il suit ses cours dans
        // son établissement, et en ouvrir un le ferait passer de l'autre côté.
        if (($existing = $user->center()) && ! $user->isCenterStaff()) {
            return redirect()->route('dashboard')
                ->with('error', "Tu suis déjà tes cours dans l'espace « {$existing->name} ».");
        }

        $validated = $request->validate([
            'name' => 'required|string|min:2|max:120',
            'exam_id' => 'nullable|exists:exams,id',
            'classroom_name' => 'required|string|min:2|max:120',
            'level' => 'nullable|string|max:10',
        ]);

        $center = DB::transaction(function () use ($request, $user, $validated) {
            $center = LanguageCenter::create([
                'name' => $validated['name'],
                'slug' => $this->uniqueSlug($validated['name']),
                'owner_email' => $user->email,
                'default_exam_id' => $validated['exam_id'] ?? null,
                'is_active' => true,
                // Ouvert sans nous : son personnel garde la limite du compte gratuit
                // pour son propre entrainement (voir EnsureExerciseQuota).
                'settings' => [LanguageCenter::LIBRE_SERVICE => true],
                'formule' => LanguageCenter::FORMULE_LIBRE_SERVICE,
            ]);

            // center_admin, et pas teacher : c'est son espace, il en gère les classes
            // et pourra y inviter d'autres professeurs.
            // Par le modele, et non members()->attach() : CenterUserObserver ouvre
            // ainsi la periode d'appartenance.
            \App\Models\CenterUser::create([
                'center_id' => $center->id,
                'user_id' => $user->id,
                'role' => 'center_admin',
                'joined_at' => now(),
            ]);

            $classroom = $center->classrooms()->create([
                'name' => $validated['classroom_name'],
                'level' => $validated['level'] ?? null,
                'exam_id' => $validated['exam_id'] ?? null,
                'invite_code' => Classroom::generateInviteCode(),
            ]);

            // L'enseignant est aussi membre de sa classe : le suivi par classe le
            // compte parmi ses encadrants, pas parmi ses élèves.
            $classroom->members()->attach($user->id, ['role_in_class' => 'teacher']);

            return $center;
        });

        // On entre dans l'espace qu'on vient d'ouvrir, pas dans l'ancien.
        $user->choisirCentre($center->id);

        return redirect()->route('center.dashboard')
            ->with('success', "Espace « {$center->name} » ouvert. Votre première classe a son code d'invitation.");
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'espace';
        $slug = $base;
        $suffix = 2;

        while (LanguageCenter::where('slug', $slug)->exists()) {
            $slug = $base . '-' . $suffix++;
        }

        return $slug;
    }
}
