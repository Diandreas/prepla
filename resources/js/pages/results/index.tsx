import { MontrealBanner } from '@/components/montreal-banner';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ChevronRight, History, Sparkles } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { ArtIcon } from '@/components/art-icon';
import { Illustration } from '@/components/illustration';
import { instanceCourante } from '@/lib/instance';
import { useT } from '@/lib/i18n/traduire';
import type { UserProfile, ExerciseAttempt } from '@/types';
import { libelleDuType } from '@/lib/createur-exercices';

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
    const activeSkills = skills.filter(skill => Number(skillStats[skill.key]?.count) > 0);
    const nextSkill = activeSkills.length < skills.length
        ? skills.find(skill => !Number(skillStats[skill.key]?.count))
        : [...skills].sort((a, b) => accuracy(skillStats[a.key]?.avg_accuracy) - accuracy(skillStats[b.key]?.avg_accuracy))[0];

    // Les cinq dernières suffisent ici : l'historique complet a sa page.
    const shownAttempts = recentAttempts.slice(0, 5);

    return (
        <AppLayout>
            <Head title={t('Résultats')} />
            <div className="mx-auto max-w-3xl space-y-5 px-4 pt-3 pb-6 sm:space-y-6 sm:py-8">
                <MontrealBanner page="results" pose={totalAttempts > 0 ? 'bravo' : 'encourage'}>
                    <h1>{t('Ton carnet de progression')}</h1>
                </MontrealBanner>
                {totalAttempts > 0 ? (
                    <section aria-label={t('En bref')} className="border-border grid grid-cols-3 divide-x divide-border rounded-2xl border">
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-foreground text-xl leading-tight font-black">{totalAttempts}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{totalAttempts === 1 ? t('exercice') : t('exercices')}</p>
                        </div>
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-foreground text-xl leading-tight font-black">{Number(profile?.xp_total ?? 0).toLocaleString(locale)}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{t('XP gagnés')}</p>
                        </div>
                        {profile?.current_level ? (
                            <Link
                                href={`${route('niveaux')}#${profile.current_level}`}
                                className="hover:bg-muted/50 focus-visible:ring-ring rounded-r-2xl px-2 py-2.5 text-center focus-visible:ring-2 focus-visible:outline-none"
                                aria-label={t('Ton niveau : {niveau} — ce qu’il veut dire (CECRL)', { niveau: profile.current_level })}
                            >
                                <p className="text-primary-texte text-xl leading-tight font-black">{profile.current_level}</p>
                                <p className="text-muted-foreground text-xs font-semibold underline-offset-2">{t('niveau CECRL ›')}</p>
                            </Link>
                        ) : (
                            <div className="px-2 py-2.5 text-center">
                                <p className="text-foreground text-xl leading-tight font-black">{activeSkills.length}<span className="text-muted-foreground text-sm"> / 4</span></p>
                                <p className="text-muted-foreground text-xs font-semibold">{t('compétences')}</p>
                            </div>
                        )}
                    </section>
                ) : (
                    // Rien encore : la mascotte encourage.
                    <section className="flex items-center gap-3">
                        <div className="min-w-0">
                            <p className="text-foreground text-lg leading-tight font-black">{t('Le premier pas compte.')}</p>
                            <p className="text-muted-foreground mt-1 text-sm leading-snug">{t('Termine un exercice pour découvrir tes points forts.')}</p>
                        </div>
                    </section>
                )}

                {/* L'action d'abord : le défi du jour passe avant les statistiques. */}
                {nextSkill && (
                    <div className="border-primary/25 bg-primary/5 flex items-center gap-3 rounded-2xl border p-3">
                        <Sparkles className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                        <p className="text-foreground min-w-0 flex-1 text-sm leading-snug">
                            <span className="font-bold">
                                {activeSkills.length < skills.length
                                    ? t('Découvre « {competence} »', { competence: t(nextSkill.label) })
                                    : t('Renforce « {competence} »', { competence: t(nextSkill.label) })}
                            </span>{' '}
                            <span className="text-muted-foreground">{t('avec une courte séance.')}</span>
                        </p>
                        <Link
                            href="/practice"
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {t('Pratiquer')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                )}

                <section aria-labelledby="skill-results-heading">
                    <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
                        <h2 id="skill-results-heading" className="text-muted-foreground text-xs font-bold tracking-wider uppercase">{t('Tes quatre compétences')}</h2>
                        <span className="text-muted-foreground text-xs">{t('réussite moyenne')}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                        {skills.map(skill => {
                            const stat = skillStats[skill.key];
                            const hasAttempts = Number(stat?.count) > 0;
                            const percent = accuracy(stat?.avg_accuracy);
                            return (
                                <div key={skill.key} className="border-border bg-card rounded-2xl border p-3">
                                    <div className="flex items-center gap-2">
                                        <ArtIcon name={skill.icon} tone={skill.tone} size={28} />
                                        <h3 className="text-foreground min-w-0 flex-1 truncate text-sm font-bold">{t(skill.label)}</h3>
                                        <p className="text-foreground text-base font-black">{hasAttempts ? `${percent.toFixed(0)} %` : '—'}</p>
                                    </div>
                                    <div
                                        role="progressbar"
                                        aria-label={t('Réussite en {competence}', { competence: langue === 'de' ? t(skill.label) : t(skill.label).toLowerCase() })}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuenow={hasAttempts ? Math.round(percent) : 0}
                                        aria-valuetext={hasAttempts ? `${percent.toFixed(0)} %` : t('Aucun exercice terminé')}
                                        className="bg-muted mt-2 h-1.5 overflow-hidden rounded-full"
                                    >
                                        <div className={`h-full rounded-full ${skill.bar}`} style={{ width: `${hasAttempts ? percent : 0}%` }} />
                                    </div>
                                    <p className="text-muted-foreground mt-1.5 truncate text-xs">
                                        {hasAttempts
                                            ? Number(stat.count) === 1
                                                ? t('{n} exercice · {xp} XP', { n: stat.count, xp: stat.total_xp })
                                                : t('{n} exercices · {xp} XP', { n: stat.count, xp: stat.total_xp })
                                            : t('À découvrir')}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section aria-labelledby="recent-attempts-heading">
                    <div className="mb-1 flex items-center justify-between gap-2 px-1">
                        <h2 id="recent-attempts-heading" className="text-muted-foreground text-xs font-bold tracking-wider uppercase">{t('Tes dernières séances')}</h2>
                        {recentAttempts.length > 0 && (
                            <Link href="/results/attempts" className="text-primary-texte flex min-h-11 items-center gap-1.5 text-sm font-bold hover:underline">
                                <History className="h-4 w-4" aria-hidden="true" /> {t('Tout l’historique')}
                            </Link>
                        )}
                    </div>
                    {recentAttempts.length === 0 ? (
                        <div className="border-border flex flex-col items-center rounded-2xl border px-5 py-6 text-center">
                            {instanceCourante().mascotte ? (
                                <Illustration src="/illustrations/etats/premiere-lecon.webp" alt="" size={96} className="mb-2" />
                            ) : (
                                <ArtIcon name="book" size={48} tone="blue" className="mb-3" />
                            )}
                            <p className="text-foreground font-bold">{t('Ton histoire commence ici.')}</p>
                            <p className="text-muted-foreground mt-1 max-w-sm text-sm leading-relaxed">{t('Après chaque exercice, retrouve ton score et les points gagnés dans cet espace.')}</p>
                        </div>
                    ) : (
                        <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {shownAttempts.map(attempt => (
                                <li key={attempt.id}>
                                    <AttemptRow attempt={attempt} />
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
export function AttemptRow({ attempt, flag, sansDate = false }: { attempt: ExerciseAttempt; flag?: React.ReactNode; sansDate?: boolean }) {
    const { t, locale } = useT();
    const percent = accuracy(attempt.accuracy_percent);
    // Le type en français, court (« QCM », « Article ») ; le titre de l'exercice s'il en a un.
    const typeRecord = attempt.exercise?.exercise_type;
    const typeLong = typeRecord ? libelleDuType({ slug: typeRecord.slug, component_key: typeRecord.component_key, name: typeRecord.name }) : 'Exercice';
    const type = t(typeLong === 'Questions à choix multiples' ? 'QCM' : typeLong);
    const contenu = attempt.exercise?.content as { title?: unknown } | null | undefined;
    const titre = typeof contenu?.title === 'string' && contenu.title.trim() ? contenu.title.trim() : t(typeLong);
    const isGraded = attempt.accuracy_percent !== null && attempt.accuracy_percent !== undefined;
    return (
        <Link
            href={route('results.attempt', attempt.id)}
            className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 items-center gap-3 px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
        >
            <div className="min-w-0 flex-1">
                <p className="text-foreground truncate text-[15px] leading-tight font-bold">{titre}</p>
                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                    {flag}
                    {[titre !== type ? type : null, attempt.exercise?.exam?.name, sansDate ? null : new Date(attempt.created_at).toLocaleDateString(locale)].filter(Boolean).join(' · ')}
                    {' · '}
                    <span className="font-semibold text-amber-700 dark:text-amber-300">+{attempt.xp_earned} XP</span>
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
