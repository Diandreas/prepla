import { Illustration } from '@/components/illustration';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { useAttenteLeconSuivante } from "@/components/generation-en-cours";
import { useEffect, useState } from 'react';
import { Renard } from '@/components/renard';
import { ArrowRight, Check, ChevronRight } from '@/components/prepla-icons';
import { useT } from '@/lib/i18n/traduire';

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
    'spelling': 'Orthographe',
    'punctuation': 'Ponctuation',
    'coherence': 'Cohérence',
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

// Les morceaux d'un concept écrit en anglais (« level_exam.b1 », « reading ») :
// traduits un par un quand le concept n'a pas de libellé complet.
const segmentLabels: Record<string, string> = {
    level_exam: 'Examen de niveau',
    'level-exam': 'Examen de niveau',
    placement: 'Test de niveau',
    review: 'Révision',
    revision: 'Révision',
    consolidation: 'Consolidation',
    reading: 'Lecture',
    listening: 'Écoute',
    writing: 'Écriture',
    speaking: 'Expression orale',
    grammar: 'Grammaire',
    vocabulary: 'Vocabulaire',
    pronunciation: 'Prononciation',
    spelling: 'Orthographe',
    punctuation: 'Ponctuation',
    coherence: 'Cohérence',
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

// `tr` traduit les libellés à l'affichage ; sans lui, le libellé reste en français (comparaison au titre).
function getCategoryLabel(cat: string, tr: (fr: string) => string = (fr) => fr): string {
    const label = categoryLabels[cat];
    if (label) return tr(label);
    
    // Sinon, chaque morceau traduit s'il est connu ; les niveaux CECRL en majuscules.
    return cat
        .split('.')
        .map((segment) => {
            const cle = segment.toLowerCase();
            if (segmentLabels[cle]) return tr(segmentLabels[cle]);
            if (/^[abc][12]$/.test(cle)) return cle.toUpperCase();
            const texte = segment.replace(/[_-]/g, ' ');
            return texte.charAt(0).toUpperCase() + texte.slice(1);
        })
        .join(' · ');
}

/** Deux libellés qui disent la même chose, à la ponctuation et la casse près. */
function memeTexte(a: string, b: string | null | undefined): boolean {
    const n = (x: string) => x.toLowerCase().replace(/[^a-z0-9à-ÿ]/g, '');
    return n(a) === n(b ?? '');
}

export default function LearningIndex({ lessons, skeleton, errorStats }: Props) {
    const [mounted, setMounted] = useState(false);
    // Seuil de Doherty : squelette et etapes pendant que la lecon suivante se genere.
    const { demarrer: attendreLecon, attente: attenteLecon } = useAttenteLeconSuivante();
    useEffect(() => setMounted(true), []);
    const { t, locale } = useT();

    const stagger = (i: number) => ({
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(16px)',
        transition: `all 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${i * 100}ms`,
    });

    return (
        <AppLayout>
            <Head title={t('Mon parcours')} />
            {attenteLecon}
            <div className="mx-auto max-w-2xl px-4 pt-3 pb-6 sm:py-8">
                {/* En-tete court : le bouton de la prochaine lecon arrive tout de suite. */}
                <div className="mb-3" style={stagger(0)}>
                    <h1 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">{t('Mon parcours')}</h1>
                    <p className="text-sm text-muted-foreground">{t('Chaque leçon s’adapte à tes progrès.')}</p>
                </div>

                {/* Prochaine leçon : le même bandeau que l'accueil (bleu nuit, renard, bouton blanc). */}
                <div className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#193b67] via-[#173458] to-[#14243e] p-4 text-white sm:p-6" style={stagger(1)}>
                    <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-semibold text-blue-100">{t('Prochaine leçon')}</p>
                            <p className="mt-0.5 text-xl leading-snug font-extrabold tracking-tight break-words text-white">
                                {skeleton?.current_objective?.title || t('Commencer mon apprentissage')}
                            </p>
                            {/* La notion, si elle dit autre chose que le titre (« Examen de niveau B1 » deux fois sinon). */}
                            {skeleton?.current_objective?.concept &&
                                memeTexte(getCategoryLabel(skeleton.current_objective.concept), skeleton.current_objective.title) === false && (
                                    <p className="mt-1 text-sm text-blue-100/90">{getCategoryLabel(skeleton.current_objective.concept, t)}</p>
                                )}
                        </div>
                        <Renard pose="encourage" size={120} decoratif className="mx-0 h-20 w-16 shrink-0" />
                    </div>
                    <Link
                        href="/lessons/next"
                        onClick={attendreLecon}
                        data-action-principale
                        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-base font-bold text-[#193b67] transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline-flex sm:w-auto sm:px-6"
                    >
                        {skeleton?.current_objective ? t('Commencer la leçon') : t('C’est parti')} <ArrowRight className="size-5" aria-hidden="true" />
                    </Link>
                </div>

                {/* Progression du programme : une ligne dense par objectif */}
                {skeleton && (
                    <section className="mb-5" style={stagger(2)} aria-labelledby="titre-programme">
                        <div className="mb-2 flex items-center justify-between">
                            <h2 id="titre-programme" className="text-[13px] font-bold uppercase tracking-wide text-muted-foreground">{t('Progression du programme')}</h2>
                            <span className="text-[14px] font-bold tabular-nums text-primary-texte">{skeleton.progress_percent}%</span>
                        </div>
                        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={t('Progression du programme')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={skeleton.progress_percent}>
                            <div
                                className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
                                style={{ width: mounted ? `${skeleton.progress_percent}%` : '0%' }}
                            />
                        </div>
                        {/* Une seule mention « prioritaire » : les objectifs urgents sont marqués d'un point. */}
                        {skeleton.objectives.some((o) => o.priority === 'high' && o.status !== 'done') && (
                            <p className="mb-1 flex items-center gap-2 text-[13px] text-muted-foreground">
                                <span className="size-2 shrink-0 rounded-full bg-amber-500" aria-hidden="true" /> {t('Point orange : à travailler en priorité')}
                            </p>
                        )}
                        <ol className="divide-y divide-border">
                            {skeleton.objectives.map((obj, i) => {
                                const isDone = obj.status === 'done';
                                const isCurrent = obj.status === 'current';
                                const isSkipped = obj.status === 'skipped';
                                const prioritaire = obj.priority === 'high' && !isDone && !isSkipped;
                                return (
                                    <li
                                        key={i}
                                        aria-current={isCurrent ? 'step' : undefined}
                                        className={`flex min-h-11 min-w-0 items-center gap-3 py-1.5 ${isCurrent ? 'font-semibold' : ''}`}
                                    >
                                        <span
                                            className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isDone ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200' : isCurrent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                                            aria-hidden="true"
                                        >
                                            {isDone ? <Check className="size-3.5" strokeWidth={3} /> : isSkipped ? '—' : obj.order !== undefined ? obj.order + 1 : i + 1}
                                        </span>
                                        <p
                                            className={`min-w-0 flex-1 truncate text-[15px] ${isDone || isSkipped ? 'text-muted-foreground' : isCurrent ? 'text-primary-texte' : 'text-foreground'}`}
                                        >
                                            {obj.title}
                                            {isDone && <span className="sr-only">{t(' (fait)')}</span>}
                                            {isSkipped && <span className="sr-only">{t(' (passé)')}</span>}
                                            {prioritaire && <span className="sr-only">{t(' (prioritaire)')}</span>}
                                        </p>
                                        {prioritaire && <span className="size-2 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />}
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
                            <h2 id="titre-faibles" className="text-[13px] font-bold uppercase tracking-wide text-muted-foreground">{t('Tes points faibles')}</h2>
                            <Link href="/errors" className="inline-flex min-h-11 items-center gap-0.5 px-1 text-[14px] font-semibold text-primary-texte hover:underline">
                                {t('Voir tout')} <ChevronRight className="size-4" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="divide-y divide-border">
                            {errorStats.slice(0, 6).map((stat, i) => (
                                <li key={i} className="flex min-h-14 items-center gap-3 py-2">
                                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: getCategoryColor(stat.error_category) }} aria-hidden="true" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[15px] font-semibold text-foreground">{getCategoryLabel(stat.error_category, t)}</p>
                                        {stat.subcategory && (
                                            <p className="truncate text-[13px] text-muted-foreground">{stat.subcategory.replace(/_/g, ' ')}</p>
                                        )}
                                    </div>
                                    <span
                                        className="shrink-0 rounded-md px-2 py-0.5 text-xs font-bold text-white"
                                        style={{
                                            // Rouge, orange et gris fonces : texte blanc lisible (4,5:1 minimum).
                                            background: stat.count >= 5 ? '#c0392b' : stat.count >= 3 ? '#b85a12' : '#5f6b7a',
                                        }}
                                    >
                                        {stat.count > 1 ? t('{n} erreurs', { n: stat.count }) : t('{n} erreur', { n: stat.count })}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* Lecons recentes : lignes denses, pas de carte dans une carte */}
                <section style={stagger(4)} aria-labelledby="titre-recentes">
                    <h2 id="titre-recentes" className="mb-1 text-[13px] font-bold uppercase tracking-wide text-muted-foreground">{t('Leçons récentes')}</h2>
                    {lessons.data.length === 0 ? (
                        <div className="py-8 text-center">
                            <Illustration src="/illustrations/etats/premiere-lecon.webp" alt={t('Le renard ouvre un livre pour ta première leçon')} size={120} className="mb-3" />
                            <p className="text-[15px] text-muted-foreground">
                                {t('Aucune leçon encore. Touche « Prochaine leçon » pour commencer !')}
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-border">
                            {lessons.data.map((lesson) => (
                                <li key={lesson.id}>
                                    <Link
                                        href={`/lessons/${lesson.id}`}
                                        className="group -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        <span
                                            className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold ${lesson.status === 'consolidation' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200' : 'bg-primary/10 text-primary-texte'}`}
                                            aria-hidden="true"
                                        >
                                            {(lesson.title || '?').charAt(0).toUpperCase()}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[15px] font-semibold text-foreground">{lesson.title}</p>
                                            <p className="text-[13px] text-muted-foreground">
                                                {new Date(lesson.created_at).toLocaleDateString(locale)}
                                                {lesson.status === 'consolidation' && (
                                                    <span className="ml-1.5 rounded bg-orange-100 px-1 py-0.5 text-xs font-semibold text-orange-800 dark:bg-orange-950/60 dark:text-orange-200">
                                                        {t('Consolidation')}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                        <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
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
