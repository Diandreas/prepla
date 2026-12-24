import { coerceOption } from '@/components/exercises/normalize-options';
import { PreplaIcon, Volume2, X } from '@/components/prepla-icons';
import { Renard } from '@/components/renard';
import { StudyHeading } from '@/components/study-heading';
import { useT } from '@/lib/i18n/traduire';
import type { ExamRecord, ExamSection } from '@/types';
import type { FormDataConvertible } from '@inertiajs/core';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { composantDuLecteur } from '@/components/exercises/exercise-player';
import { QuestionImage, questionImageFields } from '@/components/exercises/exercise-image';
import { amplifier, memeOrigine } from '@/lib/audio-fort';
import { getCachedTtsUrl, normalizeTtsLang, prefetchTts } from '@/lib/tts-cache';

interface Exercise {
    id: number;
    exercise_type: {
        component_key: string;
        skill_type?: string;
        name: string;
    };
    questions: Array<{ id?: string; [key: string]: unknown }>;
    content: { passage?: string; [key: string]: unknown };
    difficulty: string;
}

interface Props {
    exam: ExamRecord & { sections: ExamSection[] };
    exercises: Exercise[];
    totalExamsTime: number; // in minutes
    // Examen blanc d'un centre : la copie part vers sa propre adresse.
    submitUrl?: string;
}

