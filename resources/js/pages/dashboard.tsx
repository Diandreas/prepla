import { BilanNiveauCarte, type BilanNiveau } from '@/components/bilan-niveau';
import { DailyMission, LigneAccueil, MissionExtras, type JourneyAction } from '@/components/daily-mission';
import { LessonTrail } from '@/components/lesson-trail';
import BandeauLive from '@/components/live/bandeau-live';
import { LoadingAnimation } from '@/components/loading-animation';
import { CarteOffreGratuite } from '@/components/offre-gratuite';
import { Check, ChevronLeft, ChevronRight, CircleCheck, ClipboardList, LockKeyhole, PreplaIcon } from '@/components/prepla-icons';
import { StudyShortcuts } from '@/components/study-shortcuts';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import type { SharedData, UserProfile } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

/* ─── Types ─── */
interface RoadmapNode {
    id: string | number;
    title: string;
    description: string;
    icon: string;
    skill_type: string;
    level: string;
    xp_reward: number;
    status: 'locked' | 'available' | 'in_progress' | 'completed' | 'attempted';
    scheduled_for?: string;
    type?: 'lesson' | 'practice';
    action_url?: string;
}

interface Chapter {
    name: string;
    order: number;
    nodes: RoadmapNode[];
}

interface CurriculumObjective {
    title: string;
    concept: string;
    status: string;
}

interface CurriculumData {
    current_objective: CurriculumObjective | null;
    current_index: number;
    total_objectives: number;
    progress_percent: number;
    consecutive_failures: number;
    journey_complete?: boolean;
}

interface ErrorDiag {
    error_category: string;
    subcategory: string | null;
    count: number;
}

interface PageProps {
    writingUrl?: string | null;
    practiceAvailability?: { speaking: boolean };
    nextAction?: JourneyAction;
    /** Ce que l'apprenant a fait aujourd'hui, mesuré. */
    aujourdhui?: { exercices: number; minutes: number; reussite: number | null };
    wordReviewCount?: number;
    profile: UserProfile | null;
    chapters: Chapter[];
    stats: {
        total_nodes: number;
        completed_nodes: number;
        progress_percent: number;
    };
    curriculum?: CurriculumData | null;
    nextLesson?: { id: number; title: string; status: string } | null;
    errorDiagnostic?: ErrorDiag[];
    dueErrorsCount?: number;
    centerMode?: boolean;
    centerAssignments?: CenterAssignment[];
    /** Élève d'un centre qui ne propose que ses devoirs : pas d'entraînement libre PrePla. */
    contenuCentre?: boolean;
    bilanNiveau?: BilanNiveau | null;
}

/* ─── Brand colors ─── */
const GOLD = '#F5A623';

/* ─── Step icon per node type ─── */
function StepCircleIcon({ icon, status, size = 48 }: { icon: string; status: RoadmapNode['status']; size?: number }) {
    const isCompleted = status === 'completed';
    const isLocked = status === 'locked';
    const isActive = status === 'available' || status === 'in_progress' || status === 'attempted';

    const iconMap: Record<string, string> = {
        book: 'book',
        headphones: 'headphones',
        pen: 'writing',
        mic: 'mic',
        brain: 'lightbulb',
        target: 'target',
        trophy: 'trophy',
    };
    const iconName = iconMap[icon] ?? icon;

    return (
        <div
            className="flex flex-shrink-0 items-center justify-center rounded-full"
            style={{
                width: size,
                height: size,
                background: isLocked ? 'var(--muted)' : 'linear-gradient(145deg, #fff, #e7f2ff)',
                boxShadow: isActive ? `0 4px 12px rgba(74,144,226,0.4)` : isCompleted ? '0 2px 8px rgba(74,144,226,0.25)' : 'none',
                border: isActive ? '3px solid #3a82cc' : isCompleted ? '3px solid #3a82cc' : '3px solid #d1d5db',
                position: 'relative',
            }}
        >
            {isLocked ? <LockKeyhole size={size * 0.46} className="text-muted-foreground" /> : <PreplaIcon name={iconName} size={size * 0.56} />}
            {isCompleted && (
                <div
                    className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white"
                    style={{ background: GOLD }}
                >
                    <Check size={12} className="text-white" />
                </div>
            )}
        </div>
    );
}

