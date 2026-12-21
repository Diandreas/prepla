import { ArtIcon } from '@/components/art-icon';
import { Illustration } from '@/components/illustration';
import { MontrealBanner } from '@/components/montreal-banner';
import AppLayout from '@/layouts/app-layout';
import { libelleDuType } from '@/lib/createur-exercices';
import { useT } from '@/lib/i18n/traduire';
import { instanceCourante } from '@/lib/instance';
import type { ExerciseAttempt, UserProfile } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ChevronRight, History, Sparkles } from '@/components/prepla-icons';

interface SkillStat {
    count: number;
    avg_accuracy: number;
    total_xp: number;
}

interface Props {
    profile: UserProfile | null;
    skillStats: Record<string, SkillStat>;
    recentAttempts: ExerciseAttempt[];
}

const skills = [
    { key: 'reading', label: 'Lecture', icon: 'book', tone: 'blue', bar: 'bg-sky-500' },
    { key: 'listening', label: 'Écoute', icon: 'listening', tone: 'mint', bar: 'bg-emerald-500' },
    { key: 'writing', label: 'Écriture', icon: 'writing', tone: 'rose', bar: 'bg-rose-500' },
    { key: 'speaking', label: 'Expression', icon: 'speaking', tone: 'amber', bar: 'bg-amber-500' },
] as const;

const accuracy = (value: unknown) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(number, 100)) : 0;
};

