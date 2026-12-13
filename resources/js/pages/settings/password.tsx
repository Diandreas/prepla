import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Profil',
        href: '/settings/profile',
    },
    {
        title: 'Sécurité',
        href: '/settings/password',
    },
];

export default function Password() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Sécurité" />

            <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 pb-24 md:py-10">
                {/* Mobile Back Button */}
                <div className="mb-6 md:hidden">
                    <Link
                        href={route('profile.edit')}
                        className="text-muted-foreground hover:text-foreground inline-flex items-center text-sm font-medium"
                    >
                        <img
                            src="/icons/chevron-right.png"
                            alt=""
                            width={16}
                            height={16}
                            style={{ objectFit: 'contain', transform: 'rotate(180deg)' }}
                            className="mr-1"
                        />
                        Retour au profil
                    </Link>
                </div>

                <div className="mb-6 flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
                        <img src="/icons/shield.png" alt="" width={20} height={20} style={{ objectFit: 'contain' }} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black">Sécurité & Mot de passe</h2>
                        <p className="text-muted-foreground text-sm">Sécurise ton compte avec un mot de passe fort</p>
                    </div>
                </div>

                <div className="bg-card overflow-hidden rounded-2xl border p-4 shadow-sm md:p-6">
                    <form onSubmit={updatePassword} className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="current_password">Mot de passe actuel</Label>
                            <Input
                                id="current_password"
                                ref={currentPasswordInput}
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                type="password"
                                className="bg-muted/30 mt-1 block h-11 w-full border-none"
                                autoComplete="current-password"
                                placeholder="Ton mot de passe actuel"
                            />
                            <InputError message={errors.current_password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">Nouveau mot de passe</Label>
                            <Input
                                id="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                type="password"
                                className="bg-muted/30 mt-1 block h-11 w-full border-none"
                                autoComplete="new-password"
                                placeholder="Nouveau mot de passe"
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">Confirmer le mot de passe</Label>
                            <Input
                                id="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                type="password"
                                className="bg-muted/30 mt-1 block h-11 w-full border-none"
                                autoComplete="new-password"
                                placeholder="Répète le nouveau mot de passe"
                            />
                            <InputError message={errors.password_confirmation} />
                        </div>

                        <div className="pt-2">
                            <Button disabled={processing} className="h-11 w-full font-bold shadow-md">
                                Enregistrer le mot de passe
                            </Button>
                        </div>

                        <Transition
                            show={recentlySuccessful}
                            enter="transition ease-in-out duration-300"
                            enterFrom="opacity-0 translate-y-2"
                            enterTo="opacity-100 translate-y-0"
                            leave="transition ease-in-out duration-300"
                            leaveFrom="opacity-100"
                            leaveTo="opacity-0"
                        >
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-600 dark:bg-emerald-950/30">
                                Ton mot de passe a été mis à jour.
                            </div>
                        </Transition>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