function texte(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

/** Une piste commune garde son compteur quand on avance dans le même exercice. */
function EcouteExamen({ url, passage, lang, limit }: { url: string; passage: string; lang: string; limit: number }) {
    const { t } = useT();
    const audio = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(0);
    const reached = count >= limit;

    useEffect(() => {
        const element = audio.current;
        return () => element?.pause();
    }, []);

    async function play() {
        const el = audio.current;
        if (!el || playing || reached) return;
        setPlaying(true);
        setFailed(false);
        try {
            const code = normalizeTtsLang(lang);
            if (!url) await prefetchTts([{ text: passage, lang: code }]);
            if (audio.current !== el) return;
            const src = url || getCachedTtsUrl(passage, code);
            if (!src) throw new Error('Audio unavailable');
            if (memeOrigine(src)) amplifier(el);
            el.src = src;
            await el.play();
            setCount((n) => n + 1);
        } catch {
            setPlaying(false);
            setFailed(true);
        }
    }

    return (
        <div>
            <audio
                ref={audio}
                onEnded={() => setPlaying(false)}
                onError={() => {
                    setPlaying(false);
                    setFailed(true);
                }}
            />
            <button
                type="button"
                className="bg-primary/5 text-primary-texte border-primary/40 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold"
                disabled={playing || reached}
                onClick={play}
            >
                <Volume2 size={22} aria-hidden="true" />
                {playing ? t('Lecture en cours…') : reached ? t('Limite d’écoutes atteinte') : count ? t('Réécouter') : t('Écouter l’enregistrement')}
                {Number.isFinite(limit) && (
                    <span className="tabular-nums">
                        {count}/{limit}
                    </span>
                )}
            </button>
            {failed && (
                <p role="alert" className="text-destructive text-sm">
                    {t('L’audio est indisponible pour le moment.')}
                </p>
            )}
        </div>
    );
}

function ExamClock({ totalMinutes, elapsed }: { totalMinutes: number; elapsed: number }) {
    const total = totalMinutes * 60;
    const remaining = Math.max(0, total - elapsed);

    return (
        <div
            role="timer"
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-extrabold tabular-nums ${remaining <= total * 0.1 ? 'bg-red-700 text-white' : 'bg-foreground text-background'}`}
        >
            <PreplaIcon name="clock" size={16} variant="ink" aria-hidden />
            {String(Math.floor(remaining / 60)).padStart(2, '0')}:{String(remaining % 60).padStart(2, '0')}
        </div>
    );
}

export default function ExamSimulator({ exam, exercises, totalExamsTime, submitUrl }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, FormDataConvertible>>({});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const flashError = usePage<{ flash?: { error?: string | null } }>().props.flash?.error;
    const [visible, setVisible] = useState(true);
    const [timeSpent, setTimeSpent] = useState(0);
    const [examStarted, setExamStarted] = useState(false);
    const examExpired = examStarted && timeSpent >= totalExamsTime * 60;

    const exercise = exercises[currentExerciseIndex];

    const questions = exercise?.questions ?? [];
    const question = questions[currentQuestionIndex];
    const componentKey = exercise?.exercise_type?.component_key ?? 'mcq';
    const Component = composantDuLecteur(componentKey);
    const zone = useRef<HTMLDivElement>(null);

    useEffect(() => {
        zone.current?.scrollTo(0, 0);
    }, [currentExerciseIndex, currentQuestionIndex]);

    const totalQuestionsInSession = useMemo(() => exercises.reduce((acc, ex) => acc + (ex.questions?.length ?? 0), 0), [exercises]);

    const overallProgressCount = useMemo(() => {
        let count = 0;
        for (let i = 0; i < currentExerciseIndex; i++) {
            count += exercises[i].questions?.length ?? 0;
        }
        return count + currentQuestionIndex;
    }, [currentExerciseIndex, currentQuestionIndex, exercises]);

    // Track total time loosely (uniquement quand l'examen est lancé)
    useEffect(() => {
        if (!examStarted || examExpired) return;
        const id = setInterval(() => setTimeSpent((t) => t + 1), 1000);
        return () => clearInterval(id);
    }, [examStarted, examExpired]);

    // Exercises may reuse question ids (q1, q2…), so answers are keyed per exercise.
    const handleAnswer = useCallback((exerciseId: number, questionId: string, answer: FormDataConvertible) => {
        setAnswers((prev) => ({ ...prev, [`${exerciseId}::${questionId}`]: answer }));
    }, []);

    const submitExam = useCallback(() => {
        const answersByExercise: Record<string, Record<string, FormDataConvertible>> = {};
        for (const [key, value] of Object.entries(answers)) {
            const separator = key.indexOf('::');
            (answersByExercise[key.slice(0, separator)] ??= {})[key.slice(separator + 2)] = value;
        }
        setSubmitError(null);
        setSubmitting(true);
        router.post(
            submitUrl ?? route('practice.simulate.store', exam.id),
            {
                answers_by_exercise: answersByExercise,
                time_spent: timeSpent,
            },
            {
                forceFormData: true,
                onError: () => {
                    setSubmitting(false);
                    setSubmitError(tr('Aucune réponse n’a pu être envoyée. Réponds à au moins une question, puis réessaie.'));
                },
            },
        );
    }, [answers, exam.id, timeSpent, submitUrl, tr]);

    const nextStep = useCallback(() => {
        const isEndOfSession = currentExerciseIndex === exercises.length - 1 && currentQuestionIndex === questions.length - 1;

        if (isEndOfSession) {
            submitExam();
            return;
        }

        setVisible(false);
        setTimeout(() => {
            if (currentQuestionIndex < questions.length - 1) {
                setCurrentQuestionIndex((prev) => prev + 1);
            } else {
                setCurrentExerciseIndex((prev) => prev + 1);
                setCurrentQuestionIndex(0);
            }
            setVisible(true);
        }, 220);
    }, [currentExerciseIndex, currentQuestionIndex, exercises.length, questions.length, submitExam]);

    const isLastQuestion = currentExerciseIndex === exercises.length - 1 && currentQuestionIndex === questions.length - 1;

    if (!exercise || !question) {
        return (
            <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900 text-white">
                <PreplaIcon name="alert-circle" size={48} />
                <p className="mt-4 text-xl font-medium">{tr('Session non disponible')}</p>
            </div>
        );
    }

    const listening = exercise.exercise_type?.skill_type === 'listening';
    const ownsAudio = ['dictation', 'listen-repeat', 'listen-choose-response', 'integrated-task'].includes(componentKey);
    const url = texte(question.audio_url) || texte(exercise.content?.audio_url);
    const passage =
        texte(question.audio_text) ||
        texte(question.audio_script) ||
        texte(exercise.content?.audio_text) ||
        texte(exercise.content?.transcript) ||
        texte(exercise.content?.script) ||
        texte(exercise.content?.dialogue) ||
        texte(exercise.content?.passage) ||
        texte(exercise.content?.text);
    const setting = exercise.content?.max_ecoutes;
    const limit = setting === 0 || setting === '0' ? Infinity : Number(setting) === 1 ? 1 : 2;
    const instructions = texte(exercise.content?.instructions);
    const visual = questionImageFields(question, exercise.content);
    const instructionsSousImage = componentKey === 'speaking-recorder' && !!(visual.image_url || visual.image_prompt);

    const completionPct = ((overallProgressCount + 1) / totalQuestionsInSession) * 100;

    return (
        <div className="bg-background text-foreground fixed inset-0 z-[100] flex flex-col">
            <Head title={tr('Examen — {nom}', { nom: exam.name })} />
            {examStarted && (
                <header className="study-bar border-border/70 bg-background shrink-0 border-b pt-[env(safe-area-inset-top)]">
                    <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-2">
                        <div className="min-w-0 flex-1">
                            <p className="text-primary-texte truncate text-xs font-bold">{tr('Mode examen')}</p>
                            <h1 className="truncate text-sm font-bold">{exam.name}</h1>
                        </div>
                        <span className="text-muted-foreground text-sm font-semibold tabular-nums">
                            {overallProgressCount + 1} / {totalQuestionsInSession}
                        </span>
                        <ExamClock totalMinutes={totalExamsTime} elapsed={timeSpent} />
                    </div>
                    <div
                        className="bg-muted h-1"
                        role="progressbar"
                        aria-label={exam.name}
                        aria-valuemin={0}
                        aria-valuemax={totalQuestionsInSession}
                        aria-valuenow={overallProgressCount + 1}
                    >
                        <div
                            className="bg-primary h-full transition-[width] duration-300 motion-reduce:transition-none"
                            style={{ width: `${completionPct}%` }}
                        />
                    </div>
                </header>
            )}

            {/* ── Écran d'accueil plein écran (pas de modale sur fond flouté) : les règles,
                puis le chrono ne démarre qu'au clic sur le bouton collé en bas. ── */}
            {!examStarted && (
                <div className="bg-background text-foreground fixed inset-0 z-[60] flex flex-col">
                    <header className="study-bar border-border/70 shrink-0 border-b pt-[env(safe-area-inset-top)]">
                        <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                            <Link
                                href={submitUrl ? route('devoirs.index') : route('practice.exam', exam.id)}
                                aria-label={t('practice.exam_quit', 'Quitter sans commencer')}
                                className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <X className="size-5" aria-hidden="true" />
                            </Link>
                            <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{exam.name}</p>
                            <span className="size-11 shrink-0" aria-hidden="true" />
                        </div>
                    </header>

                    <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-4">
                        {flashError && (
                            <p
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[15px] font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                            >
                                {flashError}
                            </p>
                        )}
                        <StudyHeading
                            page="practice"
                            title={t('practice.exam_ready_title', 'Prêt à commencer ?')}
                            subtitle={
                                <>
                                    {t('practice.exam_ready_exam', 'Examen')} : {exam.name}
                                </>
                            }
                            guide={<Renard pose="encourage" size={68} decoratif className="mx-0 size-[68px] shrink-0" />}
                        />

                        {/* Les chiffres en une bande */}
                        <div className="border-border divide-border grid grid-cols-2 divide-x rounded-2xl border">
                            <div className="px-2 py-2.5 text-center">
                                <p className="text-xl font-black tabular-nums">{totalExamsTime}</p>
                                <p className="text-muted-foreground text-xs font-semibold">{t('practice.minutes', 'minutes')}</p>
                            </div>
                            <div className="px-2 py-2.5 text-center">
                                <p className="text-xl font-black tabular-nums">{totalQuestionsInSession}</p>
                                <p className="text-muted-foreground text-xs font-semibold">{t('practice.questions', 'questions')}</p>
                            </div>
                        </div>

                        <section aria-labelledby="consignes-examen" className="space-y-2">
                            <h2 id="consignes-examen" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                                {t('practice.exam_rules_title', 'Avant de commencer')}
                            </h2>
                            <ul className="space-y-2.5 px-1 text-[15px] leading-snug">
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                                    <span>{t('practice.exam_rule_timer', 'Le chrono démarre dès que tu cliques sur Commencer.')}</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                                    <span>{t('practice.exam_rule_validate', 'Utilise le bouton Suivant en bas pour valider chaque question.')}</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                                    <span>{t('practice.exam_rule_submit', 'À la dernière question, le bouton devient Soumettre.')}</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                                    <span>{t('practice.exam_rule_noback', 'Tu ne pourras pas revenir en arrière une fois lancé.')}</span>
                                </li>
                            </ul>
                        </section>
                    </main>

                    <nav className="border-border/70 bg-background shrink-0 border-t" aria-label={t('practice.exam_start_cta', "Commencer l'examen")}>
                        <div className="mx-auto max-w-2xl px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                            <button
                                type="button"
                                data-action-principale
                                className="bg-primary text-primary-foreground focus-visible:ring-ring flex h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                                onClick={() => setExamStarted(true)}
                            >
                                {t('practice.exam_start_cta', "Commencer l'examen")}
                            </button>
                        </div>
                    </nav>
                </div>
            )}

            {examExpired && (
                <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-card mx-4 max-w-sm rounded-3xl p-8 text-center shadow-2xl">
                        <PreplaIcon name="clock" size={48} className="mx-auto mb-3" />
                        <h2 className="text-xl font-black">{t('practice.exam_expired_title', 'Temps écoulé !')}</h2>
                        <p className="text-muted-foreground mt-2 text-sm">{t('practice.exam_expired_desc', 'Tu as atteint la limite de temps.')}</p>
                        <button
                            className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-black text-primary-foreground"
                            onClick={() => submitExam()}
                        >
                            {t('practice.exam_expired_cta', 'Soumettre mon examen')}
                        </button>
                    </div>
                </div>
            )}

            {examStarted && (
                <>
                    <div ref={zone} className="mx-auto min-h-0 w-full max-w-2xl flex-1 overflow-y-auto px-4 py-3">
                        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                            <PreplaIcon name="book" size={20} aria-hidden />
                            {exercise.exercise_type?.name}
                        </h2>
                        <div
                            className={`flex flex-col gap-3 transition-opacity duration-200 motion-reduce:transition-none ${visible ? 'opacity-100' : 'opacity-0'}`}
                        >
                            {instructions && !instructionsSousImage && (
                                <p className="text-muted-foreground text-[15px] leading-relaxed whitespace-pre-line">{instructions}</p>
                            )}
                            {listening && !ownsAudio && !examExpired && (url || passage) && (
                                <EcouteExamen
                                    key={`${exercise.id}:${url || passage}`}
                                    url={url}
                                    passage={passage}
                                    limit={limit}
                                    lang={exam.language?.slug ?? 'en'}
                                />
                            )}
                            {!listening && exercise.content?.passage && (
                                <div className="border-border bg-card max-w-none rounded-2xl border p-4 text-base leading-relaxed whitespace-pre-line">
                                    {coerceOption(exercise.content.passage)}
                                </div>
                            )}

                            <div className="bg-card border-border rounded-2xl border p-3 shadow-sm sm:p-6">
                                <QuestionImage componentKey={componentKey} src={visual.image_url} credit={visual.image_credits} />
                                <Component
                                    key={`${exercise.id}-${question.id ?? currentQuestionIndex}`}
                                    question={{ ...exercise.content, ...question, ...visual }}
                                    sceneInstructions={instructionsSousImage ? instructions : undefined}
                                    lang={exam.language?.slug ?? 'en'}
                                    onAnswer={(childId: string, ans: FormDataConvertible) =>
                                        handleAnswer(exercise.id, childId ?? String(currentQuestionIndex), ans)
                                    }
                                    selectedAnswer={answers[`${exercise.id}::${question.id ?? String(currentQuestionIndex)}`]}
                                    disabled={false} // Exams don't lock inputs immediately!
                                />
                            </div>
                        </div>
                    </div>

                    <footer className="border-border/70 bg-background shrink-0 border-t pb-[env(safe-area-inset-bottom)]">
                        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-2">
                            {submitError && (
                                <p role="alert" className="text-destructive text-sm font-medium">
                                    {submitError}
                                </p>
                            )}
                            <button
                                type="button"
                                data-action-principale
                                className="bg-primary text-primary-foreground focus-visible:ring-ring ml-auto flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold focus-visible:ring-2 disabled:opacity-70"
                                disabled={submitting || !visible || examExpired}
                                onClick={nextStep}
                            >
                                {submitting
                                    ? t('exercise.finish', 'Finish')
                                    : isLastQuestion
                                      ? t('common.submit', 'Soumettre')
                                      : t('exercise.next', 'Next')}
                                <PreplaIcon name="chevron-right" size={16} variant="ink" aria-hidden />
                            </button>
                        </div>
                    </footer>
                </>
            )}
        </div>
    );
}
