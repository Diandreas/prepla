import { useAttenteLeconSuivante } from '@/components/generation-en-cours';
import { Illustration } from '@/components/illustration';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

interface Objective {
    order: number;
    title: string;
    concept: string;
    status: 'pending' | 'current' | 'done' | 'skipped';
    priority: string;
}

interface ErrorStat {
    error_category: string;
    subcategory: string | null;
    count: number;
}

interface Lesson {
    id: number;
    title: string;
    concept: string | null;
    status: string;
    created_at: string;
    skeleton_objective_index: number | null;
}

interface Skeleton {
    objectives: Objective[];
    current_index: number;
    current_objective: Objective | null;
    progress_percent: number;
}

interface Props {
    lessons: { data: Lesson[] };
    skeleton: Skeleton | null;
    errorStats: ErrorStat[];
}

const OXFORD = '#1A2B48';
const SKY = '#4A90E2';
const GOLD = '#F5A623';
// Vert assez fonce pour porter un texte blanc (5,3:1) ; l'ancien #48b77b tenait 2,5:1.
const GREEN = '#23794a';

const categoryLabels: Record<string, string> = {
    'grammar.tense': 'Temps verbaux',
    'grammar.agreement': 'Accords',
    'grammar.word-order': 'Ordre des mots',
    'grammar.article': 'Articles',
    'grammar.preposition': 'Prépositions',
    'grammar.modal': 'Modaux',
    'grammar.pronoun': 'Pronoms',
    'vocabulary.lexical': 'Lexique',
    'vocabulary.register': 'Registre',
    'vocabulary.collocation': 'Collocations',
    spelling: 'Orthographe',
    punctuation: 'Ponctuation',
    coherence: 'Cohérence',
    'writing.structure': 'Structure rédactionnelle',
    'writing.cohesion': 'Cohésion',
    'listening.detail': 'Écoute — détails',
    'listening.inference': 'Écoute — inférence',
    'reading.skim': 'Lecture — survol',
    'reading.scan': 'Lecture — repérage',
    'speaking.pronunciation': 'Prononciation',
    'speaking.fluency': 'Fluidité',
    'speaking.accuracy': 'Précision orale',
};

const categoryColors: Record<string, string> = {
    grammar: '#E74C3C',
    vocabulary: '#9B59B6',
    spelling: '#E67E22',
    punctuation: '#F39C12',
    coherence: '#1ABC9C',
    writing: OXFORD,
    listening: GREEN,
    reading: SKY,
    speaking: GOLD,
};

function getCategoryColor(cat: string): string {
    const prefix = cat.split('.')[0];
    return categoryColors[prefix] || OXFORD;
}

function getCategoryLabel(cat: string): string {
    const label = categoryLabels[cat];
    if (label) return label;

    // Fallback: format dot notation nicely
    return cat
        .split('.')
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).replace(/_/g, ' '))
        .join(' › ');
}

