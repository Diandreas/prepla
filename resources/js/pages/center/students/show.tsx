import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import AnalyseIa from '@/components/center/analyse-ia';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronDown, ClipboardList, MessageCircle } from '@/components/prepla-icons';
import { LienRetour, Ligne, Liste, MenuActions, Onglets, Section, TitrePage, Tuile, Tuiles, pourcent } from '@/components/center/mobile-ui';
import { lienWhatsApp } from '@/lib/whatsapp-eleve';
import { useT } from '@/lib/i18n/traduire';
import { competence, dateHeure, duree, ilYA } from '@/lib/suivi';
import { ecartPoints } from '@/lib/tableau-de-classe';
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

interface Student { id: number; name: string; email: string; level: string | null; classes: string[]; classe_ids?: number[]; phone?: string | null }
interface Jour { date: string; exercices: number; minutes: number }

interface Exemple { contexte: string | null; reponse: string | null; correction: string | null; explication: string | null; competence: string | null }
interface Faiblesse { libelle: string; nombre: number; competences: string[]; derniere: string | null; exemples: Exemple[] }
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
    strength: { libelle: 'Point fort', classe: 'border-emerald-500' },
    minor: { libelle: 'À travailler', classe: 'border-amber-500' },
    major: { libelle: 'Priorité', classe: 'border-rose-500' },
};

interface Resume {
    derniere_activite: string | null;
    tentatives: number;
    precision_moyenne: number | null;
    temps_total_secondes: number;
    jours_actifs_30: number;
    activite_30_jours: Jour[];
}

