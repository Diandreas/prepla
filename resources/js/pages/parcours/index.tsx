import { StudyHeading } from '@/components/study-heading';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Illustration } from '@/components/illustration';
import BandeauLive from '@/components/live/bandeau-live';
import { ArrowRight, CheckCircle2, ChevronRight, Circle, Lock } from '@/components/prepla-icons';
import { useT } from '@/lib/i18n/traduire';

interface EtapeDeLEleve {
    id: number;
    numero: number;
    total: number;
    kind: 'exercice' | 'replay';
    exercise_id: number | null;
    live_session_id: number | null;
    url: string;
    titre: string;
    consigne: string | null;
    seuil_reussite: number | null;
    type: string;
    competence: string | null;
    statut: 'fait' | 'en_cours' | 'a_venir';
}
interface Parcours {
    total: number;
    faites: number;
    termine: boolean;
    etapes: EtapeDeLEleve[];
}

/** « Mon parcours » : les étapes préparées par le centre pour la classe de l'élève. */
export default function MonParcours({ classe, parcours, devoirsEnAttente }: { classe: string | null; parcours: Parcours | null; devoirsEnAttente: number }) {
    const { flash } = usePage().props as { flash?: { success?: string } };
    const { t } = useT();

    const etapeEnCours = parcours?.etapes.find((e) => e.statut === 'en_cours') ?? null;

    return (
        <AppLayout>
            <Head title={t('Mon parcours')} />
            <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-3 pb-6 sm:py-8">
                <div>
                    <StudyHeading
                        page="practice"
                        title={t('Mon parcours')}
                        subtitle={
                            <>
                                {' '}
                                {classe
                                    ? t('Préparé par ton centre pour ta classe « {classe} ».', { classe })
                                    : t('Préparé par ton centre pour ta classe.')}{' '}
                            </>
                        }
                    />
                </div>

                {flash?.success && (
                    <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[15px] text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                        {flash.success}
                    </p>
                )}

                {/* L'action du jour d'abord : le devoir à rendre. */}
                {devoirsEnAttente > 0 && (
                    <div className="border-primary/25 bg-primary/5 rounded-2xl border p-4">
                        <p className="text-foreground text-[15px] font-bold">
                            {devoirsEnAttente > 1 ? t('Tu as {n} devoirs à faire', { n: devoirsEnAttente }) : t('Tu as {n} devoir à faire', { n: devoirsEnAttente })}
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-sm">{t('Commence par là, ton parcours t’attend juste après.')}</p>
                        <Link
                            href={route('devoirs.index')}
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {t('Faire mon devoir')} <ArrowRight className="size-5" aria-hidden="true" />
                        </Link>
                    </div>
                )}

                {/* Puis les cours en direct de sa classe, en ligne de liste. */}
                <BandeauLive ligne />

                {!classe ? (
                    <section className="flex flex-col items-center px-2 py-4 text-center">
                        <Illustration src="/illustrations/etats/premiere-lecon.webp" alt="" size={112} className="mb-2" />
                        <p className="text-foreground text-lg font-black">{t('Pas encore de classe')}</p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-[15px] leading-relaxed">{t('Entre le code que t’a donné ton enseignant pour voir ton parcours.')}</p>
                        <Link
                            href={route('center.join')}
                            className="bg-primary text-primary-foreground focus-visible:ring-ring mt-4 flex h-12 w-full max-w-sm items-center justify-center rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {t('Rejoindre une classe')}
                        </Link>
                    </section>
                ) : !parcours || parcours.total === 0 ? (
                    <section className="flex flex-col items-center px-2 py-4 text-center">
                        <Illustration src="/illustrations/etats/carnet-vide.webp" alt="" size={112} className="mb-2" />
                        <p className="text-foreground text-lg font-black">{t('Parcours en préparation')}</p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-[15px] leading-relaxed">
                            {t('Ton centre n’a pas encore préparé le parcours de ta classe. Ton enseignant te donnera bientôt du travail.')}
                        </p>
                    </section>
                ) : (
                    <section aria-labelledby="etapes" className="space-y-2">
                        <div className="flex items-baseline justify-between gap-2 px-1">
                            <h2 id="etapes" className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                                {t('Étapes')}
                            </h2>
                            <span className="text-muted-foreground text-sm tabular-nums">
                                {parcours.faites > 1 ? t('{faites}/{total} faites', { faites: parcours.faites, total: parcours.total }) : t('{faites}/{total} faite', { faites: parcours.faites, total: parcours.total })}
                            </span>
                        </div>
                        {parcours.termine && (
                            <p className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-[15px] text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                                {t('Tu as terminé ton parcours. Bravo ! Ton enseignant t’en préparera la suite.')}
                            </p>
                        )}
                        <ol className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {parcours.etapes.map((etape) => {
                                const enCours = etape.statut === 'en_cours';
                                const meta = [
                                    t('Étape {numero}/{total}', { numero: etape.numero, total: etape.total }),
                                    etape.competence ? t(etape.competence) : null,
                                    etape.seuil_reussite && etape.statut !== 'fait' ? t('à réussir à {seuil} %', { seuil: etape.seuil_reussite }) : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ');
                                const contenu = (
                                    <>
                                        <span className="shrink-0">
                                            {etape.statut === 'fait' ? (
                                                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" aria-label={t('Faite')} />
                                            ) : enCours ? (
                                                <Circle className="text-primary-texte size-5" aria-label={t('En cours@@progression')} />
                                            ) : (
                                                <Lock className="text-muted-foreground size-[18px]" aria-label={t('À venir')} />
                                            )}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className={`block truncate text-[15px] leading-tight font-bold ${etape.statut === 'a_venir' ? 'text-muted-foreground' : 'text-foreground'}`}>
                                                {etape.titre}
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block truncate text-sm">{meta}</span>
                                            {etape.consigne && enCours && <span className="text-foreground mt-1 block text-sm leading-snug">{etape.consigne}</span>}
                                        </span>
                                        {etape.statut !== 'a_venir' && <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />}
                                    </>
                                );
                                const classes = `flex min-h-16 items-center gap-3 px-4 py-2.5 ${enCours ? 'bg-primary/5' : ''}`;
                                const lien = `${classes} hover:bg-muted/50 focus-visible:ring-ring transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset`;

                                // On refait une étape faite si on veut ; celle à venir attend son tour.
                                return (
                                    <li key={etape.id} aria-current={enCours ? 'step' : undefined}>
                                        {etape.statut === 'a_venir' ? (
                                            <div className={classes}>{contenu}</div>
                                        ) : etape.kind === 'replay' ? (
                                            // Le replay part vers l'enregistrement (Drive, YouTube…) : lien classique, nouvel onglet.
                                            <a href={etape.url} target="_blank" rel="noopener noreferrer" className={lien}>
                                                {contenu}
                                            </a>
                                        ) : (
                                            <Link href={etape.url} className={lien}>
                                                {contenu}
                                            </Link>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                        {/* Sans devoir en attente, l'étape en cours est l'action du jour : elle a son bouton. */}
                        {etapeEnCours && devoirsEnAttente === 0 && etapeEnCours.kind !== 'replay' && (
                            <Link
                                href={etapeEnCours.url}
                                data-action-principale
                                className="bg-primary text-primary-foreground focus-visible:ring-ring mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {t('Continuer : étape {n}', { n: etapeEnCours.numero })} <ArrowRight className="size-5" aria-hidden="true" />
                            </Link>
                        )}
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
