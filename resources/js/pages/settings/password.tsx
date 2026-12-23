import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from '@/components/prepla-icons';
import { FormEventHandler, forwardRef, useRef, useState } from 'react';

import { EnTeteRetour } from '@/components/entete-retour';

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

/**
 * Un champ de mot de passe : libellé au-dessus, champ de 48 px en 16 px avec
 * une bordure visible, et un bouton œil de 44 px pour voir ce qu'on tape.
 */
const ChampMotDePasse = forwardRef<
    HTMLInputElement,
    { id: string; libelle: string; value: string; onChange: (v: string) => void; autoComplete: string; erreur?: string }
>(function ChampMotDePasse({ id, libelle, value, onChange, autoComplete, erreur }, ref) {
    const { t, langue } = useT();
    const champ = langue === 'de' ? libelle : libelle.toLowerCase();
    const [visible, setVisible] = useState(false);
    return (
        <div>
            {/* Le bouton œil est posé sur le champ, hors du libellé (pas de bouton dans un label). */}
            <div className="relative">
                <label className="block">
                    <span className="text-foreground mb-1.5 block text-[15px] font-semibold">{libelle}</span>
                    <input
                        id={id}
                        ref={ref}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        type={visible ? 'text' : 'password'}
                        autoComplete={autoComplete}
                        aria-invalid={erreur ? true : undefined}
                        className="border-muted-foreground/40 bg-background text-foreground focus:border-primary focus:ring-primary h-12 w-full rounded-xl border px-3 pr-12 text-base focus:ring-1 focus:outline-none aria-[invalid=true]:border-red-500"
                    />
                </label>
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? t('Masquer : {champ}', { champ }) : t('Afficher : {champ}', { champ })}
                    aria-pressed={visible}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute right-0.5 bottom-0.5 grid size-11 place-items-center rounded-lg focus-visible:ring-2 focus-visible:outline-none"
                >
                    {visible ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
            </div>
            <InputError message={erreur} className="mt-1.5" />
        </div>
    );
});

export default function Password() {
    const { t } = useT();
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
        <AppLayout breadcrumbs={breadcrumbs.map((b) => ({ ...b, title: t(b.title) }))}>
            <Head title={t('Mot de passe')} />

            <div className="mx-auto max-w-2xl space-y-4 px-4 pt-1 pb-6 md:py-10">
                <EnTeteRetour
                    page="results"
                    href={route('profile.edit')}
                    libelleRetour={t('Retour au profil')}
                    flecheMobileSeule
                    titre={t('Mot de passe')}
                    sousTitre={t('Choisis un mot de passe long, que tu n’utilises nulle part ailleurs.')}
                />

                <form onSubmit={updatePassword} className="space-y-4">
                    <ChampMotDePasse
                        id="current_password"
                        ref={currentPasswordInput}
                        libelle={t('Mot de passe actuel')}
                        value={data.current_password}
                        onChange={(v) => setData('current_password', v)}
                        autoComplete="current-password"
                        erreur={errors.current_password}
                    />
                    <ChampMotDePasse
                        id="password"
                        ref={passwordInput}
                        libelle={t('Nouveau mot de passe')}
                        value={data.password}
                        onChange={(v) => setData('password', v)}
                        autoComplete="new-password"
                        erreur={errors.password}
                    />
                    <ChampMotDePasse
                        id="password_confirmation"
                        libelle={t('Répète le nouveau mot de passe')}
                        value={data.password_confirmation}
                        onChange={(v) => setData('password_confirmation', v)}
                        autoComplete="new-password"
                        erreur={errors.password_confirmation}
                    />

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out duration-300"
                        enterFrom="opacity-0 translate-y-2"
                        enterTo="opacity-100 translate-y-0"
                        leave="transition ease-in-out duration-300"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <p
                            role="status"
                            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-[15px] font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
                        >
                            {t('Ton mot de passe a été mis à jour.')}
                        </p>
                    </Transition>

                    <button
                        type="submit"
                        disabled={processing}
                        data-action-principale
                        className="bg-primary text-primary-foreground focus-visible:ring-ring flex h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                    >
                        {processing ? t('Enregistrement…') : t('Enregistrer le mot de passe')}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
