import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/lib/i18n/traduire';
import { duree, ilYA } from '@/lib/suivi';
import { cheminCourbe, ecartPoints, initiales, pointsCourbe, prenom, variation, type Variation } from '@/lib/tableau-de-classe';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import axios from 'axios';
import { CalendarCheck, ClipboardCheck, Clock, Flame, ListChecks, RefreshCw, Target, TrendingDown, TrendingUp, Trophy, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

/*
 * Le tableau de bord d'une classe, sur sa fiche : chiffres de la semaine,
 * activite des six dernieres semaines, reussite par competence, classement.
 * Les donnees viennent de GET center/classes/{id}/tableau (TableauDeClasse).
 */

type Periode = 'semaine' | 'mois' | 'tout';

interface Semaine {
    debut: string;
    fin: string;
    exercices: number;
    precision: number | null;
    actifs: number;
    temps_secondes: number;
}
interface Competence {
    cle: string;
    libelle: string;
    exercices: number;
    precision: number;
}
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
interface Classement {
    eleves: LigneClassement[];
    plus_regulier: number | null;
    meilleure_progression: number | null;
}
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

// Or, argent, bronze : les memes que la page Classement des apprenants.
const MEDAILLES = [
    { fond: '#F5A623', ombre: '#d48b10', nom: 'Or' },
    { fond: '#A8A9AD', ombre: '#7d7e82', nom: 'Argent' },
    { fond: '#CD7F32', ombre: '#9a5e20', nom: 'Bronze' },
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

function Kpi({
    icone: Icone,
    libelle,
    valeur,
    detail,
    tendance,
}: {
    icone: typeof Users;
    libelle: string;
    valeur: React.ReactNode;
    detail?: React.ReactNode;
    tendance?: React.ReactNode;
}) {
    return (
        <div className="border-border bg-card min-w-0 rounded-xl border p-3.5">
            <div className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="truncate">{libelle}</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{valeur}</p>
            <div className="text-muted-foreground mt-1 flex min-h-5 flex-wrap items-center gap-1.5 text-xs">
                {tendance}
                {detail && <span className="truncate">{detail}</span>}
            </div>
        </div>
    );
}

function ChoixPeriode({ valeur, onChange }: { valeur: Periode; onChange: (p: Periode) => void }) {
    const { t } = useT();
    return (
        <div role="tablist" aria-label={t('Période')} className="border-border bg-muted/50 inline-flex max-w-full rounded-lg border p-0.5 text-xs">
            {PERIODES.map((p) => (
                <button
                    key={p.cle}
                    type="button"
                    role="tab"
                    aria-selected={valeur === p.cle}
                    onClick={() => onChange(p.cle)}
                    className={cn(
                        'min-h-9 rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors lg:min-h-0',
                        valeur === p.cle ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {t(p.libelle)}
                </button>
            ))}
        </div>
    );
}

function Avatar({ nom, rang, taille = 'md' }: { nom: string; rang: number | null; taille?: 'sm' | 'md' | 'lg' }) {
    const medaille = rang !== null && rang <= 3 ? MEDAILLES[rang - 1] : null;
    const dims = taille === 'lg' ? 'h-16 w-16 text-xl' : taille === 'md' ? 'h-12 w-12 text-base' : 'h-8 w-8 text-xs';
    return (
        <div
            className={cn('flex shrink-0 items-center justify-center rounded-full font-bold', dims, !medaille && 'bg-muted text-foreground')}
            style={medaille ? { background: medaille.fond, color: '#fff', boxShadow: `0 3px 0 0 ${medaille.ombre}` } : undefined}
            aria-hidden
        >
            {initiales(nom)}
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
    const points = pointsCourbe(
        semaines.map((s) => s.precision),
        100,
        100,
        100,
    );
    const derniere = semaines.length - 1;

    return (
        <div>
            <div className="text-muted-foreground mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5">
                    <span className="bg-primary/70 h-2.5 w-2.5 rounded-sm" />
                    {t('Exercices faits')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 rounded bg-emerald-500" />
                    {t('Précision moyenne')}
                </span>
            </div>
            <div className="relative h-40">
                {/* Lignes de repere : 0, 50 et 100 % de precision. */}
                {[0, 50, 100].map((g) => (
                    <div key={g} className="border-border pointer-events-none absolute inset-x-0 border-t border-dashed" style={{ bottom: `${g}%` }}>
                        <span className="bg-card text-muted-foreground absolute -top-2 right-0 pl-1 text-xs">{g} %</span>
                    </div>
                ))}
                <div className="absolute inset-0 flex items-end pr-8">
                    {semaines.map((s, i) => (
                        <div key={s.debut} className="flex h-full flex-1 flex-col items-center justify-end px-1 sm:px-1.5">
                            <span className="text-muted-foreground mb-1 text-xs font-semibold tabular-nums">{s.exercices || ''}</span>
                            <div
                                className={cn('w-full max-w-10 rounded-t-md', i === derniere ? 'bg-primary' : 'bg-primary/40')}
                                style={{ height: `${Math.max(s.exercices ? 4 : 0, (s.exercices / max) * 80)}%` }}
                                title={`${s.exercices > 1 ? t('{n} exercices', { n: s.exercices }) : t('{n} exercice', { n: s.exercices })} · ${s.actifs > 1 ? t('{n} élèves actifs', { n: s.actifs }) : t('{n} élève actif', { n: s.actifs })}`}
                            />
                        </div>
                    ))}
                </div>
                {/* La precision, par-dessus : meme repere horizontal que les barres. */}
                <div className="pointer-events-none absolute inset-y-0 right-8 left-0">
                    <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 h-full w-full overflow-visible text-emerald-500"
                        aria-hidden
                    >
                        <path
                            d={cheminCourbe(
                                points.map((p) => ({
                                    ...p,
                                    x: (p.x / 100) * ((semaines.length - 1) / semaines.length) * 100 + 50 / semaines.length,
                                })),
                            )}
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
                                className="border-card absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 bg-emerald-500"
                                style={{ left: `${((i + 0.5) / semaines.length) * 100}%`, bottom: `${100 - p.y}%` }}
                                title={t('{n} % de précision', { n: semaines[i].precision })}
                            />
                        ),
                    )}
                </div>
            </div>
            <div className="mt-2 flex pr-8">
                {semaines.map((s, i) => (
                    <span
                        key={s.debut}
                        className={cn(
                            'flex-1 truncate text-center text-xs',
                            i === derniere ? 'text-foreground font-semibold' : 'text-muted-foreground',
                        )}
                    >
                        {libelleSemaine(s.debut, i === derniere)}
                    </span>
                ))}
            </div>
        </div>
    );
}

function Podium({ eleves }: { eleves: LigneClassement[] }) {
    const { t } = useT();
    // 2e, 1er, 3e : le premier au centre, plus haut.
    const ordre = [eleves[1], eleves[0], eleves[2]];
    const hauteurs = ['h-14', 'h-20', 'h-10'];
    return (
        <div className="flex items-end justify-center gap-2 pb-1 sm:gap-5">
            {ordre.map((e, i) => {
                if (!e) return <div key={i} className="w-[5.5rem] sm:w-28" />;
                const premier = i === 1;
                const medaille = MEDAILLES[Math.min(e.rang, 3) - 1];
                return (
                    <div key={e.id} className="flex w-[5.5rem] min-w-0 flex-col items-center sm:w-28">
                        {premier && <Trophy className="mb-1 h-5 w-5" style={{ color: MEDAILLES[0].fond }} aria-hidden />}
                        <div className="relative">
                            <Avatar nom={e.name} rang={e.rang} taille={premier ? 'lg' : 'md'} />
                            <span
                                className="border-card absolute -right-1 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold text-white"
                                style={{ background: medaille.fond }}
                                aria-label={t('Médaille {nom}', { nom: t(medaille.nom).toLowerCase() })}
                            >
                                {e.rang}
                            </span>
                        </div>
                        <Link
                            href={route('center.students.show', e.id)}
                            className="mt-1 block max-w-full truncate py-2 text-sm leading-5 font-semibold hover:underline"
                        >
                            {prenom(e.name)}
                        </Link>
                        <p className="text-muted-foreground text-xs font-medium tabular-nums">{e.xp} XP</p>
                        <div
                            className={cn('mt-2 w-full rounded-t-xl border border-b-0', hauteurs[i])}
                            style={{ background: `${medaille.fond}22`, borderColor: `${medaille.fond}55` }}
                        />
                    </div>
                );
            })}
        </div>
    );
}

function Squelette() {
    const { t } = useT();
    return (
        <div className="space-y-5" aria-busy="true" aria-label={t('Chargement du tableau de la classe')}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-[6.5rem] rounded-xl" />
                ))}
            </div>
            <Skeleton className="h-60 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
        </div>
    );
}

