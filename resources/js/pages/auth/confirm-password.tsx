import { PreplaIcon } from '@/components/prepla-icons';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { AUTH_BUTTON, PasswordInput } from '@/layouts/auth/auth-fields';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.confirm'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthLayout title="Confirme ton mot de passe" description="Pour continuer, retape ton mot de passe.">
            <Head title="Confirmer le mot de passe" />

            <form className="flex flex-col gap-4" onSubmit={submit}>
                <div className="grid gap-1.5">
                    <Label htmlFor="password" className="text-[14px]">
                        Mot de passe
                    </Label>
                    <PasswordInput
                        id="password"
                        name="password"
                        placeholder="Mot de passe"
                        autoComplete="current-password"
                        value={data.password}
                        autoFocus
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <InputError message={errors.password} />
                </div>

                <Button type="submit" className={AUTH_BUTTON} disabled={processing} data-cta>
                    {processing && <PreplaIcon name="loader" size={16} className="animate-spin" variant="ink" />}
                    Confirmer
                </Button>
            </form>
        </AuthLayout>
    );
}
