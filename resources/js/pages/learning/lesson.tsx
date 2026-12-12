import { Head, Link } from '@inertiajs/react';
import { coerceOption, collection } from '@/components/exercises/normalize-options';
import AppLayout from '@/layouts/app-layout';
import { useAttenteLeconSuivante } from "@/components/generation-en-cours";
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { ConfettiBurst } from '@/components/confetti-burst';
import { Renard } from '@/components/renard';
import { playSound } from '@/hooks/use-sound';
import { LearningScene } from '@/components/learning-scene';
import { LessonWords, type LessonWord } from '@/components/lesson-words';
import { BuildASentence } from '@/components/exercises/build-a-sentence';

interface QuizQuestion {
    question: string;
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
    based_on_errors: any[];
    node_id?: number | null;
    skeleton_objective_index?: number | null;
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
const SKY = '#4A90E2';
const GOLD = '#F5A623';
const GREEN = '#48b77b';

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
    const normalized = md.replace(/\r\n/g, '\n').replace(/^﻿/, '');
    const lines = normalized.split('\n');
    const sections: { title: string | null; content: string }[] = [];
    let current: { title: string | null; lines: string[] } = { title: null, lines: [] };

    lines.forEach(line => {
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
    const [mounted, setMounted] = useState(false);
    // Seuil de Doherty : squelette et etapes pendant que la lecon suivante se genere.
    const { demarrer: attendreLecon, attente: attenteLecon } = useAttenteLeconSuivante();
    const [phase, setPhase] = useState<Phase>('lesson');
    const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
    const [quizResults, setQuizResults] = useState<any>(null);
    const [submittingQuiz, setSubmittingQuiz] = useState(false);
    const [quizError, setQuizError] = useState<string | null>(null);
    const [sectionIndex, setSectionIndex] = useState(0);

    const sections = useMemo(() => splitIntoSections(lesson.theory_markdown), [lesson.theory_markdown]);
    // Key takeaways and common mistakes become their own paginated sections at the
    // end (instead of being stacked at the bottom of the last theory section, which
    // forced a long scroll).
    const hasTakeaways = !!(lesson.key_takeaways && lesson.key_takeaways.length);
    const hasMistakes = !!(lesson.common_mistakes && lesson.common_mistakes.length);
    const extras: ('takeaways' | 'mistakes')[] = [
        ...(hasTakeaways ? ['takeaways' as const] : []),
        ...(hasMistakes ? ['mistakes' as const] : []),
    ];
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
        setQuizAnswers(prev => ({ ...prev, [qIndex]: answer }));
    }, []);

    const allQuizAnswered = quiz.length > 0 && quiz.every((_, index) => Boolean(quizAnswers[index]?.trim()));

    const submitQuiz = async () => {
        if (!allQuizAnswered || submittingQuiz) return;
        setSubmittingQuiz(true);
        setQuizError(null);
        try {
            const res = await axios.post(`/lessons/${lesson.id}/quiz`, {
                answers: quiz.map((_, index) => quizAnswers[index])
            });
            setQuizResults(res.data);
            setPhase('results');
            playSound(res.data?.passed ? 'complete' : 'incorrect');
        } catch (e: any) {
            console.error('Quiz submission failed', e.response?.data || e.message);
            setQuizError('Le quiz n’a pas pu être envoyé. Tes réponses sont conservées : vérifie ta connexion, puis réessaie.');
        } finally {
            setSubmittingQuiz(false);
        }
    };

    // Render markdown-like content (simplified)
    const renderMarkdown = (md: string) => {
        if (!md) return null;
        
        // 1. Pre-process lines into semantic blocks
        // Normalize line endings and handle invisible BOM
        const lines = md.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '').split('\n');
        const blocks: { type: string; lines: string[] }[] = [];
        
