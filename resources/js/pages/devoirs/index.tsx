import { StudyHeading } from '@/components/study-heading';
import { Illustration } from '@/components/illustration';
import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronRight } from '@/components/prepla-icons';

export interface DevoirDeLEleve {
    id: number;
    title: string;
    instructions: string | null;
    classe: string | null;
    due_at: string | null;
    /** « pour lundi 10 novembre », « en retard de 2 jours » (serveur). */
    echeance: string | null;
    overdue: boolean;
    total: number;
    done: number;
    termine: boolean;
    next_exercise_id: number | null;
    // Examen blanc du centre encore a rendre.
    examen_blanc_id?: number | null;
}

/** « dimanche 20 déc. » : la date courte d'un devoir. */
function dateCourte(iso: string | null, locale: string): string | null {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' });
}

/**
 * Le sous-titre d'un devoir, sur une ligne : « 0/1 exercice · pour demain ».
 * La classe n'y figure que si la liste mélange plusieurs classes.
 */
function SousTitre({ devoir, avecClasse }: { devoir: DevoirDeLEleve; avecClasse: boolean }) {
    const { t, locale } = useT();
    const enRetard = devoir.overdue && !devoir.termine;
    // Un devoir rendu : sa date suffit. À faire : l'échéance dite par le serveur.
    const quand = devoir.termine ? dateCourte(devoir.due_at, locale) : devoir.echeance;
    return (
        <p className="text-muted-foreground mt-0.5 truncate text-sm">
            {avecClasse && devoir.classe && <>{devoir.classe} · </>}
            {devoir.total > 1
                ? t('{fait}/{total} exercices', { fait: devoir.done, total: devoir.total })
                : t('{fait}/{total} exercice', { fait: devoir.done, total: devoir.total })}
            {quand && <span className={enRetard ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}> · {quand}</span>}
        </p>
    );
}

/** Une ligne de devoir dans une liste groupée : titre, progression, échéance. */
export function LigneDevoir({ devoir, avecClasse = true }: { devoir: DevoirDeLEleve; avecClasse?: boolean }) {
    const { t } = useT();
    return (
        <Link
            href={route('devoirs.show', devoir.id)}
            className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
        >
            <div className="min-w-0 flex-1">
                <p className="text-foreground truncate text-[15px] leading-tight font-bold">{devoir.title}</p>
                <SousTitre devoir={devoir} avecClasse={avecClasse} />
            </div>
            {devoir.termine ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label={t('Terminé')} />
            ) : (
                <ChevronRight className="text-muted-foreground h-5 w-5 shrink-0" aria-hidden="true" />
            )}
        </Link>
    );
}

/** Le devoir le plus urgent, mis en avant avec son bouton. */
function DevoirDuJour({ devoir, avecClasse }: { devoir: DevoirDeLEleve; avecClasse: boolean }) {
    const { t } = useT();
    const commence = devoir.done > 0;
    return (
        <div className="border-primary/25 bg-primary/5 rounded-2xl border p-4">
            <Link href={route('devoirs.show', devoir.id)} className="focus-visible:ring-ring block rounded-lg focus-visible:ring-2 focus-visible:outline-none">
                <p className="text-foreground text-lg leading-tight font-black">{devoir.title}</p>
                <SousTitre devoir={devoir} avecClasse={avecClasse} />
            </Link>
            {devoir.examen_blanc_id ? (
                // Un vrai lien de page : le lecteur d'examen blanc se charge en entier.
                <a
                    href={`/examens-blancs/${devoir.examen_blanc_id}`}
                    data-action-principale
                    className="bg-primary text-primary-foreground focus-visible:ring-ring mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                >
                    {t('Passer l’examen blanc')} <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </a>
            ) : (
                <Link
                    href={devoir.next_exercise_id ? route('exercise.show', devoir.next_exercise_id) : route('devoirs.show', devoir.id)}
                    data-action-principale
                    className="bg-primary text-primary-foreground focus-visible:ring-ring mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                >
                    {commence ? t('Continuer mon devoir') : t('Faire mon devoir')} <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
            )}
        </div>
    );
}

const titreSection = 'text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase';