interface LigneHistorique {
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
    historique: Page<LigneHistorique>;
    faiblesses: Faiblesse[];
    profil: Observation[];
    statistiques?: StatistiquesEleve | null;
}) {
    const { t, locale } = useT();
    // Actions rapides en un clic : le devoir arrive avec sa classe deja choisie, la
    // relance WhatsApp avec un message deja ecrit (l'enseignant peut le modifier).
    const premiereClasse = student.classe_ids?.[0] ?? null;
    const lienDevoir = premiereClasse ? route('center.assignments.create', { classe: premiereClasse }) : route('center.assignments.create');
    const whatsapp = lienWhatsApp(student.phone, t("Bonjour {nom}, on ne t'a pas vu sur PrePla depuis quelques jours. Une petite séance aujourd'hui ?", { nom: student.name.split(' ')[0] }));
    const formatEcheance = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    // Les libelles fixes du serveur (competences, categories de fautes « Grammaire · accords ») se traduisent morceau par morceau.
    const comp = (slug: string | null) => {
        const libelle = competence(slug);
        return libelle ? t(libelle) : libelle;
    };
    const libelleFaute = (libelle: string) => libelle.split(' · ').map((morceau) => t(morceau)).join(' · ');
    const plusActif = Math.max(1, ...resume.activite_30_jours.map((j) => j.exercices));
    const st = statistiques;
    const saPrecision = precisionPonderee(st?.semaines);
    const precisionClasse = precisionPonderee(st?.semaines_classe);
    const sesExercices = st ? st.semaines.reduce((t, s) => t + s.exercices, 0) : 0;
    const devoirs = st?.devoirs;
    const devoirsTotal = devoirs ? devoirs.a_temps + devoirs.rendus_en_retard + devoirs.en_retard + devoirs.a_faire : 0;

    const [onglet, setOnglet] = useState<'activite' | 'devoirs' | 'historique' | 'profil'>('activite');
    // Telephone : les listes longues s'ouvrent a la demande.
    const [toutHistorique, setToutHistorique] = useState(false);
    const [toutProfil, setToutProfil] = useState(false);
    const HISTORIQUE_MOBILE = 8;
    const PROFIL_MOBILE = 3;
    const pct = (n: number | null) => pourcent(n, locale, 1);

    return (
        <AppLayout>
            <Head title={student.name} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 md:p-6">
                <div>
                    <LienRetour href={route('center.students.index')}>{t('Élèves')}</LienRetour>
                    <TitrePage
                        titre={student.name}
                        sousTitre={
                            <>
                                {t('Niveau {niveau}', { niveau: student.level ?? '—' })}
                                {student.classes.length > 0 && <> · {student.classes.join(', ')}</>}
                                <span className="block truncate">{student.email}</span>
                                <span className="block">{t('Dernière activité : {quand}', { quand: ilYA(resume.derniere_activite) })}</span>
                            </>
                        }
                    />
                </div>

                {/* L'action principale, et les autres dans un menu « … ». */}
                <div className="flex gap-2">
                    <Button asChild size="touch" className="flex-1 sm:flex-none">
                        <Link href={lienDevoir}>
                            <ClipboardList className="mr-1.5 h-4 w-4" aria-hidden /> {t('Donner un devoir')}
                        </Link>
                    </Button>
                    {whatsapp && (
                        <Button asChild variant="outline" size="touch" className="hidden sm:inline-flex">
                            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                                <MessageCircle className="mr-1.5 h-4 w-4" aria-hidden /> {t('Relancer sur WhatsApp')}
                            </a>
                        </Button>
                    )}
                    <MenuActions
                        libelle={t('Plus d’actions')}
                        actions={[
                            !!whatsapp && { libelle: t('Relancer sur WhatsApp'), href: whatsapp, externe: true },
                            { libelle: t('Vocabulaire'), href: route('center.students.vocabulaire', student.id) },
                            { libelle: t("Exporter l'historique"), href: route('center.students.export', student.id), externe: true },
                        ]}
                    />
                </div>

                {/* Le probleme principal et le levier de progression, d'abord : c'est ce que l'enseignant vient chercher. */}
                <AnalyseIa sujet="eleve" url={route('center.analyses.eleve', student.id)} repliable />

                <Tuiles colonnes={3}>
                    <Tuile libelle={t('Réussite')} valeur={pct(resume.precision_moyenne)} />
                    <Tuile libelle={t('Exercices')} valeur={resume.tentatives} />
                    <Tuile libelle={t('Jours actifs / 30')} valeur={resume.jours_actifs_30} />
                </Tuiles>

                <Onglets
                    libelle={t('Rubriques de la fiche')}
                    valeur={onglet}
                    onChange={setOnglet}
                    onglets={[
                        { valeur: 'activite', libelle: t('Activité') },
                        { valeur: 'devoirs', libelle: t('Devoirs'), compte: devoirs ? devoirs.en_retard + devoirs.a_faire : undefined },
                        { valeur: 'historique', libelle: t('Historique'), compte: historique.total },
                        { valeur: 'profil', libelle: t('Profil') },
                    ]}
                />

                {onglet === 'activite' && (
                    <div>
                        <Section titre={t('30 derniers jours')} action={<span className="text-[13px] text-muted-foreground">{t('{temps} au total', { temps: duree(resume.temps_total_secondes) })}</span>}>
                            <div className="flex h-20 items-end gap-[3px]" role="img" aria-label={t('Exercices réalisés par jour sur les 30 derniers jours')}>
                                {resume.activite_30_jours.map((j) => (
                                    <div
                                        key={j.date}
                                        className={`flex-1 rounded-t-sm ${j.exercices > 0 ? 'bg-primary' : 'bg-muted'}`}
                                        style={{ height: j.exercices > 0 ? `${Math.max(12, (j.exercices / plusActif) * 100)}%` : '6%' }}
                                        title={`${new Date(j.date + 'T12:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} — ${j.exercices > 1 ? t('{n} exercices', { n: j.exercices }) : t('{n} exercice', { n: j.exercices })}, ${t('{n} min', { n: j.minutes })}`}
                                    />
                                ))}
                            </div>
                            <div className="mt-1.5 flex justify-between text-[13px] text-muted-foreground">
                                <span>{t('il y a 30 jours')}</span>
                                <span>{t("aujourd'hui")}</span>
                            </div>
                        </Section>

                        {st && (
                            <Section titre={t('Progression sur 8 semaines')}>
                                {saPrecision !== null && (
                                    <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
                                        <span>
                                            <span className="text-2xl font-bold tabular-nums">{pct(saPrecision)}</span>
                                            <span className="text-muted-foreground"> {sesExercices > 1 ? t('de réussite sur {n} exercices', { n: sesExercices }) : t('de réussite sur {n} exercice', { n: sesExercices })}</span>
                                        </span>
                                        {precisionClasse !== null && (
                                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                                {t('classe : {n}', { n: pct(precisionClasse) })}
                                                <Tendance v={ecartPoints(saPrecision - precisionClasse)} titre={t('Écart avec la moyenne de la classe')} />
                                            </span>
                                        )}
                                    </div>
                                )}
                                <CourbeSemaines semaines={st.semaines} comparaison={st.semaines_classe} />
                            </Section>
                        )}

                        {st && (
                            <>
                                <Section titre={t('Réussite par compétence')}>
                                    <BarresCompetences competences={st.competences} />
                                </Section>
                                <Section titre={t('Régularité')}>
                                    <CalendrierRegularite jours={st.calendrier} />
                                </Section>
                                <Section titre={t('Temps de travail par semaine')}>
                                    <BarresMinutes semaines={st.semaines} />
                                </Section>
                            </>
                        )}
                    </div>
                )}

                {onglet === 'devoirs' && (
                    <div>
                        {!devoirs || devoirsTotal === 0 ? (
                            <p className="py-6 text-center text-[15px] text-muted-foreground">{t('Aucun devoir donné pour le moment.')}</p>
                        ) : (
                            <>
                                {/* Quatre compteurs neutres : la couleur ne marque que ce qui demande d'agir. */}
                                <Tuiles colonnes={4}>
                                    {(Object.keys(STATUTS) as StatutDevoir[]).map((cle) => (
                                        <Tuile key={cle} libelle={t(STATUTS[cle].libelle)} valeur={devoirs[cle]} ton={cle === 'en_retard' && devoirs[cle] > 0 ? 'danger' : undefined} />
                                    ))}
                                </Tuiles>
                                <Section titre={t('Derniers devoirs')} className="mt-4">
                                    <Liste>
                                        {devoirs.derniers.map((d) => (
                                            <Ligne
                                                key={d.id}
                                                titre={d.titre}
                                                meta={d.echeance ? t('Pour le {date}', { date: formatEcheance.format(new Date(d.echeance)) }) : t('Sans date limite')}
                                                fin={<span className={`rounded-full px-2 py-0.5 text-[13px] font-medium ${STATUTS[d.statut].classe}`}>{t(STATUTS[d.statut].libelle)}</span>}
                                            />
                                        ))}
                                    </Liste>
                                </Section>
                            </>
                        )}
                    </div>
                )}

                {onglet === 'historique' && (
                    <div>
                        {historique.data.length === 0 ? (
                            <p className="py-6 text-center text-[15px] text-muted-foreground">{t('Aucun exercice réalisé pour le moment.')}</p>
                        ) : (
                            <Liste label={t('Historique')}>
                                {historique.data.map((l, i) => (
                                    <Ligne
                                        key={l.id}
                                        className={!toutHistorique && i >= HISTORIQUE_MOBILE ? 'max-sm:hidden' : undefined}
                                        href={route('center.students.attempt', { user: student.id, attempt: l.id })}
                                        titre={l.exercice}
                                        meta={[dateHeure(l.date), l.examen, comp(l.competence), duree(l.temps_secondes)].filter(Boolean).join(' · ')}
                                        fin={
                                            <span className={`text-[15px] font-semibold tabular-nums ${couleur(l.precision)}`}>
                                                {l.precision !== null ? pourcent(l.precision, locale, 0) : '—'}
                                            </span>
                                        }
                                    />
                                ))}
                            </Liste>
                        )}
                        {!toutHistorique && historique.data.length > HISTORIQUE_MOBILE && (
                            <button
                                type="button"
                                onClick={() => setToutHistorique(true)}
                                className="flex min-h-11 w-full items-center justify-center text-[15px] font-medium text-primary-texte sm:hidden"
                            >
                                {t('Afficher les {n} autres', { n: historique.data.length - HISTORIQUE_MOBILE })}
                            </button>
                        )}
                        {historique.last_page > 1 && (
                            <div className="flex items-center justify-between pt-2 text-[15px]">
                                {historique.prev_page_url ? (
                                    <Link href={historique.prev_page_url} preserveScroll className="inline-flex min-h-11 items-center text-primary-texte hover:underline">{t('← Plus récents')}</Link>
                                ) : <span />}
                                <span className="text-[13px] text-muted-foreground">{t('Page {page} / {total}', { page: historique.current_page, total: historique.last_page })}</span>
                                {historique.next_page_url ? (
                                    <Link href={historique.next_page_url} preserveScroll className="inline-flex min-h-11 items-center text-primary-texte hover:underline">{t('Plus anciens →')}</Link>
                                ) : <span />}
                            </div>
                        )}
                    </div>
                )}

                {onglet === 'profil' && (
                    <div>
                        <Section titre={t("À l'écrit et à l'oral")}>
                            {profil.length === 0 ? (
                                <p className="text-[15px] text-muted-foreground">{t("Pas encore de rédaction ni de prise de parole analysée.")}</p>
                            ) : (
                                <ul className="space-y-3">
                                    {profil.map((o, i) => {
                                        const g = GRAVITE[o.gravite] ?? GRAVITE.minor;
                                        return (
                                            <li key={i} className={`border-l-4 pl-3 ${g.classe} ${!toutProfil && i >= PROFIL_MOBILE ? 'max-sm:hidden' : ''}`}>
                                                <p className="text-[15px] font-medium">{t(o.dimension)}</p>
                                                <p className="text-[15px]">{o.observation}</p>
                                                <p className="text-[13px] text-muted-foreground">
                                                    {t(g.libelle)}
                                                    {o.competence && <> · {comp(o.competence)}</>} ·{' '}
                                                    <Link href={route('center.students.attempt', { user: student.id, attempt: o.tentative })} className="inline-flex min-h-11 items-center underline underline-offset-2 sm:min-h-0">
                                                        {dateHeure(o.date)}
                                                    </Link>
                                                </p>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                            {!toutProfil && profil.length > PROFIL_MOBILE && (
                                <button
                                    type="button"
                                    onClick={() => setToutProfil(true)}
                                    className="flex min-h-11 w-full items-center justify-center text-[15px] font-medium text-primary-texte sm:hidden"
                                >
                                    {t('Afficher les {n} autres', { n: profil.length - PROFIL_MOBILE })}
                                </button>
                            )}
                        </Section>

                        <Section titre={t('Faiblesses à travailler')}>
                            {faiblesses.length === 0 ? (
                                <p className="text-[15px] text-muted-foreground">{t('Aucune faiblesse récurrente détectée.')}</p>
                            ) : (
                                <ul className="-mx-4 divide-y divide-border border-y border-border bg-card sm:mx-0 sm:rounded-xl sm:border">
                                    {faiblesses.map((f, i) => (
                                        <li key={i}>
                                            <details className="group">
                                                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2">
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-[15px] font-medium">{libelleFaute(f.libelle)}</span>
                                                        {f.competences.length > 0 && (
                                                            <span className="block truncate text-[13px] text-muted-foreground">{f.competences.map((c) => comp(c)).join(', ')}</span>
                                                        )}
                                                    </span>
                                                    <span className="flex shrink-0 items-center gap-2">
                                                        <Badge variant="secondary">{f.nombre > 1 ? t('{n} fautes', { n: f.nombre }) : t('{n} faute', { n: f.nombre })}</Badge>
                                                        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                                                    </span>
                                                </summary>
                                                <ul className="space-y-2 px-4 pb-3">
                                                    {f.exemples.map((e, j) => (
                                                        <li key={j} className="space-y-0.5 text-[15px]">
                                                            {e.reponse && e.correction ? (
                                                                <p>
                                                                    <span className="text-rose-600 line-through decoration-rose-300 dark:text-rose-400">{e.reponse}</span>
                                                                    {' → '}
                                                                    <span className="font-medium text-emerald-700 dark:text-emerald-400">{e.correction}</span>
                                                                </p>
                                                            ) : (
                                                                e.contexte && <p>{e.contexte}</p>
                                                            )}
                                                            {e.explication && <p className="text-[13px] text-muted-foreground">{e.explication}</p>}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </details>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Section>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
