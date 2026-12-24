import { ArtIcon } from '@/components/art-icon';
import { ChevronRight } from '@/components/prepla-icons';
import { Renard } from '@/components/renard';
import { StudyHeading } from '@/components/study-heading';
import { ToolSkillIcon } from '@/components/tools-sheet';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { competence, ilYA } from '@/lib/suivi';
import { nomDuType } from '@/lib/types-exercice';
import type { ExerciseAttempt, UserProfile } from '@/types';
import { Head, Link } from '@inertiajs/react';

interface Props {
    profile: UserProfile | null;
    recentAttempts: ExerciseAttempt[];
}

/** Le pourcentage d'une tentative, ou null si elle n'est pas (encore) notée. */
function pourcentage(attempt: ExerciseAttempt): number | null {
    if (attempt.accuracy_percent === null || attempt.accuracy_percent === undefined) return null;
    const n = Number(attempt.accuracy_percent);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
}

function couleurScore(p: number | null): string {
    if (p === null) return 'bg-muted text-muted-foreground';
    if (p >= 80) return 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200';
    if (p >= 50) return 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200';
    return 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200';
}

const ligne =
    'hover:bg-muted/50 focus-visible:ring-ring flex items-center gap-3 px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset';

export default function Recommendations({ profile, recentAttempts }: Props) {
    const { t } = useT();
    const notees = recentAttempts.map((a) => ({ a, p: pourcentage(a) })).filter((x): x is { a: ExerciseAttempt; p: number } => x.p !== null);
    // Pas de « NaN % » : sans tentative notée, on affiche un tiret.
    const moyenne = notees.length > 0 ? notees.reduce((s, x) => s + x.p, 0) / notees.length : null;

    // Les conseils : les types d'exercice les moins réussis, du plus faible au moins faible.
    const parType = new Map<number, { attempt: ExerciseAttempt; total: number; nb: number }>();
    for (const { a, p } of notees) {
        const typeId = a.exercise?.exercise_type_id;
        if (!typeId || !a.exercise?.exam_id) continue;
        const cur = parType.get(typeId) ?? { attempt: a, total: 0, nb: 0 };
        cur.total += p;
        cur.nb += 1;
        parType.set(typeId, cur);
    }
    const conseils = [...parType.values()]
        .map((x) => ({ ...x, moyenne: x.total / x.nb }))
        .filter((x) => x.moyenne < 80)
        .sort((a, b) => a.moyenne - b.moyenne)
        .slice(0, 3);

    const dernieres = recentAttempts.slice(0, 5);

    return (
        <AppLayout>
            <Head title={t('Mes conseils')} />
            <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pt-3 pb-6 sm:py-5">
                <div className="bg-card ring-border overflow-hidden rounded-2xl shadow-sm ring-1">
                    <StudyHeading
                        page="tools"
                        className="rounded-b-none! p-3 [.prepla-original_&]:p-0!"
                        title={t('Mes conseils')}
                        subtitle={t('D’après tes derniers exercices.')}
                    />

                    {/* Les chiffres en une bande, comme sur la page Résultats. */}
                    <section aria-label={t('En bref')} className="border-border divide-border grid grid-cols-3 divide-x">
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-primary-texte text-xl leading-tight font-black">{profile?.current_level ?? '—'}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{t('niveau')}</p>
                        </div>
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-foreground text-xl leading-tight font-black">
                                {moyenne === null ? '—' : t('{n} %', { n: Math.round(moyenne) })}
                            </p>
                            <p className="text-muted-foreground text-xs font-semibold">{t('réussite')}</p>
                        </div>
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-foreground text-xl leading-tight font-black">{recentAttempts.length}</p>
                            <p className="text-muted-foreground text-xs font-semibold">
                                {recentAttempts.length > 1 ? t('exercices récents') : t('exercice récent')}
                            </p>
                        </div>
                    </section>
                </div>
                <section aria-labelledby="conseils-titre">
                    <h2 id="conseils-titre" className="text-foreground mb-2 px-1 text-[15px] font-extrabold">
                        {t('Ce que je te conseille')}
                    </h2>
                    {recentAttempts.length === 0 ? (
                        <div className="flex items-center gap-3">
                            <Renard pose="encourage" size={64} decoratif className="mx-0 h-16 w-16 shrink-0 drop-shadow-none" />
                            <div className="min-w-0">
                                <p className="text-foreground text-[15px] leading-snug font-semibold">{t('Fais quelques exercices d’abord.')}</p>
                                <p className="text-muted-foreground mt-0.5 text-sm leading-snug">
                                    {t('Je verrai ce qui te réussit et ce qu’il faut retravailler.')}
                                </p>
                                <Link
                                    href="/practice"
                                    className="text-primary-texte mt-1 inline-flex min-h-11 items-center gap-1 text-[15px] font-bold hover:underline"
                                >
                                    {t('Pratiquer')} <ChevronRight className="size-4" aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <ul className="border-border divide-border bg-card divide-y overflow-hidden rounded-2xl border">
                            {conseils.length > 0 ? (
                                conseils.map(({ attempt, moyenne: m, nb }) => {
                                    const skill = attempt.exercise?.exercise_type?.skill_type ?? '';
                                    return (
                                        <li key={attempt.exercise?.exercise_type_id}>
                                            <Link
                                                href={route('practice.drill.type', [attempt.exercise!.exam_id, attempt.exercise!.exercise_type_id])}
                                                className={`${ligne} min-h-16`}
                                            >
                                                <ToolSkillIcon skill={skill} />
                                                <span className="min-w-0 flex-1">
                                                    <span className="text-foreground block text-[15px] leading-tight font-bold">
                                                        {t(nomDuType(attempt.exercise?.exercise_type))}
                                                    </span>
                                                    <span className="text-muted-foreground mt-0.5 block text-[13px]">
                                                        {[
                                                            competence(skill) ? t(competence(skill)!) : null,
                                                            nb > 1
                                                                ? t('{n} % de réussite sur {nb} essais', { n: Math.round(m), nb })
                                                                : t('{n} % de réussite sur {nb} essai', { n: Math.round(m), nb }),
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' · ')}
                                                    </span>
                                                    <span aria-hidden="true" className="bg-muted mt-2 block h-1.5 overflow-hidden rounded-full">
                                                        <span
                                                            className="bg-primary block h-full rounded-full [.prepla-original_&]:bg-violet-500"
                                                            style={{ width: `${m}%` }}
                                                        />
                                                    </span>
                                                </span>
                                                <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                                            </Link>
                                        </li>
                                    );
                                })
                            ) : (
                                <li>
                                    <Link href="/dashboard" className={`${ligne} min-h-16`}>
                                        <ArtIcon name="star" size={40} tone="amber" className="shrink-0" />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block truncate text-[15px] leading-tight font-semibold">
                                                {t('Continue ton parcours')}
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block truncate text-[13px]">
                                                {notees.length > 0
                                                    ? t('Tes derniers exercices sont bien réussis')
                                                    : t('Tes exercices attendent leur note')}
                                            </span>
                                        </span>
                                        <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                                    </Link>
                                </li>
                            )}
                        </ul>
                    )}
                </section>

                {dernieres.length > 0 && (
                    <section aria-labelledby="dernieres-titre">
                        <div className="mb-1 flex items-center justify-between gap-2 px-1">
                            <h2 id="dernieres-titre" className="text-foreground text-[15px] font-extrabold">
                                {t('Dernières tentatives')}
                            </h2>
                            <Link href="/results" className="text-primary-texte flex min-h-11 items-center text-sm font-bold hover:underline">
                                {t('Tout voir')}
                            </Link>
                        </div>
                        <ul className="border-border divide-border bg-card divide-y overflow-hidden rounded-2xl border">
                            {dernieres.map((attempt) => {
                                const p = pourcentage(attempt);
                                return (
                                    <li key={attempt.id}>
                                        <Link href={route('results.attempt', attempt.id)} className={`${ligne} min-h-14`}>
                                            <ToolSkillIcon skill={attempt.exercise?.exercise_type?.skill_type ?? ''} size={32} />
                                            <span className="min-w-0 flex-1">
                                                <span className="text-foreground block truncate text-[15px] leading-tight font-semibold">
                                                    {t(nomDuType(attempt.exercise?.exercise_type))}
                                                </span>
                                                <span className="text-muted-foreground mt-0.5 block truncate text-[13px] first-letter:uppercase">
                                                    {ilYA(attempt.created_at)}
                                                </span>
                                            </span>
                                            <span className={`shrink-0 rounded-lg px-2 py-1 text-[13px] font-bold tabular-nums ${couleurScore(p)}`}>
                                                {p === null ? t('En attente') : t('{n} %', { n: Math.round(p) })}
                                            </span>
                                            <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
