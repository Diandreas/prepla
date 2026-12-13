import PushNotificationToggle from '@/components/push-notification-toggle';
import { Renard } from '@/components/renard';
import OnboardingLayout, { OnboardingCta } from '@/layouts/onboarding-layout';
import { instanceCourante } from '@/lib/instance';
import type { UserProfile } from '@/types';
import { router } from '@inertiajs/react';
import * as Flags from 'country-flag-icons/react/3x2';
import { useEffect, useState } from 'react';

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map((c) => c.codePointAt(0)! - 0x1f1e6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImg({ flag, size = 20 }: { flag: string; size?: number }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) return <FlagComponent style={{ width: size, borderRadius: 2, display: 'inline-block', verticalAlign: 'middle' }} />;
    return <span>{flag}</span>;
}

// Custom icon component using icons from /public/icons
function CustomIcon({ name, className, style }: { name: string; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" className={className || 'h-5 w-5'} style={{ objectFit: 'contain', ...style }} />;
}

interface FocusArea {
    skill: string;
    priority: string;
    description: string;
}

interface Milestone {
    week: number;
    goal: string;
}

interface StudyProgram {
    summary: string;
    strengths: string[];
    focus_areas: FocusArea[];
    weekly_plan: Record<string, number>;
    milestones: Milestone[];
    daily_tip: string;
    next_level: string;
}

interface Props {
    profile: UserProfile & {
        target_exam?: {
            id: number;
            name: string;
            language: { name: string; flag: string; native_name: string };
        };
        level_source?: 'declared' | 'tested' | null;
    };
    exam?: {
        id: number;
        name: string;
        levels: string[];
        language: { name: string; flag: string; native_name: string };
    } | null;
    // null on first visit — the page fetches it asynchronously behind a loader so
    // the onboarding never appears frozen while the AI builds the program.
    program: StudyProgram | null;
}

// Une couleur pleine par niveau : pas de degrade, pas de halo.
const levelColor: Record<string, string> = {
    A0: 'bg-indigo-600',
    A1: 'bg-emerald-600',
    A2: 'bg-green-600',
    B1: 'bg-blue-600',
    B2: 'bg-indigo-600',
    C1: 'bg-purple-600',
    C2: 'bg-rose-600',
};

const skillIcons: Record<string, string> = {
    reading: 'book',
    listening: 'headphones',
    writing: 'writing',
    speaking: 'speaking',
};

const skillLabels: Record<string, string> = {
    reading: 'Compréhension écrite',
    listening: 'Compréhension orale',
    writing: 'Expression écrite',
    speaking: 'Expression orale',
};

const priorityBadge: Record<string, string> = {
    haute: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    moyenne: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    basse: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** « en anglais » et non « en English » : certaines langues sont nommees dans leur langue en base. */
function nomLangue(nom?: string): string {
    if (!nom) return 'cette langue';
    const n = nom.toLocaleLowerCase('fr');
    return ({ english: 'anglais', deutsch: 'allemand', español: 'espagnol', italiano: 'italien' } as Record<string, string>)[n] ?? n;
}

export default function Result({ profile, exam, program: initialProgram }: Props) {
    const level = profile.current_level ?? 'B1';
    const color = levelColor[level] ?? levelColor['B1'];
    const levelIndex = CEFR.indexOf(level);

    // The AI program is fetched asynchronously when not already cached server-side.
    const [program, setProgram] = useState<StudyProgram | null>(initialProgram);
    const [loadingProgram, setLoadingProgram] = useState(!initialProgram);
    const [completing, setCompleting] = useState(false);
    const [detail, setDetail] = useState(false);

    useEffect(() => {
        if (initialProgram) return;
        let cancelled = false;
        setLoadingProgram(true);
        fetch(route('onboarding.program'), {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((res) => res.json())
            .then((data) => {
                if (!cancelled) setProgram(data.program ?? null);
            })
            .catch(() => {
                /* leave program null — the page still renders the level + CTA */
            })
            .finally(() => {
                if (!cancelled) setLoadingProgram(false);
            });
        return () => {
            cancelled = true;
        };
    }, [initialProgram]);

    // Determine target level: use highest CEFR level from the exam if available,
    // otherwise fall back to next level after current
    const examCefrLevels = (exam?.levels ?? []).filter((l) => CEFR.includes(l));
    const targetLevel =
        examCefrLevels.length > 0 ? examCefrLevels[examCefrLevels.length - 1] : (program?.next_level ?? CEFR[Math.min(levelIndex + 1, 5)]);

    function handleComplete() {
        // Building the curriculum is another AI call; show a loading state on the
        // button so the user knows it's working and the dashboard redirect is coming.
        setCompleting(true);
        router.post(
            route('onboarding.complete'),
            {},
            {
                onError: () => setCompleting(false),
            },
        );
    }

    const aDuDetail =
        !!program &&
        ((program.strengths?.length ?? 0) > 0 ||
            (program.focus_areas?.length ?? 0) > 0 ||
            !!program.weekly_plan ||
            (program.milestones?.length ?? 0) > 0 ||
            !!program.daily_tip);

    return (
        <OnboardingLayout
            title="Tes résultats"
            step={5}
            progress={1}
            footer={
                <OnboardingCta onClick={handleComplete} disabled={completing} loading={completing}>
                    {completing ? 'Préparation de ton parcours…' : level === 'A0' ? 'Commencer mon parcours' : 'Voir ma feuille de route'}
                </OnboardingCta>
            }
        >
            {/* Le resume tient en un ecran : niveau, objectif, analyse. Le detail se deplie. */}
            {/* Le renard porte le resultat : c'est lui qui annonce le niveau. Sans
                mascotte (marque blanche), on garde la tuile de couleur. */}
            <div className="flex flex-col items-center pt-1 text-center">
                {instanceCourante().mascotte ? (
                    <div className="relative">
                        <img
                            src={level === 'A0' ? '/illustrations/prepla-guide/encourage.webp' : '/illustrations/onboarding/niveau-revele.webp'}
                            alt={level === 'A0' ? 'Le renard PrePla t’encourage' : 'Le renard PrePla révèle ton niveau'}
                            width={140}
                            height={140}
                            decoding="async"
                            className="renard-entree h-[140px] w-[140px] object-contain"
                        />
                        {level !== 'A0' && (
                            <span
                                className={`ring-background absolute -right-3 bottom-2 rounded-xl px-2.5 py-1 text-xl font-bold text-white shadow-sm ring-4 ${color}`}
                            >
                                {level}
                            </span>
                        )}
                    </div>
                ) : (
                    <div
                        className={`animate-in zoom-in-75 flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl text-white duration-500 ${color}`}
                    >
                        {level === 'A0' ? (
                            <CustomIcon name="rocket" className="h-9 w-9" style={{ filter: 'brightness(0) invert(1)' }} />
                        ) : (
                            <span className="text-3xl font-bold tracking-tight">{level}</span>
                        )}
                    </div>
                )}
                <h1 className="mt-2 text-[22px] leading-tight font-bold tracking-tight">
                    {level === 'A0' ? 'Parfait point de départ !' : profile.level_source === 'tested' ? 'Ton niveau estimé' : 'Ton point de départ'}
                </h1>
                {profile.target_exam && (
                    <p className="text-muted-foreground mt-1 inline-flex flex-wrap items-center justify-center gap-1.5 text-[14px]">
                        <FlagImg flag={profile.target_exam.language.flag} size={18} />
                        {profile.target_exam.name}
                        {profile.target_score ? ` · score visé ${profile.target_score}` : ''}
                    </p>
                )}
            </div>

            {level === 'A0' ? (
                <p className="text-muted-foreground mt-3 text-center text-[15px] leading-snug">
                    Tu pars de zéro en {nomLangue(profile.target_exam?.language.name)} : c'est exactement là que commence la vraie progression.
                </p>
            ) : (
                <div className="mt-4" aria-label="Échelle des niveaux">
                    <div className="flex gap-1">
                        {CEFR.map((l, i) => (
                            <div key={l} className="flex flex-1 flex-col items-center gap-1">
                                <div className={`h-2 w-full rounded-full ${i <= levelIndex ? color : 'bg-muted'}`} />
                                <span className={`text-[12px] font-semibold ${i === levelIndex ? 'text-foreground' : 'text-muted-foreground'}`}>
                                    {l}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {profile.level_source !== 'tested' && level !== 'A0' && (
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-amber-50 px-3.5 py-2.5 dark:bg-amber-950/30">
                    <p className="min-w-0 flex-1 text-[14px] leading-snug text-amber-900 dark:text-amber-200">
                        Niveau déclaré par toi. Pour une vraie évaluation :
                    </p>
                    <button
                        type="button"
                        onClick={() => router.get(route('onboarding.placement'))}
                        className="h-11 shrink-0 rounded-lg border border-amber-300 bg-white px-3 text-[14px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-transparent dark:text-amber-200"
                    >
                        Passer le test
                    </button>
                </div>
            )}

            <div className="bg-muted mt-4 flex items-center gap-2 rounded-xl px-3.5 py-3">
                <CustomIcon name="flame" className="h-5 w-5 shrink-0" />
                <p className="text-[15px] font-semibold">{level === 'A0' ? 'Objectif : premiers pas vers A1' : `Objectif : niveau ${targetLevel}`}</p>
            </div>

            {loadingProgram && (
                <div className="mt-4 flex items-center gap-3" role="status">
                    {/* Le renard reflechit pendant que l'IA prepare le programme. */}
                    <Renard pose="reflechit" size={56} decoratif />
                    <div>
                        <p className="text-foreground text-[15px] font-semibold">Préparation de ton programme…</p>
                        <p className="text-muted-foreground text-[13px]">On bâtit ta feuille de route à partir de ton niveau.</p>
                    </div>
                </div>
            )}

            {program?.summary && <p className="text-foreground mt-4 line-clamp-5 text-[15px] leading-relaxed">{program.summary}</p>}

            {aDuDetail && (
                <div className="mt-3">
                    <button
                        type="button"
                        onClick={() => setDetail((d) => !d)}
                        aria-expanded={detail}
                        className="text-primary flex min-h-11 w-full items-center justify-between rounded-xl px-1 text-[15px] font-semibold"
                    >
                        {detail ? 'Masquer le détail' : 'Voir le détail de ton programme'}
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                            className={`transition-transform duration-200 ${detail ? 'rotate-180' : ''}`}
                        >
                            <path d="M6 9l6 6 6-6" />
                        </svg>
                    </button>

                    {detail && program && (
                        <div className="animate-in fade-in slide-in-from-top-1 mt-2 space-y-5 duration-200">
                            {level !== 'A0' && (program.strengths?.length ?? 0) > 0 && (
                                <section>
                                    <h2 className="mb-2 text-[15px] font-bold">Tes points forts</h2>
                                    <ul className="space-y-1.5">
                                        {program.strengths.map((st, i) => (
                                            <li key={i} className="flex items-start gap-2 text-[15px]">
                                                <CustomIcon name="check-circle" className="mt-0.5 h-4 w-4 shrink-0" />
                                                {st}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            {(program.focus_areas?.length ?? 0) > 0 && (
                                <section>
                                    <h2 className="mb-2 text-[15px] font-bold">Par compétence</h2>
                                    <ul className="divide-border border-border divide-y rounded-xl border">
                                        {program.focus_areas.map((area) => (
                                            <li key={area.skill} className="px-3.5 py-2.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="flex items-center gap-2 text-[15px] font-semibold">
                                                        <CustomIcon name={skillIcons[area.skill] ?? 'book'} className="h-4 w-4 dark:invert" />
                                                        {skillLabels[area.skill] ?? area.skill}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${priorityBadge[area.priority] ?? ''}`}
                                                    >
                                                        {area.priority}
                                                    </span>
                                                </div>
                                                <p className="text-muted-foreground mt-0.5 text-[14px] leading-snug">{area.description}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            {program.weekly_plan && (
                                <section>
                                    <h2 className="mb-2 text-[15px] font-bold">Chaque semaine</h2>
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {Object.entries(program.weekly_plan).map(([skill, count]) => (
                                            <div key={skill} className="bg-muted flex items-center gap-2.5 rounded-xl px-3 py-2.5">
                                                <CustomIcon name={skillIcons[skill] ?? 'book'} className="h-5 w-5 shrink-0 dark:invert" />
                                                <span className="min-w-0">
                                                    <span className="block text-lg leading-none font-bold">{count}</span>
                                                    <span className="text-muted-foreground block text-[12px]">{skillLabels[skill] ?? skill}</span>
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {(program.milestones?.length ?? 0) > 0 && (
                                <section>
                                    <h2 className="mb-2 text-[15px] font-bold">Étape par étape</h2>
                                    <ol className="space-y-2.5">
                                        {program.milestones.map((m, i) => (
                                            <li key={i} className="flex items-start gap-3">
                                                <span
                                                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white ${color}`}
                                                >
                                                    {i + 1}
                                                </span>
                                                <span>
                                                    <span className="text-primary block text-[13px] font-semibold">Semaine {m.week}</span>
                                                    <span className="block text-[15px] leading-snug">{m.goal}</span>
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                </section>
                            )}

                            {program.daily_tip && (
                                <section className="rounded-xl bg-amber-50 px-3.5 py-3 dark:bg-amber-950/30">
                                    <p className="text-[14px] font-semibold text-amber-900 dark:text-amber-200">Conseil du jour</p>
                                    <p className="mt-0.5 text-[15px] text-amber-900/90 dark:text-amber-200/90">{program.daily_tip}</p>
                                </section>
                            )}

                            <PushNotificationToggle />
                        </div>
                    )}
                </div>
            )}

            {!aDuDetail && !loadingProgram && (
                <div className="mt-4">
                    <PushNotificationToggle compact />
                </div>
            )}
        </OnboardingLayout>
    );
}
