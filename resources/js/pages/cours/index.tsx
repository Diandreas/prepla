import { Illustration } from '@/components/illustration';
import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { instanceCourante } from '@/lib/instance';
import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ProchainCours, type ParcoursEleve } from './parcours';

/** « Mes cours » : les parcours publiés par le centre pour les classes de l'élève. */
export default function MesCours({ parcours }: { parcours: ParcoursEleve[] }) {
    const { t } = useTranslation();
    return (
        <AppLayout>
            <Head title={t('courses.my_courses', 'Mes cours')} />
            <div className="mx-auto w-full max-w-3xl space-y-3 p-4 md:p-6">
                <h1 className="text-xl font-bold tracking-tight">{t('courses.my_courses', 'Mes cours')}</h1>
                {parcours.length === 0 && (
                    <div className="flex flex-col items-center px-4 py-8 text-center">
                        <Illustration src="/illustrations/etats/premiere-lecon.webp" alt="" size={140} className="mb-3" />
                        <p className="text-base font-semibold">{t('courses.none_title', 'Pas encore de cours')}</p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                            {t('courses.none', 'Ton centre n’a pas encore publié de cours pour ta classe.')}
                        </p>
                    </div>
                )}
                {parcours.map((p) => {
                    const pct = p.total ? Math.round((p.finies / p.total) * 100) : 0;
                    return (
                        <section key={p.id} className="bg-card space-y-2 rounded-2xl border p-3">
                            {/* L'en-tête entier mène au parcours : pas de lien « Voir tout » en plus. */}
                            <Link href={`/mes-cours/${p.id}`} className="hover:bg-muted/50 -m-1 block rounded-xl p-1 transition-colors">
                                <span className="flex min-h-8 items-center gap-2">
                                    <span className="min-w-0 flex-1 truncate text-base font-semibold">{p.titre}</span>
                                    <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                                </span>
                                <span className="mt-1 flex items-center gap-3">
                                    <span
                                        className="bg-primary/15 dark:bg-foreground/20 h-1.5 flex-1 overflow-hidden rounded-full"
                                        role="progressbar"
                                        aria-valuenow={pct}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-label={t('courses.sessions_done', '{{done}} / {{total}} séances terminées', {
                                            done: p.finies,
                                            total: p.total,
                                        })}
                                    >
                                        <span className="bg-primary block h-full rounded-full" style={{ width: `${pct}%` }} />
                                    </span>
                                    <span className="text-muted-foreground shrink-0 text-xs font-medium tabular-nums">
                                        {p.finies}/{p.total}
                                    </span>
                                </span>
                            </Link>
                            {p.termine ? (
                                <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                    <Renard pose="bravo" size={40} decoratif className="mx-0 -my-1 shrink-0 drop-shadow-none" />
                                    {!instanceCourante().mascotte && <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />}{' '}
                                    {t('courses.path_done', 'Parcours terminé, bravo !')}
                                </p>
                            ) : (
                                <ProchainCours parcours={p} />
                            )}
                        </section>
                    );
                })}
            </div>
        </AppLayout>
    );
}