/* ─── Step label → display name ─── */
type Traduire = ReturnType<typeof useT>['t'];

function stepLabel(node: RoadmapNode, t: Traduire): string {
    // A node's place in the chapter doesn't determine its learning activity.
    if (node.type === 'lesson') return t('Leçon & quiz');
    if (node.type === 'practice') return t('Mise en pratique');
    return node.title;
}

function stepDescription(node: RoadmapNode, idx: number, t: Traduire): string {
    const descs = [
        'Comprends les bases essentielles.',
        'Mets en pratique ce que tu as appris.',
        'Teste tes connaissances.',
        'Entraîne-toi avec des exercices ciblés.',
        'Révise et consolide tes acquis.',
        'Évalue ton niveau global.',
    ];
    if (node.description && node.description.length > 3) return node.description;
    return t(descs[idx] ?? 'Continue ta progression.');
}

/* ─── Status badge ─── */
/* Pastilles lisibles (au moins 4,5:1) en clair comme en sombre : texte fonce
   sur fond pale, texte pale sur fond translucide en sombre. */
const PASTILLE = {
    vert: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200',
    ambre: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
    bleu: 'bg-primary/10 text-primary-texte',
    gris: 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300',
} as const;

function StatusBadge({ status }: { status: RoadmapNode['status'] }) {
    const { t } = useT();
    const [ton, texte] =
        status === 'completed'
            ? (['vert', 'Terminé'] as const)
            : status === 'attempted'
              ? (['ambre', 'À améliorer'] as const)
              : status === 'available' || status === 'in_progress'
                ? (['bleu', 'À faire'] as const)
                : (['gris', 'À venir'] as const);
    return <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-bold ${PASTILLE[ton]}`}>{t(texte)}</span>;
}

interface CenterAssignment {
    id: number;
    title: string;
    instructions: string | null;
    due_at: string | null;
    overdue: boolean;
    total: number;
    done: number;
    next_exercise_id: number | null;
    /** « pour lundi 10 novembre », « en retard de 2 jours » (serveur). */
    echeance?: string | null;
}

/** Les autres devoirs, en lignes denses. Les devoirs finis tiennent en une ligne. */
function CenterAssignmentsList({ assignments }: { assignments: CenterAssignment[] }) {
    const { t, locale } = useT();
    const finis = assignments.filter((a) => a.total > 0 && a.done >= a.total);
    const enCours = assignments.filter((a) => !(a.total > 0 && a.done >= a.total));
    return (
        <section aria-labelledby="mes-devoirs" className="space-y-2">
            <div className="flex items-center justify-between px-1">
                <h2 id="mes-devoirs" className="text-sm font-bold">
                    {t('Mes autres devoirs')}
                </h2>
                <Link
                    href={route('devoirs.index')}
                    className="text-primary-texte -my-2 -mr-2 inline-flex min-h-11 items-center px-2 text-[13px] font-bold hover:underline"
                >
                    {t('Tout voir')}
                </Link>
            </div>
            <ul className="divide-border/70 border-border/70 bg-card divide-y overflow-hidden rounded-2xl border">
                {enCours.map((a) => (
                    <LigneAccueil
                        key={a.id}
                        href={a.next_exercise_id ? route('exercise.show', a.next_exercise_id) : route('devoirs.show', a.id)}
                        teinte={a.overdue ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-primary/10 text-primary-texte'}
                        icone={<ClipboardList size={18} />}
                        titre={a.title}
                        detail={
                            <>
                                {a.total > 1
                                    ? t('{fait}/{total} exercices', { fait: a.done, total: a.total })
                                    : t('{fait}/{total} exercice', { fait: a.done, total: a.total })}
                                {a.due_at && (
                                    <span className={a.overdue ? 'text-rose-700 dark:text-rose-300' : ''}>
                                        {' · '}
                                        {a.echeance ?? t('échéance {date}', { date: new Date(a.due_at).toLocaleDateString(locale) })}
                                    </span>
                                )}
                            </>
                        }
                    />
                ))}
                {finis.length > 0 && (
                    <LigneAccueil
                        href={route('devoirs.index')}
                        teinte="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        icone={<Check size={18} />}
                        titre={finis.length === 1 ? t('1 devoir terminé') : t('{n} devoirs terminés', { n: finis.length })}
                        detail={finis.map((a) => a.title).join(' · ')}
                    />
                )}
            </ul>
        </section>
    );
}

export default function Dashboard() {
    const {
        auth,
        profile,
        chapters,
        stats,
        curriculum,
        dueErrorsCount,
        centerMode,
        centerAssignments,
        contenuCentre,
        nextAction,
        writingUrl,
        practiceAvailability,
        wordReviewCount,
        aujourdhui,
        bilanNiveau,
    } = usePage<SharedData & PageProps>().props;
    const { t } = useT();

    const [loadingNode, setLoadingNode] = useState<{ id: string | number; title: string } | null>(null);

    const handleStartNode = (node: RoadmapNode) => {
        setLoadingNode({ id: node.id, title: node.title });
        const onFinish = () => setLoadingNode(null);
        if (node.action_url) {
            router.visit(node.action_url, { onFinish });
        } else {
            router.visit(route('node.start', node.id), { onFinish });
        }
    };

    const allNodes = useMemo(() => chapters.flatMap((c) => c.nodes), [chapters]);
    const firstIncompleteNodeId = useMemo(() => {
        return (
            allNodes.find((n) => n.status === 'in_progress')?.id ??
            allNodes.find((n) => n.status === 'attempted')?.id ??
            allNodes.find((n) => n.status === 'available')?.id ??
            allNodes.find((n) => n.status === 'locked')?.id
        );
    }, [allNodes]);

    const activeChapterIdx = useMemo(() => {
        // No incomplete node left = whole journey done → point to the last chapter
        // (otherwise we'd snap back to chapter 0 and lock navigation forward).
        if (!firstIncompleteNodeId) return Math.max(0, chapters.length - 1);
        const idx = chapters.findIndex((c) => c.nodes.some((n) => n.id === firstIncompleteNodeId));
        return idx >= 0 ? idx : 0;
    }, [chapters, firstIncompleteNodeId]);

    const [viewedChapterIdx, setViewedChapterIdx] = useState(activeChapterIdx);
    useEffect(() => {
        setViewedChapterIdx(activeChapterIdx);
    }, [activeChapterIdx]);

    // Les etapes sont repliees sur telephone (la prochaine est deja la grande
    // carte du haut) et ouvertes sur ordinateur, ou la place ne manque pas.
    const [etapesOuvertes, setEtapesOuvertes] = useState(false);
    const [large, setLarge] = useState(false);
    useEffect(() => {
        const screen = window.matchMedia('(min-width: 1120px)');
        const resize = () => setLarge(screen.matches);
        resize();
        if (screen.matches) setEtapesOuvertes(true);
        screen.addEventListener('change', resize);
        return () => screen.removeEventListener('change', resize);
    }, []);

    const viewedChapter = chapters[viewedChapterIdx];
    const isViewingActive = viewedChapterIdx === activeChapterIdx;
    const completedInChapter = viewedChapter ? viewedChapter.nodes.filter((n) => n.status === 'completed').length : 0;
    const totalInChapter = viewedChapter ? viewedChapter.nodes.length : 0;
    const journeyComplete = Boolean(curriculum?.journey_complete);

    /* Le devoir déjà mis en avant par la mission du haut : on ne le répète pas
       dans la liste « Mes devoirs » juste dessous. Son identifiant se lit dans
       l'adresse de la mission (/devoirs/{id}). */
    const devoirEnAvant = useMemo(() => {
        if (nextAction?.kind !== 'devoir') return null;
        const m = nextAction.url.match(/\/devoirs\/(\d+)(?:[/?#]|$)/);
        return m ? Number(m[1]) : null;
    }, [nextAction]);
    const autresDevoirs = (centerAssignments ?? []).filter((a) => a.id !== devoirEnAvant);

    // Only ONE step should read as "the next thing to do". Steps unlocked
    // *after* it are shown as waiting until the current one is done.
    const firstActionableIdx = viewedChapter
        ? viewedChapter.nodes.findIndex((n) => n.status === 'available' || n.status === 'in_progress' || n.status === 'attempted')
        : -1;

    const examGoal =
        nextAction?.kind === 'exam' &&
        bilanNiveau?.regle === 'examen' &&
        bilanNiveau.niveau_suivant &&
        nextAction.url === route('level.exam', { level: bilanNiveau.niveau })
            ? t('Obtiens au moins {seuil} % pour passer au niveau {niveau}.', { seuil: bilanNiveau.examen_seuil, niveau: bilanNiveau.niveau_suivant })
            : undefined;
    // Un devoir ou une action sans étape correspondante garde sa propre carte.
    // Ne jamais déduire la destination de la seule position dans le chapitre.
    const activeNodes = chapters[activeChapterIdx]?.nodes ?? [];
    const currentStep = activeNodes.findIndex((node) => node.status !== 'locked' && node.status !== 'completed');
    const current = activeNodes[currentStep];
    const guided =
        !!nextAction &&
        !centerMode &&
        !journeyComplete &&
        !!current &&
        ((nextAction.kind === 'exam' && current.skill_type === 'exam' && current.action_url === nextAction.url) ||
            (nextAction.kind === 'practice' && current.type === 'practice' && current.action_url === nextAction.url) ||
            (['lesson', 'remedial'].includes(nextAction.kind) && current.type === 'lesson'));
    const shortcuts = nextAction && nextAction.kind !== 'onboarding' && !contenuCentre && (
        <StudyShortcuts
            words={wordReviewCount ?? 0}
            errors={dueErrorsCount ?? 0}
            oral={!centerMode && practiceAvailability?.speaking ? route('practice.skill', 'speaking') : undefined}
            writing={writingUrl ?? undefined}
        />
    );
    const wideTrail = guided && large;
    const today = aujourdhui && (
        <p className="text-muted-foreground px-1 py-0.5 text-[13px] font-medium" aria-live="polite">
            {aujourdhui.exercices === 0 ? (
                t('Aujourd’hui : rien encore. Un exercice suffit pour commencer.')
            ) : (
                <>
                    <CircleCheck className="mr-1 inline-block text-emerald-600 dark:text-emerald-400" size={16} aria-hidden />
                    {t('Aujourd’hui :')}{' '}
                    <span className="text-foreground">
                        {aujourdhui.exercices > 1 ? t('{n} exercices', { n: aujourdhui.exercices }) : t('{n} exercice', { n: aujourdhui.exercices })}
                    </span>
                    {aujourdhui.minutes > 0 && <> · {t('{n} min', { n: aujourdhui.minutes })}</>}
                    {aujourdhui.reussite !== null && <> · {t('{n} % de réussite', { n: aujourdhui.reussite })}</>}
                </>
            )}
        </p>
    );
    const tools = (
        <>
            {bilanNiveau && <BilanNiveauCarte bilan={bilanNiveau} />}
            {nextAction && <MissionExtras reviewCount={wordReviewCount ?? 0} dueErrorsCount={dueErrorsCount ?? 0} centreSeul={!!contenuCentre} />}
        </>
    );
    const overview = (
        <div className={guided ? 'min-w-0' : 'mx-auto max-w-lg px-4 pt-2 pb-4 lg:grid lg:max-w-5xl lg:grid-cols-3 lg:items-start lg:gap-6 lg:pt-4'}>
            <div className="space-y-2 lg:col-span-2">
                {/* Apprenant gratuit de PrePla : la limite du jour, toujours en vue. */}
                {!guided && <CarteOffreGratuite />}
                {/* Cours en direct : une ligne sous l'action principale, jamais au-dessus. */}
                {centerMode && <BandeauLive ligne />}

                {/* La place de cette ligne ne change jamais, meme a zero : c'est ce
                        qui permet d'y jeter un oeil sans la chercher. */}
                {!wideTrail && today}

                {/* Élève d'un centre : ses autres devoirs, en lignes denses. */}
                {centerMode && autresDevoirs.length > 0 && <CenterAssignmentsList assignments={autresDevoirs} />}

                {/* Le parcours : une carte compacte (chapitre, barre, avancée) ;
                        la liste des étapes se déplie. Sans parcours (niveau qui vient
                        d'être déclaré), rien ne s'affiche. */}
                {viewedChapter && (
                    <section aria-labelledby="mon-parcours" className="border-border/70 bg-card rounded-2xl border">
                        <div className="flex items-center gap-1 px-2 py-1">
                            {activeChapterIdx > 0 && (
                                <button
                                    onClick={() => setViewedChapterIdx((i) => Math.max(0, i - 1))}
                                    disabled={viewedChapterIdx === 0}
                                    className="text-foreground hover:bg-muted focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full transition focus-visible:ring-2 focus-visible:outline-none disabled:opacity-30"
                                    aria-label={t('Chapitre précédent')}
                                >
                                    <ChevronLeft size={24} strokeWidth={2.5} aria-hidden="true" />
                                </button>
                            )}
                            <div className="min-w-0 flex-1 px-1 py-1.5">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <h2 id="mon-parcours" className="text-foreground mr-auto text-[15px] font-bold [overflow-wrap:anywhere]">
                                        {viewedChapter.name}
                                    </h2>
                                    <span className="text-muted-foreground truncate text-[13px] font-semibold">
                                        {t('Chapitre {n}/{total}', { n: viewedChapterIdx + 1, total: chapters.length })}
                                    </span>
                                    {isViewingActive && (
                                        <span className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${PASTILLE.vert}`}>
                                            {t('En cours@@progression')}
                                        </span>
                                    )}
                                    {!isViewingActive && viewedChapterIdx < activeChapterIdx && (
                                        <span className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${PASTILLE.vert}`}>{t('Terminé')}</span>
                                    )}
                                    {!isViewingActive && viewedChapterIdx > activeChapterIdx && (
                                        <span className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${PASTILLE.gris}`}>{t('Verrouillé')}</span>
                                    )}
                                </div>
                                {totalInChapter > 0 && totalInChapter <= 6 && activeChapterIdx === 0 ? (
                                    <div className="my-2 flex items-center" aria-hidden="true">
                                        {viewedChapter.nodes.map((node, index) => {
                                            const done = node.status === 'completed';
                                            const current = index === firstActionableIdx;
                                            return (
                                                <div key={node.id} className="flex flex-1 items-center last:flex-none">
                                                    <span
                                                        className={`grid size-6 place-items-center rounded-full ${done ? 'bg-emerald-600 text-white' : current ? 'bg-primary text-primary-foreground ring-primary/15 ring-4' : 'bg-muted text-muted-foreground'}`}
                                                    >
                                                        {done ? (
                                                            <Check size={15} strokeWidth={3} />
                                                        ) : current ? (
                                                            <span className="text-sm font-bold">{index + 1}</span>
                                                        ) : (
                                                            <LockKeyhole size={12} />
                                                        )}
                                                    </span>
                                                    {index < totalInChapter - 1 && (
                                                        <span
                                                            className={`mx-1 h-0.5 flex-1 rounded-full ${done ? 'bg-emerald-500/60' : 'bg-border'}`}
                                                        />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div aria-hidden="true" className="mt-1.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
                                        {viewedChapter.nodes.map((node) => (
                                            <span
                                                key={node.id}
                                                className={`flex-1 rounded-full ${node.status === 'completed' ? 'bg-primary' : 'bg-muted'}`}
                                            />
                                        ))}
                                    </div>
                                )}
                                {/* La progression globale tient sur la même ligne : plus de carte à part. */}
                                <p className="text-muted-foreground mt-1 text-xs font-semibold">
                                    {t('{fait}/{total} étapes', { fait: completedInChapter, total: totalInChapter })}
                                    {!contenuCentre && stats.total_nodes > 0 && <> · {t('{n} % du parcours', { n: stats.progress_percent })}</>}
                                </p>
                            </div>
                            {activeChapterIdx > 0 && (
                                <button
                                    onClick={() => setViewedChapterIdx((i) => Math.min(chapters.length - 1, i + 1))}
                                    disabled={viewedChapterIdx >= chapters.length - 1 || viewedChapterIdx >= activeChapterIdx}
                                    className="text-foreground hover:bg-muted focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full transition focus-visible:ring-2 focus-visible:outline-none disabled:opacity-30"
                                    aria-label={t('Chapitre suivant')}
                                >
                                    <ChevronRight size={24} strokeWidth={2.5} aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <details
                            open={etapesOuvertes}
                            onToggle={(e) => setEtapesOuvertes((e.currentTarget as HTMLDetailsElement).open)}
                            className="group border-border/70 border-t"
                        >
                            <summary className="text-primary-texte flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
                                <span>{etapesOuvertes ? t('Masquer les étapes') : t('Voir les {n} étapes', { n: totalInChapter })}</span>
                                <ChevronRight size={16} aria-hidden="true" className="transition group-open:rotate-90" />
                            </summary>
                            <ol className="divide-border/60 border-border/60 divide-y border-t">
                                {viewedChapter.nodes.map((node, idx) => {
                                    const rawActive = node.status === 'available' || node.status === 'in_progress' || node.status === 'attempted';
                                    const isActive = rawActive && idx === firstActionableIdx;
                                    const isWaiting = rawActive && idx !== firstActionableIdx;
                                    const isCompleted = node.status === 'completed';
                                    const isLocked = node.status === 'locked' || isWaiting;
                                    const canClick = isActive || isCompleted;
                                    return (
                                        <li key={node.id}>
                                            <button
                                                disabled={isLocked}
                                                onClick={() => canClick && handleStartNode(node)}
                                                className={`flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left transition ${isLocked ? 'cursor-not-allowed' : 'hover:bg-accent'} ${isActive ? 'bg-primary/5' : ''}`}
                                                aria-current={isActive ? 'step' : undefined}
                                            >
                                                <StepCircleIcon icon={node.icon} status={isWaiting ? 'locked' : node.status} size={32} />
                                                <span className="min-w-0 flex-1">
                                                    <span
                                                        className={`block truncate text-[15px] font-semibold ${isLocked ? 'text-muted-foreground' : 'text-foreground'}`}
                                                    >
                                                        <span className={isActive ? 'text-primary-texte' : 'text-muted-foreground'}>{idx + 1}.</span>{' '}
                                                        {stepLabel(node, t)}
                                                    </span>
                                                    <span className="text-muted-foreground block truncate text-[13px]">
                                                        {stepDescription(node, idx, t)}
                                                    </span>
                                                </span>
                                                <StatusBadge status={isWaiting ? 'locked' : node.status} />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                            <Link
                                href="/lessons"
                                className="border-border/60 text-muted-foreground hover:bg-accent flex min-h-11 items-center justify-center border-t text-[13px] font-semibold"
                            >
                                {t('Toutes mes leçons')}
                            </Link>
                        </details>

                        {/* Chapter boss */}
                        {completedInChapter === totalInChapter && totalInChapter > 0 && (
                            <Link
                                href={route('chapter.synthesis', { chapterOrder: viewedChapter.order })}
                                className="border-border/70 flex min-h-14 items-center gap-3 border-t bg-amber-50 px-3 py-2 transition hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/15"
                            >
                                <PreplaIcon name="trophy" size={28} className="shrink-0" />
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[15px] font-bold text-amber-900 dark:text-amber-100">
                                        {t('Boss du chapitre : la synthèse')}
                                    </span>
                                    <span className="block text-[13px] text-amber-800 dark:text-amber-200">
                                        {t('Au moins 60 % pour valider le chapitre')}
                                    </span>
                                </span>
                                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-amber-800 dark:text-amber-200" />
                            </Link>
                        )}
                    </section>
                )}

                {/* Parcours terminé */}
                {journeyComplete && (
                    <Link
                        href="/dictionary/review"
                        className="flex min-h-14 items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                    >
                        <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-bold text-emerald-900 dark:text-emerald-100">
                                {t('Bravo, ton parcours est terminé !')}
                            </span>
                            <span className="block text-[13px] text-emerald-800 dark:text-emerald-200">
                                {t('Continue en mode entretien : révise ton vocabulaire et tes erreurs.')}
                            </span>
                        </span>
                        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-emerald-800 dark:text-emerald-200" />
                    </Link>
                )}
            </div>

            {/* ─── Colonne de droite sur ordinateur ; à la suite sur téléphone ─── */}
            {!wideTrail && <aside className={guided ? 'mt-2 space-y-2' : 'mt-2 space-y-2 lg:sticky lg:top-20 lg:col-span-1 lg:mt-0'}>{tools}</aside>}
        </div>
    );

    return (
        <AppLayout>
            <Head title={t('Accueil')} />

            {/* Le salut, le niveau et LA prochaine action (devoir, étape ou leçon). */}
            {!guided && nextAction && (
                <DailyMission
                    action={nextAction}
                    examGoal={examGoal}
                    reviewCount={wordReviewCount ?? 0}
                    name={auth.user?.name}
                    level={profile?.current_level ?? undefined}
                    serie={profile?.serie_effective ?? 0}
                    seriePerdue={Boolean(profile?.serie_perdue)}
                />
            )}

            {!guided && shortcuts && <div className="mx-auto w-full max-w-lg px-4">{shortcuts}</div>}

            {/* Loading overlay — marked data-page-loader so the global NavigationOverlay
                stays hidden and we never stack two hourglasses. */}
            {loadingNode && (
                <div
                    data-page-loader
                    className="bg-background/90 fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 backdrop-blur-md"
                >
                    <LoadingAnimation size={140} />
                    <div className="text-center">
                        <p className="text-foreground text-base font-bold">{t('Préparation en cours')}</p>
                        <p className="text-muted-foreground mt-1 text-sm font-medium">{loadingNode.title}</p>
                    </div>
                </div>
            )}

            {guided && nextAction ? (
                <Dialog>
                    <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-4 min-[1120px]:grid min-[1120px]:max-w-4xl min-[1120px]:grid-cols-[1fr_320px] min-[1120px]:items-start min-[1120px]:gap-10 min-[1120px]:pt-6">
                        <div className="min-w-0">
                            <LessonTrail
                                action={nextAction}
                                goal={examGoal}
                                started={current.status !== 'available'}
                                level={profile?.current_level ?? undefined}
                                progress={t('{fait}/{total} étapes', {
                                    fait: activeNodes.filter((n) => n.status === 'completed').length,
                                    total: activeNodes.length,
                                })}
                                following={activeNodes
                                    .slice(currentStep + 1)
                                    .filter((n) => n.status !== 'completed')
                                    .slice(0, 2)
                                    .map((node) => ({
                                        id: node.id,
                                        icon: node.icon,
                                        title: stepLabel(node, t),
                                        level: node.level,
                                    }))}
                                lostStreak={!profile?.serie_effective && Boolean(profile?.serie_perdue)}
                            />
                            {shortcuts}
                            {!large && (
                                <div className="mt-2">
                                    <CarteOffreGratuite />
                                </div>
                            )}
                        </div>
                        {large && (
                            <aside className="space-y-3">
                                <div className="space-y-1">
                                    {auth.user?.name && (
                                        <p className="px-1 text-lg font-bold">{t('Bonjour, {prenom}', { prenom: auth.user.name.split(' ')[0] })} !</p>
                                    )}
                                    {today}
                                </div>
                                <CarteOffreGratuite />
                                {tools}
                            </aside>
                        )}
                    </div>
                    <DialogContent
                        aria-describedby={undefined}
                        className="max-h-[88dvh] w-[calc(100%-24px)] gap-3 overflow-y-auto rounded-2xl p-4 sm:rounded-2xl"
                    >
                        <DialogTitle className="pr-8">{t('Mon parcours')}</DialogTitle>
                        {overview}
                    </DialogContent>
                </Dialog>
            ) : (
                overview
            )}
        </AppLayout>
    );
}