/** « Mes devoirs » : le travail donné par le centre, à faire puis terminé. */
export default function MesDevoirs({
    aFaire,
    termines,
    contenuCentre,
    sansClasse = false,
}: {
    aFaire: DevoirDeLEleve[];
    termines: DevoirDeLEleve[];
    contenuCentre: boolean;
    sansClasse?: boolean;
}) {
    const { t } = useT();
    // « Tous faits » seulement s'il en a déjà rendu : l'élève qui arrive dans son
    // centre était félicité avant d'avoir reçu le moindre devoir.
    const videTitre = sansClasse ? t('Pas encore de classe') : termines.length > 0 ? t('Tout est fait !') : t('Pas encore de devoir');
    const videMessage = sansClasse
        ? t('Entre le code que t’a donné ton enseignant pour recevoir tes devoirs.')
        : termines.length > 0
          ? t('Tu as fait tous tes devoirs. Ton enseignant t’en donnera bientôt.')
          : t('Ton enseignant ne t’a pas encore donné de devoir. Ils arriveront ici.');

    // Une seule classe : son nom est dit une fois en tête, pas sur chaque ligne.
    const classes = [...new Set([...aFaire, ...termines].map((d) => d.classe).filter(Boolean))];
    const uneSeuleClasse = classes.length <= 1;
    const [premier, ...autres] = aFaire;

    return (
        <AppLayout>
            <Head title={t('Mes devoirs')} />
            <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-3 pb-6 sm:py-8">
                <div>
                    <StudyHeading
                        page="practice"
                        title={t('Mes devoirs')}
                        subtitle={uneSeuleClasse && classes[0] && t('Classe « {classe} »', { classe: classes[0] })}
                    />
                </div>

                {aFaire.length === 0 ? (
                    // Le renard dit l'état : porte à ouvrir (sans classe), bravo (tout fait), carnet (rien reçu).
                    <section className="flex flex-col items-center px-2 py-4 text-center">
                        {sansClasse ? (
                            <Illustration src="/illustrations/etats/premiere-lecon.webp" alt="" size={112} className="mb-2" />
                        ) : termines.length > 0 ? (
                            <Renard pose="bravo" size={112} decoratif className="mb-2 drop-shadow-none" />
                        ) : (
                            <Illustration src="/illustrations/etats/carnet-vide.webp" alt="" size={112} className="mb-2" />
                        )}
                        <p className="text-foreground text-lg font-black">{videTitre}</p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-[15px] leading-relaxed">{videMessage}</p>
                        <div className="mt-4 flex w-full max-w-sm flex-col gap-2">
                            {sansClasse ? (
                                <Link
                                    href={route('center.join')}
                                    className="bg-primary text-primary-foreground focus-visible:ring-ring flex h-12 items-center justify-center rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    {t('Entrer le code de ma classe')}
                                </Link>
                            ) : (
                                <Link
                                    href={route('results.index')}
                                    className="bg-primary text-primary-foreground focus-visible:ring-ring flex h-12 items-center justify-center rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    {t('Voir mes résultats')}
                                </Link>
                            )}
                            {!contenuCentre && (
                                <Link
                                    href={route('practice.index')}
                                    className="border-border text-foreground hover:bg-muted focus-visible:ring-ring flex h-12 items-center justify-center rounded-xl border px-4 text-[15px] font-semibold focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    {t('M’entraîner en attendant')}
                                </Link>
                            )}
                        </div>
                    </section>
                ) : (
                    <section aria-labelledby="a-faire" className="space-y-2">
                        <h2 id="a-faire" className={titreSection}>
                            {t('À faire · {n}', { n: aFaire.length })}
                        </h2>
                        <DevoirDuJour devoir={premier} avecClasse={!uneSeuleClasse} />
                        {autres.length > 0 && (
                            <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                                {autres.map((d) => (
                                    <li key={d.id}>
                                        <LigneDevoir devoir={d} avecClasse={!uneSeuleClasse} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                )}

                {termines.length > 0 && (
                    // Les devoirs rendus restent consultables, mais repliés : la page parle d'abord du travail à faire.
                    <details className="group" open={aFaire.length === 0 && termines.length <= 3}>
                        <summary className="text-foreground hover:bg-muted/50 focus-visible:ring-ring flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-1 text-[15px] font-semibold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                            <span>
                                {termines.length === 1 ? t('Voir le devoir terminé') : t('Voir les {n} devoirs terminés', { n: termines.length })}
                            </span>
                            <ChevronDown className="text-muted-foreground h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <ul className="border-border divide-border mt-1 divide-y overflow-hidden rounded-2xl border">
                            {termines.map((d) => (
                                <li key={d.id}>
                                    <LigneDevoir devoir={d} avecClasse={!uneSeuleClasse} />
                                </li>
                            ))}
                        </ul>
                    </details>
                )}
            </div>
        </AppLayout>
    );
}