export default function TableauDeClasse({ classroomId }: { classroomId: number }) {
    const { t } = useT();
    const [donnees, setDonnees] = useState<Tableau | null>(null);
    const [erreur, setErreur] = useState(false);
    const [periode, setPeriode] = useState<Periode>('semaine');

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
            <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                    <span className="text-muted-foreground">{t('Le tableau de la classe n’a pas pu être chargé.')}</span>
                    <Button variant="outline" size="sm" onClick={charger}>
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                        {t('Réessayer')}
                    </Button>
                </CardContent>
            </Card>
        );
    }
    if (!donnees) return <Squelette />;

    const { kpis, semaines } = donnees;
    const classement = donnees.classement[periode];
    const competences = donnees.competences[periode];
    const detailPeriode = t(PERIODES.find((p) => p.cle === periode)!.detail);
    const actifsDuClassement = classement.eleves.filter((e) => e.exercices > 0);
    const podium = actifsDuClassement.slice(0, 3);
    const devoirs = kpis.devoirs;
    const tauxDevoirs = devoirs && devoirs.attendus > 0 ? Math.round((devoirs.rendus / devoirs.attendus) * 100) : null;
    const ecartPrecision = kpis.precision !== null && kpis.precision_avant !== null ? kpis.precision - kpis.precision_avant : null;

    return (
        <div className="space-y-5">
            {/* Chiffres de la semaine */}
            <section aria-label={t('Chiffres de la semaine')} className="space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-base font-semibold">{t('Cette semaine')}</h2>
                    <span className="text-muted-foreground text-xs">{t('7 derniers jours, comparés aux 7 d’avant')}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Kpi
                        icone={Users}
                        libelle={t('Élèves actifs')}
                        valeur={
                            <>
                                {kpis.eleves_actifs}
                                <span className="text-muted-foreground text-base font-medium"> / {kpis.eleves_total}</span>
                            </>
                        }
                        detail={
                            kpis.eleves_total > 0
                                ? t('{n} % de la classe', { n: Math.round((kpis.eleves_actifs / kpis.eleves_total) * 100) })
                                : t('Aucun élève')
                        }
                    />
                    <Kpi
                        icone={ListChecks}
                        libelle={t('Exercices faits')}
                        valeur={kpis.exercices}
                        tendance={
                            <Tendance
                                v={variation(kpis.exercices, kpis.exercices_avant)}
                                titre={t('{n} la semaine précédente', { n: kpis.exercices_avant })}
                            />
                        }
                        detail={t('vs sem. préc.')}
                    />
                    <Kpi
                        icone={Clock}
                        libelle={t('Temps de travail')}
                        valeur={duree(kpis.temps_secondes)}
                        tendance={
                            <Tendance
                                v={variation(kpis.temps_secondes, kpis.temps_avant_secondes)}
                                titre={t('{n} la semaine précédente', { n: duree(kpis.temps_avant_secondes) })}
                            />
                        }
                        detail={t('vs sem. préc.')}
                    />
                    <Kpi
                        icone={Target}
                        libelle={t('Précision moyenne')}
                        valeur={kpis.precision !== null ? `${Math.round(kpis.precision)} %` : '—'}
                        tendance={<Tendance v={ecartPoints(ecartPrecision)} titre={t('Écart en points avec la semaine précédente')} />}
                        detail={kpis.precision === null ? t('Pas d’exercice noté') : t('vs sem. préc.')}
                    />
                </div>
                {devoirs && (
                    <div className="border-border bg-card flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-3.5 text-sm">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                            <ClipboardCheck className="text-muted-foreground h-4 w-4" aria-hidden />
                            {t('Devoirs rendus à temps')}
                        </span>
                        <div className="bg-muted h-2 min-w-24 flex-1 overflow-hidden rounded-full">
                            <div className={cn('h-full rounded-full', couleurReussite(tauxDevoirs))} style={{ width: `${tauxDevoirs ?? 0}%` }} />
                        </div>
                        <span className="tabular-nums">
                            <span className="font-semibold">{tauxDevoirs !== null ? `${tauxDevoirs} %` : '—'}</span>
                            <span className="text-muted-foreground">
                                {' · '}
                                {devoirs.devoirs > 1
                                    ? t('{rendus} / {attendus} sur {n} devoirs échus', {
                                          rendus: devoirs.rendus,
                                          attendus: devoirs.attendus,
                                          n: devoirs.devoirs,
                                      })
                                    : t('{rendus} / {attendus} sur {n} devoir échu', {
                                          rendus: devoirs.rendus,
                                          attendus: devoirs.attendus,
                                          n: devoirs.devoirs,
                                      })}
                            </span>
                        </span>
                    </div>
                )}
            </section>

            {/* Activite des six dernieres semaines */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-base">{t('Activité des 6 dernières semaines')}</CardTitle>
                </CardHeader>
                <CardContent>
                    {semaines.every((s) => s.exercices === 0) ? (
                        <p className="text-muted-foreground py-6 text-center text-sm">
                            {t('Aucun exercice fait par la classe ces six dernières semaines.')}
                        </p>
                    ) : (
                        <Courbe semaines={semaines} />
                    )}
                </CardContent>
            </Card>

            {/* Reussite par competence */}
            <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
                    <CardTitle className="text-base">{t('Réussite par compétence')}</CardTitle>
                    <ChoixPeriode valeur={periode} onChange={setPeriode} />
                </CardHeader>
                <CardContent>
                    {competences.length === 0 ? (
                        <p className="text-muted-foreground py-4 text-center text-sm">
                            {t('Aucun exercice noté sur cette période ({detail}).', { detail: detailPeriode })}
                        </p>
                    ) : (
                        <ul className="space-y-3">
                            {competences.map((c) => (
                                <li
                                    key={c.cle}
                                    className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]"
                                >
                                    <span className="truncate font-medium" title={t(c.libelle)}>
                                        {t(c.libelle)}
                                    </span>
                                    <div className="bg-muted h-2.5 overflow-hidden rounded-full">
                                        <div
                                            className={cn('h-full rounded-full', couleurReussite(c.precision))}
                                            style={{ width: `${Math.max(2, c.precision)}%` }}
                                        />
                                    </div>
                                    <span className="w-20 text-right tabular-nums">
                                        <span className="font-semibold">{Math.round(c.precision)} %</span>
                                        <span className="text-muted-foreground ml-1 text-xs">({c.exercices})</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>

            {/* Classement de la classe */}
            <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Trophy className="h-4 w-4 text-amber-500" aria-hidden />
                            {t('Classement de la classe')}
                        </CardTitle>
                        <p className="text-muted-foreground mt-0.5 text-xs">{t('XP gagnés en exercices · {detail}', { detail: detailPeriode })}</p>
                    </div>
                    <ChoixPeriode valeur={periode} onChange={setPeriode} />
                </CardHeader>
                <CardContent className="space-y-5">
                    {classement.eleves.length === 0 ? (
                        <p className="text-muted-foreground py-4 text-center text-sm">{t('Aucun élève n’a encore rejoint cette classe.')}</p>
                    ) : (
                        <>
                            {podium.length > 0 ? (
                                <Podium eleves={podium} />
                            ) : (
                                <p className="text-muted-foreground py-2 text-center text-sm">
                                    {t('Personne n’a encore fait d’exercice sur cette période.')}
                                </p>
                            )}

                            <div className="border-border overflow-hidden rounded-xl border">
                                <div className="border-border bg-muted/40 text-muted-foreground hidden grid-cols-[2.5rem_minmax(0,1fr)_4.5rem_4rem_6.5rem_3.5rem] gap-2 border-b px-3 py-2 text-xs font-semibold tracking-wide uppercase sm:grid">
                                    <span>{t('Rang')}</span>
                                    <span>{t('Élève')}</span>
                                    <span className="text-right">XP</span>
                                    <span className="text-right">{t('Exerc.')}</span>
                                    <span className="text-right">{t('Précision')}</span>
                                    <span className="text-right">{t('Série')}</span>
                                </div>
                                <ol className="divide-border divide-y">
                                    {classement.eleves.map((e) => {
                                        const actif = e.exercices > 0;
                                        const regulier = classement.plus_regulier === e.id;
                                        const progresse = classement.meilleure_progression === e.id;
                                        const ecart = ecartPoints(e.progression);
                                        return (
                                            <li
                                                key={e.id}
                                                className={cn(
                                                    'grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-sm sm:grid-cols-[2.5rem_minmax(0,1fr)_4.5rem_4rem_6.5rem_3.5rem]',
                                                    !actif && 'text-muted-foreground',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'text-center font-bold tabular-nums sm:text-left',
                                                        actif && e.rang <= 3 && 'text-foreground',
                                                    )}
                                                >
                                                    {actif ? e.rang : '—'}
                                                </span>
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <Avatar nom={e.name} rang={actif ? e.rang : null} taille="sm" />
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={route('center.students.show', e.id)}
                                                            className={cn(
                                                                'block truncate py-2 leading-5 font-medium hover:underline lg:py-0',
                                                                actif && 'text-foreground',
                                                            )}
                                                        >
                                                            {e.name}
                                                        </Link>
                                                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                                            {regulier && (
                                                                <span
                                                                    className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-1.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300"
                                                                    title={t('{n} jours d’activité sur la période', { n: e.jours_actifs })}
                                                                >
                                                                    <CalendarCheck className="h-3 w-3" aria-hidden />
                                                                    {t('Plus régulier')}
                                                                </span>
                                                            )}
                                                            {progresse && (
                                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                                                    <TrendingUp className="h-3 w-3" aria-hidden />
                                                                    {t('Meilleure progression')}
                                                                </span>
                                                            )}
                                                            {/* Sur telephone, les colonnes se lisent ici. */}
                                                            <span className="text-muted-foreground text-xs sm:hidden">
                                                                {actif
                                                                    ? `${t('{n} ex.', { n: e.exercices })} · ${e.precision !== null ? `${Math.round(e.precision)} %` : '—'}${e.serie > 0 ? ` · ${t('{n} j', { n: e.serie })}` : ''}`
                                                                    : e.derniere_activite
                                                                      ? t('Dernière activité {quand}', { quand: ilYA(e.derniere_activite) })
                                                                      : t('Jamais venu')}
                                                            </span>
                                                            {!actif && (
                                                                <span className="text-muted-foreground hidden text-xs sm:inline">
                                                                    {e.derniere_activite
                                                                        ? t('Dernière activité {quand}', { quand: ilYA(e.derniere_activite) })
                                                                        : t('Jamais venu')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span
                                                    className={cn(
                                                        'text-right font-semibold tabular-nums',
                                                        actif && 'text-amber-600 dark:text-amber-400',
                                                    )}
                                                >
                                                    {e.xp}
                                                    <span className="text-muted-foreground text-xs font-normal sm:hidden"> XP</span>
                                                </span>
                                                <span className="hidden text-right tabular-nums sm:block">{e.exercices}</span>
                                                <span className="hidden flex-col items-end gap-0.5 tabular-nums sm:flex">
                                                    <span>{e.precision !== null ? `${Math.round(e.precision)} %` : '—'}</span>
                                                    {ecart && ecart.sens !== 'stable' && (
                                                        <Tendance v={ecart} titre={t('Écart avec la période précédente')} />
                                                    )}
                                                </span>
                                                <span
                                                    className="hidden items-center justify-end gap-0.5 tabular-nums sm:flex"
                                                    title={t('Jours d’affilée')}
                                                >
                                                    {e.serie > 0 ? (
                                                        <>
                                                            <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden />
                                                            {e.serie}
                                                        </>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
