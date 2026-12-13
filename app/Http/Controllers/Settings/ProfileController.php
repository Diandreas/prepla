<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

use App\Models\CurriculumSkeleton;
use App\Models\Exam;
use App\Models\Lesson;
use App\Models\LearningPathNode;
use App\Models\UserLearningProgress;
use Illuminate\Support\Facades\DB;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $profile = $user->profile?->load('targetExam.language');
        // Un eleve de centre ne voit que les examens que son centre propose.
        $exams = Exam::proposables($user->center())->with('language')->get();

        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'profile' => $profile,
            'exams' => $exams,
            // Centre en marque blanche : la carte « PrePla Plus » n'est pas montree.
            'offrePrePlaMasquee' => app(\App\Services\Center\Marque::class)->offrePrePlaMasquee($user),
        ]);
    }

    /**
     * Update the user's profile settings (name/email).
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return back();
    }

    /**
     * Update the user's exam/learning settings.
     */
    public function updateLearning(Request $request): RedirectResponse
    {
        // NOTE: current_level n'est PAS modifiable ici — il est défini par le test
        // de placement / l'onboarding. On l'ignore volontairement même s'il est posté.
        $validated = $request->validate([
            'target_exam_id' => ['nullable', 'exists:exams,id',
                new \App\Rules\ExamenDuCentre($request->user()->center(), $request->user()->profile?->target_exam_id)],
            'target_score' => 'nullable|numeric|min:0',
            'exam_date' => 'nullable|date',
            'interface_language' => ['nullable', 'string', \Illuminate\Validation\Rule::in(\App\Support\LanguesInterface::TOUTES)],
        ]);

        $user    = $request->user();
        $profile = $user->profile;

        $examChanged = $profile->target_exam_id != ($validated['target_exam_id'] ?? null);

        $profile->update($validated);

        if ($examChanged && $profile->target_exam_id) {
            // Reset all progress tied to the old exam
            DB::transaction(function () use ($user) {
                // Delete adaptive curriculum skeleton
                CurriculumSkeleton::where('user_id', $user->id)->delete();

                // Delete AI-generated lessons
                Lesson::where('user_id', $user->id)->delete();

                // Delete progress on all nodes for this user. Path nodes themselves are
                // shared per exam (they carry no owner), so they must stay in place.
                UserLearningProgress::where('user_id', $user->id)->delete();
            });

            $exam = Exam::find($profile->target_exam_id);
            app(\App\Services\AI\RoadmapGeneratorService::class)->generateForUser(
                $user,
                $exam,
                $profile->current_level ?? 'A1',
                $profile->exam_date
            );
        }

        return back()->with('status', 'settings-updated');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        // End any recurring web subscription before removing the account. Leaving the
        // Stripe subscription active would keep billing a user who can no longer log in.
        $subscription = $user->subscription('default');
        if ($subscription?->valid()) {
            $subscription->cancelNow();
        }

        // Web-push subscriptions use a polymorphic key and therefore do not cascade
        // automatically when the user row is deleted.
        $user->pushSubscriptions()->delete();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
