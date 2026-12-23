import { StudyHeading } from '@/components/study-heading';
import { LogoDeCentre } from '@/components/app-logo';
import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import type { Marque } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useT } from '@/lib/i18n/traduire';

export default function Join({
    alreadyInCenter,
    currentCenter,
    code = null,
    centreInvitant = null,
}: {
    alreadyInCenter: boolean;
    currentCenter?: string | null;
    /** Code d'un lien « /join?code=… » partagé par le centre, déjà vérifié. */
    code?: string | null;
    centreInvitant?: { nom: string; classe: string } | null;
}) {
    const form = useForm({ code: code ?? '' });
    // Venu par le lien d'un centre : la page porte sa marque (JoinCenterController::show).
    const marque = (usePage().props as { marque?: Marque }).marque;
    const vide = !form.data.code.trim();
    const { t } = useT();

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('center.join.store'));
    }

    return (
        <AppLayout>
            <Head title={t('Rejoindre un centre')} />
            <div className="mx-auto w-full max-w-md px-4 pt-4 pb-6 md:py-8">
                {centreInvitant && marque && marque.centre_id != null && (
                    <div className="mb-4 flex items-center">
                        <LogoDeCentre nom={marque.nom} logoUrl={marque.logo_url} masquerPrepla={marque.masquer_prepla} />
                    </div>
                )}

                <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                        <StudyHeading
                            page="practice"
                            title={
                                alreadyInCenter
                                    ? t('Rejoindre un centre')
                                    : centreInvitant
                                      ? t('Rejoindre « {nom} »', { nom: centreInvitant.nom })
                                      : t('Rejoindre ton centre')
                            }
                            guide={
                                <Renard pose={alreadyInCenter ? 'reflechit' : 'welcome'} size={60} decoratif className="mx-0 size-[60px] shrink-0" />
                            }
                        />
                        <p className="text-muted-foreground mt-1 text-[15px] leading-snug">
                            {alreadyInCenter
                                ? t('Ce code est réservé aux élèves.')
                                : centreInvitant
                                  ? t('Classe « {classe} » : vérifie le code, puis rejoins-la.', { classe: centreInvitant.classe })
                                  : currentCenter
                                    ? t("Tu es inscrit à « {centre} ». Saisis le code d'une autre classe de ton établissement.", { centre: currentCenter })
                                    : t('Ton centre te donne un code de 8 caractères.')}
                        </p>
                    </div>
                </div>

                {alreadyInCenter ? (
                    <p className="text-muted-foreground mt-6 text-[15px]">{t("Vous encadrez déjà un espace : vous n'avez pas besoin de code.")}</p>
                ) : (
                    <form onSubmit={submit} className="mt-6">
                        <label htmlFor="code" className="text-foreground text-[14px] font-semibold">
                            {t('Code de la classe')}
                        </label>
                        <input
                            id="code"
                            name="code"
                            autoFocus
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            className="border-input bg-background text-foreground placeholder:text-muted-foreground/70 placeholder:font-normal placeholder:tracking-normal placeholder:normal-case focus-visible:border-primary focus-visible:ring-primary/30 mt-1.5 h-12 w-full rounded-xl border px-4 text-base font-bold tracking-[0.2em] uppercase focus-visible:ring-2 focus-visible:outline-none"
                            placeholder={t('Ex. : ABC12345')}
                            value={form.data.code}
                            onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                            maxLength={12}
                            aria-invalid={form.errors.code ? true : undefined}
                            aria-describedby={form.errors.code ? 'code-erreur' : 'code-aide'}
                        />
                        {form.errors.code ? (
                            <p id="code-erreur" role="alert" className="mt-1.5 text-sm font-medium text-red-600 dark:text-red-400">
                                {form.errors.code}
                            </p>
                        ) : (
                            <p id="code-aide" className="text-muted-foreground mt-1.5 text-sm">
                                {t("Demande-le à ton professeur ou regarde le message d'invitation.")}
                            </p>
                        )}

                        {/* Le bouton reste visible au-dessus de la barre d'onglets, comme dans une tâche. */}
                        <div className="h-20 md:hidden" aria-hidden />
                        <div className="border-border/70 bg-background/95 fixed inset-x-0 bottom-[var(--app-tabbar-total)] z-30 border-t px-4 py-3 backdrop-blur md:static md:z-auto md:mt-6 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
                            <button
                                type="submit"
                                disabled={form.processing || vide}
                                data-cta
                                className="bg-primary text-primary-foreground focus-visible:ring-ring mx-auto flex h-12 w-full max-w-md items-center justify-center rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
                            >
                                {form.processing ? t('Vérification…') : t('Rejoindre')}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}