export default function ResultsIndex({ profile, skillStats, recentAttempts }: Props) {
    const { t, langue, locale } = useT();
    const totalAttempts = Object.values(skillStats).reduce((sum, stat) => sum + Number(stat.count), 0);
    const activeSkills = skills.filter((skill) => Number(skillStats[skill.key]?.count) > 0);
    const nextSkill =
        activeSkills.length < skills.length
            ? skills.find((skill) => !Number(skillStats[skill.key]?.count))
            : [...skills].sort((a, b) => accuracy(skillStats[a.key]?.avg_accuracy) - accuracy(skillStats[b.key]?.avg_accuracy))[0];
    const available = usePage().props.practiceAvailability as { speaking: boolean; listening: boolean } | undefined;
    const practiceUrl =
        (nextSkill?.key === 'speaking' || nextSkill?.key === 'listening') && available?.[nextSkill.key]
            ? route('practice.skill', nextSkill.key)
            : route('practice.index');

    // Deux séances sur le bilan, toutes les séances dans l’historique.
    const shownAttempts = recentAttempts.slice(0, 2);

    return (
        <AppLayout>
            <Head title={t('Résultats')} />
            <div className="mx-auto max-w-3xl space-y-3 px-4 pt-3 pb-4 sm:space-y-4 sm:py-5">
                <div>
                    <MontrealBanner page="results" pose={totalAttempts > 0 ? 'bravo' : 'encourage'}>
                        <h1 className="text-xl font-extrabold">{t('Ton carnet de progression')}</h1>
                    </MontrealBanner>
                    <section
                        aria-label={t('En bref')}
                        className="divide-border border-border bg-card relative mx-2 -mt-2 grid grid-cols-3 divide-x rounded-2xl border py-1 text-center tabular-nums shadow-sm"
                    >
                        <div className="px-1 py-1">
                            <p className="text-foreground text-xl leading-tight font-black">{totalAttempts.toLocaleString(locale)}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{totalAttempts === 1 ? t('exercice') : t('exercices')}</p>
                        </div>
                        <div className="px-1 py-1">
                            <p className="text-foreground text-xl leading-tight font-black">
                                {Number(profile?.xp_total ?? 0).toLocaleString(locale)}
                            </p>
                            <p className="text-muted-foreground text-xs font-semibold">{t('XP gagnés')}</p>
                        </div>
                        {profile?.current_level ? (
                            <Link
                                href={`${route('niveaux')}#${profile.current_level}`}
                                className="hover:bg-muted/50 focus-visible:ring-ring rounded-r-xl px-1 py-1 focus-visible:ring-2 focus-visible:outline-none"
                                aria-label={t('Ton niveau : {niveau} — ce qu’il veut dire (CECRL)', { niveau: profile.current_level })}
                            >
                                <p className="text-primary-texte text-xl leading-tight font-black">{profile.current_level}</p>
                                <p className="text-muted-foreground text-xs font-semibold underline-offset-2">{t('niveau CECRL ›')}</p>
                            </Link>
                        ) : (
                            <div className="px-1 py-1">
                                <p className="text-foreground text-xl leading-tight font-black">
                                    {activeSkills.length}
                                    <span className="text-muted-foreground text-sm"> / 4</span>
                                </p>
                                <p className="text-muted-foreground text-xs font-semibold">{t('compétences')}</p>
                            </div>
                        )}
                    </section>
                </div>

                {/* L'action d'abord : le défi du jour passe avant les statistiques. */}
                {nextSkill && (
                    <div className="bg-primary/5 flex items-center gap-2 rounded-2xl px-3 py-2">
                        <Sparkles className="hidden size-5 shrink-0 text-amber-600 min-[375px]:block dark:text-amber-300" aria-hidden="true" />
                        <p className="text-foreground min-w-0 flex-1 text-sm leading-snug">
                            <span className="block font-bold">
                                {activeSkills.length < skills.length
                                    ? t('Découvre « {competence} »', { competence: t(nextSkill.label) })
                                    : t('Renforce « {competence} »', { competence: t(nextSkill.label) })}
                            </span>{' '}
                            <span className="text-muted-foreground text-[13px]">{t('avec une courte séance.')}</span>
                        </p>
                        <Link
                            href={practiceUrl}
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-3 text-sm font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {t('Pratiquer')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                )}

                <section aria-labelledby="skill-results-heading">
                    <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 px-1">
                        <h2 id="skill-results-heading" className="text-foreground text-[15px] font-bold">
                            {t('Tes quatre compétences')}
                        </h2>
                        <span className="text-muted-foreground text-xs">{t('réussite moyenne')}</span>
                    </div>
                    <div className="border-border bg-card divide-border/70 divide-y rounded-2xl border px-3 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:divide-y-0">
                        {skills.map((skill) => {
                            const stat = skillStats[skill.key];
                            const hasAttempts = Number(stat?.count) > 0;
                            const percent = accuracy(stat?.avg_accuracy);
                            return (
                                <div key={skill.key} className="flex min-h-12 items-center gap-2 py-1.5 sm:py-2.5">
                                    <ArtIcon name={skill.icon} tone={skill.tone} size={32} />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-1">
                                            <h3 className="text-foreground text-sm font-bold">{t(skill.label)}</h3>
                                            <p className="text-muted-foreground text-xs">
                                                {hasAttempts
                                                    ? Number(stat.count) === 1
                                                        ? t('{n} exercice · {xp} XP', { n: stat.count, xp: stat.total_xp })
                                                        : t('{n} exercices · {xp} XP', { n: stat.count, xp: stat.total_xp })
                                                    : t('À découvrir')}
                                            </p>
                                        </div>
                                        <div
                                            role="progressbar"
                                            aria-label={t('Réussite en {competence}', {
                                                competence: langue === 'de' ? t(skill.label) : t(skill.label).toLowerCase(),
                                            })}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={hasAttempts ? Math.round(percent) : 0}
                                            aria-valuetext={hasAttempts ? `${percent.toFixed(0)} %` : t('Aucun exercice terminé')}
                                            className="bg-muted mt-1 h-1.5 overflow-hidden rounded-full"
                                        >
                                            <div className={`h-full rounded-full ${skill.bar}`} style={{ width: `${hasAttempts ? percent : 0}%` }} />
                                        </div>
                                    </div>
                                    <p className="text-foreground w-12 shrink-0 text-right text-sm font-extrabold whitespace-nowrap tabular-nums">
                                        {hasAttempts ? `${percent.toFixed(0)} %` : '—'}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section aria-labelledby="recent-attempts-heading">
                    <div className="flex items-center justify-between gap-2 px-1">
                        <h2 id="recent-attempts-heading" className="text-foreground text-[15px] font-bold">
                            {t('Tes dernières séances')}
                        </h2>
                        <Link
                            href="/results/attempts"
                            className="text-primary-texte flex min-h-11 items-center gap-1.5 text-[13px] font-bold hover:underline"
                        >
                            <History className="size-4 shrink-0" aria-hidden="true" /> {t('Tout l’historique')}
                        </Link>
                    </div>
                    {recentAttempts.length === 0 ? (
                        <div className="border-border flex items-center gap-3 rounded-2xl border p-3">
                            {instanceCourante().mascotte ? (
                                <Illustration src="/illustrations/etats/premiere-lecon.webp" alt="" size={64} className="shrink-0" />
                            ) : (
                                <ArtIcon name="book" size={48} tone="blue" />
                            )}
                            <div>
                                <p className="text-foreground text-sm font-bold">{t('Ton histoire commence ici.')}</p>
                                <p className="text-muted-foreground mt-1 max-w-sm text-[13px] leading-snug">
                                    {t('Après chaque exercice, retrouve ton score et les points gagnés dans cet espace.')}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {shownAttempts.map((attempt) => (
                                <li key={attempt.id}>
                                    <AttemptRow attempt={attempt} compact />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}

/** Une séance en une ligne dense : format, examen et date, score, XP. */
export function AttemptRow({
    attempt,
    flag,
    sansDate = false,
    compact = false,
}: {
    attempt: ExerciseAttempt;
    flag?: React.ReactNode;
    sansDate?: boolean;
    compact?: boolean;
}) {
    const { t, locale } = useT();
    const percent = accuracy(attempt.accuracy_percent);
    // Le type en français, court (« QCM », « Article ») ; le titre de l'exercice s'il en a un.
    const typeRecord = attempt.exercise?.exercise_type;
    const typeLong = typeRecord
        ? libelleDuType({ slug: typeRecord.slug, component_key: typeRecord.component_key, name: typeRecord.name })
        : 'Exercice';
    const type = t(typeLong === 'Questions à choix multiples' ? 'QCM' : typeLong);
    const contenu = attempt.exercise?.content as { title?: unknown } | null | undefined;
    const titre = typeof contenu?.title === 'string' && contenu.title.trim() ? contenu.title.trim() : t(typeLong);
    // Les titres du catalogue commencent souvent par l’examen et le numéro de la partie.
    const sujet = compact && titre.includes(' · ') ? titre.split(' — ').pop() || titre : titre;
    const isGraded = attempt.accuracy_percent !== null && attempt.accuracy_percent !== undefined;
    return (
        <Link
            href={route('results.attempt', attempt.id)}
            className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 items-center gap-3 px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
        >
            <div className="min-w-0 flex-1">
                <p title={titre} className="text-foreground text-[15px] leading-tight font-bold [overflow-wrap:anywhere]">
                    {sujet}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs [overflow-wrap:anywhere]">
                    {flag}
                    {[
                        titre !== type ? type : null,
                        compact ? null : attempt.exercise?.exam?.name,
                        sansDate ? null : new Date(attempt.created_at).toLocaleDateString(locale),
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                    {' · '}
                    <span className="font-semibold whitespace-nowrap text-amber-700 dark:text-amber-300">+{attempt.xp_earned} XP</span>
                </p>
            </div>
            <span
                className={`shrink-0 rounded-lg px-2 py-1 text-xs font-black ${!isGraded ? 'bg-muted text-muted-foreground' : percent >= 80 ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200'}`}
            >
                {isGraded ? `${percent.toFixed(0)} %` : t('En attente')}
            </span>
            <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
    );
}
