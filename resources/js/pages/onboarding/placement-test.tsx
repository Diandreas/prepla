import { useTts } from '@/hooks/use-tts';
import OnboardingLayout, { OnboardingCta } from '@/layouts/onboarding-layout';
import type { ExamWithLanguage } from '@/types';
import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

// ─── Types ──────────────────────────────────────────────────────────────────

interface MCQQuestion {
    id: string;
    level: string;
    text: string;
    sentence?: string;
    options: string[];
    correct_answer: string;
    // Comprehension orale : le texte lu a voix haute (jamais affiche)
    audio_text?: string;
    skill?: 'reading' | 'listening';
}

interface SectionBData {
    passage: string;
    questions: MCQQuestion[];
}

interface SectionCData {
    prompt: string;
}

interface Props {
    exam: ExamWithLanguage | null;
    sectionA: MCQQuestion[];
    sectionB: SectionBData;
    sectionC: SectionCData;
}

// ─── Brand colors ────────────────────────────────────────────────────────────
const SKY = '#4A90E2';

// ─── Countdown ring component ────────────────────────────────────────────────

function QuestionTimer({ seconds: total, onExpire, expired }: { seconds: number; onExpire: () => void; expired: boolean }) {
    const [remaining, setRemaining] = useState(total);
    const calledRef = useRef(false);

    useEffect(() => {
        setRemaining(total);
        calledRef.current = false;
    }, [total]);

    useEffect(() => {
        if (expired) return;
        const id = setInterval(() => {
            setRemaining((prev) => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(id);
    }, [expired]);

    useEffect(() => {
        if (remaining <= 0 && !calledRef.current && !expired) {
            calledRef.current = true;
            onExpire();
        }
    }, [remaining, expired, onExpire]);

    const ratio = remaining / total;
    const isCritical = ratio <= 0.2;
    const isWarning = ratio <= 0.45 && !isCritical;
    const color = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : SKY;

    const r = 15;
    const circ = 2 * Math.PI * r;
    const dash = circ * ratio;

    return (
        <div
            className="relative flex items-center justify-center"
            style={{ width: 36, height: 36 }}
            role="timer"
            aria-label={`${remaining} secondes restantes`}
        >
            <svg width="36" height="36" viewBox="0 0 36 36" style={{ transform: 'rotate(-90deg)' }} aria-hidden>
                <circle cx="18" cy="18" r={r} fill="none" className="stroke-muted" strokeWidth="3" />
                <circle
                    cx="18"
                    cy="18"
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth="3"
                    strokeDasharray={`${dash} ${circ}`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray 1s linear, stroke 0.3s' }}
                />
            </svg>
            <span className="absolute text-[12px] font-bold tabular-nums" style={{ color }}>
                {remaining}
            </span>
        </div>
    );
}

// ─── Big essay countdown ──────────────────────────────────────────────────────

function EssayTimer({ totalSeconds, onExpire, onTick }: { totalSeconds: number; onExpire: () => void; onTick: (remaining: number) => void }) {
    const [remaining, setRemaining] = useState(totalSeconds);
    const calledRef = useRef(false);

    useEffect(() => {
        const id = setInterval(() => {
            setRemaining((prev) => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        onTick(remaining);
        if (remaining <= 0 && !calledRef.current) {
            calledRef.current = true;
            onExpire();
        }
    }, [remaining, onTick, onExpire]);

    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const ratio = remaining / totalSeconds;
    const isCritical = ratio <= 0.15;
    const isWarning = ratio <= 0.35 && !isCritical;
    const color = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : SKY;

    return (
        <span className="text-[15px] font-bold tabular-nums" style={{ color }} role="timer" aria-label="Temps restant">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </span>
    );
}

// ─── Section transition flash ─────────────────────────────────────────────────

function SectionTransition({ label, next, onDone }: { label: string; next: string; onDone: () => void }) {
    useEffect(() => {
        const t = setTimeout(onDone, 1400);
        return () => clearTimeout(t);
    }, [onDone]);

    return (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="animate-in zoom-in-50 mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white duration-300">
                <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
            </div>
            <p className="text-foreground text-xl font-bold">{label} : c’est fait</p>
            <p className="text-muted-foreground mt-1.5 text-[15px]">À suivre : {next}</p>
        </div>
    );
}

// ─── MCQ question block ───────────────────────────────────────────────────────

function MCQBlock({
    question,
    selectedAnswer,
    onAnswer,
    disabled,
}: {
    question: MCQQuestion;
    selectedAnswer?: string;
    onAnswer: (qId: string, letter: string) => void;
    disabled: boolean;
}) {
    return (
        <div>
            <p className="text-foreground text-[17px] leading-snug font-semibold">{question.text}</p>
            {question.sentence && (
                <p className="bg-muted text-foreground mt-2 rounded-lg px-3 py-2 text-center text-[15px] italic">{question.sentence}</p>
            )}
            <div className="mt-3 grid gap-2" role="radiogroup">
                {question.options.map((option, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const isSelected = selectedAnswer === letter;
                    return (
                        <button
                            key={i}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            data-option={letter}
                            disabled={disabled}
                            onClick={() => onAnswer(question.id, letter)}
                            className={`flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left text-[15px] transition-colors disabled:opacity-40 ${
                                isSelected ? 'border-primary bg-primary/8' : 'border-border hover:border-primary/40 dark:bg-card bg-white'
                            }`}
                        >
                            <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors ${
                                    isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                                }`}
                            >
                                {letter}
                            </span>
                            <span className="font-medium">{option}</span>
                        </button>
                    );
                })}

                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onAnswer(question.id, 'SKIP')}
                    aria-pressed={selectedAnswer === 'SKIP'}
                    className={`flex min-h-11 items-center justify-center rounded-xl text-[15px] font-semibold transition-colors ${
                        selectedAnswer === 'SKIP'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                            : 'text-muted-foreground hover:bg-muted'
                    }`}
                >
                    Je ne sais pas
                </button>
            </div>
        </div>
    );
}

// Niveau de la question, lisible en clair comme en sombre.
const levelColors: Record<string, string> = {
    A0: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    A1: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    A2: 'border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300',
    B1: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300',
    B2: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300',
    C1: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300',
    C2: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-800 dark:bg-fuchsia-950 dark:text-fuchsia-300',
};

// ─── Main component ───────────────────────────────────────────────────────────

type Section = 'A' | 'transition_B' | 'B' | 'transition_C' | 'C' | 'submitting';

export default function PlacementTest({ exam, sectionA, sectionB, sectionC }: Props) {
    const [section, setSection] = useState<Section>('A');
    const [currentQ, setCurrentQ] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [timerKey, setTimerKey] = useState(0);
    const [qExpired, setQExpired] = useState(false);
    const [essayText, setEssayText] = useState('');
    const [essayRemaining, setEssayRemaining] = useState(300);
    const [visible, setVisible] = useState(true);
    const submittingRef = useRef(false);
    const { speak, stop, isSpeaking } = useTts();

    // Current question depends on section
    const currentQuestions =
        section === 'A' || section === 'transition_B' ? sectionA : section === 'B' || section === 'transition_C' ? sectionB.questions : [];

    const question = currentQuestions[currentQ];
    const isLastQ = currentQ === currentQuestions.length - 1;

    // --- Navigate question ---
    const advanceQuestion = useCallback(
        (forcedAnswer?: string) => {
            const qId = question?.id;
            const ans = forcedAnswer ?? answers[qId ?? ''];
            const newAnswers = qId ? { ...answers, [qId]: ans ?? '' } : answers;
            setAnswers(newAnswers);
            setQExpired(false);

            if (isLastQ) {
                // End of section
                if (section === 'A') {
                    setSection('transition_B');
                } else if (section === 'B') {
                    setSection('transition_C');
                }
            } else {
                setVisible(false);
                setTimeout(() => {
                    setCurrentQ((q) => q + 1);
                    setTimerKey((k) => k + 1);
                    setVisible(true);
                }, 180);
            }
        },
        [question, answers, isLastQ, section],
    );

    const handleQExpire = useCallback(() => {
        setQExpired(true);
        setTimeout(() => advanceQuestion(''), 700);
    }, [advanceQuestion]);

    // --- Essay ---
    const handleEssaySubmit = useCallback(() => {
        if (submittingRef.current) return;
        submittingRef.current = true;
        setSection('submitting');

        const allMcq = [...sectionA, ...sectionB.questions];
        router.post(
            route('onboarding.placement.store'),
            {
                answers,
                questions: JSON.stringify(allMcq),
                essay_text: essayText,
                essay_time_used: 300 - essayRemaining,
            },
            {
                // En cas de refus du serveur, on rend la main au lieu de laisser le chargement tourner.
                onError: () => {
                    submittingRef.current = false;
                    setSection('C');
                },
            },
        );
    }, [answers, essayText, essayRemaining, sectionA, sectionB]);

    const handleEssayExpire = useCallback(() => {
        handleEssaySubmit();
    }, [handleEssaySubmit]);

    const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).length : 0;

    // ─── Render ───────────────────────────────────────────────────────────────

    // Progression sur tout le test : chaque question compte, la redaction aussi.
    const totalItems = sectionA.length + sectionB.questions.length + 1;
    const doneItems =
        section === 'A'
            ? currentQ
            : section === 'transition_B'
              ? sectionA.length
              : section === 'B'
                ? sectionA.length + currentQ
                : section === 'transition_C' || section === 'C'
                  ? sectionA.length + sectionB.questions.length
                  : totalItems;
    const layoutProps = { title: 'Test de niveau', step: 4, progress: doneItems / totalItems };

    if (section === 'submitting') {
        return (
            <OnboardingLayout {...layoutProps} hideBack>
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <span className="border-primary mb-4 h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" aria-hidden />
                    <p className="text-foreground text-xl font-bold">Analyse de ton niveau…</p>
                    <p className="text-muted-foreground mt-1.5 text-[15px]">On corrige tes réponses et ta rédaction.</p>
                </div>
            </OnboardingLayout>
        );
    }

    if (section === 'transition_B') {
        return (
            <OnboardingLayout {...layoutProps} hideBack>
                <SectionTransition
                    label="Grammaire et vocabulaire"
                    next="compréhension"
                    onDone={() => {
                        setSection('B');
                        setCurrentQ(0);
                        setTimerKey((k) => k + 1);
                    }}
                />
            </OnboardingLayout>
        );
    }

    if (section === 'transition_C') {
        return (
            <OnboardingLayout {...layoutProps} hideBack>
                <SectionTransition label="Compréhension" next="expression écrite" onDone={() => setSection('C')} />
            </OnboardingLayout>
        );
    }

    // Section C — Essay
    if (section === 'C') {
        return (
            <OnboardingLayout
                {...layoutProps}
                hideBack
                fill
                headerRight={<EssayTimer totalSeconds={300} onExpire={handleEssayExpire} onTick={setEssayRemaining} />}
                footer={
                    <OnboardingCta onClick={handleEssaySubmit} disabled={submittingRef.current}>
                        Envoyer mon test
                    </OnboardingCta>
                }
            >
                <p className="text-primary text-[13px] font-semibold">Expression écrite · dernière partie</p>
                <p className="text-foreground mt-1 text-[17px] leading-snug font-semibold">{sectionC.prompt}</p>

                <textarea
                    value={essayText}
                    onChange={(e) => setEssayText(e.target.value)}
                    placeholder="Rédige ta réponse ici…"
                    aria-label="Ta réponse"
                    className="border-border focus:border-primary dark:bg-card mt-3 min-h-40 w-full flex-1 resize-none rounded-xl border-2 bg-white p-3.5 text-base leading-relaxed transition-colors outline-none"
                />
                <p className="text-muted-foreground mt-2 text-[13px]">
                    <span
                        className="font-bold tabular-nums"
                        style={wordCount >= 100 ? { color: '#16a34a' } : wordCount >= 50 ? { color: '#d97706' } : undefined}
                    >
                        {wordCount}
                    </span>{' '}
                    mot{wordCount !== 1 ? 's' : ''} · vise 150 mots ou plus
                </p>
            </OnboardingLayout>
        );
    }

    // Sections A & B — MCQ
    const isSectionA = section === 'A';
    const ecoute = section === 'B' && !!question?.audio_text;
    // L'ecoute laisse le temps d'entendre le message deux fois
    const qTimer = isSectionA ? 20 : ecoute ? 75 : 45;
    const sectionLabel = isSectionA ? 'Grammaire et vocabulaire' : ecoute ? 'Compréhension orale' : 'Compréhension écrite';
    const totalInSection = currentQuestions.length;

    const goPrevious =
        currentQ > 0
            ? () => {
                  setVisible(false);
                  setTimeout(() => {
                      setCurrentQ((q) => q - 1);
                      setTimerKey((k) => k + 1);
                      setVisible(true);
                  }, 150);
              }
            : undefined;

    return (
        <OnboardingLayout
            {...layoutProps}
            onBack={goPrevious}
            backHref={!goPrevious && isSectionA ? route('onboarding.goal') : undefined}
            hideBack={!goPrevious && !isSectionA}
            headerRight={<QuestionTimer key={timerKey} seconds={qTimer} onExpire={handleQExpire} expired={qExpired} />}
            footer={
                <OnboardingCta disabled={!answers[question?.id] && !qExpired} onClick={() => advanceQuestion()}>
                    {isLastQ ? 'Terminer cette partie' : 'Suivant'}
                </OnboardingCta>
            }
        >
            <div className="mb-3 flex items-center justify-between gap-2 text-[13px]">
                <span className="text-primary font-semibold">
                    {sectionLabel} · {currentQ + 1}/{totalInSection}
                </span>
                {question?.level && (
                    <span className={`rounded-full border px-2 py-0.5 text-[12px] font-bold ${levelColors[question.level] ?? ''}`}>
                        {question.level}
                    </span>
                )}
            </div>

            {ecoute && question?.audio_text && (
                <div className="bg-muted mb-4 flex items-center gap-3 rounded-xl px-3.5 py-3">
                    <p className="text-muted-foreground min-w-0 flex-1 text-[14px] leading-snug">
                        Écoute le message, puis réponds. Tu peux le réécouter.
                    </p>
                    <button
                        type="button"
                        onClick={() => (isSpeaking ? stop() : speak(question.audio_text ?? '', exam?.language?.slug ?? 'en'))}
                        className="bg-primary text-primary-foreground h-11 shrink-0 rounded-xl px-4 text-[15px] font-semibold"
                    >
                        {isSpeaking ? 'Arrêter' : 'Écouter'}
                    </button>
                </div>
            )}

            {section === 'B' && !ecoute && (
                /* Le texte defile dans son propre cadre : la question, les choix et le bouton restent visibles. */
                <div
                    className="bg-muted text-foreground mb-4 max-h-[24svh] overflow-y-auto overscroll-contain rounded-xl px-3.5 py-3 text-[15px] leading-relaxed"
                    tabIndex={0}
                    aria-label="Texte à lire"
                >
                    {sectionB.passage}
                </div>
            )}

            {question && (
                <div
                    style={{
                        opacity: visible ? 1 : 0,
                        transform: visible ? 'translateY(0)' : 'translateY(6px)',
                        transition: 'opacity 0.15s ease, transform 0.15s ease',
                    }}
                >
                    <MCQBlock
                        question={question}
                        selectedAnswer={answers[question.id]}
                        onAnswer={(qId, letter) => setAnswers((prev) => ({ ...prev, [qId]: letter }))}
                        disabled={qExpired}
                    />
                </div>
            )}
        </OnboardingLayout>
    );
}
