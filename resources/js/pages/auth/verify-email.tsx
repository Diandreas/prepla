import { PreplaIcon } from '@/components/prepla-icons';
// Components
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { AUTH_BUTTON } from '@/layouts/auth/auth-fields';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('verification.send'));
    };

    return (
        <AuthLayout title="Vérifie ton e-mail" description="Touche le lien que nous venons de t’envoyer par e-mail pour vérifier ton adresse.">
            <Head title="Vérification e-mail" />

            {status === 'verification-link-sent' && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    Un nouveau lien de vérification a été envoyé à l'adresse e-mail fournie lors de l'inscription.
                </div>
            )}

            <form onSubmit={submit} className="space-y-6 text-center">
                <Button disabled={processing} className={AUTH_BUTTON} data-cta>
                    {processing && <PreplaIcon name="loader" size={16} className="animate-spin" variant="ink" />}
                    Renvoyer l'e-mail de vérification
                </Button>

                <TextLink href={route('logout')} method="post" className="mx-auto flex min-h-11 w-fit items-center text-[15px]">
                    Se déconnecter
                </TextLink>
            </form>
        </AuthLayout>
    );
}
