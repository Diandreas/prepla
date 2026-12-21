import { Illustration } from '@/components/illustration';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronDown, ClipboardList, Clock, TrendingDown, TrendingUp } from '@/components/prepla-icons';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { Liste, Ligne, LigneVide, MenuActions, Section, TitrePage, Tuile, Tuiles } from '@/components/center/mobile-ui';
import { dateHeure, duree } from '@/lib/suivi';
import { Drapeau } from '@/components/center/barre-classement';
import { activiteCoherente } from '@/lib/classement-centre';
import { useT } from '@/lib/i18n/traduire';
import { ecartPoints, variation } from '@/lib/tableau-de-classe';
import {
    BarresCompetences,
    CourbeSemaines,
    HistogrammeJours,
    ilYALangue,
    Kpi,
    Tendance,
    type CompetenceStat,
    type SemaineStat,
} from '@/components/center/statistiques';

interface Center {
    id: number;
    name: string;
    seats_limit: number;
    seats_used: number;
    classrooms_count: number;
}
interface Semaine { eleves: number; actifs: number; exercices: number; minutes: number }
interface Classe { id: number; name: string; level: string | null; enseignants: string[]; eleves: number; derniere_activite: string | null }
interface ARelancer { id: number; name: string; derniere_activite: string | null }
interface ActifsMois { eleves: number; palier: string; plafond?: number | null }
interface ClasseActivite { id: number; name: string; eleves: number; exercices: number; avant: number; actifs: number; precision: number | null }
interface Statistiques {
    semaines: SemaineStat[];
    competences: CompetenceStat[];
    devoirs: { rendus: number; attendus: number; rendus_avant: number; attendus_avant: number };
    rythme: { jours: { jour: string; exercices: number }[]; heures: number[]; pic: { debut: number; fin: number; part: number } | null };
    classes_actives: ClasseActivite[];
    classes_decrochent: ClasseActivite[];
}

function taux(n: number, sur: number): number | null {
    return sur > 0 ? Math.round((n / sur) * 100) : null;
}

/** Une classe dans « les plus actives » ou « qui decrochent ». */
function LigneClasse({ k, decroche }: { k: ClasseActivite; decroche?: boolean }) {
    const { t, langue } = useT();
    const v = variation(k.exercices, k.avant);
    const parEleve = (k.exercices / Math.max(1, k.eleves)).toFixed(1);
    return (
        <Link
            href={route('center.classes.show', k.id)}
            className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-2 text-sm transition last:border-b-0 hover:bg-muted/40"
        >
            <span className="min-w-0">
                <span className="block truncate font-medium">{k.name}</span>
                <span className="block text-[13px] text-muted-foreground">
                    {k.actifs > 1 ? t('{actifs} / {eleves} actifs', { actifs: k.actifs, eleves: k.eleves }) : t('{actifs} / {eleves} actif', { actifs: k.actifs, eleves: k.eleves })}
                    {k.precision !== null && <> · {t('{p} % de réussite', { p: Math.round(k.precision) })}</>}
                </span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-0.5">
                <span className="text-[13px] tabular-nums text-muted-foreground">
                    {decroche
                        ? t('{n} exo (avant {avant})', { n: k.exercices, avant: k.avant })
                        : t('{n} exo · {moyenne}/élève', { n: k.exercices, moyenne: langue === 'en' ? parEleve : parEleve.replace('.', ',') })}
                </span>
                <Tendance v={v} titre={t("Exercices, comparés aux 7 jours d'avant")} />
            </span>
        </Link>
    );
}
interface LigneRepartition { cle: string; libelle: string; drapeau?: string | null; classes: number; eleves: number }
interface Repartition { langues: LigneRepartition[]; niveaux: LigneRepartition[] }

/**
 * Une colonne de la repartition : une ligne par langue (ou niveau), une barre
 * proportionnelle au nombre d'eleves, et un lien vers la page Eleves filtree.
 */
