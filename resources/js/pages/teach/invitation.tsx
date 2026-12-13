import { LogoDeCentre } from '@/components/app-logo';
import InputError from '@/components/input-error';
import { Renard } from '@/components/renard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import type { Marque } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';

interface InvitationDetails {
    name: string;
    email: string;
    space: string | null;
    classroom: string | null;
    joins_existing: boolean;
    // Un enseignant deja inscrit — qui rejoint un second centre — n'a ni compte
    // a creer ni mot de passe a choisir.
    compte_existant?: boolean;
    connecte_comme_invite?: boolean;
}

/**
 * Accepter une invitation d'enseignant.
 *
 * La personne arrive par un lien à usage unique : son nom et son adresse sont déjà
 * connus, elle n'a qu'à choisir son mot de passe. Personne d'autre ne l'aura vu, et
 * son espace plus sa première classe existent dès la validation.
 *
 * C'est du personnel (professeur) : on le vouvoie. Écran d'authentification à
 * plat sur fond blanc, champs de 48 px en 16 px, bouton principal de 48 px.
 */
const champ = 'h-12 rounded-lg text-base md:text-base';
const aide = 'text-sm text-muted-foreground';
export default function AcceptInvitation({ token, invitation }: { token: string; invitation: InvitationDetails | null }) {
    const form = useForm({ password: '', password_confirmation: '', phone: '' });
    // La marque du centre qui invite (passee par TeacherInvitationController::show).
    const marque = (usePage().props as { marque?: Marque }).marque;
    const bandeau =
        marque && marque.centre_id != null ? (
            <div className="border-border flex items-center rounded-xl border p-2.5">
                <LogoDeCentre nom={marque.nom} logoUrl={marque.logo_url} masquerPrepla={marque.masquer_prepla} />
            </div>
        ) : null;

    function submit(event: React.FormEvent) {
        event.preventDefault();
        form.post(route('teach.invitation.accept', token), {
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    }

    if (!invitation) {
        return (
            <AuthLayout title="" description="">
                <Head title="Invitation expirée" />
                <div className="flex flex-col items-center pt-6 text-center">
                    <Renard pose="reflechit" size={112} decoratif className="mx-auto" />
                    <h1 className="mt-4 text-[22px] leading-tight font-bold tracking-tight">Ce lien n'est plus valable</h1>
                    <p className="text-muted-foreground mt-2 text-[15px] leading-relaxed">
                        Il a déjà servi, ou ses deux semaines de validité sont passées. Demandez un nouveau lien à la personne qui vous a invité.
                    </p>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                    <Button asChild size="xl" className="w-full">
                        <Link href={route('login')}>Se connecter</Link>
                    </Button>
                    <Link
                        href={route('home')}
                        className="text-primary dark:text-foreground inline-flex min-h-11 items-center justify-center rounded-lg text-[15px] font-semibold hover:underline"
                    >
                        Accueil
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    const resume = (libelleClasse: string) => (
        <div className="border-border bg-muted/40 rounded-xl border px-4 py-3">
            <p className="text-[15px] font-semibold">{invitation.name}</p>
            <p className="text-muted-foreground text-sm">{invitation.email}</p>
            {invitation.classroom && (
                <p className="text-muted-foreground mt-1.5 text-sm">
                    {invitation.joins_existing ? 'Classe' : libelleClasse} : {invitation.space ? `${invitation.space} · ` : ''}
                    {invitation.classroom}
                </p>
            )}
        </div>
    );

    // Deja connecte sous la bonne adresse : on rejoint d'un clic.
    if (invitation.connecte_comme_invite) {
        return (
            <AuthLayout
                title={`Rejoindre ${invitation.space ?? 'cet espace'}`}
                description="Vous avez déjà votre compte : il suffit de rejoindre l'espace."
            >
                <Head title="Rejoindre l'espace" />
                <div className="flex flex-col gap-5">
                    {bandeau}
                    {resume('Espace et première classe')}
                    <Button onClick={() => router.post(route('teach.invitation.accept', token))} size="xl" className="w-full">
                        Rejoindre l'espace
                    </Button>
                    <p className="text-muted-foreground text-center text-sm">
                        Vous gardez vos autres espaces : vous passez de l'un à l'autre depuis le menu.
                    </p>
                </div>
            </AuthLayout>
        );
    }

    // Un compte existe deja avec cette adresse : on se connecte, puis on revient ici.
    if (invitation.compte_existant) {
        return (
            <AuthLayout title={`Bienvenue, ${invitation.name.split(' ')[0]}`} description="Vous avez déjà un compte avec cette adresse.">
                <Head title="Rejoindre l'espace" />
                <div className="flex flex-col gap-5">
                    {bandeau}
                    {resume('Espace et première classe')}
                    <Button asChild size="xl" className="w-full">
                        <Link href={route('login')}>Me connecter pour rejoindre</Link>
                    </Button>
                    <p className="text-muted-foreground text-center text-sm">Après la connexion, vous reviendrez sur cette invitation.</p>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title={`Bienvenue, ${invitation.name.split(' ')[0]}`}
            description={
                invitation.joins_existing
                    ? `Vous rejoignez l'espace ${invitation.space} comme professeur.`
                    : 'Choisissez votre mot de passe : votre espace est déjà prêt.'
            }
        >
            <Head title={`Rejoindre ${marque?.masquer_prepla ? marque.nom : 'PrePla'}`} />

            <form onSubmit={submit} className="flex flex-col gap-4">
                {bandeau}
                {resume('Votre espace et votre première classe')}

                <div className="grid gap-2">
                    <Label className="grid gap-2 text-[15px]">
                        <span>Numéro de téléphone</span>
                        <Input
                            id="phone"
                            type="tel"
                            required
                            autoFocus
                            autoComplete="tel"
                            value={form.data.phone}
                            onChange={(event) => form.setData('phone', event.target.value)}
                            disabled={form.processing}
                            placeholder="+237 6 00 00 00 00"
                            className={champ}
                        />
                    </Label>
                    <p className={aide}>Pour vous joindre si votre espace a un souci. Jamais partagé.</p>
                    <InputError message={form.errors.phone} />
                </div>

                <div className="grid gap-2">
                    <Label className="grid gap-2 text-[15px]">
                        <span>Choisissez votre mot de passe</span>
                        <Input
                            id="password"
                            type="password"
                            required
                            autoComplete="new-password"
                            value={form.data.password}
                            onChange={(event) => form.setData('password', event.target.value)}
                            disabled={form.processing}
                            className={champ}
                        />
                    </Label>
                    <p className={aide}>Personne d'autre ne le connaîtra, pas même nous.</p>
                    <InputError message={form.errors.password} />
                </div>

                <div className="grid gap-2">
                    <Label className="grid gap-2 text-[15px]">
                        <span>Confirmez votre mot de passe</span>
                        <Input
                            id="password_confirmation"
                            type="password"
                            required
                            autoComplete="new-password"
                            value={form.data.password_confirmation}
                            onChange={(event) => form.setData('password_confirmation', event.target.value)}
                            disabled={form.processing}
                            className={champ}
                        />
                    </Label>
                    <InputError message={form.errors.password_confirmation} />
                </div>

                <Button type="submit" size="xl" className="mt-1 w-full" disabled={form.processing}>
                    {form.processing ? 'Création…' : 'Entrer dans mon espace'}
                </Button>
            </form>
        </AuthLayout>
    );
}
