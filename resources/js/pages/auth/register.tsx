import { instanceCourante } from '@/lib/instance';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import GoogleButton from '@/components/google-button';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { AUTH_BUTTON, AUTH_GOOGLE, AUTH_INPUT, OrSeparator, PasswordInput } from '@/layouts/auth/auth-fields';

type RegisterForm = {
    name: string;
    email: string;
    phone: string;
    password: string;
    password_confirmation: string;
};

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm<RegisterForm>({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout title="Créer un compte" description="Gratuit, en moins d’une minute.">
            <Head title="Inscription" />

            <div className={AUTH_GOOGLE}>
                <GoogleButton label="S'inscrire avec Google" />
            </div>
            <OrSeparator />

            <form className="flex flex-col gap-3" onSubmit={submit}>
                <div className="grid gap-1.5">
                    <Label htmlFor="name" className="text-[14px]">
                        Nom complet
                    </Label>
                    <Input
                        id="name"
                        type="text"
                        required
                        tabIndex={1}
                        autoComplete="name"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        disabled={processing}
                        placeholder="Ton nom"
                        className={AUTH_INPUT}
                    />
                    <InputError message={errors.name} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="email" className="text-[14px]">
                        Adresse e-mail
                    </Label>
                    <Input
                        id="email"
                        type="email"
                        required
                        tabIndex={2}
                        autoComplete="email"
                        inputMode="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        disabled={processing}
                        placeholder="email@exemple.com"
                        className={AUTH_INPUT}
                    />
                    <InputError message={errors.email} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="phone" className="text-[14px]">
                        Numéro de téléphone
                    </Label>
                    <Input
                        id="phone"
                        type="tel"
                        required
                        tabIndex={3}
                        autoComplete="tel"
                        inputMode="tel"
                        value={data.phone}
                        onChange={(e) => setData('phone', e.target.value)}
                        disabled={processing}
                        placeholder="+237 6 00 00 00 00"
                        aria-describedby="phone-hint"
                        className={AUTH_INPUT}
                    />
                    <p id="phone-hint" className="text-muted-foreground text-[12px] leading-snug">
                        Pour te joindre si ton compte a un souci, et recueillir ton avis sur {instanceCourante().nom}. Jamais partagé.
                    </p>
                    <InputError message={errors.phone} />
                </div>

                {/* Un seul champ, avec « Afficher » : on voit ce qu'on tape, la confirmation suit. */}
                <div className="grid gap-1.5">
                    <Label htmlFor="password" className="text-[14px]">
                        Mot de passe
                    </Label>
                    <PasswordInput
                        id="password"
                        required
                        tabIndex={4}
                        autoComplete="new-password"
                        value={data.password}
                        onChange={(e) => setData((d) => ({ ...d, password: e.target.value, password_confirmation: e.target.value }))}
                        disabled={processing}
                        placeholder="8 caractères minimum"
                    />
                    <InputError message={errors.password ?? errors.password_confirmation} />
                </div>

                <Button type="submit" className={AUTH_BUTTON} tabIndex={5} disabled={processing} data-cta>
                    {processing && (
                        <img src="/icons/loader.png" alt="" className="animate-spin" width={16} height={16} style={{ objectFit: 'contain' }} />
                    )}
                    Créer mon compte
                </Button>

                <p className="text-muted-foreground text-center text-[15px]">
                    Déjà un compte ?{' '}
                    <TextLink href={route('login')} tabIndex={6} className="inline-flex min-h-11 items-center font-semibold">
                        Se connecter
                    </TextLink>
                </p>
            </form>
        </AuthLayout>
    );
}