function Colonne({ titre, filtre, lignes }: { titre: string; filtre: 'langue' | 'niveau'; lignes: LigneRepartition[] }) {
    const { t } = useT();
    const max = Math.max(1, ...lignes.map((l) => l.eleves));
    return (
        <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titre}</p>
            {lignes.length === 0 && <p className="text-sm text-muted-foreground">{t('Rien à répartir pour le moment.')}</p>}
            {lignes.map((l) => (
                <Link
                    key={l.cle}
                    href={route('center.students.index', { [filtre]: l.cle })}
                    className="block rounded-md px-2 py-1.5 text-sm transition hover:bg-muted/50"
                >
                    <span className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 font-medium">
                            {l.drapeau && <Drapeau emoji={l.drapeau} />}
                            <span className="truncate">{t(l.libelle)}</span>
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                            {Math.abs(l.eleves) > 1 ? t('{n} élèves', { n: l.eleves }) : t('{n} élève', { n: l.eleves })} ·{' '}
                            {Math.abs(l.classes) > 1 ? t('{n} classes', { n: l.classes }) : t('{n} classe', { n: l.classes })}
                        </span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-primary/70" style={{ width: `${(l.eleves / max) * 100}%` }} />
                    </span>
                </Link>
            ))}
        </div>
    );
}