export default function LearningIndex({ lessons, skeleton, errorStats }: Props) {
    const [mounted, setMounted] = useState(false);
    // Seuil de Doherty : squelette et etapes pendant que la lecon suivante se genere.
    const { demarrer: attendreLecon, attente: attenteLecon } = useAttenteLeconSuivante();
    useEffect(() => setMounted(true), []);

    const stagger = (i: number) => ({
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(16px)',
        transition: `all 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${i * 100}ms`,
    });

    return (
        <AppLayout>
            <Head title="Mon Parcours" />
            {attenteLecon}
            <div className="mx-auto max-w-2xl px-4 pt-3 pb-6 sm:py-8">
                {/* En-tete court : le bouton de la prochaine lecon arrive tout de suite. */}
                <div className="mb-3" style={stagger(0)}>
                    <h1 className="text-foreground text-[22px] font-bold tracking-tight">Mon Parcours</h1>
                    <p className="text-muted-foreground text-[14px]">Chaque leçon s’adapte à tes progrès.</p>
                </div>

                {/* Prochaine lecon : l'action principale, visible sans defiler */}
                <div className="mb-5" style={stagger(1)}>
                    <Link
                        href="/lessons/next"
                        onClick={attendreLecon}
                        className="group bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring focus-visible:ring-offset-background flex min-h-[72px] items-center gap-3 rounded-2xl px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold tracking-wide uppercase opacity-90">Prochaine leçon</p>
                            <p className="mt-0.5 text-[17px] leading-snug font-bold break-words">
                                {skeleton?.current_objective?.title || 'Commencer mon apprentissage'}
                            </p>
                            {skeleton?.current_objective?.concept && (
                                <p className="mt-0.5 text-[13px] opacity-90">{getCategoryLabel(skeleton.current_objective.concept)}</p>
                            )}
                        </div>
                        <span className="bg-primary-foreground/15 grid size-11 shrink-0 place-items-center rounded-full" aria-hidden="true">
                            <ChevronRight className="size-6 transition-transform group-hover:translate-x-0.5" />
                        </span>
                    </Link>
                </div>

                {/* Progression du programme : une ligne dense par objectif */}
                {skeleton && (
                    <section className="mb-5" style={stagger(2)} aria-labelledby="titre-programme">
                        <div className="mb-2 flex items-center justify-between">
                            <h2 id="titre-programme" className="text-muted-foreground text-[13px] font-bold tracking-wide uppercase">
                                Progression du programme
                            </h2>
                            <span className="text-primary-texte text-[14px] font-bold tabular-nums">{skeleton.progress_percent}%</span>
                        </div>
                        <div
                            className="bg-muted mb-2 h-1.5 overflow-hidden rounded-full"
                            role="progressbar"
                            aria-label="Progression du programme"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={skeleton.progress_percent}
                        >
                            <div
                                className="bg-primary h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none"
                                style={{ width: mounted ? `${skeleton.progress_percent}%` : '0%' }}
                            />
                        </div>
                        <ol className="divide-border divide-y">
                            {skeleton.objectives.map((obj, i) => {
                                const isDone = obj.status === 'done';
                                const isCurrent = obj.status === 'current';
                                const isSkipped = obj.status === 'skipped';
                                return (
                                    <li
                                        key={i}
                                        aria-current={isCurrent ? 'step' : undefined}
                                        className={`flex min-h-11 min-w-0 items-center gap-3 py-1.5 ${isCurrent ? 'font-semibold' : ''}`}
                                    >
                                        <span
                                            className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isDone ? 'text-white' : isCurrent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                                            style={isDone ? { background: GREEN } : undefined}
                                            aria-hidden="true"
                                        >
                                            {isDone ? '✓' : isSkipped ? '—' : obj.order !== undefined ? obj.order + 1 : i + 1}
                                        </span>
                                        <p
                                            className={`min-w-0 flex-1 truncate text-[15px] ${isDone ? 'text-muted-foreground' : isCurrent ? 'text-primary-texte' : 'text-foreground'}`}
                                            style={{ textDecoration: isDone || isSkipped ? 'line-through' : 'none' }}
                                        >
                                            {obj.title}
                                            {isDone && <span className="sr-only"> (fait)</span>}
                                        </p>
                                        {obj.priority === 'high' && (
                                            <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950/60 dark:text-red-200">
                                                Priorité
                                            </span>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                )}

                {/* Points faibles */}
                {errorStats && errorStats.length > 0 && (
                    <section className="mb-5" style={stagger(3)} aria-labelledby="titre-faibles">
                        <div className="flex items-center justify-between">
                            <h2 id="titre-faibles" className="text-muted-foreground text-[13px] font-bold tracking-wide uppercase">
                                Tes points faibles
                            </h2>
                            <Link
                                href="/errors"
                                className="text-primary-texte inline-flex min-h-11 items-center gap-0.5 px-1 text-[14px] font-semibold hover:underline"
                            >
                                Voir tout <ChevronRight className="size-4" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="divide-border divide-y">
                            {errorStats.slice(0, 6).map((stat, i) => (
                                <li key={i} className="flex min-h-14 items-center gap-3 py-2">
                                    <span
                                        className="size-2.5 shrink-0 rounded-full"
                                        style={{ background: getCategoryColor(stat.error_category) }}
                                        aria-hidden="true"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-foreground truncate text-[15px] font-semibold">{getCategoryLabel(stat.error_category)}</p>
                                        {stat.subcategory && (
                                            <p className="text-muted-foreground truncate text-[13px]">{stat.subcategory.replace(/_/g, ' ')}</p>
                                        )}
                                    </div>
                                    <span
                                        className="shrink-0 rounded-md px-2 py-0.5 text-xs font-bold text-white"
                                        style={{
                                            // Rouge, orange et gris fonces : texte blanc lisible (4,5:1 minimum).
                                            background: stat.count >= 5 ? '#c0392b' : stat.count >= 3 ? '#b85a12' : '#5f6b7a',
                                        }}
                                    >
                                        {stat.count} erreur{stat.count > 1 ? 's' : ''}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* Lecons recentes : lignes denses, pas de carte dans une carte */}
                <section style={stagger(4)} aria-labelledby="titre-recentes">
                    <h2 id="titre-recentes" className="text-muted-foreground mb-1 text-[13px] font-bold tracking-wide uppercase">
                        Leçons récentes
                    </h2>
                    {lessons.data.length === 0 ? (
                        <div className="py-8 text-center">
                            <Illustration
                                src="/illustrations/etats/premiere-lecon.webp"
                                alt="Le renard ouvre un livre pour ta première leçon"
                                size={120}
                                className="mb-3"
                            />
                            <p className="text-muted-foreground text-[15px]">Aucune leçon encore. Touche « Prochaine leçon » pour commencer !</p>
                        </div>
                    ) : (
                        <ul className="divide-border divide-y">
                            {lessons.data.map((lesson) => (
                                <li key={lesson.id}>
                                    <Link
                                        href={`/lessons/${lesson.id}`}
                                        className="group hover:bg-muted focus-visible:ring-ring -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        <span
                                            className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold ${lesson.status === 'consolidation' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200' : 'bg-primary/10 text-primary-texte'}`}
                                            aria-hidden="true"
                                        >
                                            {(lesson.title || '?').charAt(0).toUpperCase()}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-foreground truncate text-[15px] font-semibold">{lesson.title}</p>
                                            <p className="text-muted-foreground text-[13px]">
                                                {new Date(lesson.created_at).toLocaleDateString('fr-FR')}
                                                {lesson.status === 'consolidation' && (
                                                    <span className="ml-1.5 rounded bg-orange-100 px-1 py-0.5 text-xs font-semibold text-orange-800 dark:bg-orange-950/60 dark:text-orange-200">
                                                        Consolidation
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                        <ChevronRight
                                            className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-0.5"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
