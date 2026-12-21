import { Link } from '@inertiajs/react';
import axios from 'axios';
import { CalendarCheck, ClipboardCheck, Flame, RefreshCw, TrendingDown, TrendingUp, Trophy } from '@/components/prepla-icons';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Section, Tuile } from '@/components/center/mobile-ui';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/lib/i18n/traduire';
import { duree, ilYA } from '@/lib/suivi';
import {
    cheminCourbe,
    ecartPoints,
    pointsCourbe,
    variation,
    type Variation,
} from '@/lib/tableau-de-classe';
import { cn } from '@/lib/utils';

/*
 * Le tableau de bord d'une classe, sur sa fiche : chiffres de la semaine,
 * activite des six dernieres semaines, reussite par competence, classement.
 * Les donnees viennent de GET center/classes/{id}/tableau (TableauDeClasse).
 */

type Periode = 'semaine' | 'mois' | 'tout';

interface Semaine { debut: string; fin: string; exercices: number; precision: number | null; actifs: number; temps_secondes: number }
interface Competence { cle: string; libelle: string; exercices: number; precision: number }
interface LigneClassement {
    rang: number;
    id: number;
    name: string;
    xp: number;
    exercices: number;
    precision: number | null;
    progression: number | null;
    jours_actifs: number;
    serie: number;
    derniere_activite: string | null;
}
interface Classement { eleves: LigneClassement[]; plus_regulier: number | null; meilleure_progression: number | null }
interface Tableau {
    genere_le: string;
    kpis: {
        eleves_total: number;
        eleves_actifs: number;
        exercices: number;
        exercices_avant: number;
        temps_secondes: number;
        temps_avant_secondes: number;
        precision: number | null;
        precision_avant: number | null;
        devoirs: { rendus: number; attendus: number; devoirs: number } | null;
    };
    semaines: Semaine[];
    competences: Record<Periode, Competence[]>;
    classement: Record<Periode, Classement>;
}

const PERIODES: { cle: Periode; libelle: string; detail: string }[] = [
    { cle: 'semaine', libelle: 'Cette semaine', detail: '7 derniers jours' },
    { cle: 'mois', libelle: 'Ce mois', detail: '30 derniers jours' },
    { cle: 'tout', libelle: 'Depuis le début', detail: 'depuis l’arrivée des élèves' },
];

function couleurReussite(p: number | null): string {
    if (p === null) return 'bg-muted-foreground/40';
    if (p >= 75) return 'bg-emerald-500';
    if (p >= 50) return 'bg-amber-500';
    return 'bg-rose-500';
}

function Tendance({ v, titre }: { v: Variation | null; titre?: string }) {
    const { t } = useT();
    if (!v) return null;
    const Icone = v.sens === 'hausse' ? TrendingUp : v.sens === 'baisse' ? TrendingDown : null;
    return (
        <span
            title={titre}
            className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums',
                v.sens === 'hausse' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                v.sens === 'baisse' && 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
                (v.sens === 'stable' || v.sens === 'nouveau') && 'bg-muted text-muted-foreground',
            )}
        >
            {Icone && <Icone className="h-3 w-3" aria-hidden />}
            {t(v.texte)}
        </span>
    );
}

