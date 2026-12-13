import AnalyseIa from '@/components/center/analyse-ia';
import {
    BarresCompetences,
    BarresMinutes,
    CalendrierRegularite,
    CourbeSemaines,
    precisionPonderee,
    Tendance,
    type CompetenceStat,
    type JourCalendrier,
    type SemaineStat,
} from '@/components/center/statistiques';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { competence, dateHeure, duree, ilYA } from '@/lib/suivi';
import { ecartPoints } from '@/lib/tableau-de-classe';
import { lienWhatsApp } from '@/lib/whatsapp-eleve';
import { Head, Link } from '@inertiajs/react';
import { BookOpen, ChevronLeft, ClipboardList, Download, MessageCircle, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';

type StatutDevoir = 'a_temps' | 'rendus_en_retard' | 'en_retard' | 'a_faire';
interface StatistiquesEleve {
    semaines: SemaineStat[];
    semaines_classe: SemaineStat[] | null;
    competences: CompetenceStat[];
    calendrier: JourCalendrier[];
    devoirs: {
        a_temps: number;
        rendus_en_retard: number;
        en_retard: number;
        a_faire: number;
        derniers: { id: number; titre: string; echeance: string | null; statut: StatutDevoir }[];
    };
}

const STATUTS: Record<StatutDevoir, { libelle: string; classe: string }> = {
    a_temps: { libelle: 'Rendu à temps', classe: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
    rendus_en_retard: { libelle: 'Rendu en retard', classe: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
    en_retard: { libelle: 'En retard', classe: 'bg-rose-500/10 text-rose-700 dark:text-rose-400' },
    a_faire: { libelle: 'À faire', classe: 'bg-muted text-muted-foreground' },
};

interface Student {
    id: number;
    name: string;
    email: string;
    level: string | null;
    classes: string[];
    classe_ids?: number[];
    phone?: string | null;
}
interface Jour {
    date: string;
    exercices: number;
    minutes: number;
}

interface Exemple {
    contexte: string | null;
    reponse: string | null;
    correction: string | null;
    explication: string | null;
    competence: string | null;
}
interface Faiblesse {
    libelle: string;
    nombre: number;
    competences: string[];
    derniere: string | null;
    exemples: Exemple[];
}
interface Observation {
    dimension: string;
    observation: string;
    gravite: 'strength' | 'minor' | 'major' | string;
    competence: string | null;
    exercice: string | null;
    tentative: number;
    date: string | null;
}

const GRAVITE: Record<string, { libelle: string; classe: string }> = {
    strength: { libelle: 'Point fort', classe: 'border-emerald-300/70 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20' },
    minor: { libelle: 'À travailler', classe: 'border-amber-300/70 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/20' },
    major: { libelle: 'Priorité', classe: 'border-rose-300/70 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/20' },
};

interface Resume {
    derniere_activite: string | null;
    tentatives: number;
    precision_moyenne: number | null;
    temps_total_secondes: number;
    jours_actifs_30: number;
    activite_30_jours: Jour[];
}

interface Ligne {
    id: number;
    date: string | null;
    exercice: string;
    examen: string | null;
    niveau: string | null;
    partie: string | null;
    competence: string | null;
    format: string | null;
    justes: number | null;
    total: number | null;
    precision: number | null;
    temps_secondes: number;
}

interface Page<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
}

function couleur(precision: number | null): string {
    if (precision === null) return 'text-muted-foreground';
    if (precision >= 70) return 'text-emerald-600 dark:text-emerald-400';
    if (precision >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
}

/**
 * La fiche d'un apprenant, cote centre : ce qu'il a fait, quand, a quelle
 * heure, combien de temps, avec quel resultat — et le detail de chaque copie.
 *
 * Les heures s'affichent a l'heure de celui qui regarde : le serveur envoie des
 * dates UTC, le navigateur les convertit.
 */
export default function StudentShow({
    student,
    resume,
    historique,
    faiblesses,
    profil,
    statistiques = null,
}: {
    student: Student;
    resume: Resume;
    historique: Page<Ligne>;
    faiblesses: Faiblesse[];
    profil: Observation[];
    statistiques?: StatistiquesEleve | null;
}) {
    const { t, locale } = useT();
    // Actions rapides en un clic : le devoir arrive avec sa classe deja choisie, la
    // relance WhatsApp avec un message deja ecrit (l'enseignant peut le modifier).
    const premiereClasse = student.classe_ids?.[0] ?? null;
    const lienDevoir = premiereClasse ? route('center.assignments.create', { classe: premiereClasse }) : route('center.assignments.create');
    const whatsapp = lienWhatsApp(
        student.phone,
        t("Bonjour {nom}, on ne t'a pas vu sur PrePla depuis quelques jours. Une petite séance aujourd'hui ?", { nom: student.name.split(' ')[0] }),
    );
    const formatEcheance = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    // Les libelles fixes du serveur (competences, categories de fautes « Grammaire · accords ») se traduisent morceau par morceau.
    const comp = (slug: string | null) => {
        const libelle = competence(slug);
        return libelle ? t(libelle) : libelle;
    };
    const libelleFaute = (libelle: string) =>
        libelle
            .split(' · ')
            .map((morceau) => t(morceau))
            .join(' · ');
    const plusActif = Math.max(1, ...resume.activite_30_jours.map((j) => j.exercices));
    const st = statistiques;
    const saPrecision = precisionPonderee(st?.semaines);
    const precisionClasse = precisionPonderee(st?.semaines_classe);
    const sesExercices = st ? st.semaines.reduce((t, s) => t + s.exercices, 0) : 0;
    const devoirs = st?.devoirs;
    const devoirsTotal = devoirs ? devoirs.a_temps + devoirs.rendus_en_retard + devoirs.en_retard + devoirs.a_faire : 0;

    // Telephone : les listes longues s'ouvrent a la demande (le detail complet reste sur grand ecran).
    const [toutHistorique, setToutHistorique] = useState(false);
    const [toutProfil, setToutProfil] = useState(false);
    const HISTORIQUE_MOBILE = 6;
    const PROFIL_MOBILE = 3;

    return (
        <AppLayout>
            <Head title={student.name} />
            <div className="mx-auto w-full max-w-4xl space-y-5 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <Link
                            href={route('center.students.index')}
                            className="text-muted-foreground hover:text-foreground -ml-1 inline-flex min-h-11 items-center gap-0.5 pr-2 text-sm sm:min-h-0"
                        >
                            <ChevronLeft className="h-4 w-4" aria-hidden /> {t('Élèves')}
                        </Link>
                        <h1 className="text-xl font-bold tracking-tight sm:mt-1 sm:text-2xl">{student.name}</h1>
                        <p className="text-muted-foreground text-sm break-words">
                            {student.email} · {t('Niveau {niveau}', { niveau: student.level ?? '—' })}
                            {student.classes.length > 0 && <> · {student.classes.join(', ')}</>}
                        </p>
                    </div>
                    {/* Telephone : l'action principale, et les autres dans un menu « … ». */}
                    <div className="flex w-full gap-2 sm:hidden">
                        <Button asChild size="touch" className="flex-1">
                            <Link href={lienDevoir}>
                                <ClipboardList className="mr-1.5 h-4 w-4" /> {t('Donner un devoir')}
                            </Link>
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="touch" className="w-11 px-0" aria-label={t('Plus d’actions')}>
                                    <MoreHorizontal className="h-5 w-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-60">
                                {whatsapp && (
                                    <DropdownMenuItem asChild className="min-h-11">
                                        <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                                            <MessageCircle className="mr-2 h-4 w-4" /> {t('Relancer sur WhatsApp')}
                                        </a>
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuItem asChild className="min-h-11">
                                    <Link href={route('center.students.vocabulaire', student.id)}>
                                        <BookOpen className="mr-2 h-4 w-4" /> {t('Vocabulaire')}
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild className="min-h-11">
                                    <a href={route('center.students.export', student.id)}>
                                        <Download className="mr-2 h-4 w-4" /> {t("Exporter l'historique")}
                                    </a>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                    <div className="hidden flex-wrap gap-2 sm:flex">
                        <Button asChild size="sm">
                            <Link href={lienDevoir}>
                                <ClipboardList className="mr-1.5 h-4 w-4" /> {t('Donner un devoir')}
                            </Link>
                        </Button>
                        {whatsapp && (
                            <Button asChild variant="outline" size="sm">
                                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                                    <MessageCircle className="mr-1.5 h-4 w-4" /> {t('Relancer sur WhatsApp')}
                                </a>
                            </Button>
                        )}
                        <Button asChild variant="outline" size="sm">
                            <Link href={route('center.students.vocabulaire', student.id)}>
                                <BookOpen className="mr-1.5 h-4 w-4" /> {t('Vocabulaire')}
                            </Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                            <a href={route('center.students.export', student.id)}>
                                <Download className="mr-1.5 h-4 w-4" /> {t("Exporter l'historique")}
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Le probleme principal et le levier de progression, d'abord : c'est ce que l'enseignant vient chercher. */}
                <AnalyseIa sujet="eleve" url={route('center.analyses.eleve', student.id)} repliable />

                {/* Quatre chiffres en 2 x 2 sur telephone, en une rangee sur grand ecran. */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                    <Card>
                        <CardContent className="p-3 sm:p-4">
                            <p className="text-lg leading-tight font-bold">{ilYA(resume.derniere_activite)}</p>
                            <p className="text-muted-foreground mt-0.5 hidden text-xs sm:block">{dateHeure(resume.derniere_activite)}</p>
                            <p className="text-muted-foreground mt-1 text-xs sm:text-sm">{t('Dernière activité')}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-3 sm:p-4">
                            <p className="text-xl font-bold sm:text-2xl">{duree(resume.temps_total_secondes)}</p>
                            <p className="text-muted-foreground text-xs sm:text-sm">{t('Temps de travail total')}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-3 sm:p-4">
                            <p className="text-xl font-bold sm:text-2xl">{resume.tentatives}</p>
                            <p className="text-muted-foreground text-xs sm:text-sm">
                                {t('Exercices réalisés')}
                                {resume.precision_moyenne !== null && <> · {t('{n}% de réussite', { n: resume.precision_moyenne })}</>}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-3 sm:p-4">
                            <p className="text-xl font-bold sm:text-2xl">
                                {resume.jours_actifs_30}
                                <span className="text-muted-foreground text-base font-medium"> / 30</span>
                            </p>
                            <p className="text-muted-foreground text-xs sm:text-sm">{t('Jours actifs ce mois-ci')}</p>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                        <CardTitle className="text-base">{t('Activité des 30 derniers jours')}</CardTitle>
                    </CardHeader>
                    <CardContent className="max-sm:px-4 max-sm:pb-4">
                        <div
                            className="flex h-20 items-end gap-[3px]"
                            role="img"
                            aria-label={t('Exercices réalisés par jour sur les 30 derniers jours')}
                        >
                            {resume.activite_30_jours.map((j) => (
                                <div
                                    key={j.date}
                                    className={`flex-1 rounded-t-sm ${j.exercices > 0 ? 'bg-primary' : 'bg-muted'}`}
                                    style={{ height: j.exercices > 0 ? `${Math.max(12, (j.exercices / plusActif) * 100)}%` : '6%' }}
                                    title={`${new Date(j.date + 'T12:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} — ${j.exercices > 1 ? t('{n} exercices', { n: j.exercices }) : t('{n} exercice', { n: j.exercices })}, ${t('{n} min', { n: j.minutes })}`}
                                />
                            ))}
                        </div>
                        <div className="text-muted-foreground mt-1.5 flex justify-between text-xs">
                            <span>{t('il y a 30 jours')}</span>
                            <span>{t("aujourd'hui")}</span>
                        </div>
                    </CardContent>
                </Card>

                {st && (
                    <Card>
                        <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                            <CardTitle className="text-base">{t('Progression sur 8 semaines')}</CardTitle>
                            <p className="text-muted-foreground text-xs">
                                {st.semaines_classe
                                    ? t('Sa précision chaque semaine, comparée à la moyenne de sa classe.')
                                    : t('Sa précision chaque semaine.')}
                            </p>
                        </CardHeader>
                        <CardContent className="space-y-3 max-sm:px-4 max-sm:pb-4">
                            {saPrecision !== null && (
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                                    <span>
                                        <span className="text-2xl font-bold tabular-nums">{Math.round(saPrecision)} %</span>
                                        <span className="text-muted-foreground">
                                            {' '}
                                            {sesExercices > 1
                                                ? t('de réussite sur {n} exercices', { n: sesExercices })
                                                : t('de réussite sur {n} exercice', { n: sesExercices })}
                                        </span>
                                    </span>
                                    {precisionClasse !== null && (
                                        <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                            {t('classe : {n} %', { n: Math.round(precisionClasse) })}
                                            <Tendance
                                                v={ecartPoints(saPrecision - precisionClasse)}
                                                titre={t('Écart avec la moyenne de la classe')}
                                            />
                                        </span>
                                    )}
                                </div>
                            )}
                            <CourbeSemaines semaines={st.semaines} comparaison={st.semaines_classe} />
                        </CardContent>
                    </Card>
                )}

                {st && (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 [&>*]:min-w-0">
                        <Card>
                            <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                                <CardTitle className="text-base">{t('Réussite par compétence')}</CardTitle>
                                <p className="text-muted-foreground text-xs">{t('Depuis le début.')}</p>
                            </CardHeader>
                            <CardContent className="max-sm:px-4 max-sm:pb-4">
                                <BarresCompetences competences={st.competences} />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                                <CardTitle className="text-base">{t('Régularité')}</CardTitle>
                                <p className="text-muted-foreground text-xs">{t('Un carré par jour sur 8 semaines, à l’heure du centre.')}</p>
                            </CardHeader>
                            <CardContent className="max-sm:px-4 max-sm:pb-4">
                                <CalendrierRegularite jours={st.calendrier} />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                                <CardTitle className="text-base">{t('Temps de travail par semaine')}</CardTitle>
                            </CardHeader>
                            <CardContent className="max-sm:px-4 max-sm:pb-4">
                                <BarresMinutes semaines={st.semaines} />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                                <CardTitle className="text-base">{t('Devoirs')}</CardTitle>
                                <p className="text-muted-foreground text-xs">{t('Ceux de ses classes, publiés.')}</p>
                            </CardHeader>
                            <CardContent className="space-y-3 max-sm:px-4 max-sm:pb-4">
                                {!devoirs || devoirsTotal === 0 ? (
                                    <p className="text-muted-foreground text-sm">{t('Aucun devoir donné pour le moment.')}</p>
                                ) : (
                                    <>
                                        <div className="grid grid-cols-2 gap-2 text-center">
                                            {(Object.keys(STATUTS) as StatutDevoir[]).map((cle) => (
                                                <div key={cle} className={`rounded-lg px-2 py-2 ${STATUTS[cle].classe}`}>
                                                    <p className="text-xl font-bold tabular-nums">{devoirs[cle]}</p>
                                                    <p className="text-xs">{t(STATUTS[cle].libelle)}</p>
                                                </div>
                                            ))}
                                        </div>
                                        <ul className="space-y-1.5">
                                            {devoirs.derniers.map((d) => (
                                                <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="min-w-0 truncate">{d.titre}</span>
                                                    <span className="flex shrink-0 items-center gap-2 text-xs">
                                                        {d.echeance && (
                                                            <span className="text-muted-foreground">
                                                                {formatEcheance.format(new Date(d.echeance))}
                                                            </span>
                                                        )}
                                                        <span className={`rounded-full px-1.5 py-0.5 font-medium ${STATUTS[d.statut].classe}`}>
                                                            {t(STATUTS[d.statut].libelle)}
                                                        </span>
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}

                <Card>
                    <CardHeader className="flex-row items-baseline justify-between space-y-0 pb-2 max-sm:p-4 max-sm:pb-2">
                        <CardTitle className="text-base">{t('Historique')}</CardTitle>
                        <span className="text-muted-foreground text-xs">
                            {historique.total > 1 ? t('{n} exercices', { n: historique.total }) : t('{n} exercice', { n: historique.total })}
                        </span>
                    </CardHeader>
                    <CardContent className="max-sm:px-0 max-sm:pb-2">
                        {historique.data.length === 0 && (
                            <p className="text-muted-foreground text-sm max-sm:px-4">{t('Aucun exercice réalisé pour le moment.')}</p>
                        )}
                        {/* Des lignes denses separees par un filet : la date passe sous le titre sur telephone. */}
                        <ul className="divide-border sm:border-border divide-y sm:rounded-lg sm:border">
                            {historique.data.map((l, i) => (
                                <li key={l.id} className={!toutHistorique && i >= HISTORIQUE_MOBILE ? 'max-sm:hidden' : undefined}>
                                    <Link
                                        href={route('center.students.attempt', { user: student.id, attempt: l.id })}
                                        className="hover:bg-muted/40 flex min-h-14 items-center gap-3 px-4 py-2 text-sm transition sm:gap-4 sm:px-3"
                                    >
                                        <div className="text-muted-foreground hidden w-28 shrink-0 text-xs tabular-nums sm:block">
                                            {dateHeure(l.date)}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium">{l.exercice}</p>
                                            <p className="text-muted-foreground truncate text-xs">
                                                <span className="tabular-nums sm:hidden">{dateHeure(l.date)} · </span>
                                                {[l.examen, l.niveau, l.partie, comp(l.competence)].filter(Boolean).join(' · ')}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-4 tabular-nums">
                                            <span className="text-muted-foreground hidden text-xs sm:inline" title={t('Temps passé')}>
                                                {duree(l.temps_secondes)}
                                            </span>
                                            {l.total !== null && (
                                                <span className="text-muted-foreground hidden text-xs sm:inline">
                                                    {l.justes}/{l.total}
                                                </span>
                                            )}
                                            <span className={`w-11 text-right font-semibold ${couleur(l.precision)}`}>
                                                {l.precision !== null ? `${Math.round(l.precision)}%` : '—'}
                                            </span>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        {!toutHistorique && historique.data.length > HISTORIQUE_MOBILE && (
                            <button
                                type="button"
                                onClick={() => setToutHistorique(true)}
                                className="text-primary-texte flex min-h-11 w-full items-center justify-center text-sm font-medium sm:hidden"
                            >
                                {t('Afficher les {n} autres', { n: historique.data.length - HISTORIQUE_MOBILE })}
                            </button>
                        )}

                        {historique.last_page > 1 && (
                            <div className="flex items-center justify-between pt-2 text-sm max-sm:px-4">
                                {historique.prev_page_url ? (
                                    <Link
                                        href={historique.prev_page_url}
                                        preserveScroll
                                        className="text-primary-texte inline-flex min-h-11 items-center hover:underline"
                                    >
                                        {t('← Plus récents')}
                                    </Link>
                                ) : (
                                    <span />
                                )}
                                <span className="text-muted-foreground">
                                    {t('Page {page} / {total}', { page: historique.current_page, total: historique.last_page })}
                                </span>
                                {historique.next_page_url ? (
                                    <Link
                                        href={historique.next_page_url}
                                        preserveScroll
                                        className="text-primary-texte inline-flex min-h-11 items-center hover:underline"
                                    >
                                        {t('Plus anciens →')}
                                    </Link>
                                ) : (
                                    <span />
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                        <CardTitle className="text-base">{t("Profil à l'écrit et à l'oral")}</CardTitle>
                        <p className="text-muted-foreground text-xs">
                            {t("Les tendances de fond relevées par l'IA dans ses rédactions et ses prises de parole, preuve à l'appui.")}
                        </p>
                    </CardHeader>
                    <CardContent className="space-y-2 max-sm:px-4 max-sm:pb-4">
                        {profil.length === 0 && (
                            <p className="text-muted-foreground text-sm">
                                {t("Pas encore de rédaction ni de prise de parole analysée. C'est là que les faiblesses profondes se révèlent.")}
                            </p>
                        )}
                        {profil.map((o, i) => {
                            const g = GRAVITE[o.gravite] ?? GRAVITE.minor;
                            return (
                                <div
                                    key={i}
                                    className={`rounded-lg border p-3 text-sm ${g.classe} ${!toutProfil && i >= PROFIL_MOBILE ? 'max-sm:hidden' : ''}`}
                                >
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <span className="font-medium">{t(o.dimension)}</span>
                                        <span className="text-muted-foreground text-xs">
                                            {t(g.libelle)} · {comp(o.competence)} ·{' '}
                                            <Link
                                                href={route('center.students.attempt', { user: student.id, attempt: o.tentative })}
                                                className="underline underline-offset-2 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:px-1"
                                            >
                                                {dateHeure(o.date)}
                                            </Link>
                                        </span>
                                    </div>
                                    <p className="mt-1">{o.observation}</p>
                                </div>
                            );
                        })}
                        {!toutProfil && profil.length > PROFIL_MOBILE && (
                            <button
                                type="button"
                                onClick={() => setToutProfil(true)}
                                className="text-primary-texte flex min-h-11 w-full items-center justify-center text-sm font-medium sm:hidden"
                            >
                                {t('Afficher les {n} autres', { n: profil.length - PROFIL_MOBILE })}
                            </button>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2 max-sm:p-4 max-sm:pb-2">
                        <CardTitle className="text-base">{t('Faiblesses à travailler')}</CardTitle>
                        <p className="text-muted-foreground text-xs">{t('Chaque faiblesse avec les dernières fautes où elle est apparue.')}</p>
                    </CardHeader>
                    <CardContent className="space-y-2 max-sm:px-4 max-sm:pb-4">
                        {faiblesses.length === 0 && <p className="text-muted-foreground text-sm">{t('Aucune faiblesse récurrente détectée.')}</p>}
                        {faiblesses.map((f, i) => (
                            <details key={i} className="group border-border rounded-lg border text-sm">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-2.5">
                                    <span>
                                        <span className="font-medium">{libelleFaute(f.libelle)}</span>
                                        {f.competences.length > 0 && (
                                            <span className="text-muted-foreground"> · {f.competences.map((c) => comp(c)).join(', ')}</span>
                                        )}
                                    </span>
                                    <Badge variant="secondary">
                                        {f.nombre > 1 ? t('{n} fautes', { n: f.nombre }) : t('{n} faute', { n: f.nombre })}
                                    </Badge>
                                </summary>
                                <ul className="space-y-2 border-t px-3 py-2.5">
                                    {f.exemples.map((e, j) => (
                                        <li key={j} className="space-y-0.5">
                                            {e.reponse && e.correction ? (
                                                <p>
                                                    <span className="text-rose-600 line-through decoration-rose-300 dark:text-rose-400">
                                                        {e.reponse}
                                                    </span>
                                                    {' → '}
                                                    <span className="font-medium text-emerald-700 dark:text-emerald-400">{e.correction}</span>
                                                </p>
                                            ) : (
                                                e.contexte && <p>{e.contexte}</p>
                                            )}
                                            {e.explication && <p className="text-muted-foreground text-xs">{e.explication}</p>}
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
