import { StudyHeading } from '@/components/study-heading';
import AppLayout from '@/layouts/app-layout';
import { libelleDuType } from '@/lib/createur-exercices';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Circle } from '@/components/prepla-icons';
import type { DevoirDeLEleve } from './index';

interface ExerciceDuDevoir {
    id: number;
    type: string;
    type_slug: string | null;
    component_key: string | null;
    /** Le vrai titre de l'exercice, s'il en a un. */
    titre?: string | null;
    fait: boolean;
    /** Score de la dernière tentative, en %. */
    score?: number | null;
    tentative_id?: number | null;
}

const principal =
    'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none';

/** Un devoir : consigne, échéance, progression et ses exercices dans l'ordre. */
export default function Devoir({ devoir, exercices }: { devoir: DevoirDeLEleve; exercices: ExerciceDuDevoir[] }) {
    const { t } = useT();
    const enRetard = devoir.overdue && !devoir.termine;
    const pourcent = devoir.total > 0 ? Math.round((devoir.done / devoir.total) * 100) : 0;

    // L'action principale, toujours visible en bas : passer l'examen blanc,
    // commencer ou continuer, ou, devoir rendu, revenir aux résultats.
    let action: React.ReactNode = null;
    if (devoir.termine) {
        action = (
            <Link href={route('results.index')} data-action-principale className={principal}>
                {t('Voir mes résultats')} <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
        );
    } else if (devoir.examen_blanc_id) {
        // Un vrai lien de page : le lecteur d'examen blanc se charge en entier.
        action = (
            <a href={`/examens-blancs/${devoir.examen_blanc_id}`} data-action-principale className={principal}>
                {t('Passer l’examen blanc')} <ArrowRight className="size-5" aria-hidden="true" />
            </a>
        );
    } else if (devoir.next_exercise_id) {
        action = (
            <Link href={route('exercise.show', devoir.next_exercise_id)} data-action-principale className={principal}>
                {devoir.done > 0 ? t('Continuer mon devoir') : t('Commencer mon devoir')} <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
        );
    }

    return (
        <AppLayout>
            <Head title={devoir.title} />
            <div className={`mx-auto w-full max-w-3xl space-y-4 px-4 pt-1 sm:py-6 ${action ? 'pb-24' : 'pb-6'}`}>
                {/* En-tête de tâche : retour 44 px et titre */}
                <div className="-ml-2 flex items-start gap-1">
                    <Link
                        href={route('devoirs.index')}
                        aria-label={t('Retour à mes devoirs')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ArrowLeft className="size-5" aria-hidden="true" />
                    </Link>
                    <div className="min-w-0 flex-1 pt-1.5">
                        <StudyHeading page="practice" title={devoir.title} />
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            {devoir.classe && <>{t('Classe « {classe} »', { classe: devoir.classe })}</>}
                            {devoir.classe && devoir.echeance && ' · '}
                            {devoir.echeance && (
                                <span className={enRetard ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}>{devoir.echeance}</span>
                            )}
                        </p>
                    </div>
                </div>

                {devoir.instructions && (
                    <p className="text-foreground border-border rounded-2xl border p-3 text-[15px] leading-relaxed whitespace-pre-line">{devoir.instructions}</p>
                )}

                <div>
                    <div className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                        {devoir.termine ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="size-4" aria-hidden="true" /> {t('Devoir terminé. Bravo !')}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">{t('Progression')}</span>
                        )}
                        <span className="text-muted-foreground">
                            {devoir.total > 1
                                ? t('{fait}/{total} exercices', { fait: devoir.done, total: devoir.total })
                                : t('{fait}/{total} exercice', { fait: devoir.done, total: devoir.total })}
                        </span>
                    </div>
                    <div
                        className="bg-muted h-2 w-full overflow-hidden rounded-full"
                        role="progressbar"
                        aria-label={t('Progression du devoir')}
                        aria-valuenow={pourcent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                    >
                        <div className={`h-full rounded-full ${devoir.termine ? 'bg-emerald-500' : 'bg-primary'}`} style={{ width: `${pourcent}%` }} />
                    </div>
                </div>

                {exercices.length > 0 && (
                    <section aria-labelledby="exercices" className="space-y-2">
                        <h2 id="exercices" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                            {t('Les exercices')}
                        </h2>
                        <ol className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {exercices.map((e, i) => {
                                // « Questions à choix multiples », pas « Multiple Choice ».
                                const type = libelleDuType({ slug: e.type_slug, component_key: e.component_key, name: e.type });
                                const titre = e.titre?.trim() || type;
                                return (
                                    <li key={e.id}>
                                        <Link
                                            // Exercice déjà fait : on ouvre sa correction ; sinon l'exercice.
                                            href={e.fait && e.tentative_id ? route('results.attempt', e.tentative_id) : route('exercise.show', e.id)}
                                            className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 items-center gap-3 px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                                        >
                                            {e.fait ? (
                                                <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label={t('Fait')} />
                                            ) : (
                                                <Circle className="text-muted-foreground size-5 shrink-0" aria-label={t('À faire')} />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="text-foreground truncate text-[15px] leading-tight font-bold">
                                                    <span className="text-muted-foreground mr-1.5 font-semibold">{i + 1}.</span>
                                                    {titre}
                                                </p>
                                                {titre !== type && <p className="text-muted-foreground mt-0.5 truncate text-sm">{type}</p>}
                                            </div>
                                            {e.fait && typeof e.score === 'number' && (
                                                <span
                                                    className={`shrink-0 rounded-lg px-2 py-1 text-xs font-black ${e.score >= 80 ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200'}`}
                                                >
                                                    {e.score} %
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                )}
            </div>

            {action && (
                // Collée au-dessus de la barre d'onglets (variable partagée), jamais dessous.
                <nav
                    aria-label={t('Action du devoir')}
                    className="border-border/70 bg-background/95 fixed inset-x-0 bottom-[var(--app-tabbar-total)] z-30 border-t backdrop-blur md:static md:border-0 md:bg-transparent"
                >
                    <div className="mx-auto flex max-w-3xl px-4 py-2 md:px-4 md:py-0 md:pb-6">{action}</div>
                </nav>
            )}
        </AppLayout>
    );
}
