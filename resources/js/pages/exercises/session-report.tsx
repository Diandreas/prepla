import { ConfettiBurst } from '@/components/confetti-burst';
import { CeQuilFautRetenir } from '@/components/exercises/ce-quil-faut-retenir';
import { Renard } from '@/components/renard';
import { playSound } from '@/hooks/use-sound';
import { cn } from '@/lib/utils';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, CheckCircle2, Clock, RotateCcw, Sparkles, TrendingUp, TriangleAlert, X } from 'lucide-react';
import { useEffect } from 'react';

// AI-evaluated question types (essay/speaking/short-answer) return `explanation`
// as an object ({concept,evidence,hint,french_translation}), not a string.
// Rendering it directly as a React child crashes the whole page (error #31) —
// same class of bug already fixed on exercise/result.tsx via asText().
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function asText(v: any): string {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return v.map(asText).filter(Boolean).join(' ');
    if (typeof v === 'object') return asText(v.concept ?? v.text ?? v.message ?? v.hint ?? v.value ?? Object.values(v)[0]);
    return '';
}

interface ReportDetail {
    exercise_id: number;
    type?: string;
    title?: string;
    accuracy?: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    feedback?: any[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    questions?: any[];
}

interface Props {
    node: {
        id: number;
        title: string;
        exam?: {
            name: string;
            language?: { name: string };
        };
    };
    report: {
        node_title?: string;
        accuracy?: number;
        xp_earned?: number;
        time_spent?: number;
        details?: ReportDetail[];
        is_level_exam?: boolean;
        exam_passed?: boolean;
        pass_threshold?: number;
        remediation_count?: number;
        technical_failures?: number;
    };
    userLevel: string;
    /** La vraie leçon du concept : l'identifiant du nœud n'en est pas un (404). */
    lessonId?: number | null;
}

const POLICE_TITRES = "font-['Plus_Jakarta_Sans',system-ui,sans-serif]";

/**
 * L'anneau de score, comme sur la page de resultat de l'essai : vert si le
 * seuil est atteint, ambre sinon, et toujours le pourcentage ecrit au centre —
 * jamais la couleur seule.
 */
function AnneauDeScore({ pourcentage, reussi, seuil }: { pourcentage: number; reussi: boolean; seuil: number }) {
    const rayon = 52;
    const tour = 2 * Math.PI * rayon;
    const part = Math.max(0, Math.min(1, pourcentage / 100));

    return (
        <div
            className="relative h-24 w-24 shrink-0 sm:h-32 sm:w-32"
            role="img"
            aria-label={`Précision : ${pourcentage} %, seuil de validation ${seuil} %`}
        >
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="60" cy="60" r={rayon} fill="none" strokeWidth="10" className="stroke-muted" />
                <circle
                    cx="60"
                    cy="60"
                    r={rayon}
                    fill="none"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={tour}
                    strokeDashoffset={tour * (1 - part)}
                    className={reussi ? 'stroke-emerald-600 dark:stroke-emerald-400' : 'stroke-amber-600 dark:stroke-amber-400'}
                />
            </svg>
            <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={cn(POLICE_TITRES, 'text-[26px] leading-none font-extrabold tabular-nums sm:text-4xl')}>
                    {pourcentage}
                    <span className="text-base sm:text-2xl">%</span>
                </span>
                <span className="text-muted-foreground mt-0.5 text-xs font-semibold">seuil {seuil} %</span>
            </div>
        </div>
    );
}

/** Une case de chiffre : icone, libelle lisible (13 px au moins), valeur. */
function Chiffre({ icone: Icone, libelle, valeur, ton }: { icone: typeof Clock; libelle: string; valeur: string; ton: string }) {
    return (
        <div className="flex min-h-14 items-center gap-2.5 py-2">
            <span aria-hidden="true" className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', ton)}>
                <Icone className="size-[18px]" />
            </span>
            <div className="min-w-0">
                <p className="text-muted-foreground text-[13px] leading-tight font-medium">{libelle}</p>
                <p className="text-foreground truncate text-[15px] font-bold">{valeur}</p>
            </div>
        </div>
    );
}

/**
 * Le rapport de fin de seance, l'ecran de fin d'un apprenant dans son parcours.
 *
 * Meme direction que le lecteur et la page de resultat de l'essai : cartes aux
 * couleurs du theme (le blanc et les gris « slate » ecrits en dur ignoraient le
 * theme), titres en Plus Jakarta Sans, juste/faux toujours avec une icone, et
 * des boutons dont le texte se lit — blanc sur ambre ou sur vert clair, ils
 * passaient sous 4,5:1.
 */
export default function SessionReport({ node, report, userLevel, lessonId }: Props) {
    // Defensive fallbacks: a stale/partial report (old session shape left over
    // from before a deploy) must never crash this page to a blank screen.
    const accuracy = report?.accuracy ?? 0;
    const isExam = report?.is_level_exam ?? false;
    const threshold = report?.pass_threshold ?? (isExam ? 70 : 60);
    const unavailable = (report?.technical_failures ?? 0) > 0;
    const hasRemediation = (report?.remediation_count ?? 0) > 0;
    const passed = !unavailable && (isExam ? (report?.exam_passed ?? accuracy >= threshold) : accuracy >= threshold);
    const details = Array.isArray(report?.details) ? report.details : [];
    const xpEarned = report?.xp_earned ?? 0;
    const timeSpent = report?.time_spent ?? 0;
    const nodeTitle = report?.node_title ?? node?.title ?? '';
    const reussis = details.filter((d) => (d.accuracy ?? 0) >= 60).length;

    // Victory sound + haptics on arrival (xp gained when the concept is mastered).
    useEffect(() => {
        playSound(accuracy >= 80 ? 'complete' : 'xp');
    }, [accuracy]);

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 },
        },
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 },
    };

    const statut = unavailable
        ? 'Correction incomplète'
        : isExam
          ? passed
              ? 'Palier validé'
              : 'Reprises personnalisées'
          : passed
            ? 'Concept validé'
            : 'À consolider';
    // Memes boutons que la seance de reference et la page de resultat d'exercice.
    const secondaire =
        'inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 sm:px-4 text-[15px] font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
    const principal =
        'inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

    // L'action adaptee au resultat, toujours visible dans la barre basse fixe.
    const actionPrincipale = passed
        ? { label: isExam ? 'Continuer mon parcours' : 'Concept suivant', href: '/lessons/next', icone: ArrowRight }
        : unavailable
          ? { label: 'Réessayer la séance', href: route('node.start', node.id), icone: RotateCcw }
          : isExam || hasRemediation
            ? { label: 'Comprendre mes erreurs', href: '/lessons/next', icone: ArrowRight }
            : { label: 'Refaire la séance', href: route('node.start', node.id), icone: RotateCcw };
    const actionSecondaire = passed
        ? { label: 'Parcours', href: '/dashboard' }
        : { label: isExam ? 'Mes reprises' : 'Revoir la leçon', href: isExam ? '/dashboard' : lessonId ? `/lessons/${lessonId}` : '/lessons/next' };
    const IconePrincipale = actionPrincipale.icone;

    return (
        <>
            <Head title={`Résultats : ${nodeTitle}`} />
            {passed && accuracy >= 80 && <ConfettiBurst />}

            {/* Barre haute fine : fermer, titre, bilan */}
            <header className="border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-12 max-w-4xl items-center gap-1 px-1">
                    <Link
                        href="/dashboard"
                        aria-label="Fermer les résultats"
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </Link>
                    <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">Résultats de la séance</p>
                    {/* Le « x/y » sans libellé répétait la ligne « Réussite » : on centre le titre à la place. */}
                    <span className="size-11 shrink-0" aria-hidden="true" />
                </div>
            </header>

            <main className="palette-lecteur text-foreground mx-auto max-w-4xl px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
                <motion.div variants={container} initial="hidden" animate="show" className="space-y-4 sm:space-y-8">
                    {/* En-tete : statut, titre, message, anneau de score */}
                    <motion.section
                        variants={item}
                        className="sm:border-border sm:bg-card relative sm:overflow-hidden sm:rounded-3xl sm:border sm:p-8"
                    >
                        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 md:flex md:gap-8">
                            {/* La mascotte reagit au score, comme a la fin d'une lecon : elle
                                applaudit, fete, ou encourage. (Les GIF de trophee generiques
                                ne disaient rien de plus et n'etaient pas la mascotte.) */}
                            <Renard
                                pose={accuracy >= 80 ? 'bravo' : passed ? 'lecon-finie' : 'encourage'}
                                size={120}
                                decoratif
                                className="mx-0 h-16 w-16 shrink-0 sm:h-28 sm:w-28"
                            />
                            <div className="min-w-0 flex-1 md:text-left">
                                <span
                                    className={cn(
                                        'mb-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-bold sm:mb-3',
                                        passed
                                            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100'
                                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-100',
                                    )}
                                >
                                    {passed ? (
                                        <Check aria-hidden="true" className="h-4 w-4" />
                                    ) : (
                                        <TriangleAlert aria-hidden="true" className="h-4 w-4" />
                                    )}
                                    {statut}
                                </span>
                                <h1
                                    className={cn(
                                        POLICE_TITRES,
                                        'text-foreground text-[20px] leading-tight font-extrabold tracking-tight sm:text-3xl',
                                    )}
                                >
                                    {nodeTitle}
                                </h1>
                                <p className="text-muted-foreground mt-2 hidden text-base leading-relaxed md:block">
                                    {unavailable
                                        ? 'Une partie de la correction est indisponible. Ce problème technique ne compte pas comme une lacune : réessaie pour terminer la validation.'
                                        : hasRemediation
                                          ? 'Une reprise ciblée t’attend : revois la notion, entraîne-toi, puis valide à nouveau cet objectif.'
                                          : isExam
                                            ? passed
                                                ? `Examen validé (≥${threshold} %). Continue ton parcours au niveau ${userLevel}.`
                                                : `Il faut ${threshold} % pour valider ce palier. Revois les notions manquées avec une leçon ciblée et des exercices : l’examen se rouvrira ensuite.`
                                            : passed
                                              ? `Concept validé (≥${threshold} %). Tu peux passer au suivant.`
                                              : `Il te faut ${threshold} % pour valider ce concept. Tu es à ${Math.round(accuracy)} % — refais une session ou revois la leçon.`}
                                </p>
                            </div>
                            <AnneauDeScore pourcentage={Math.round(accuracy)} reussi={passed} seuil={threshold} />
                            <p className="text-muted-foreground col-span-3 text-[15px] leading-snug md:hidden">
                                {unavailable
                                    ? 'Une partie de la correction est indisponible. Ce problème technique ne compte pas comme une lacune : réessaie pour terminer la validation.'
                                    : hasRemediation
                                      ? 'Une reprise ciblée t’attend : revois la notion, entraîne-toi, puis valide à nouveau cet objectif.'
                                      : isExam
                                        ? passed
                                            ? `Examen validé (≥${threshold} %). Continue ton parcours au niveau ${userLevel}.`
                                            : `Il faut ${threshold} % pour valider ce palier. Revois les notions manquées avec une leçon ciblée et des exercices : l’examen se rouvrira ensuite.`
                                        : passed
                                          ? `Concept validé (≥${threshold} %). Tu peux passer au suivant.`
                                          : `Il te faut ${threshold} % pour valider ce concept. Tu es à ${Math.round(accuracy)} % — refais une session ou revois la leçon.`}
                            </p>
                        </div>
                    </motion.section>

                    {/* Chiffres de la seance */}
                    <motion.div variants={item} className="border-border grid grid-cols-2 gap-x-3 border-y lg:grid-cols-4">
                        <Chiffre
                            icone={Clock}
                            libelle="Temps total"
                            valeur={`${Math.floor(timeSpent / 60)} min ${timeSpent % 60} s`}
                            ton="bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-200"
                        />
                        <Chiffre
                            icone={CheckCircle2}
                            libelle="Réussite"
                            valeur={`${reussis} / ${details.length} exercice${details.length > 1 ? 's' : ''}`}
                            ton="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                        />
                        <Chiffre
                            icone={Sparkles}
                            libelle="XP gagnés"
                            valeur={`+${xpEarned}`}
                            ton="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                        />
                        <Chiffre
                            icone={TrendingUp}
                            libelle="Niveau"
                            valeur={`${node?.exam?.language?.name ?? ''} · ${userLevel}`}
                            ton="bg-primary/10 text-primary-texte"
                        />
                    </motion.div>

                    {/* Detailed Analysis */}
                    {details.length > 0 && (
                        <motion.section variants={item}>
                            <h2 className={cn(POLICE_TITRES, 'text-foreground mb-1 text-[18px] font-extrabold sm:text-xl')}>
                                Ta correction, exercice par exercice
                            </h2>
                            {details.map((detail, idx) => {
                                const exerciceReussi = (detail.accuracy ?? 0) >= 60;
                                return (
                                    <article key={idx} className="border-border border-b">
                                        <header className="flex min-h-14 items-center justify-between gap-3 py-2">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span
                                                    aria-hidden="true"
                                                    className="bg-primary/10 text-primary-texte flex size-8 shrink-0 items-center justify-center rounded-lg text-[14px] font-bold"
                                                >
                                                    {idx + 1}
                                                </span>
                                                <h3 className="text-foreground truncate text-[0.9375rem] font-bold">
                                                    <span className="sr-only">Exercice {idx + 1} : </span>
                                                    {detail.type ?? detail.title ?? ''}
                                                </h3>
                                            </div>
                                            <span
                                                className={cn(
                                                    'inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[0.875rem] font-bold',
                                                    exerciceReussi
                                                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100'
                                                        : 'bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-100',
                                                )}
                                            >
                                                {exerciceReussi ? (
                                                    <Check aria-hidden="true" className="h-4 w-4" />
                                                ) : (
                                                    <X aria-hidden="true" className="h-4 w-4" />
                                                )}
                                                {Math.round(detail.accuracy ?? 0)}%
                                            </span>
                                        </header>
                                        <ol className="divide-border/60 divide-y">
                                            {(Array.isArray(detail.feedback) ? detail.feedback : []).map((f, fIdx) => (
                                                <li key={fIdx} className="py-3">
                                                    <div className="flex items-start gap-3">
                                                        <span
                                                            className={cn(
                                                                'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-white',
                                                                f.correct ? 'bg-emerald-700' : 'bg-red-700',
                                                            )}
                                                        >
                                                            {f.correct ? (
                                                                <Check aria-hidden="true" className="h-4 w-4" />
                                                            ) : (
                                                                <X aria-hidden="true" className="h-4 w-4" />
                                                            )}
                                                            <span className="sr-only">{f.correct ? 'Bonne réponse' : 'Réponse incorrecte'}</span>
                                                        </span>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-foreground text-[15px] leading-snug font-semibold">
                                                                {f.question_text || `Question ${fIdx + 1}`}
                                                            </p>
                                                            {!f.correct && (
                                                                <div className="mt-1.5 space-y-0.5 text-[15px]">
                                                                    {f.given_answer ? (
                                                                        <p className="text-red-800 dark:text-red-200">
                                                                            <span className="text-muted-foreground">Ta réponse : </span>
                                                                            <span className="font-semibold line-through">
                                                                                {asText(f.given_answer)}
                                                                            </span>
                                                                        </p>
                                                                    ) : (
                                                                        <p className="text-muted-foreground italic">Aucune réponse donnée</p>
                                                                    )}
                                                                    {f.expected_answer && (
                                                                        <p className="text-emerald-800 dark:text-emerald-200">
                                                                            <span className="text-muted-foreground">Réponse attendue : </span>
                                                                            <span className="font-semibold">{asText(f.expected_answer)}</span>
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            )}
                                                            {!f.correct && (f.explanation || f.model_answer) && (
                                                                <CeQuilFautRetenir explication={f.explanation} reponseType={f.model_answer} />
                                                            )}
                                                        </div>
                                                    </div>
                                                </li>
                                            ))}
                                        </ol>
                                    </article>
                                );
                            })}
                        </motion.section>
                    )}
                </motion.div>
            </main>

            {/* Barre d'action basse, hors des sections animees (un parent transforme
                deviendrait le repere du position:fixed). */}
            <nav className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl" aria-label="Et maintenant ?">
                <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    <Link href={actionSecondaire.href} className={secondaire}>
                        {actionSecondaire.label}
                    </Link>
                    <Link href={actionPrincipale.href} data-action-principale className={principal}>
                        <span className="truncate">{actionPrincipale.label}</span>
                        <IconePrincipale className="size-5 shrink-0 max-[399px]:hidden" aria-hidden="true" />
                    </Link>
                </div>
            </nav>
        </>
    );
}
