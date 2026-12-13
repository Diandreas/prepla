<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\Exam;
use App\Models\LanguageCenter;
use App\Models\TeacherInvitation;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Inviter un enseignant par un lien, plutôt que de lui fabriquer un compte.
 *
 * Fabriquer le compte obligeait à choisir son mot de passe à sa place, puis à se le
 * passer par messagerie : un identifiant de quelqu'un d'autre, connu de plusieurs
 * personnes, et qu'il faut penser à changer. Le lien évite tout cela — il choisit
 * son mot de passe, et son espace l'attend déjà monté.
 */
class TeacherInvitationController extends Controller
{
    /** Qui peut inviter : l'équipe, et un responsable d'espace pour ses collègues. */
    private function assertMayInvite(User $user): void
    {
        abort_unless($user->isSuperAdmin() || $user->centerRole() === 'center_admin', 403);
    }

    public function index(Request $request): Response
    {
        $this->assertMayInvite($request->user());

        return Inertia::render('teach/invitations', [
            'invitations' => TeacherInvitation::with('center:id,name')
                ->where('invited_by', $request->user()->id)
                ->latest()
                ->limit(25)
                ->get()
                ->map(fn (TeacherInvitation $invitation) => [
                    'id' => $invitation->id,
                    'name' => $invitation->name,
                    'email' => $invitation->email,
                    'space' => $invitation->center?->name ?? $invitation->space_name,
                    'accepted_at' => $invitation->accepted_at?->translatedFormat('d M Y'),
                    'expires_at' => $invitation->expires_at->translatedFormat('d M Y'),
                    'usable' => $invitation->isUsable(),
                ]),
            // Un responsable d'espace invite DANS son espace ; l'équipe en ouvre un.
            'ownCenter' => $request->user()->isSuperAdmin() ? null : $request->user()->center()?->only(['id', 'name']),
            // Un responsable n'invite que sur les examens que son centre propose.
            'exams' => Exam::proposables($request->user()->isSuperAdmin() ? null : $request->user()->center())
                ->with('language:id,name')->get(['id', 'name', 'language_id'])
                ->map(fn (Exam $exam) => ['id' => $exam->id, 'name' => $exam->name, 'language' => $exam->language?->name]),
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $this->assertMayInvite($user);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            // Une adresse deja inscrite n'est plus refusee d'office : une
            // enseignante d'un autre centre rejoint le sien par ce lien, d'un
            // clic. Seuls restent interdits un compte d'eleve, et quelqu'un qui
            // fait deja partie du centre.
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', function (string $attribut, mixed $valeur, \Closure $echec) use ($user) {
                $existant = User::where('email', $valeur)->first();
                if (! $existant) {
                    return;
                }
                if ($existant->centers()->wherePivot('role', 'student')->exists()) {
                    $echec("Ce compte est celui d'un élève : il ne peut pas être invité comme enseignant.");
                } elseif (($centre = $user->center()) && $existant->centers()->where('language_centers.id', $centre->id)->exists()) {
                    $echec('Cette personne fait déjà partie de votre centre.');
                }
            }],
            'exam_id' => 'nullable|exists:exams,id',
            'space_name' => 'nullable|string|max:120',
            'classroom_name' => 'required|string|max:120',
            'level' => 'nullable|string|max:10',
        ]);

        $center = $user->isSuperAdmin() ? null : $user->center();

        [$invitation, $plainToken] = TeacherInvitation::issue([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'center_id' => $center?->id,
            'role' => $center ? 'teacher' : 'center_admin',
            'space_name' => $validated['space_name'] ?? ($validated['name'] . ' — cours de langue'),
            'classroom_name' => $validated['classroom_name'],
            'level' => $validated['level'] ?? null,
            'exam_id' => $validated['exam_id'] ?? null,
            'invited_by' => $user->id,
        ]);

        // Le lien complet n'existe qu'ici : la base n'en garde qu'une empreinte.
        return back()
            // Sur l'adresse du centre s'il en a une (lot B) : l'invite entre chez lui.
            ->with('invitationLink', \App\Support\UrlDuCentre::route($center, 'teach.invitation.show', $plainToken))
            ->with('success', "Lien d'invitation prêt pour {$invitation->name}.");
    }

    public function show(string $token): Response
    {
        $invitation = TeacherInvitation::findUsable($token);

        // Un enseignant deja inscrit — qui rejoint un second centre — n'a ni compte
        // a creer ni mot de passe a choisir. Le lien ne marchait pourtant que pour
        // un compte neuf : il butait sur « un compte existe deja ».
        $compteExistant = $invitation && User::where('email', $invitation->email)->exists();
        $connecteCommeInvite = $invitation && $this->estLInvite(auth()->user(), $invitation);

        // Apres la connexion, on revient ici pour rejoindre l'espace.
        if ($compteExistant && ! $connecteCommeInvite) {
            session()->put('url.intended', route('teach.invitation.show', $token));
        }

        return Inertia::render('teach/invitation', [
            'token' => $token,
            'invitation' => $invitation ? [
                'name' => $invitation->name,
                'email' => $invitation->email,
                'space' => $invitation->center?->name ?? $invitation->space_name,
                'classroom' => $invitation->classroom_name,
                'joins_existing' => $invitation->joinsExistingSpace(),
                'compte_existant' => $compteExistant,
                'connecte_comme_invite' => $connecteCommeInvite,
            ] : null,
            // La page est publique : la personne invitee voit la marque du centre
            // qui l'invite (la donnee partagee « marque » est remplacee ici).
            'marque' => app(\App\Services\Center\Marque::class)->pourCentre($invitation?->center),
        ]);
    }

    private function estLInvite(?User $user, TeacherInvitation $invitation): bool
    {
        return $user !== null && strcasecmp(trim($user->email), trim($invitation->email)) === 0;
    }

    /**
     * Rejoindre l'espace avec le compte qu'on a deja : un enseignant qui encadre
     * un centre et en rejoint un second.
     */
    private function rejoindreAvecSonCompte(User $user, TeacherInvitation $invitation)
    {
        // Un eleve suit ses cours dans son etablissement : il ne passe pas de
        // l'autre cote dans un autre, par une invitation qui ne lui etait pas
        // destinee comme eleve.
        if ($user->centers()->wherePivot('role', 'student')->exists()) {
            return redirect()->route('dashboard')
                ->with('error', "Ce compte est inscrit comme élève : il ne peut pas encadrer un espace. Écris-nous si c'est une erreur.");
        }

        $center = DB::transaction(function () use ($user, $invitation) {
            $center = $invitation->center ?? LanguageCenter::create([
                'name' => $invitation->space_name ?: ($invitation->name . ' — cours de langue'),
                'slug' => $this->uniqueSlug($invitation->space_name ?: $invitation->name),
                'owner_email' => $invitation->email,
                'default_exam_id' => $invitation->exam_id,
                'is_active' => true,
            ]);

            // Deja membre de ce centre : on n'ajoute pas une seconde appartenance.
            \App\Models\CenterUser::firstOrCreate(
                ['center_id' => $center->id, 'user_id' => $user->id],
                ['role' => $invitation->role, 'joined_at' => now()],
            );

            if (trim((string) $invitation->classroom_name) !== '') {
                $classroom = $center->classrooms()->create([
                    'name' => $invitation->classroom_name,
                    'level' => $invitation->level,
                    'exam_id' => $invitation->exam_id,
                    'invite_code' => Classroom::generateInviteCode(),
                ]);
                $classroom->members()->syncWithoutDetaching([$user->id => ['role_in_class' => 'teacher']]);
            }

            $invitation->update(['accepted_at' => now()]);

            return $center;
        });

        // On entre dans l'espace qu'on vient de rejoindre, pas dans l'ancien.
        $user->choisirCentre($center->id);

        return redirect()->route('center.dashboard')
            ->with('success', "Tu as rejoint « {$center->name} ». Tu passes d'un espace à l'autre depuis le menu.");
    }

    public function accept(Request $request, string $token)
    {
        $invitation = TeacherInvitation::findUsable($token);

        if (! $invitation) {
            return redirect()->route('login')
                ->with('error', "Ce lien d'invitation n'est plus valable. Demande-en un nouveau.");
        }

        // Deja inscrit et connecte sous la bonne adresse : on rejoint, sans rien creer.
        if ($this->estLInvite($request->user(), $invitation)) {
            return $this->rejoindreAvecSonCompte($request->user(), $invitation);
        }

        $validated = $request->validate([
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'phone' => 'required|string|min:6|max:32',
        ]);

        // Un compte existe avec cette adresse : on se connecte, et la connexion
        // ramene sur l'invitation pour la rejoindre.
        if (User::where('email', $invitation->email)->exists()) {
            session()->put('url.intended', route('teach.invitation.show', $token));

            return redirect()->route('login')
                ->with('error', "Un compte existe déjà avec cette adresse. Connecte-toi : tu reviendras sur l'invitation pour rejoindre l'espace.");
        }

        $user = DB::transaction(function () use ($invitation, $validated) {
            $user = User::create([
                'name' => $invitation->name,
                'email' => $invitation->email,
                'phone' => $validated['phone'],
                'phone_prompted_at' => now(),
                // Mot de passe choisi par la personne elle-même : il n'a transité par
                // personne d'autre, et il n'y a rien à lui faire changer ensuite.
                'password' => Hash::make($validated['password']),
            ]);

            // Inscription deja faite : sans cette date, le premier clic sur le logo
            // renvoyait l'enseignant dans le questionnaire d'inscription apprenant
            // (« choisis ton objectif »), sans aucun retour vers son espace.
            UserProfile::create([
                'user_id' => $user->id,
                'target_exam_id' => $invitation->exam_id,
                'onboarding_completed_at' => now(),
            ]);

            $center = $invitation->center ?? LanguageCenter::create([
                'name' => $invitation->space_name ?: ($invitation->name . ' — cours de langue'),
                'slug' => $this->uniqueSlug($invitation->space_name ?: $invitation->name),
                'owner_email' => $invitation->email,
                'default_exam_id' => $invitation->exam_id,
                'is_active' => true,
            ]);

            // Par le modele, et non members()->attach() : CenterUserObserver ouvre
            // ainsi la periode d'appartenance.
            \App\Models\CenterUser::create([
                'center_id' => $center->id,
                'user_id' => $user->id,
                'role' => $invitation->role,
                'joined_at' => now(),
            ]);

            $classroom = $center->classrooms()->create([
                'name' => $invitation->classroom_name,
                'level' => $invitation->level,
                'exam_id' => $invitation->exam_id,
                'invite_code' => Classroom::generateInviteCode(),
            ]);
            $classroom->members()->attach($user->id, ['role_in_class' => 'teacher']);

            $invitation->update(['accepted_at' => now()]);

            return $user;
        });

        event(new Registered($user));
        // Reste connecte : la seance de 2 h expirait entre deux visites et
        // le premier clic (« Mes mots ») renvoyait vers la connexion.
        Auth::login($user, true);

        return redirect()->route('center.dashboard')
            ->with('success', "Bienvenue ! Votre espace et votre première classe sont prêts, avec leur code d'invitation.");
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
