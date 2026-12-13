import { Head, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import GoogleButton from '@/components/google-button';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { AUTH_BUTTON, AUTH_GOOGLE, AUTH_INPUT, OrSeparator, PasswordInput } from '@/layouts/auth/auth-fields';

type LoginForm = {
    email: string;
    password: string;
    remember: boolean;
};

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const flash = usePage().props.flash as { error?: string } | undefined;
    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthLayout title="Connexion" description="Content de te revoir. Reprends là où tu t’étais arrêté.">
            <Head title="Connexion" />

            {status && (
                <div className="rounded-xl bg-green-50 px-3.5 py-2.5 text-center text-sm font-medium text-green-700 dark:bg-green-950/30 dark:text-green-300">
                    {status}
                </div>
            )}

            {/* Un message d'erreur depose avant une redirection ici n'etait affiche
                nulle part : « ce lien d'invitation n'est plus valable » se perdait, et
                la personne voyait un formulaire de connexion sans explication. */}
            {flash?.error && (
                <div
                    role="alert"
                    className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-center text-sm font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
                >
                    {flash.error}
                </div>
            )}
            <div className={AUTH_GOOGLE}>
                <GoogleButton label="Se connecter avec Google" />
            </div>
            <OrSeparator />

            <form className="flex flex-col gap-4" onSubmit={submit}>
                <div className="grid gap-1.5">
                    <Label htmlFor="email" className="text-[14px]">
                        Adresse e-mail
                    </Label>
                    <Input
                        id="email"
                        type="email"
                        required
                        autoFocus
                        tabIndex={1}
                        autoComplete="email"
                        inputMode="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="email@exemple.com"
                        className={AUTH_INPUT}
                    />
                    <InputError message={errors.email} />
                </div>

                <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-[14px]">
                            Mot de passe
                        </Label>
                        {canResetPassword && (
                            <TextLink href={route('password.request')} className="-my-2 inline-flex min-h-11 items-center text-[14px]" tabIndex={5}>
                                Mot de passe oublié ?
                            </TextLink>
                        )}
                    </div>
                    <PasswordInput
                        id="password"
                        required
                        tabIndex={2}
                        autoComplete="current-password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Mot de passe"
                    />
                    <InputError message={errors.password} />
                </div>

                <label htmlFor="remember" className="-my-1 flex min-h-11 cursor-pointer items-center gap-3 self-start text-[15px]">
                    <Checkbox
                        id="remember"
                        name="remember"
                        tabIndex={3}
                        checked={data.remember}
                        onCheckedChange={(v) => setData('remember', v === true)}
                    />
                    Se souvenir de moi
                </label>

                <Button type="submit" className={AUTH_BUTTON} tabIndex={4} disabled={processing} data-cta>
                    {processing && (
                        <img src="/icons/loader.png" alt="" className="animate-spin" width={16} height={16} style={{ objectFit: 'contain' }} />
                    )}
                    Se connecter
                </Button>

                <p className="text-muted-foreground text-center text-[15px]">
                    Pas encore de compte ?{' '}
                    <TextLink href={route('register')} tabIndex={5} className="inline-flex min-h-11 items-center font-semibold">
                        S'inscrire
                    </TextLink>
                </p>
            </form>
        </AuthLayout>
    );
}
