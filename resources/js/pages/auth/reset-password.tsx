import { PreplaIcon } from '@/components/prepla-icons';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { AUTH_BUTTON, AUTH_INPUT, PasswordInput } from '@/layouts/auth/auth-fields';
import { cn } from '@/lib/utils';

interface ResetPasswordProps {
    token: string;
    email: string;
}

type ResetPasswordForm = {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { data, setData, post, processing, errors, reset } = useForm<ResetPasswordForm>({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout title="Nouveau mot de passe" description="Choisis un nouveau mot de passe.">
            <Head title="Nouveau mot de passe" />

            <form className="flex flex-col gap-4" onSubmit={submit}>
                <div className="grid gap-1.5">
                    <Label htmlFor="email" className="text-[14px]">
                        Adresse e-mail
                    </Label>
                    {/* L'adresse vient du lien recu : on la montre, on ne la change pas. */}
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        value={data.email}
                        readOnly
                        aria-readonly
                        tabIndex={-1}
                        className={cn(AUTH_INPUT, 'cursor-default border-transparent bg-muted text-muted-foreground focus-visible:ring-0 dark:bg-muted')}
                    />
                    <InputError message={errors.email} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="password" className="text-[14px]">
                        Nouveau mot de passe
                    </Label>
                    <PasswordInput
                        id="password"
                        name="password"
                        autoComplete="new-password"
                        value={data.password}
                        autoFocus
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Nouveau mot de passe"
                    />
                    <InputError message={errors.password} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="password_confirmation" className="text-[14px]">
                        Confirme le mot de passe
                    </Label>
                    <PasswordInput
                        id="password_confirmation"
                        name="password_confirmation"
                        autoComplete="new-password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        placeholder="Retape le mot de passe"
                    />
                    <InputError message={errors.password_confirmation} />
                </div>

                <Button type="submit" className={cn('mt-2', AUTH_BUTTON)} disabled={processing} data-cta>
                    {processing && <PreplaIcon name="loader" size={16} className="animate-spin" variant="ink" />}
                    Enregistrer
                </Button>
            </form>
        </AuthLayout>
    );
}
