import { ArrowRight, ChevronRight, X } from '@/components/prepla-icons';
import { Renard } from '@/components/renard';
import { StudyHeading } from '@/components/study-heading';
import { ToolSkillIcon } from '@/components/tools-sheet';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { competence } from '@/lib/suivi';
import { nomDuType } from '@/lib/types-exercice';
import type { ExamRecord, ExerciseRecord } from '@/types';
import { Head, Link, router } from '@inertiajs/react';

interface Props {
    exercises: ExerciseRecord[];
    exam: ExamRecord;
    difficulty: string;
}

export default function BatchResults({ exercises, exam, difficulty }: Props) {
    const { t } = useT();
    const total = exercises.length;
    const premier = exercises[0];
    const resume = [
        total > 1 ? t('{n} exercices', { n: total }) : t('{n} exercice', { n: total }),
        exam?.name,
        difficulty ? t('Niveau {niveau}', { niveau: difficulty }) : null,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <AppLayout focusMode>
            <Head title={t('Tes exercices sont prêts')} />

            {/* Barre haute fine : fermer, titre. */}
            <header className="study-bar study-bar-tools border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                    <Link
                        href={route('ai-tools.generator')}
                        aria-label={t('Retour au générateur')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </Link>
                    <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t('Créer des exercices')}</p>
                    <span className="size-11 shrink-0" aria-hidden="true" />
                </div>
            </header>

            <main className="text-foreground mx-auto max-w-2xl space-y-4 px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
                <StudyHeading
                    page="tools"
                    title={total > 0 ? t('Tes exercices sont prêts') : t('Aucun exercice créé')}
                    subtitle={total > 0 ? resume : t('La création n’a pas abouti. Réessaie dans quelques instants.')}
                    guide={<Renard pose={total > 0 ? 'bravo' : 'encourage'} size={68} decoratif className="mx-0 size-[68px] shrink-0" />}
                />

                {total > 0 && (
                    <ul className="border-border divide-border bg-card divide-y overflow-hidden rounded-2xl border" aria-label={t('Tes exercices')}>
                        {exercises.map((ex) => {
                            const skill = ex.exercise_type?.skill_type ?? '';
                            const nbQuestions = ex.questions?.length ?? 0;
                            return (
                                <li key={ex.id} className="first:bg-primary/5 [.prepla-original_&]:first:bg-violet-500/10">
                                    <Link
                                        href={route('exercise.show', ex.id)}
                                        className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-[68px] items-center gap-3 px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                                    >
                                        <ToolSkillIcon skill={skill} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[15px] leading-tight font-bold">{t(nomDuType(ex.exercise_type))}</span>
                                            <span className="text-muted-foreground mt-0.5 block truncate text-[13px]">
                                                {[
                                                    competence(skill) ? t(competence(skill)!) : null,
                                                    nbQuestions > 1 ? t('{n} questions', { n: nbQuestions }) : t('{n} question', { n: nbQuestions }),
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </span>
                                        </span>
                                        {ex.id === premier?.id ? (
                                            <span className="bg-primary text-primary-foreground grid size-8 shrink-0 place-items-center rounded-full [.prepla-original_&]:bg-violet-700 [.prepla-original_&]:text-white">
                                                <ArrowRight className="size-4" aria-hidden="true" />
                                            </span>
                                        ) : (
                                            <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </main>

            {/* Barre d'action collée en bas : l'action secondaire courte, la principale en pleine largeur. */}
            <nav
                className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
                aria-label={t('Et maintenant ?')}
            >
                <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    <Link
                        href={route('ai-tools.generator')}
                        className={`border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-12 items-center justify-center rounded-xl border px-4 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${premier ? 'shrink-0' : 'flex-1'}`}
                    >
                        <span className="sm:hidden">{t('Retour')}</span>
                        <span className="hidden sm:inline">{t('Retour au générateur')}</span>
                    </Link>
                    {premier && (
                        <button
                            type="button"
                            data-action-principale
                            onClick={() => router.visit(route('exercise.show', premier.id))}
                            className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <span className="truncate">{t('Commencer le premier')}</span>
                            <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </nav>
        </AppLayout>
    );
}
