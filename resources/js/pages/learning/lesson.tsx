import { ConfettiBurst } from '@/components/confetti-burst';
import { BuildASentence } from '@/components/exercises/build-a-sentence';
import { QuestionImage } from '@/components/exercises/exercise-image';
import { coerceOption, collection } from '@/components/exercises/normalize-options';
import { useAttenteLeconSuivante } from '@/components/generation-en-cours';
import { LessonScenes, scenesFor } from '@/components/lesson-scenes';
import { LessonWords, type LessonWord } from '@/components/lesson-words';
import { Renard } from '@/components/renard';
import { Button } from '@/components/ui/button';
import { playSound } from '@/hooks/use-sound';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import { ArrowLeft, ArrowRight, RotateCw, X } from '@/components/prepla-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useT } from '@/lib/i18n/traduire';

interface QuizQuestion {
    question: string;
    image_url?: string | null;
    image_credits?: unknown;
    options?: string[];
    type?: 'mcq' | 'recall' | 'sentence-order';
    words?: string[];
    correct_answer: string;
    explanation?: string;
}

interface CommonMistake {
    mistake: string;
    correction: string;
    tip: string;
}

interface LessonData {
    id: number;
    title: string;
    concept: string | null;
    theory_markdown: string;
    key_takeaways: string[];
    common_mistakes: CommonMistake[];
    comprehension_quiz: QuizQuestion[];
    status: string;
    quiz_needs_repair?: boolean;
    generated_at: string;
    based_on_errors: unknown[];
    node_id?: number | null;
    skeleton_objective_index?: number | null;
}

interface QuizResultItem {
    correct: boolean;
    question: string;
    user_answer: string;
    correct_answer: string;
    explanation?: string | null;
}

interface QuizResults {
    passed: boolean;
    accuracy: number;
    message: string;
    outcome?: string;
    results?: QuizResultItem[];
}

interface SkeletonInfo {
    current_objective: { title: string; concept: string } | null;
    current_index: number;
    total_objectives: number;
    consecutive_failures: number;
}

interface Props {
    lessonWords?: LessonWord[];
    lesson: LessonData;
    skeleton: SkeletonInfo | null;
}

const OXFORD = 'var(--foreground)';
const GOLD = '#F5A623';

type Phase = 'lesson' | 'quiz' | 'results';