        lines.forEach(line => {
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
            }
            else if (trimmed.startsWith('|')) {
                if (lastBlock?.type === 'table') {
                    lastBlock.lines.push(trimmed);
                } else {
                    blocks.push({ type: 'table', lines: [trimmed] });
                }
            }
            // Tab-separated (or 2+ spaces) row → treat as a table too. AI sometimes
            // emits tables with tabs instead of pipes; normalize them to pipe rows.
            else if ((raw.includes('\t') || /\S {2,}\S/.test(raw)) && !/^[-*>#]/.test(trimmed)) {
                const cells = raw.split(/\t+| {2,}/).map(c => c.trim()).filter((c, idx, arr) => !(c === '' && (idx === 0 || idx === arr.length - 1)));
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
            return inlineMd(text)
                // Strip any leftover unmatched markdown asterisks (AI sometimes opens
                // emphasis it never closes, e.g. *"I'm not so sure...).
                .replace(/\*/g, '');
        };

        return blocks.map((block, bi) => {
            switch (block.type) {
                case 'h1': return <h2 key={bi} className="mt-5 sm:mt-8 mb-3 sm:mb-4 text-xl sm:text-2xl font-black text-foreground">{block.lines[0]}</h2>;
                case 'h2': return <h2 key={bi} className="mt-4 sm:mt-7 mb-2 sm:mb-3 text-lg sm:text-xl font-black text-sky-700 dark:text-sky-300">{block.lines[0]}</h2>;
                case 'h3': return <h3 key={bi} className="mt-3 sm:mt-6 mb-2 text-base sm:text-lg font-black" style={{ color: OXFORD }}>{block.lines[0]}</h3>;
                case 'empty': return <div key={bi} className="h-2 sm:h-4" />;
                case 'text': return (
                    <p key={bi} className="text-sm leading-relaxed mb-2 sm:mb-3" style={{ color: OXFORD }}
                       dangerouslySetInnerHTML={{ __html: parseInline(block.lines[0]) }} />
                );
                case 'quote': return (
                    <div key={bi} className="border-l-4 pl-4 sm:pl-5 py-2 my-3 sm:my-5 rounded-r-2xl shadow-sm" style={{ borderColor: GOLD, background: 'rgba(245,166,35,0.06)' }}>
                        {block.lines.map((l, li) => (
                            <p key={li} className="text-sm italic mb-1" style={{ color: OXFORD }} dangerouslySetInnerHTML={{ __html: parseInline(l) }} />
                        ))}
                    </div>
                );
                case 'list': return (
                    <ul key={bi} className="space-y-2 sm:space-y-3 my-3 sm:my-5 ml-4">
                        {block.lines.map((l, li) => (
                            <li key={li} className="flex gap-3">
                                <span className="mt-1.5 h-2 w-2 rounded-full shrink-0 shadow-sm" style={{ background: SKY }} />
                                <p className="text-sm leading-relaxed" style={{ color: OXFORD }} dangerouslySetInnerHTML={{ __html: parseInline(l) }} />
                            </li>
                        ))}
                    </ul>
                );
                case 'olist': return (
                    <ol key={bi} className="space-y-2 sm:space-y-3 my-3 sm:my-5 ml-1">
                        {block.lines.map((l, li) => (
                            <li key={li} className="flex gap-3">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black text-white" style={{ background: SKY }}>{li + 1}</span>
                                <p className="text-sm leading-relaxed pt-0.5" style={{ color: OXFORD }} dangerouslySetInnerHTML={{ __html: parseInline(l) }} />
                            </li>
                        ))}
                    </ol>
                );
                case 'table':
                    const headerRows = block.lines.filter(l => !l.includes('---'));
                    if (headerRows.length === 0) return null;

                    const tableData = headerRows.map(l => {
                             const parts = l.split('|');
                             // Remove empty parts at start/end
                             if (parts[0].trim() === '') parts.shift();
                             if (parts[parts.length - 1]?.trim() === '') parts.pop();
                             return parts.map(c => c.trim());
                    });
                    
                    return (
                        <div key={bi} className="my-8 overflow-x-auto rounded-2xl border-2 border-border bg-card shadow-sm">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead className="bg-muted/50">
                                    <tr>
                                        {tableData[0].map((h, hi) => (
                                            <th key={hi} className="px-4 py-3 font-black border-b border-border text-sky-700 dark:text-sky-300"
                                                dangerouslySetInnerHTML={{ __html: parseInline(h) }} />
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {tableData.slice(1).map((row, ri) => (
                                        <tr key={ri} className="hover:bg-muted/30 transition-colors">
                                            {row.map((cell, ci) => (
                                                <td key={ci} className="px-4 py-3 text-foreground" dangerouslySetInnerHTML={{ __html: parseInline(cell || '') }} />
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                default: return null;
            }
        });
    };

    return (
        <AppLayout focusMode>
            <Head title={lesson.title} />
            {attenteLecon}
            <div className="learning-canvas mx-auto max-w-2xl px-3 py-4 sm:px-4 sm:py-8">
                {/* Header back link */}
                <div className="mb-4" style={stagger(0)}>
                    <Link href="/dashboard" className="flex min-h-10 items-center gap-1 text-sm font-bold text-sky-700 hover:underline dark:text-sky-300">
                        ← Retour au parcours
                    </Link>
                </div>

                {/* Lesson status banner */}
                {lesson.status === 'consolidation' && (
                    <div
                        className="mb-4 rounded-2xl p-4 flex items-center gap-3"
                        style={{ background: 'rgba(231,76,60,0.08)', border: '2px solid rgba(231,76,60,0.2)' }}
                    >
                        <div>
                            <p className="text-sm font-black text-rose-700 dark:text-rose-300">Leçon de consolidation</p>
                            <p className="text-xs text-muted-foreground">
                                Ce concept est repris avec une approche différente pour t'aider à mieux le comprendre.
                            </p>
                        </div>
                    </div>
                )}

                <header className="mb-5" style={stagger(1)}>
                    {skeleton && (
                        <p className="mb-2 text-xs font-bold text-sky-700 dark:text-sky-300">
                            {t('lesson.objective_progress', 'Objectif {{current}} / {{total}}', { current: (lesson.skeleton_objective_index ?? skeleton.current_index) + 1, total: skeleton.total_objectives })}
                        </p>
                    )}
                    <h1 className="text-2xl font-black leading-tight tracking-tight text-foreground sm:text-3xl">{lesson.title}</h1>
                    {lesson.concept && (
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            {lesson.concept.split('.')
                                .map(segment => segment.charAt(0).toUpperCase() + segment.slice(1).replace(/_/g, ' '))
                                .join(' › ')}
                        </p>
                    )}
                </header>

                {phase === 'lesson' && sectionIndex === 0 && (
                    // Decor : sur telephone, la lecon commence tout de suite. Le
                    // masquage est porte par un conteneur : le display:grid de
                    // .learning-scene (hors couche) l'emportait sur max-sm:hidden.
                    <div className="mb-5 max-sm:hidden">
                        <LearningScene
                            compact
                            variant="lesson"
                            subtitle={lesson.status === 'consolidation'
                                ? 'On reprend ce point autrement, avec des repères simples pour l’ancrer.'
                                : 'Une idée à la fois. Observe les exemples, puis mets tes connaissances en pratique.'}
                        />
                    </div>
                )}

                {phase === 'lesson' && sectionIndex === 0 && <LessonWords words={lessonWords} />}
                {/* Phase indicator — inutile (et trompeur) sur une leçon sans quiz :
                    elle n'a qu'une seule étape. */}
                {hasQuiz && (
                <div aria-label="Étapes de la leçon" className="flex items-center gap-2 mb-4 sm:mb-6" style={stagger(1)}>
                    {['lesson', 'quiz', 'results'].map((p, i) => (
                        <div key={p} className="flex items-center gap-2" aria-current={phase === p ? 'step' : undefined}>
                            <div
                                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition-all"
                                style={{
                                    background: phase === p ? SKY : (
                                        ['lesson', 'quiz', 'results'].indexOf(phase) > i ? GREEN : 'var(--muted)'
                                    ),
                                    color: phase === p || ['lesson', 'quiz', 'results'].indexOf(phase) > i ? '#fff' : 'var(--muted-foreground)',
                                }}
                            >
                                {['lesson', 'quiz', 'results'].indexOf(phase) > i ? '✓' : i + 1}
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider" style={{
                                color: phase === p ? OXFORD : 'var(--muted-foreground)'
                            }}>
                                {p === 'lesson' ? 'Leçon' : p === 'quiz' ? 'Quiz' : 'Résultat'}
                            </span>
                            {i < 2 && <div className="h-[2px] w-4 rounded-full bg-border sm:w-6" />}
                        </div>
                    ))}
                </div>
                )}

                {/* ─── PHASE: LESSON ─── */}
                {phase === 'lesson' && (
                    <div style={stagger(2)}>
                        {isDraft && (
                            <div className="duo-card mb-4 p-4 sm:p-5" style={{ background: 'rgba(245,166,35,0.08)', borderTop: `4px solid ${GOLD}` }}>
                                <p className="text-sm font-black text-amber-700 dark:text-amber-300">{lesson.quiz_needs_repair ? 'Quiz en attente de correction' : 'Leçon pas encore rédigée'}</p>
                                <p className="mt-1 text-sm font-semibold text-muted-foreground">
                                    {lesson.quiz_needs_repair ? 'Ce quiz contient une incohérence et ne sera pas noté. Relance la génération depuis ton parcours ; tes progrès restent conservés.' : 'Le service qui écrit les cours est momentanément indisponible. Relance la génération ci-dessous.'}
                                </p>
                            </div>
                        )}

                        {/* Pagination progress bar */}
                        {totalSections > 1 && (
                            <div className="mb-4">
                                <div className="flex items-center justify-between text-xs font-bold mb-1.5 text-sky-700 dark:text-sky-300">
                                    <span>Section {sectionIndex + 1} / {totalSections}</span>
                                    <span>{Math.round(((sectionIndex + 1) / totalSections) * 100)}%</span>
                                </div>
                                <div role="progressbar" aria-label="Lecture de la leçon" aria-valuemin={0} aria-valuemax={totalSections} aria-valuenow={sectionIndex + 1} className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{ width: `${((sectionIndex + 1) / totalSections) * 100}%`, background: SKY }}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Current section content (theory, or a dedicated key-takeaways / mistakes section) */}
                        {currentExtra === 'takeaways' ? (
                            <div className="duo-card mb-4 sm:mb-6 p-4 sm:p-6 animate-in fade-in slide-in-from-right-2 duration-300" key={sectionIndex} style={{ background: 'rgba(74,144,226,0.04)' }}>
                                <p className="text-xs font-black uppercase tracking-widest mb-4 text-sky-700 dark:text-sky-300">
                                    {t('lesson.key_takeaways', 'Points clés à retenir')}
                                </p>
                                <div className="space-y-3">
                                    {collection<unknown>(lesson.key_takeaways).map((brut, i: number) => (
                                        <div key={i} className="flex items-start gap-2">
                                            <div className="mt-1.5 h-2 w-2 rounded-full shrink-0" style={{ background: SKY }} />
                                            <p className="text-sm font-semibold" style={{ color: OXFORD }} dangerouslySetInnerHTML={{ __html: inlineMd(coerceOption(brut)) }} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : currentExtra === 'mistakes' ? (
                            <div className="duo-card mb-4 sm:mb-6 p-4 sm:p-6 animate-in fade-in slide-in-from-right-2 duration-300" key={sectionIndex} style={{ background: 'rgba(231,76,60,0.04)' }}>
                                <p className="text-xs font-black uppercase tracking-widest mb-4 text-rose-700 dark:text-rose-300">
                                    {t('lesson.common_mistakes', 'Pièges typiques')}
                                </p>
                                <div className="space-y-3">
                                    {(lesson.common_mistakes || []).map((m: CommonMistake, i: number) => (
                                        <div key={i} className="rounded-xl bg-card p-3" style={{ border: '1px solid rgba(231,76,60,0.15)' }}>
                                            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                                                <span className="opacity-70">À éviter : </span><span dangerouslySetInnerHTML={{ __html: inlineMd(m.mistake) }} />
                                            </p>
                                            <p className="text-sm font-bold mt-1 text-emerald-700 dark:text-emerald-300">
                                                <span className="opacity-70">Correct : </span><span dangerouslySetInnerHTML={{ __html: inlineMd(m.correction) }} />
                                            </p>
                                            {m.tip && (
                                                <p className="text-xs leading-relaxed text-muted-foreground mt-2 italic">
                                                    <span className="not-italic font-bold">Astuce : </span><span dangerouslySetInnerHTML={{ __html: inlineMd(m.tip) }} />
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="duo-card mb-4 sm:mb-6 p-4 sm:p-6" key={sectionIndex}>
                                {currentSection?.title && (
                                    <h2 className="mb-4 text-xl font-black text-sky-700 dark:text-sky-300">{currentSection.title}</h2>
                                )}
                                <div className="lesson-content animate-in fade-in slide-in-from-right-2 duration-300">
                                    {renderMarkdown(currentSection?.content || '')}
                                </div>
                            </div>
                        )}

                        {/* Section navigation */}
                        {totalSections > 1 && (
                            <div className="flex justify-between items-center mb-6 gap-3">
                                <button
                                    onClick={() => setSectionIndex(Math.max(0, sectionIndex - 1))}
                                    disabled={isFirstSection}
                                    className="flex-1 rounded-2xl border-2 border-border bg-card px-4 py-3 text-sm font-bold text-foreground transition-all hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-30"
                                >
                                    ← Précédent
                                </button>
                                {!isLastSection && <button
                                    onClick={() => setSectionIndex(Math.min(totalSections - 1, sectionIndex + 1))}
                                    className="flex-1 rounded-2xl px-4 py-3 text-sm font-black text-white transition-all"
                                    style={{ background: SKY, boxShadow: '0 3px 0 0 #2a6fc0' }}
                                >
                                    Suivant →
                                </button>}
                            </div>
                        )}

                        {/* Continue to quiz - only on last section */}
                        {isLastSection && (
                        <div className="flex justify-center">
                            {hasQuiz ? (
                                <button
                                    onClick={() => setPhase('quiz')}
                                    className="group w-full rounded-2xl px-6 py-3.5 text-sm font-black text-white transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                                    style={{
                                        background: `linear-gradient(135deg, ${GREEN}, #3a9d68)`,
                                        boxShadow: `0 4px 0 0 #2d7d52`,
                                    }}
                                >
                                    J'ai compris ! Passer au quiz →
                                </button>
                            ) : (
                                <Link
                                    href="/lessons/next"
                                    onClick={attendreLecon}
                                    className="group rounded-2xl px-8 py-3.5 text-sm font-black text-white transition-all hover:scale-[1.02]"
                                    style={{
                                        background: `linear-gradient(135deg, ${SKY}, #3478c8)`,
                                        boxShadow: `0 4px 0 0 #2a6fc0`,
                                    }}
                                >
                                    {isDraft ? 'Réessayer la génération' : 'Prochaine leçon →'}
                                </Link>
                            )}
                        </div>
                        )}
                    </div>
                )}

                {/* ─── PHASE: QUIZ ─── */}
                {phase === 'quiz' && (
                    <div style={stagger(0)}>
                        <div className="duo-card mb-4 sm:mb-6 p-4 sm:p-5" style={{ borderTop: `4px solid ${GOLD}` }}>
                            <p className="text-xs font-black uppercase tracking-widest mb-1 text-amber-700 dark:text-amber-300">
                                Quiz de compréhension
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {quiz.length === 1
                                    ? 'Une question pour vérifier ce que tu as retenu. Prends le temps de choisir ta réponse.'
                                    : `${quiz.length} étapes pour utiliser ce que tu as appris. Choisis, complète et construis tes réponses.`}
                            </p>
                        </div>

                        <div className="space-y-3 sm:space-y-4">
                            {quiz.map((q: QuizQuestion, qIndex: number) => (
                                <div key={qIndex} className="duo-card p-4 sm:p-5">
                                    <p className="text-sm font-bold mb-3" style={{ color: OXFORD }}>
                                        <span className="text-xs font-black mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-white" style={{ background: SKY }}>
                                            {qIndex + 1}
                                        </span>
                                        <span dangerouslySetInnerHTML={{ __html: inlineMd(q.question) }} />
                                    </p>
                                    <div className="space-y-2">
                                        {q.type === 'sentence-order' && <BuildASentence question={{ id: String(qIndex), words: q.words }} selectedAnswer={quizAnswers[qIndex]} disabled={submittingQuiz} onAnswer={(_, answer) => handleQuizAnswer(qIndex, answer)} />}
                                        {q.type !== 'sentence-order' && (q.options ?? []).length === 0 && <input aria-label={`Réponse à la question ${qIndex + 1}`} autoComplete="off" spellCheck={false} disabled={submittingQuiz} value={quizAnswers[qIndex] ?? ''} onChange={event => handleQuizAnswer(qIndex, event.target.value)} placeholder="Écris ta réponse…" className="min-h-12 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm" />}
                                        {(q.options ?? []).map((opt: string, oIndex: number) => {
                                            const selected = quizAnswers[qIndex] === opt;
                                            return (
                                                <button
                                                    key={oIndex}
                                                    onClick={() => handleQuizAnswer(qIndex, opt)}
                                                    aria-pressed={selected}
                                                    disabled={submittingQuiz}
                                                    className={`duo-press flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring ${selected ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200' : 'border-border bg-muted/40 text-foreground hover:bg-muted'}`}
                                                >
                                                    <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-black ${selected ? 'border-sky-600 bg-sky-600 text-white' : 'border-border text-muted-foreground'}`}>
                                                        {selected ? '✓' : String.fromCharCode(65 + oIndex)}
                                                    </span>
                                                    <span dangerouslySetInnerHTML={{ __html: inlineMd(opt.replace(/^[A-Z][).]\s*/, '')) }} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <p className="mt-4 text-center text-xs font-semibold text-muted-foreground" aria-live="polite">
                            {quiz.filter((_, index) => quizAnswers[index]?.trim()).length} / {quiz.length} {quiz.length === 1 ? 'réponse renseignée' : 'réponses renseignées'}
                        </p>
                        {quizError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">{quizError}</p>}
                        <div className="mt-5 flex flex-col-reverse items-stretch justify-between gap-4 sm:flex-row sm:items-center">
                            <button
                                onClick={() => setPhase('lesson')}
                                className="min-h-11 text-sm font-bold text-muted-foreground hover:text-foreground"
                            >
                                ← Relire la leçon
                            </button>
                            <button
                                onClick={submitQuiz}
                                disabled={!allQuizAnswered || submittingQuiz}
                                className="rounded-2xl px-8 py-3.5 text-sm font-black text-white transition-all disabled:opacity-40"
                                style={{
                                    background: allQuizAnswered ? `linear-gradient(135deg, ${GREEN}, #3a9d68)` : '#d1d5db',
                                    boxShadow: allQuizAnswered ? `0 4px 0 0 #2d7d52` : 'none',
                                }}
                            >
                                {submittingQuiz ? 'Envoi…' : 'Valider le quiz'}
                            </button>
                        </div>
                    </div>
                )}

                {/* ─── PHASE: RESULTS ─── */}
                {phase === 'results' && quizResults && (
                    <div style={stagger(0)}>
                        {quizResults.passed && <ConfettiBurst />}
                        {/* Result banner — clearly different for success vs. retry */}
                        <div
                            className={`duo-card mb-4 sm:mb-6 p-4 sm:p-6 text-center text-white ${quizResults.passed ? 'answer-pop' : 'answer-shake'}`}
                            style={{
                                background: quizResults.passed
                                    ? `linear-gradient(135deg, ${GREEN}, #3a9d68)`
                                    : `linear-gradient(135deg, #E74C3C, #c0392b)`,
                                boxShadow: quizResults.passed
                                    ? `0 4px 0 0 #2d7d52`
                                    : `0 4px 0 0 #962d22`,
                            }}
                        >
                            {/* Le renard reagit au resultat : fete si reussi, encourage sinon. */}
                            <Renard pose={quizResults.passed ? 'lecon-finie' : 'encourage'} size={120} className="mb-2" />                            <p className="text-[10px] font-black uppercase tracking-widest opacity-80">
                                {quizResults.passed ? 'Réussi' : 'À retravailler'}
                            </p>
                            <p className="text-3xl font-black mt-1">{quizResults.accuracy}%</p>
                            <p className="text-sm font-bold opacity-90 mt-1">
                                {quizResults.message}
                            </p>
                        </div>

                        {/* Question details */}
                        <div className="space-y-3 mb-6">
                            {quizResults.results?.map((r: any, i: number) => (
                                <div
                                    key={i}
                                    className="duo-card p-4"
                                    style={{ borderLeft: `3px solid ${r.correct ? GREEN : '#E74C3C'}` }}
                                >
                                    <div className="flex items-start gap-2 mb-2">
                                        <span
                                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white"
                                            style={{ background: r.correct ? GREEN : '#E74C3C' }}
                                        >
                                            {r.correct ? '✓' : '✕'}
                                        </span>
                                        <p className="text-sm font-bold" style={{ color: OXFORD }} dangerouslySetInnerHTML={{ __html: inlineMd(r.question) }} />
                                    </div>
                                    {!r.correct && (
                                        <div className="ml-7">
                                            <p className="text-xs text-muted-foreground">
                                                Ta réponse : <span className="font-bold text-rose-700 dark:text-rose-300" dangerouslySetInnerHTML={{ __html: inlineMd(r.user_answer) }} />
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Bonne réponse : <span className="font-bold text-emerald-700 dark:text-emerald-300" dangerouslySetInnerHTML={{ __html: inlineMd(r.correct_answer) }} />
                                            </p>
                                            {r.explanation && (
                                                <p className="text-xs text-muted-foreground mt-1 italic" dangerouslySetInnerHTML={{ __html: inlineMd(r.explanation) }} />
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Next actions — on success we go BACK to the path (the learner
                            continues the practice from the parcours, not from here). */}
                        <div className="flex flex-col items-center gap-4 w-full">
                            {quizResults.passed ? (
                                <Link
                                    href="/dashboard"
                                    className="w-full rounded-2xl px-8 py-4 text-center text-sm font-black text-white transition-all hover:scale-[1.02]"
                                    style={{
                                        background: `linear-gradient(135deg, ${SKY}, #3478c8)`,
                                        boxShadow: `0 5px 0 0 #2a6fc0`,
                                    }}
                                >
                                    Revenir au parcours
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/lessons/next"
                                    onClick={attendreLecon}
                                        className="w-full rounded-2xl px-8 py-4 text-center text-sm font-black text-white transition-all hover:scale-[1.02]"
                                        style={{
                                            background: `linear-gradient(135deg, ${SKY}, #3478c8)`,
                                            boxShadow: `0 5px 0 0 #2a6fc0`,
                                        }}
                                    >
                                        {quizResults.outcome === 'consolidation'
                                            ? 'Essayer une autre leçon'
                                            : 'Réessayer la leçon'}
                                    </Link>
                                    <Link
                                        href="/dashboard"
                                        className="text-xs font-bold text-muted-foreground hover:text-sky-600 transition-colors"
                                    >
                                        Revenir au parcours
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
