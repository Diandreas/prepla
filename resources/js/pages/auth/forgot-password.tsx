// Components
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { AUTH_BUTTON, AUTH_INPUT } from '@/layouts/auth/auth-fields';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <AuthLayout title="Mot de passe oublié" description="Indique ton e-mail : on t’envoie un lien pour en choisir un nouveau.">
            <Head title="Mot de passe oublié" />

            {status && (
                <div className="rounded-xl bg-green-50 px-3.5 py-2.5 text-center text-sm font-medium text-green-700 dark:bg-green-950/30 dark:text-green-300">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="grid gap-1.5">
                    <Label htmlFor="email" className="text-[14px]">
                        Adresse e-mail
                    </Label>
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        value={data.email}
                        autoFocus
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="email@exemple.com"
                        className={AUTH_INPUT}
                    />
                    <InputError message={errors.email} />
                </div>

                <Button className={AUTH_BUTTON} disabled={processing} data-cta>
                    {processing && (
                        <img src="/icons/loader.png" alt="" className="animate-spin" width={16} height={16} style={{ objectFit: 'contain' }} />
                    )}
                    Envoyer le lien
                </Button>

                <p className="text-muted-foreground text-center text-[15px]">
                    <TextLink href={route('login')} className="inline-flex min-h-11 items-center font-semibold">
                        Retour à la connexion
                    </TextLink>
                </p>
            </form>
        </AuthLayout>
    );
}
