import { MontrealBanner } from '@/components/montreal-banner';
import { Link, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { useT } from '@/lib/i18n/traduire';

/**
 * Le titre de la mission, ecrit en francais par le serveur (LearningJourneyService) :
 * les titres fixes se traduisent, le titre d'une lecon (son contenu) reste tel quel.
 */
export function titreDeMission(titre: string, t: (fr: string, vars?: Record<string, string>) => string): string {
    const palier = titre.match(/^Valider mon palier (.+)$/);
    return palier ? t('Valider mon palier {niveau}', { niveau: palier[1] }) : t(titre);
}
import { LearningModePicker } from './learning-mode-picker';
import { ArrowRight, AudioLines, BookOpen, ChevronRight, Headphones, Loader2, Mic, RotateCcw, Route as RouteIcon } from '@/components/prepla-icons';

export interface JourneyAction {
    kind: string;
    title: string;
    description: string;
    url: string;
    /** Pour l'élève d'un centre : le devoir à faire (kind « devoir »). */
    devoir?: { classe: string | null; echeance: string | null; en_retard: boolean; fait: number; total: number };
    /** Pour l'élève d'un centre au parcours créé par le centre : l'étape suivante (kind « etape »). */
    etape?: { classe: string | null; numero: number; total: number; competence: string | null; libelle: string };
}

/**
 * Le haut de l'accueil : le salut et le décor, puis la prochaine
 * action dans une seule grande carte dont le bouton est visible sans défiler
 * sur mobile.
 */
export function DailyMission({ action, examGoal, name, level, serie = 0, seriePerdue = false }: { action: JourneyAction; examGoal?: string; reviewCount: number; name?: string; level?: string; serie?: number; seriePerdue?: boolean }) {
    const { t } = useT();
    const missionLabel = action.kind === 'exam' ? t('Ton prochain palier') : action.kind === 'remedial' ? t('Un point à consolider') : action.kind === 'practice' ? t('À toi de jouer')
        : action.kind === 'devoir' ? t('Ton prochain devoir') : action.kind === 'devoirs_finis' ? t('Tes devoirs') : action.kind === 'sans_classe' ? t('Ton centre') : action.kind === 'entrainement' ? t('En attendant ton prochain devoir')
        : action.kind === 'etape' ? t('Ton parcours') : action.kind === 'parcours_fini' ? t('Ton parcours') : t('Ta prochaine mission');
    // Un devoir s'ouvre sans attendre : ses exercices sont déjà écrits par l'enseignant.
    // Pareil pour une étape du parcours du centre : l'exercice existe déjà.
    const sansPreparation = ['devoir', 'devoirs_finis', 'sans_classe', 'etape', 'parcours_fini'].includes(action.kind);
    // Ouvrir une étape dont les exercices ne sont pas encore écrits demande une
    // trentaine de secondes : l'IA les rédige à la demande. Sans état visible, le
    // bouton restait muet tout ce temps et la séance paraissait ne pas démarrer.
    const [preparing, setPreparing] = useState(false);
    const actionLabel = action.kind === 'exam' ? t('Passer mon épreuve') : action.kind === 'onboarding' ? t('Créer mon parcours')
        : action.kind === 'devoir' ? t('Faire mon devoir') : action.kind === 'devoirs_finis' ? t('Voir mes résultats') : action.kind === 'sans_classe' ? t('Entrer le code de ma classe') : action.kind === 'entrainement' ? t('M’entraîner')
        : action.kind === 'etape' ? t('Faire cette étape') : action.kind === 'parcours_fini' ? t('Voir mon parcours') : t('Continuer ma séance');
    const devoir = action.devoir;
    const etape = action.etape;
    // Une seule ligne de repères sous le titre : la classe, l'échéance, l'avancée.
    // La consigne générique (« Complétez les exercices… ») ne s'affiche que
    // quand il n'y a pas ces repères.
    const aDesReperes = Boolean(devoir || etape);
    return <section className="mx-auto max-w-5xl px-4 pt-3 sm:pt-5" aria-labelledby="daily-mission-title">
        <MontrealBanner page="home" levelLink={level && <Link href={`${route('niveaux')}#${level}`} className="inline-flex min-h-11 items-center rounded-full px-2 text-[13px] font-bold underline underline-offset-4" aria-label={t('Niveau {niveau} : voir ce que ce niveau veut dire', { niveau: level })}>{t('Niveau {niveau}', { niveau: level })}</Link>} pose={preparing ? 'reflechit' : serie === 0 && seriePerdue ? 'serie-perdue' : undefined}>
            <p className="mt-hello truncate">
                {name ? t('Bonjour, {prenom}', { prenom: name.split(' ')[0] }) + ' !' : missionLabel}
            </p>
            <h1 id="daily-mission-title" className="text-xl font-extrabold tracking-tight">
                {name && <span className="sr-only">{missionLabel} · </span>}
                {titreDeMission(action.title, t)}
            </h1>
        </MontrealBanner>
        <div className="relative -mt-2 rounded-b-2xl border border-t-0 border-border bg-card px-3 pb-3 pt-2 text-card-foreground sm:px-5 sm:pb-4">
            <div className="min-w-0">
                {(devoir || etape) && <p className="text-primary-texte text-sm font-bold">{missionLabel}</p>}
                {(examGoal || action.description) && (
                    <p className={`mt-1 text-sm leading-snug text-muted-foreground ${aDesReperes ? 'hidden sm:block' : ''}`}>{examGoal ?? t(action.description)}</p>
                )}
                {devoir && (
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-semibold text-foreground">
                        {devoir.echeance && (
                            <span className={devoir.en_retard ? 'rounded-full bg-rose-500/15 px-2 text-rose-800 dark:text-rose-200' : ''}>{devoir.echeance}</span>
                        )}
                        <span>{devoir.echeance && <span aria-hidden="true" className="mr-1.5">·</span>}{devoir.total > 1 ? t('{fait}/{total} exercices', { fait: devoir.fait, total: devoir.total }) : t('{fait}/{total} exercice', { fait: devoir.fait, total: devoir.total })}</span>
                        {devoir.classe && <span className="w-full truncate font-medium text-muted-foreground">{t('Classe « {classe} »', { classe: devoir.classe })}</span>}
                    </p>
                )}
                {etape && (
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-semibold text-foreground">
                        <span>{etape.libelle}</span>
                        {etape.classe && <span className="w-full truncate font-medium text-muted-foreground">{t('Classe « {classe} »', { classe: etape.classe })}</span>}
                    </p>
                )}
            </div>
            <Link
                href={action.url}
                onStart={() => setPreparing(!sansPreparation)}
                onFinish={() => setPreparing(false)}
                aria-busy={preparing}
                aria-live="polite"
                data-action-principale
                className="mt-2 flex min-h-12 py-2 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary aria-busy:pointer-events-none aria-busy:opacity-80 sm:px-6 lg:w-auto"
            >
                {preparing
                    ? <>{t('Préparation de ta séance…')} <Loader2 size={18} aria-hidden="true" className="animate-spin" /></>
                    : <>{actionLabel} <ArrowRight size={18} aria-hidden="true" /></>}
            </Link>
            {preparing && <p className="mt-2 text-[13px] text-muted-foreground">{t('Tes exercices sont en cours d’écriture, cela peut prendre une trentaine de secondes.')}</p>}
        </div>
    </section>;
}

/** Une ligne de liste dense (56 px) : pastille d'icône, titre, sous-titre, chevron. */
export function LigneAccueil({ href, icone, teinte, titre, detail, fin }: { href: string; icone: ReactNode; teinte: string; titre: ReactNode; detail?: ReactNode; fin?: ReactNode }) {
    return (
        <li>
            <Link href={href} className="flex min-h-14 items-center gap-3 px-3 py-2 transition hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${teinte}`} aria-hidden="true">{icone}</span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-foreground">{titre}</span>
                    {detail && <span className="block truncate text-[13px] text-muted-foreground">{detail}</span>}
                </span>
                {fin}
                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </Link>
        </li>
    );
}

export function MissionExtras({ reviewCount, dueErrorsCount = 0, centreSeul = false }: { reviewCount: number; dueErrorsCount?: number; centreSeul?: boolean }) {
    const { t } = useT();
    const available = usePage().props.practiceAvailability as { speaking: boolean; listening: boolean } | undefined;
    return <details className="group/extras rounded-2xl border border-border/70 bg-card">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 [&::-webkit-details-marker]:hidden">
            <span className="flex-1 text-[15px] font-bold">{t('À ton rythme')}</span>
            <span className="text-xs text-muted-foreground">{dueErrorsCount > 0 ? t('{n} à revoir', {n: dueErrorsCount}) : reviewCount > 0 ? t('{n} mots à retrouver', {n: Math.min(reviewCount, 5)}) : t('Facultatif')}</span>
            <ChevronRight size={18} aria-hidden="true" className="text-muted-foreground transition group-open/extras:rotate-90"/>
        </summary>
        <ul className="divide-y divide-border/70 border-t border-border/70">
            {/* Reprendre ses erreurs est le geste qui fait le plus progresser,
                et celui qu'on saute le plus souvent. */}
            <LigneAccueil
                href="/errors"
                teinte="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                icone={<RotateCcw size={18} />}
                titre={t('Reprendre mes erreurs')}
                detail={dueErrorsCount > 0 ? t('{n} à revoir', { n: dueErrorsCount }) : t('Rien à revoir pour l’instant')}
            />
            <LigneAccueil
                href={reviewCount > 0 ? route('dictionary.review_page') : route('dictionary.index')}
                teinte="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                icone={<BookOpen size={18} />}
                titre={reviewCount > 0 ? t('Réviser mes mots') : t('Mes mots')}
                detail={reviewCount > 0 ? t('{n} mots à retrouver', { n: Math.min(reviewCount, 5) }) : t('Tes mots et exemples')}
            />
            {/* Le centre qui crée le parcours de ses classes ferme la pratique libre :
                les liens de pratique menaient à une page fermée. */}
            {centreSeul ? (
                <LigneAccueil href={route('parcours.index')} teinte="bg-primary/10 text-primary-texte" icone={<RouteIcon size={18} />} titre={t('Mon parcours')} detail={t('Les étapes de ta classe')} />
            ) : (
                <>
                    {available?.speaking && <LigneAccueil href={route('practice.skill', 'speaking')} teinte="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" icone={<Mic size={18} />} titre={t('Pratiquer à l’oral')} detail={t('Parler et être corrigé')} />}
                    {available?.listening && <LigneAccueil href={route('practice.skill', 'listening')} teinte="bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" icone={<AudioLines size={18} />} titre={t('Comprendre un audio')} detail={t('Écouter et répondre')} />}
                    <LigneAccueil href={route('practice.index')} teinte="bg-primary/10 text-primary-texte" icone={<Headphones size={18} />} titre={t('Pratique libre')} detail={t('Choisir un exercice')} />
                </>
            )}
            {/* Le choix « Dans mon parcours, autoriser » ne règle rien pour le centre seul. */}
            {!centreSeul && <li><LearningModePicker /></li>}
        </ul>
    </details>;
}