// Render light inline markdown (**bold**, *italic*, `code`) to HTML. Used for the
// key-takeaways / common-mistakes blocks, which are plain strings from the AI and
// would otherwise show raw ** asterisks.
function inlineMd(text: string): string {
    return (text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code class="bg-muted px-1 rounded text-[0.9em]">$1</code>');
}

// Split markdown into paginated sections by H2 (or H1) boundary
function splitIntoSections(md: string): { title: string | null; content: string }[] {
    if (!md) return [];
    const normalized = md.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
    const lines = normalized.split('\n');
    const sections: { title: string | null; content: string }[] = [];
    let current: { title: string | null; lines: string[] } = { title: null, lines: [] };

    lines.forEach((line) => {
        const trimmed = line.trim();
        // Treat '---' as a section break too (Mistral often emits these between H2s)
        if (trimmed === '---' || trimmed === '***') {
            // Skip the divider but keep the current section open
            return;
        }
        const h2Match = trimmed.match(/^##\s+(.+)/);
        const h1Match = trimmed.match(/^#\s+(.+)/);
        if (h2Match || h1Match) {
            if (current.lines.length > 0 || current.title) {
                sections.push({ title: current.title, content: current.lines.join('\n').trim() });
            }
            current = { title: (h2Match || h1Match)![1].trim(), lines: [] };
        } else {
            current.lines.push(line);
        }
    });

    if (current.lines.length > 0 || current.title) {
        sections.push({ title: current.title, content: current.lines.join('\n').trim() });
    }

    // If no H1/H2 found, treat the whole thing as a single section
    if (sections.length === 0) {
        return [{ title: null, content: normalized.trim() }];
    }

    // Drop empty leading section (content before first heading) if it's pure whitespace
    if (sections[0].title === null && !sections[0].content) {
        sections.shift();
    }

    return sections;
}

export default function LessonPage({ lesson, skeleton, lessonWords = [] }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    const [mounted, setMounted] = useState(false);
    // Seuil de Doherty : squelette et etapes pendant que la lecon suivante se genere.
    const { demarrer: attendreLecon, attente: attenteLecon } = useAttenteLeconSuivante();
    const [phase, setPhase] = useState<Phase>('lesson');
    const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
    const [quizResults, setQuizResults] = useState<QuizResults | null>(null);
    const [submittingQuiz, setSubmittingQuiz] = useState(false);
    const [quizError, setQuizError] = useState<string | null>(null);
    const [sectionIndex, setSectionIndex] = useState(0);

    const sections = useMemo(() => splitIntoSections(lesson.theory_markdown), [lesson.theory_markdown]);
    // Key takeaways and common mistakes become their own paginated sections at the
    // end (instead of being stacked at the bottom of the last theory section, which
    // forced a long scroll).
    const hasTakeaways = !!(lesson.key_takeaways && lesson.key_takeaways.length);
    const hasMistakes = !!(lesson.common_mistakes && lesson.common_mistakes.length);
    const extras: ('takeaways' | 'mistakes')[] = [...(hasTakeaways ? ['takeaways' as const] : []), ...(hasMistakes ? ['mistakes' as const] : [])];
    const totalSections = sections.length + extras.length;
    const inExtras = sectionIndex >= sections.length;
    const currentExtra = inExtras ? extras[sectionIndex - sections.length] : null;
    const currentSection = sections[sectionIndex] ?? sections[0];
    const isLastSection = sectionIndex >= totalSections - 1;
    const isFirstSection = sectionIndex === 0;

    useEffect(() => setMounted(true), []);
    // Reset to first section when lesson changes
    useEffect(() => {
        setSectionIndex(0);
        setPhase('lesson');
        setQuizAnswers({});
        setQuizResults(null);
        setQuizError(null);
    }, [lesson.id]);

    // Scroll to top when changing section
    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }
    }, [sectionIndex, phase]);

    const stagger = (i: number) => ({
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(16px)',
        transition: `all 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${i * 100}ms`,
    });

    const quiz = lesson.quiz_needs_repair ? [] : lesson.comprehension_quiz || [];
    const hasQuiz = quiz.length > 0;
    // Brouillon = contenu de secours ecrit pendant une panne du service de generation.
    // On le dit franchement au lieu de laisser croire que la lecon est vide.
    const isDraft = lesson.status === 'draft' || lesson.quiz_needs_repair;

    const handleQuizAnswer = useCallback((qIndex: number, answer: string) => {
        setQuizAnswers((prev) => ({ ...prev, [qIndex]: answer }));
    }, []);

    const allQuizAnswered = quiz.length > 0 && quiz.every((_, index) => Boolean(quizAnswers[index]?.trim()));

    const submitQuiz = async () => {
        if (!allQuizAnswered || submittingQuiz) return;
        setSubmittingQuiz(true);
        setQuizError(null);
        try {
            const res = await axios.post(`/lessons/${lesson.id}/quiz`, {
                answers: quiz.map((_, index) => quizAnswers[index]),
            });
            setQuizResults(res.data);
            setPhase('results');
            playSound(res.data?.passed ? 'complete' : 'incorrect');
        } catch (e) {
            console.error('Quiz submission failed', axios.isAxiosError(e) ? e.response?.data || e.message : e instanceof Error ? e.message : e);
            setQuizError(tr('Le quiz n’a pas pu être envoyé. Tes réponses sont conservées : vérifie ta connexion, puis réessaie.'));
        } finally {
            setSubmittingQuiz(false);
        }
    };

    // Render markdown-like content (simplified)
    const renderMarkdown = (md: string) => {
        if (!md) return null;

        // 1. Pre-process lines into semantic blocks
        // Normalize line endings and handle invisible BOM
        const lines = md
            .replace(/\r\n/g, '\n')
            .replace(/^\uFEFF/, '')
            .split('\n');
        const blocks: { type: string; lines: string[] }[] = [];

        lines.forEach((line) => {
            const raw = line;
            const trimmed = line.trim();
            const lastBlock = blocks[blocks.length - 1];

            if (!trimmed) {
                if (lastBlock?.type !== 'empty') {
                    blocks.push({ type: 'empty', lines: [''] });
                }
                return;
            }

            // Detect type
            if (trimmed.startsWith('#')) {
                const level = (trimmed.match(/^#+/) || ['#'])[0].length;
                blocks.push({ type: `h${Math.min(level, 3)}`, lines: [trimmed.replace(/^#+\s*/, '')] });
            }
            // Numbered list item ("1. ...", "2. ...") \u2192 ordered list, NOT a heading.
            // (A short numbered line that reads like a title and has no sentence
            // punctuation is treated as a heading instead.)
            else if (/^\d+\.\s+/.test(trimmed)) {
                const content = trimmed.replace(/^\d+\.\s+/, '');
                const looksLikeTitle = trimmed.length < 60 && !/[.?!:,]/.test(content) && /^[A-Z\u00C0-\u017F]/.test(content);
                if (looksLikeTitle) {
                    blocks.push({ type: 'h2', lines: [trimmed] });
                } else if (lastBlock?.type === 'olist') {
                    lastBlock.lines.push(content);
                } else {
                    blocks.push({ type: 'olist', lines: [content] });
                }
            } else if (trimmed.startsWith('|')) {
                if (lastBlock?.type === 'table') {
                    lastBlock.lines.push(trimmed);
                } else {
                    blocks.push({ type: 'table', lines: [trimmed] });
                }
            }
            // Tab-separated (or 2+ spaces) row → treat as a table too. AI sometimes
            // emits tables with tabs instead of pipes; normalize them to pipe rows.
            else if ((raw.includes('\t') || /\S {2,}\S/.test(raw)) && !/^[-*>#]/.test(trimmed)) {
                const cells = raw
                    .split(/\t+| {2,}/)
                    .map((c) => c.trim())
                    .filter((c, idx, arr) => !(c === '' && (idx === 0 || idx === arr.length - 1)));
                if (cells.length >= 2) {
                    const pipeLine = '| ' + cells.join(' | ') + ' |';
                    if (lastBlock?.type === 'table') {
                        lastBlock.lines.push(pipeLine);
                    } else {
                        blocks.push({ type: 'table', lines: [pipeLine] });
                    }
                } else {
                    blocks.push({ type: 'text', lines: [trimmed] });
                }
            } else if (/^[-*]\s+/.test(trimmed)) {
                const content = trimmed.replace(/^[-*]\s+/, '');
                if (lastBlock?.type === 'list') {
                    lastBlock.lines.push(content);
                } else {
                    blocks.push({ type: 'list', lines: [content] });
                }
            } else if (trimmed.startsWith('>')) {
                const content = trimmed.replace(/^>\s*/, '');
                if (lastBlock?.type === 'quote') {
                    lastBlock.lines.push(content);
                } else {
                    blocks.push({ type: 'quote', lines: [content] });
                }
            } else {
                blocks.push({ type: 'text', lines: [trimmed] });
            }
        });

        const parseInline = (text: string) => {
            return (
                inlineMd(text)
                    // Strip any leftover unmatched markdown asterisks (AI sometimes opens
                    // emphasis it never closes, e.g. *"I'm not so sure...).
                    .replace(/\*/g, '')
            );
        };

        const rendered = blocks.map((block, bi) => {
            switch (block.type) {
                case 'h1':
                    return (
                        <h2 key={bi} className="text-foreground mt-5 mb-2 text-[20px] leading-snug font-bold">
                            {block.lines[0]}
                        </h2>
                    );
                case 'h2':
                    return (
                        <h2 key={bi} className="text-primary-texte mt-5 mb-2 text-[18px] leading-snug font-bold">
                            {block.lines[0]}
                        </h2>
                    );
                case 'h3':
                    return (
                        <h3 key={bi} className="mt-4 mb-1.5 text-[17px] leading-snug font-bold" style={{ color: OXFORD }}>
                            {block.lines[0]}
                        </h3>
                    );
                case 'empty':
                    return <div key={bi} className="h-1.5 sm:h-3" />;
                case 'text':
                    return (
                        <p
                            key={bi}
                            className="mb-2 text-[16px] leading-relaxed"
                            style={{ color: OXFORD }}
                            dangerouslySetInnerHTML={{ __html: parseInline(block.lines[0]) }}
                        />
                    );
                case 'quote':
                    return (
                        <div
                            key={bi}
                            className="my-3 rounded-r-xl border-l-4 py-2 pr-3 pl-4"
                            style={{ borderColor: GOLD, background: 'rgba(245,166,35,0.06)' }}
                        >
                            {block.lines.map((l, li) => (
                                <p
                                    key={li}
                                    className="mb-1 text-[15px] leading-relaxed italic"
                                    style={{ color: OXFORD }}
                                    dangerouslySetInnerHTML={{ __html: parseInline(l) }}
                                />
                            ))}
                        </div>
                    );
                case 'list':
                    return (
                        <ul key={bi} className="my-3 ml-1 space-y-2">
                            {block.lines.map((l, li) => (
                                <li key={li} className="flex gap-3">
                                    <span className="bg-primary mt-2.5 size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                                    <p
                                        className="text-[16px] leading-relaxed"
                                        style={{ color: OXFORD }}
                                        dangerouslySetInnerHTML={{ __html: parseInline(l) }}
                                    />
                                </li>
                            ))}
                        </ul>
                    );
                case 'olist':
                    return (
                        <ol key={bi} className="my-3 ml-1 space-y-2">
                            {block.lines.map((l, li) => (
                                <li key={li} className="flex gap-3">
                                    <span
                                        className="bg-primary text-primary-foreground mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                                        aria-hidden="true"
                                    >
                                        {li + 1}
                                    </span>
                                    <p
                                        className="pt-px text-[16px] leading-relaxed"
                                        style={{ color: OXFORD }}
                                        dangerouslySetInnerHTML={{ __html: parseInline(l) }}
                                    />
                                </li>
                            ))}
                        </ol>
                    );
                case 'table': {
                    const headerRows = block.lines.filter((l) => !l.includes('---'));
                    if (headerRows.length === 0) return null;

                    const tableData = headerRows.map((l) => {
                        const parts = l.split('|');
                        // Remove empty parts at start/end
                        if (parts[0].trim() === '') parts.shift();
                        if (parts[parts.length - 1]?.trim() === '') parts.pop();
                        return parts.map((c) => c.trim());
                    });

                    return (
                        <div key={bi} className="border-border bg-card my-4 overflow-x-auto rounded-xl border">
                            <table className="w-full border-collapse text-left text-[14px]">
                                <thead className="bg-muted/50">
                                    <tr>
                                        {tableData[0].map((h, hi) => (
                                            <th
                                                key={hi}
                                                className="border-border text-primary-texte border-b px-3 py-2 font-bold"
                                                dangerouslySetInnerHTML={{ __html: parseInline(h) }}
                                            />
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {tableData.slice(1).map((row, ri) => (
                                        <tr key={ri} className="hover:bg-muted/30 transition-colors">
                                            {row.map((cell, ci) => (
                                                <td
                                                    key={ci}
                                                    className="text-foreground px-3 py-2"
                                                    dangerouslySetInnerHTML={{ __html: parseInline(cell || '') }}
                                                />
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                }
                default:
                    return null;
            }
        });
        if (sectionIndex === 0 && !isDraft) {
            const scenes = scenesFor(lesson.concept, lesson.theory_markdown);
            if (scenes) {
                const table = blocks.findIndex(b => b.type === 'table');
                const first = blocks.findIndex(b => b.type === 'text' || b.type === 'list');
                const after = table >= 0 ? table : first;
                rendered.splice(after < 0 ? rendered.length : after + 1, 0, <LessonScenes key={lesson.id + '-scenes'} scenes={scenes} />);
            }
        }
        return rendered;
    };

    // La barre du haut, sur le modele de la seance : une etape par section, puis le quiz.
    const etapes = totalSections + (hasQuiz ? 1 : 0);
    const etapeCourante = phase === 'lesson' ? sectionIndex : totalSections;
    const libelleEtape = phase === 'lesson' ? `${sectionIndex + 1}/${totalSections}` : phase === 'quiz' ? tr('Quiz') : tr('Résultat');
    const reponsesDonnees = quiz.filter((_, index) => quizAnswers[index]?.trim()).length;
    const principal = 'h-12 min-w-0 flex-1 rounded-xl text-base font-semibold [&_svg]:size-5';
    const objectif = skeleton
        ? t('lesson.objective_progress', 'Objectif {{current}} / {{total}}', {
              current: (lesson.skeleton_objective_index ?? skeleton.current_index) + 1,
              total: skeleton.total_objectives,
          })
        : null;
    const concept = lesson.concept && !/^[a-z_]+(?:\.[a-z_]+)+$/.test(lesson.concept)
        ? lesson.concept
              .split('.')
              .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).replace(/_/g, ' '))
              .join(' › ')
        : null;

    return (
        <AppLayout focusMode>
            <Head title={lesson.title} />
            {attenteLecon}

            {/* ── Barre de lecon : fermer, titre, « 2/4 », progression segmentee ── */}
            <header className="study-bar border-border/70 bg-background/95 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-11 max-w-2xl items-center gap-1 px-1 sm:px-2">
                    <Link
                        href="/dashboard"
                        aria-label={tr('Retour au parcours')}
                        title={tr('Retour au parcours')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring relative z-10 grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </Link>
                    <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{lesson.title}</h1>
                    <span className="text-muted-foreground shrink-0 px-2 text-[13px] font-medium tabular-nums">{libelleEtape}</span>
                </div>
                {etapes > 1 && (
                    <ol className="mx-auto -mt-1 flex max-w-2xl gap-1 px-3 pb-1 sm:px-4" aria-label={tr('Étapes de la leçon')}>
                        {Array.from({ length: etapes }, (_, i) => {
                            const estQuiz = hasQuiz && i === totalSections;
                            const ouvert = phase === 'lesson' ? i < totalSections : phase === 'quiz' ? true : false;
                            const nom = estQuiz ? tr('Quiz') : tr('Section {n}', { n: i + 1 });
                            return (
                                <li key={i} className="flex-1">
                                    <button
                                        type="button"
                                        disabled={!ouvert || (estQuiz && !allQuizAnswered && phase !== 'quiz')}
                                        onClick={() => {
                                            if (estQuiz) return setPhase('quiz');
                                            setPhase('lesson');
                                            setSectionIndex(i);
                                        }}
                                        aria-current={i === etapeCourante ? 'step' : undefined}
                                        aria-label={nom}
                                        title={nom}
                                        className="relative flex h-6 w-full items-center after:absolute after:inset-x-0 after:-top-3.5 after:-bottom-1.5 after:content-[''] disabled:cursor-default"
                                    >
                                        <span
                                            className={`block h-1 w-full rounded-full transition-colors ${i === etapeCourante && phase !== 'results' ? 'bg-primary' : i < etapeCourante || phase === 'results' ? 'bg-emerald-500' : 'bg-muted-foreground/20'}`}
                                        />
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </header>

            <main className="mx-auto w-full max-w-2xl px-4 pt-[calc(4.75rem+env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pt-20">
                {lesson.status === 'consolidation' && phase === 'lesson' && sectionIndex === 0 && (
                    <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[14px] text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-100">
                        <strong>{tr('Leçon de consolidation.')}</strong> {tr('Ce concept est repris autrement pour t’aider à mieux le comprendre.')}
                    </p>
                )}

                {/* ─── PHASE: LESSON ─── */}
                {phase === 'lesson' && (
                    <div style={stagger(0)}>
                        {sectionIndex === 0 && (objectif || concept) && (
                            <p className="text-muted-foreground mb-2 text-[13px] font-medium">{[objectif, concept].filter(Boolean).join(' · ')}</p>
                        )}

                        {isDraft && (
                            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
                                <p className="text-[15px] font-bold text-amber-900 dark:text-amber-100">
                                    {lesson.quiz_needs_repair ? tr('Quiz en attente de correction') : tr('Leçon pas encore rédigée')}
                                </p>
                                <p className="mt-1 text-[14px] text-amber-950/80 dark:text-amber-100/80">
                                    {lesson.quiz_needs_repair
                                        ? tr('Ce quiz contient une incohérence et ne sera pas noté. Relance la génération depuis ton parcours ; tes progrès restent conservés.')
                                        : tr('Le service qui écrit les cours est momentanément indisponible. Relance la génération ci-dessous.')}
                                </p>
                            </div>
                        )}

                        {sectionIndex === 0 && <LessonWords words={lessonWords} />}

                        {/* La section courante (theorie, points cles ou pieges). Pas de carte
                            sur telephone : le texte est sur le fond, comme un article. */}
                        {currentExtra === 'takeaways' ? (
                            <section
                                className="animate-in fade-in slide-in-from-right-2 sm:bg-card duration-300 motion-reduce:animate-none sm:rounded-2xl sm:border sm:p-6"
                                key={sectionIndex}
                            >
                                <h2 className="text-foreground mb-3 text-[20px] font-bold">{t('lesson.key_takeaways', 'Points clés à retenir')}</h2>
                                <ul className="space-y-3">
                                    {collection<unknown>(lesson.key_takeaways).map((brut, i: number) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <span className="bg-primary mt-2 size-2 shrink-0 rounded-full" aria-hidden="true" />
                                            <p
                                                className="text-foreground text-[16px] leading-relaxed font-medium"
                                                dangerouslySetInnerHTML={{ __html: inlineMd(coerceOption(brut)) }}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : currentExtra === 'mistakes' ? (
                            <section
                                className="animate-in fade-in slide-in-from-right-2 sm:bg-card duration-300 motion-reduce:animate-none sm:rounded-2xl sm:border sm:p-6"
                                key={sectionIndex}
                            >
                                <h2 className="text-foreground mb-3 text-[20px] font-bold">{t('lesson.common_mistakes', 'Pièges typiques')}</h2>
                                <ul className="divide-border divide-y">
                                    {(lesson.common_mistakes || []).map((m: CommonMistake, i: number) => (
                                        <li key={i} className="py-3 first:pt-0">
                                            <p className="text-[15px] font-semibold text-rose-800 dark:text-rose-300">
                                                <span className="font-normal">{tr('À éviter : ')}</span>
                                                <span dangerouslySetInnerHTML={{ __html: inlineMd(m.mistake) }} />
                                            </p>
                                            <p className="mt-1 text-[15px] font-semibold text-emerald-800 dark:text-emerald-300">
                                                <span className="font-normal">{tr('Correct : ')}</span>
                                                <span dangerouslySetInnerHTML={{ __html: inlineMd(m.correction) }} />
                                            </p>
                                            {m.tip && (
                                                <p className="text-muted-foreground mt-1.5 text-[14px] leading-relaxed">
                                                    <span className="font-semibold">{tr('Astuce : ')}</span>
                                                    <span dangerouslySetInnerHTML={{ __html: inlineMd(m.tip) }} />
                                                </p>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : (
                            <section className="sm:bg-card sm:rounded-2xl sm:border sm:p-6" key={sectionIndex}>
                                {currentSection?.title && (
                                    <h2 className="text-primary-texte mb-3 text-[20px] leading-snug font-bold">{currentSection.title}</h2>
                                )}
                                <div className="lesson-content animate-in fade-in slide-in-from-right-2 duration-300 motion-reduce:animate-none">
                                    {renderMarkdown(currentSection?.content || '')}
                                </div>
                            </section>
                        )}
                    </div>
                )}

                {/* ─── PHASE: QUIZ ─── */}
                {phase === 'quiz' && (
                    <div style={stagger(0)}>
                        <h2 className="text-foreground text-[20px] font-bold">{tr('Quiz de compréhension')}</h2>
                        <p className="text-muted-foreground mt-1 text-[15px]">
                            {quiz.length === 1
                                ? tr('Une question pour vérifier ce que tu as retenu.')
                                : tr('{n} questions pour utiliser ce que tu as appris.', { n: quiz.length })}
                        </p>

                        <ol className="divide-border mt-3 divide-y">
                            {quiz.map((q: QuizQuestion, qIndex: number) => (
                                <li key={qIndex} className="py-4">
                                    <p className="text-foreground mb-3 flex gap-2 text-[16px] leading-snug font-semibold">
                                        <span
                                            className="bg-primary text-primary-foreground mt-px inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                                            aria-hidden="true"
                                        >
                                            {qIndex + 1}
                                        </span>
                                        <span dangerouslySetInnerHTML={{ __html: inlineMd(q.question) }} />
                                    </p>
                                    <QuestionImage src={q.image_url} credit={q.image_credits} />
                                    <div className="space-y-2">
                                        {q.type === 'sentence-order' && (
                                            <BuildASentence
                                                question={{ id: String(qIndex), words: q.words }}
                                                selectedAnswer={quizAnswers[qIndex]}
                                                disabled={submittingQuiz}
                                                onAnswer={(_, answer) => handleQuizAnswer(qIndex, answer)}
                                            />
                                        )}
                                        {q.type !== 'sentence-order' && (q.options ?? []).length === 0 && (
                                            <input
                                                aria-label={tr('Réponse à la question {n}', { n: qIndex + 1 })}
                                                autoComplete="off"
                                                spellCheck={false}
                                                disabled={submittingQuiz}
                                                value={quizAnswers[qIndex] ?? ''}
                                                onChange={(event) => handleQuizAnswer(qIndex, event.target.value)}
                                                placeholder={tr('Écris ta réponse…')}
                                                className="border-border bg-background h-12 w-full rounded-xl border px-4 text-base"
                                            />
                                        )}
                                        {(q.options ?? []).map((opt: string, oIndex: number) => {
                                            const selected = quizAnswers[qIndex] === opt;
                                            return (
                                                <button
                                                    key={oIndex}
                                                    type="button"
                                                    onClick={() => handleQuizAnswer(qIndex, opt)}
                                                    aria-pressed={selected}
                                                    disabled={submittingQuiz}
                                                    className={`duo-press focus-visible:ring-ring flex min-h-12 w-full items-center gap-3 rounded-xl border-[1.5px] px-3 py-2.5 text-left text-[15px] font-medium focus-visible:ring-2 focus-visible:outline-none ${selected ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card text-foreground hover:bg-muted'}`}
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground'}`}
                                                    >
                                                        {selected ? '✓' : String.fromCharCode(65 + oIndex)}
                                                    </span>
                                                    <span dangerouslySetInnerHTML={{ __html: inlineMd(opt.replace(/^[A-Z][).]\s*/, '')) }} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                )}

                {/* ─── PHASE: RESULTS ─── */}
                {phase === 'results' && quizResults && (
                    <div style={stagger(0)}>
                        {quizResults.passed && <ConfettiBurst />}
                        {/* Le renard reagit au resultat : fete si reussi, encourage sinon. */}
                        <div className={`flex items-center gap-4 ${quizResults.passed ? 'answer-pop' : 'answer-shake'}`}>
                            <Renard pose={quizResults.passed ? 'lecon-finie' : 'encourage'} size={88} className="mx-0 shrink-0" />
                            <div className="min-w-0">
                                <p
                                    className={`text-xs font-bold tracking-wide uppercase ${quizResults.passed ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}
                                >
                                    {quizResults.passed ? tr('Réussi') : tr('À retravailler')}
                                </p>
                                <p className="text-foreground text-[32px] leading-tight font-black tabular-nums">{quizResults.accuracy}%</p>
                                <p className="text-muted-foreground text-[15px]">{tr(quizResults.message)}</p>
                            </div>
                        </div>

                        {/* Le detail des questions, en lignes denses */}
                        <ul className="divide-border border-border mt-4 divide-y border-y">
                            {quizResults.results?.map((r, i) => (
                                <li key={i} className="py-3">
                                    <div className="flex items-start gap-2">
                                        <span
                                            className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${r.correct ? 'bg-emerald-600' : 'bg-red-700'}`}
                                            aria-hidden="true"
                                        >
                                            {r.correct ? '✓' : '✕'}
                                        </span>
                                        <p className="text-foreground text-[15px] font-semibold">
                                            <span className="sr-only">{r.correct ? tr('Juste : ') : tr('Faux : ')}</span>
                                            <span dangerouslySetInnerHTML={{ __html: inlineMd(r.question) }} />
                                        </p>
                                    </div>
                                    {!r.correct && (
                                        <div className="text-muted-foreground mt-1 ml-7 space-y-0.5 text-[14px]">
                                            <p>
                                                {tr('Ta réponse :')}{' '}
                                                <span
                                                    className="font-semibold text-rose-700 dark:text-rose-300"
                                                    dangerouslySetInnerHTML={{ __html: inlineMd(r.user_answer) }}
                                                />
                                            </p>
                                            <p>
                                                {tr('Bonne réponse :')}{' '}
                                                <span
                                                    className="font-semibold text-emerald-700 dark:text-emerald-300"
                                                    dangerouslySetInnerHTML={{ __html: inlineMd(r.correct_answer) }}
                                                />
                                            </p>
                                            {r.explanation && <p className="mt-1" dangerouslySetInnerHTML={{ __html: inlineMd(r.explanation) }} />}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </main>

            {/* ── Barre d'action, collee en bas, hors des blocs animes (un parent
                transforme deviendrait le repere du position:fixed). ── */}
            <nav
                className="border-border/70 bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
                aria-label={tr('Navigation de la leçon')}
            >
                {phase === 'quiz' && quizError && (
                    <p role="alert" className="text-destructive mx-auto max-w-2xl px-4 pt-2 text-[14px]">
                        {quizError}
                    </p>
                )}
                <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    {phase === 'lesson' && (
                        <>
                            <Button
                                variant="outline"
                                size="icon"
                                className="size-12 shrink-0 rounded-xl [&_svg]:size-5"
                                disabled={isFirstSection}
                                onClick={() => setSectionIndex(Math.max(0, sectionIndex - 1))}
                                aria-label={tr('Précédent')}
                                title={tr('Précédent')}
                            >
                                <ArrowLeft aria-hidden="true" />
                            </Button>
                            {!isLastSection ? (
                                <Button className={principal} onClick={() => setSectionIndex(Math.min(totalSections - 1, sectionIndex + 1))}>
                                    {tr('Suivant')} <ArrowRight aria-hidden="true" />
                                </Button>
                            ) : hasQuiz ? (
                                <Button className={principal} onClick={() => setPhase('quiz')}>
                                    <span className="truncate">{tr('J’ai compris, passer au quiz')}</span> <ArrowRight aria-hidden="true" />
                                </Button>
                            ) : (
                                <Button asChild className={principal}>
                                    <Link href="/lessons/next" onClick={attendreLecon}>
                                        <span className="truncate">{isDraft ? tr('Réessayer la génération') : tr('Prochaine leçon')}</span>{' '}
                                        <ArrowRight aria-hidden="true" />
                                    </Link>
                                </Button>
                            )}
                        </>
                    )}
                    {phase === 'quiz' && (
                        <>
                            <Button
                                variant="outline"
                                size="icon"
                                className="size-12 shrink-0 rounded-xl [&_svg]:size-5"
                                onClick={() => setPhase('lesson')}
                                aria-label={tr('Relire la leçon')}
                                title={tr('Relire la leçon')}
                            >
                                <ArrowLeft aria-hidden="true" />
                            </Button>
                            <Button className={principal} disabled={!allQuizAnswered || submittingQuiz} onClick={submitQuiz}>
                                <span className="truncate">{submittingQuiz ? tr('Envoi…') : tr('Valider le quiz')}</span>
                                {!submittingQuiz && (
                                    <span className="text-[14px] font-medium tabular-nums opacity-80" aria-live="polite">
                                        {reponsesDonnees}/{quiz.length}
                                    </span>
                                )}
                            </Button>
                        </>
                    )}
                    {phase === 'results' &&
                        quizResults &&
                        (quizResults.passed ? (
                            <Button asChild className={principal}>
                                <Link href="/dashboard">
                                    {tr('Revenir au parcours')} <ArrowRight aria-hidden="true" />
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <Button asChild variant="outline" size="icon" className="size-12 shrink-0 rounded-xl [&_svg]:size-5">
                                    <Link href="/dashboard" aria-label={tr('Revenir au parcours')} title={tr('Revenir au parcours')}>
                                        <X aria-hidden="true" />
                                    </Link>
                                </Button>
                                <Button asChild className={principal}>
                                    <Link href="/lessons/next" onClick={attendreLecon}>
                                        <RotateCw aria-hidden="true" />
                                        <span className="truncate">
                                            {quizResults.outcome === 'consolidation' ? tr('Essayer une autre leçon') : tr('Réessayer la leçon')}
                                        </span>
                                    </Link>
                                </Button>
                            </>
                        ))}
                </div>
            </nav>
        </AppLayout>
    );
}