function ChoixPeriode({ valeur, onChange }: { valeur: Periode; onChange: (p: Periode) => void }) {
    const { t } = useT();
    return (
        <div role="tablist" aria-label={t('Période')} className="flex max-w-full rounded-lg border border-border bg-muted/50 p-0.5 text-sm">
            {PERIODES.map((p) => (
                <button
                    key={p.cle}
                    type="button"
                    role="tab"
                    aria-selected={valeur === p.cle}
                    onClick={() => onChange(p.cle)}
                    className={cn(
                        'min-h-10 flex-1 whitespace-nowrap rounded-md px-2.5 font-medium transition-colors',
                        valeur === p.cle ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {t(p.libelle)}
                </button>
            ))}
        </div>
    );
}

function Courbe({ semaines }: { semaines: Semaine[] }) {
    const { t, locale } = useT();
    // « 29 oct. » ; la derniere semaine s'appelle « Cette sem. ».
    const libelleSemaine = (debutIso: string, derniereSemaine: boolean) => {
        if (derniereSemaine) return t('Cette sem.');
        const d = new Date(debutIso);
        return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    };
    const max = Math.max(1, ...semaines.map((s) => s.exercices));
    const points = pointsCourbe(semaines.map((s) => s.precision), 100, 100, 100);
    const derniere = semaines.length - 1;

    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary/70" />{t('Exercices faits')}</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-emerald-500" />{t('Précision moyenne')}</span>
            </div>
            <div className="relative h-40">
                {/* Lignes de repere : 0, 50 et 100 % de precision. */}
                {[0, 50, 100].map((g) => (
                    <div key={g} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border" style={{ bottom: `${g}%` }}>
                        <span className="absolute -top-2 right-0 bg-card pl-1 text-xs text-muted-foreground">{g} %</span>
                    </div>
                ))}
                <div className="absolute inset-0 flex items-end pr-8">
                    {semaines.map((s, i) => (
                        <div key={s.debut} className="flex h-full flex-1 flex-col items-center justify-end px-1 sm:px-1.5">
                            <span className="mb-1 text-xs font-semibold tabular-nums text-muted-foreground">{s.exercices || ''}</span>
                            <div
                                className={cn('w-full max-w-10 rounded-t-md', i === derniere ? 'bg-primary' : 'bg-primary/40')}
                                style={{ height: `${Math.max(s.exercices ? 4 : 0, (s.exercices / max) * 80)}%` }}
                                title={`${s.exercices > 1 ? t('{n} exercices', { n: s.exercices }) : t('{n} exercice', { n: s.exercices })} · ${s.actifs > 1 ? t('{n} élèves actifs', { n: s.actifs }) : t('{n} élève actif', { n: s.actifs })}`}
                            />
                        </div>
                    ))}
                </div>
                {/* La precision, par-dessus : meme repere horizontal que les barres. */}
                <div className="pointer-events-none absolute inset-y-0 left-0 right-8">
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible text-emerald-500" aria-hidden>
                        <path
                            d={cheminCourbe(points.map((p) => ({ ...p, x: (p.x / 100) * ((semaines.length - 1) / semaines.length) * 100 + 50 / semaines.length })))}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.5}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>
                    {points.map((p, i) =>
                        p.y === null ? null : (
                            <span
                                key={i}
                                className="absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-card bg-emerald-500"
                                style={{ left: `${((i + 0.5) / semaines.length) * 100}%`, bottom: `${100 - p.y}%` }}
                                title={t('{n} % de précision', { n: semaines[i].precision })}
                            />
                        ),
                    )}
                </div>
            </div>
            <div className="mt-2 flex pr-8">
                {semaines.map((s, i) => (
                    <span key={s.debut} className={cn('flex-1 truncate text-center text-xs', i === derniere ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                        {libelleSemaine(s.debut, i === derniere)}
                    </span>
                ))}
            </div>
        </div>
    );
}

function Squelette() {
    const { t } = useT();
    return (
        <div className="space-y-5" aria-busy="true" aria-label={t('Chargement du tableau de la classe')}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
            </div>
            <Skeleton className="h-52 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
        </div>
    );
}

export default function TableauDeClasse({ classroomId, apres }: { classroomId: number; apres?: React.ReactNode }) {
    const { t } = useT();
    const [donnees, setDonnees] = useState<Tableau | null>(null);
    const [erreur, setErreur] = useState(false);
    const [periode, setPeriode] = useState<Periode>('semaine');
    const [toutLeClassement, setToutLeClassement] = useState(false);

    const charger = useCallback(() => {
        setErreur(false);
        axios
            .get<Tableau>(route('center.classes.tableau', classroomId))
            .then((r) => setDonnees(r.data))
            .catch(() => setErreur(true));
    }, [classroomId]);

    useEffect(() => charger(), [charger]);

    if (erreur) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
                <span className="text-muted-foreground">{t('Le tableau de la classe n’a pas pu être chargé.')}</span>
                <Button variant="outline" size="touch" onClick={charger}>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    {t('Réessayer')}
                </Button>
            </div>
        );
    }
    if (!donnees) return <Squelette />;

    const { kpis, semaines } = donnees;
    const classement = donnees.classement[periode];
    const competences = donnees.competences[periode];
    const detailPeriode = t(PERIODES.find((p) => p.cle === periode)!.detail);
    const devoirs = kpis.devoirs;
    const tauxDevoirs = devoirs && devoirs.attendus > 0 ? Math.round((devoirs.rendus / devoirs.attendus) * 100) : null;
    const ecartPrecision = kpis.precision !== null && kpis.precision_avant !== null ? kpis.precision - kpis.precision_avant : null;
    // Le classement en liste, sans podium : les 5 premiers, le reste sur demande.
    const lignesClassement = toutLeClassement ? classement.eleves : classement.eleves.slice(0, 5);

    return (
        <div className="space-y-4">
            {/* Chiffres de la semaine : 4 tuiles compactes. */}
            <Section titre={t('Cette semaine')} action={<span className="text-[13px] text-muted-foreground">{t('vs 7 jours d’avant')}</span>}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Tuile
                        valeur={
                            <>
                                {kpis.eleves_actifs}
                                <span className="text-sm font-medium text-muted-foreground"> / {kpis.eleves_total}</span>
                            </>
                        }
                        libelle={t('Élèves actifs')}
                    />
                    <Tuile
                        valeur={
                            <span className="inline-flex items-center gap-1.5">
                                {kpis.exercices}
                                <Tendance v={variation(kpis.exercices, kpis.exercices_avant)} titre={t('{n} la semaine précédente', { n: kpis.exercices_avant })} />
                            </span>
                        }
                        libelle={t('Exercices faits')}
                    />
                    <Tuile
                        valeur={
                            <span className="inline-flex items-center gap-1.5">
                                {duree(kpis.temps_secondes)}
                                <Tendance v={variation(kpis.temps_secondes, kpis.temps_avant_secondes)} titre={t('{n} la semaine précédente', { n: duree(kpis.temps_avant_secondes) })} />
                            </span>
                        }
                        libelle={t('Temps de travail')}
                    />
                    <Tuile
                        valeur={
                            <span className="inline-flex items-center gap-1.5">
                                {kpis.precision !== null ? `${Math.round(kpis.precision)} %` : '—'}
                                <Tendance v={ecartPoints(ecartPrecision)} titre={t('Écart en points avec la semaine précédente')} />
                            </span>
                        }
                        libelle={t('Précision moyenne')}
                    />
                </div>
                {devoirs && (
                    <div className="space-y-1 pt-1">
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <ClipboardCheck className="h-4 w-4 text-muted-foreground" aria-hidden />
                                {t('Devoirs rendus à temps')}
                            </span>
                            <span className="font-semibold tabular-nums">{tauxDevoirs !== null ? `${tauxDevoirs} %` : '—'}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div className={cn('h-full rounded-full', couleurReussite(tauxDevoirs))} style={{ width: `${tauxDevoirs ?? 0}%` }} />
                        </div>
                        <p className="text-[13px] text-muted-foreground tabular-nums">
                            {devoirs.devoirs > 1
                                ? t('{rendus} / {attendus} sur {n} devoirs échus', { rendus: devoirs.rendus, attendus: devoirs.attendus, n: devoirs.devoirs })
                                : t('{rendus} / {attendus} sur {n} devoir échu', { rendus: devoirs.rendus, attendus: devoirs.attendus, n: devoirs.devoirs })}
                        </p>
                    </div>
                )}
            </Section>

            <Section titre={t('Activité des 6 dernières semaines')}>
                {semaines.every((s) => s.exercices === 0) ? (
                    <p className="py-2 text-[15px] text-muted-foreground">{t('Aucun exercice fait par la classe ces six dernières semaines.')}</p>
                ) : (
                    <Courbe semaines={semaines} />
                )}
            </Section>

            {/* Une seule periode pour la reussite et le classement. */}
            <Section titre={t('Réussite par compétence')}>
                <ChoixPeriode valeur={periode} onChange={setPeriode} />
                {competences.length === 0 ? (
                    <p className="py-2 text-[15px] text-muted-foreground">{t('Aucun exercice noté sur cette période ({detail}).', { detail: detailPeriode })}</p>
                ) : (
                    <ul className="space-y-3 pt-1">
                        {competences.map((c) => (
                            <li key={c.cle} className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]">
                                <span className="truncate font-medium" title={t(c.libelle)}>
                                    {t(c.libelle)}
                                </span>
                                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                                    <div className={cn('h-full rounded-full', couleurReussite(c.precision))} style={{ width: `${Math.max(2, c.precision)}%` }} />
                                </div>
                                <span className="w-20 text-right tabular-nums">
                                    <span className="font-semibold">{Math.round(c.precision)} %</span>
                                    <span className="ml-1 text-xs text-muted-foreground">({c.exercices})</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>

            <Section
                titre={
                    <span className="inline-flex items-center gap-1.5">
                        <Trophy className="h-4 w-4 text-amber-500" aria-hidden />
                        {t('Classement de la classe')}
                    </span>
                }
            >
                <p className="text-[13px] text-muted-foreground">{t('XP gagnés en exercices · {detail}', { detail: detailPeriode })}</p>
                {classement.eleves.length === 0 ? (
                    <p className="py-2 text-[15px] text-muted-foreground">{t('Aucun élève n’a encore rejoint cette classe.')}</p>
                ) : (
                    <>
                        <ol className="-mx-4 divide-y divide-border border-y border-border bg-card sm:mx-0 sm:overflow-hidden sm:rounded-xl sm:border">
                            {lignesClassement.map((e) => {
                                const actif = e.exercices > 0;
                                const regulier = classement.plus_regulier === e.id;
                                const progresse = classement.meilleure_progression === e.id;
                                return (
                                    <li key={e.id}>
                                        <Link
                                            href={route('center.students.show', e.id)}
                                            className={cn('flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-muted/40 sm:px-3', !actif && 'text-muted-foreground')}
                                        >
                                            <span className={cn('w-6 shrink-0 text-center text-[15px] font-bold tabular-nums', actif && e.rang <= 3 && 'text-amber-600 dark:text-amber-400')}>
                                                {actif ? e.rang : '—'}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className={cn('block truncate text-[15px] font-semibold', actif && 'text-foreground')}>
                                                    {e.name}
                                                    {regulier && (
                                                        <CalendarCheck className="ml-1.5 inline h-4 w-4 text-sky-600 dark:text-sky-400" aria-label={t('Plus régulier')} role="img" />
                                                    )}
                                                    {progresse && (
                                                        <TrendingUp className="ml-1.5 inline h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-label={t('Meilleure progression')} role="img" />
                                                    )}
                                                </span>
                                                <span className="block truncate text-[13px] text-muted-foreground">
                                                    {actif
                                                        ? `${t('{n} ex.', { n: e.exercices })} · ${e.precision !== null ? `${Math.round(e.precision)} %` : '—'}${e.serie > 0 ? ` · ${t('{n} j', { n: e.serie })}` : ''}`
                                                        : e.derniere_activite
                                                          ? t('Dernière activité {quand}', { quand: ilYA(e.derniere_activite) })
                                                          : t('Jamais venu')}
                                                </span>
                                            </span>
                                            <span className={cn('shrink-0 text-right text-[15px] font-semibold tabular-nums', actif && 'text-amber-600 dark:text-amber-400')}>
                                                {e.xp}
                                                <span className="text-xs font-normal text-muted-foreground"> XP</span>
                                            </span>
                                            {e.serie > 0 && <Flame className="hidden h-4 w-4 shrink-0 text-orange-500 sm:block" aria-hidden />}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                        {classement.eleves.length > 5 && (
                            <Button type="button" variant="ghost" size="touch" className="w-full text-primary" onClick={() => setToutLeClassement((v) => !v)}>
                                {toutLeClassement ? t('Voir les 5 premiers') : t('Voir tout le classement ({n})', { n: classement.eleves.length })}
                            </Button>
                        )}
                    </>
                )}
            </Section>
            {apres}
        </div>
    );
}