function Stat({ label, value, detail, href }: { label: string; value: React.ReactNode; detail?: string; href?: string }) {
    const inner = (
        <Card className="h-full transition-colors hover:bg-muted/30">
            <CardContent className="p-4">
                <p className="text-2xl font-bold tabular-nums">{value}</p>
                <p className="text-sm text-muted-foreground">{label}</p>
                {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
            </CardContent>
        </Card>
    );
    return href ? <Link href={href}>{inner}</Link> : inner;
}

/** Une classe qui ne travaille plus depuis une semaine se voit d'un coup d'oeil. */
function etat(derniere: string | null, t: ReturnType<typeof useT>['t'], langue: string): { texte: string; point: string } {
    if (!derniere) return { texte: t('Aucune activité'), point: 'bg-muted-foreground/40' };
    const jours = (Date.now() - new Date(derniere).getTime()) / 86_400_000;
    if (jours > 7) return { texte: t('Inactive · {quand}', { quand: ilYALangue(derniere, langue) }), point: 'bg-amber-500' };
    return { texte: t('Active · {quand}', { quand: ilYALangue(derniere, langue) }), point: 'bg-emerald-500' };
}

/**
 * Section repliee « Voir le detail » (balise details native : clavier et lecteur
 * d'ecran gratuits, aucun etat React). Le tableau de bord montrait une quinzaine
 * de blocs d'un coup : trop de choix pour un coup d'oeil (loi de Hick).
 */
function Detail({ titre, resume, children }: { titre: string; resume?: string; children: React.ReactNode }) {
    return (
        <details className="group border-t border-border pt-2">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                    {titre}
                    {resume && <span className="block truncate text-[13px] font-normal text-muted-foreground">{resume}</span>}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-5 pt-2 pb-4">{children}</div>
        </details>
    );
}

/**
 * Le point de depart d'un responsable ou d'un enseignant : la semaine a-t-elle
 * ete travaillee, quelle classe decroche, qui relancer — et les gestes courants
 * a portee de main. Il ne donnait que trois chiffres.
 */
export default function CenterDashboard({
    center,
    semaine,
    classes,
    a_relancer,
    actifs_mois = null,
    repartition = { langues: [], niveaux: [] },
    joursAvantRelance = 7,
    statistiques = null,
}: {
    center: Center;
    semaine: Semaine;
    classes: Classe[];
    a_relancer: ARelancer[];
    actifs_mois?: ActifsMois | null;
    repartition?: Repartition;
    joursAvantRelance?: number;
    statistiques?: Statistiques | null;
}) {
    const { t, langue } = useT();
    const { auth } = usePage().props as unknown as { auth?: { center?: { role?: string } } };
    const responsable = auth?.center?.role === 'center_admin';

    const activite = (iso: string) => {
        const texte = activiteCoherente(iso, 'a_relancer', joursAvantRelance, (d: string | null) => ilYALangue(d, langue));
        return texte === `il y a plus de ${joursAvantRelance} jours` ? t('il y a plus de {n} jours', { n: joursAvantRelance }) : texte;
    };

    const s = statistiques;
    const courante = s?.semaines[s.semaines.length - 1] ?? null;
    const precedente = s && s.semaines.length > 1 ? s.semaines[s.semaines.length - 2] : null;
    const tauxDevoirs = s ? taux(s.devoirs.rendus, s.devoirs.attendus) : null;
    const tauxDevoirsAvant = s ? taux(s.devoirs.rendus_avant, s.devoirs.attendus_avant) : null;

    return (
        <AppLayout>
            <Head title={center.name} />
            <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:p-6">
                <TitrePage
                    titre={center.name}
                    sousTitre={responsable ? t('Tableau de bord du centre') : t('Mes classes dans ce centre')}
                    actions={
                        responsable ? (
                            <MenuActions
                                libelle={t('Plus d’actions')}
                                actions={[
                                    { libelle: t('Nouvelle classe'), href: route('center.classes.index') },
                                    { libelle: t('Équipe'), href: route('center.equipe') },
                                ]}
                            />
                        ) : undefined
                    }
                />
                {/* Une seule action principale : la plus frequente. */}
                <Button asChild size="touch" className="w-full sm:w-auto">
                    <Link href={route('center.assignments.create')}>
                        <ClipboardList className="mr-1.5 h-4 w-4" /> {t('Donner un devoir')}
                    </Link>
                </Button>

                {s && courante ? (
                    <Section titre={t('Cette semaine')} action={<span className="text-[13px] text-muted-foreground">{t('vs 7 jours d’avant')}</span>}>
                        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                            <Link href={route('center.students.index')} className="block min-w-0 rounded-xl transition hover:opacity-90">
                                <Tuile
                                    valeur={
                                        <span className="inline-flex items-center gap-1.5">
                                            <span>
                                                {courante.actifs}
                                                <span className="text-sm font-medium text-muted-foreground"> / {semaine.eleves}</span>
                                            </span>
                                            <Tendance v={variation(courante.actifs, precedente?.actifs ?? 0)} titre={t("Comparé aux 7 jours d'avant")} />
                                        </span>
                                    }
                                    libelle={t('Élèves actifs')}
                                />
                            </Link>
                            <Tuile
                                valeur={
                                    <span className="inline-flex items-center gap-1.5">
                                        {courante.exercices}
                                        <Tendance v={variation(courante.exercices, precedente?.exercices ?? 0)} titre={precedente ? t('avant : {valeur}', { valeur: precedente.exercices }) : undefined} />
                                    </span>
                                }
                                libelle={t('Exercices faits')}
                            />
                            <Tuile
                                valeur={
                                    <span className="inline-flex items-center gap-1.5">
                                        {courante.precision !== null ? `${Math.round(courante.precision)} %` : '—'}
                                        <Tendance
                                            v={courante.precision !== null && precedente?.precision != null ? ecartPoints(courante.precision - precedente.precision) : null}
                                            titre={precedente?.precision != null ? t('avant : {valeur}', { valeur: `${Math.round(precedente.precision)} %` }) : undefined}
                                        />
                                    </span>
                                }
                                libelle={t('Précision moyenne')}
                            />
                            <Tuile
                                valeur={
                                    <span className="inline-flex items-center gap-1.5">
                                        {tauxDevoirs !== null ? `${tauxDevoirs} %` : '—'}
                                        <Tendance
                                            v={tauxDevoirs !== null && tauxDevoirsAvant !== null ? ecartPoints(tauxDevoirs - tauxDevoirsAvant) : null}
                                            titre={s.devoirs.attendus > 0 ? t('{rendus} / {attendus} copies', { rendus: s.devoirs.rendus, attendus: s.devoirs.attendus }) : t('aucune échéance')}
                                        />
                                    </span>
                                }
                                libelle={t('Devoirs rendus à temps')}
                            />
                        </div>
                    </Section>
                ) : (
                    <Tuiles colonnes={2}>
                        <Link href={route('center.students.index')} className="block min-w-0">
                            <Tuile libelle={t('Élèves actifs cette semaine')} valeur={`${semaine.actifs} / ${semaine.eleves}`} />
                        </Link>
                        <Tuile libelle={t('Exercices · {duree}', { duree: duree(semaine.minutes * 60) })} valeur={semaine.exercices} />
                    </Tuiles>
                )}

                {/* Loi de Hick / Miller : en haut, seulement les 4 chiffres cles et ce qui
                    demande un geste (eleves a relancer, classes). Le reste est replie. */}
                {a_relancer.length > 0 && (
                    <Section titre={t('À relancer ({n})', { n: a_relancer.length })}>
                        <p className="text-[13px] text-muted-foreground">{t("Jamais venus, ou sans exercice depuis plus d'une semaine.")}</p>
                        <Liste>
                            {a_relancer.map((e) => (
                                <Ligne
                                    key={e.id}
                                    href={route('center.students.show', e.id)}
                                    debut={<AvatarInitiales nom={e.name} />}
                                    titre={e.name}
                                    meta={<span title={dateHeure(e.derniere_activite)}>{e.derniere_activite ? activite(e.derniere_activite) : t('jamais venu')}</span>}
                                />
                            ))}
                        </Liste>
                    </Section>
                )}

                <Section titre={responsable ? t('Les classes') : t('Mes classes')}>
                    {classes.length === 0 ? (
                        <LigneVide>{responsable ? t('Aucune classe pour le moment.') : t("Aucune classe ne t'est encore confiée dans ce centre.")}</LigneVide>
                    ) : (
                        <Liste>
                            {classes.map((k) => {
                                const e = etat(k.derniere_activite, t, langue);
                                return (
                                    <Ligne
                                        key={k.id}
                                        href={route('center.classes.show', k.id)}
                                        debut={<span aria-hidden className={`h-2.5 w-2.5 rounded-full ${e.point}`} />}
                                        titre={
                                            <>
                                                {k.name}
                                                {k.level && <span className="font-normal text-muted-foreground"> · {k.level}</span>}
                                            </>
                                        }
                                        meta={
                                            <span title={dateHeure(k.derniere_activite)}>
                                                {[
                                                    k.eleves > 1 ? t('{n} élèves', { n: k.eleves }) : t('{n} élève', { n: k.eleves }),
                                                    responsable ? (k.enseignants.length ? k.enseignants.join(', ') : t('Sans enseignant')) : null,
                                                    e.texte,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </span>
                                        }
                                    />
                                );
                            })}
                        </Liste>
                    )}
                </Section>

                <Detail titre={t("Voir le détail")} resume={t("Temps de travail, places, activité sur 8 semaines, compétences, répartition")}>
                        {s && courante && (
                            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                                    <Kpi
                                        icone={Clock}
                                        libelle={t('Temps de travail')}
                                        valeur={duree(courante.minutes * 60)}
                                        tendance={<Tendance v={variation(courante.minutes, precedente?.minutes ?? 0)} />}
                                        detail={precedente ? t('avant : {valeur}', { valeur: duree(precedente.minutes * 60) }) : undefined}
                                    />
                            </div>
                        )}

                    <div className={`grid grid-cols-2 gap-3 ${responsable && actifs_mois ? 'lg:grid-cols-3' : ''}`}>
                        <Stat label={t('Classes')} value={center.classrooms_count} href={route('center.classes.index')} />
                        <Stat
                            label={t('Places occupées')}
                            value={`${center.seats_used} / ${center.seats_limit}`}
                            detail={t('{n} restantes', { n: Math.max(0, center.seats_limit - center.seats_used) })}
                        />
                        {responsable && actifs_mois && (
                            <Card className="col-span-2 lg:col-span-1">
                                <CardContent className="p-4">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <p className="text-2xl font-bold tabular-nums">{actifs_mois.eleves}</p>
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                                            {t('Palier {palier}', { palier: actifs_mois.palier === 'reseau' ? t('réseau') : actifs_mois.palier })}
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{t('Élèves actifs ce mois-ci')}</p>
                                    {actifs_mois.plafond ? (
                                        <>
                                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                                                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (actifs_mois.eleves / actifs_mois.plafond) * 100)}%` }} />
                                            </div>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {t('{n} avant le plafond du palier ({plafond})', { n: Math.max(0, actifs_mois.plafond - actifs_mois.eleves), plafond: actifs_mois.plafond })}
                                            </p>
                                        </>
                                    ) : null}
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {s && (
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base">{t('Activité sur 8 semaines')}</CardTitle>
                                <p className="text-xs text-muted-foreground">{t('Exercices faits chaque semaine, et la précision moyenne de vos élèves.')}</p>
                            </CardHeader>
                            <CardContent>
                                <CourbeSemaines semaines={s.semaines} />
                            </CardContent>
                        </Card>
                    )}

                    {s && (
                        <div className="grid gap-5 md:grid-cols-2">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base">{t('Réussite par compétence')}</CardTitle>
                                    <p className="text-xs text-muted-foreground">{t('Sur les 8 dernières semaines.')}</p>
                                </CardHeader>
                                <CardContent>
                                    <BarresCompetences competences={s.competences} />
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base">{t('Quand vos élèves travaillent')}</CardTitle>
                                    <p className="text-xs text-muted-foreground">{t('Exercices par jour de la semaine, à l’heure du centre, sur 8 semaines.')}</p>
                                </CardHeader>
                                <CardContent>
                                    <HistogrammeJours jours={s.rythme.jours} pic={s.rythme.pic} />
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {s && (s.classes_actives.length > 0 || s.classes_decrochent.length > 0) && (
                        <div className="grid gap-5 md:grid-cols-2">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="flex items-center gap-1.5 text-base">
                                        <TrendingUp className="h-4 w-4 text-emerald-500" aria-hidden /> {t('Classes les plus actives')}
                                    </CardTitle>
                                    <p className="text-xs text-muted-foreground">{t('Le plus d’exercices par élève cette semaine.')}</p>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    {s.classes_actives.length === 0 && <p className="text-sm text-muted-foreground">{t('Aucune classe n’a travaillé cette semaine.')}</p>}
                                    {s.classes_actives.map((k) => <LigneClasse key={k.id} k={k} />)}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="flex items-center gap-1.5 text-base">
                                        <TrendingDown className="h-4 w-4 text-rose-500" aria-hidden /> {t('Classes qui décrochent')}
                                    </CardTitle>
                                    <p className="text-xs text-muted-foreground">{t('Au moins un tiers d’exercices en moins que la semaine d’avant.')}</p>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    {s.classes_decrochent.length === 0 && (
                                        <div className="flex items-center gap-3">
                                            <Illustration src="/illustrations/centre/tout-va-bien.webp" alt="" size={64} className="mx-0 shrink-0" />
                                            <p className="text-sm text-muted-foreground">{t('Aucune classe en baisse : bonne nouvelle.')}</p>
                                        </div>
                                    )}
                                    {s.classes_decrochent.map((k) => <LigneClasse key={k.id} k={k} decroche />)}
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {(repartition.langues.length > 0 || repartition.niveaux.length > 0) && (
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base">{t('Répartition')}</CardTitle>
                                <p className="text-xs text-muted-foreground">{t('Par langue et par niveau. Cliquez une ligne pour voir ces élèves.')}</p>
                            </CardHeader>
                            <CardContent className="grid gap-5 sm:grid-cols-2">
                                <Colonne titre={t('Par langue')} filtre="langue" lignes={repartition.langues} />
                                <Colonne titre={t('Par niveau')} filtre="niveau" lignes={repartition.niveaux} />
                            </CardContent>
                        </Card>
                    )}
                </Detail>
            </div>
        </AppLayout>
    );
}
