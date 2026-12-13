import { Illustration } from '@/components/illustration';
import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { instanceCourante } from '@/lib/instance';
import type { AchievementRecord } from '@/types';
import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';

// La medaille de chaque badge ; un badge sans medaille garde son icone.
const MEDAILLES: Record<string, string> = {
    'first-exercise': '/illustrations/badges/premier-pas.webp',
    'ten-exercises': '/illustrations/badges/premier-pas.webp',
    'streak-3': '/illustrations/badges/serie-7j.webp',
    'streak-7': '/illustrations/badges/serie-7j.webp',
    'streak-30': '/illustrations/badges/serie-30j.webp',
    'perfect-score': '/illustrations/badges/examen-blanc.webp',
    'speed-demon': '/illustrations/badges/examen-blanc.webp',
    'fifty-exercises': '/illustrations/badges/niveau-gagne.webp',
    'hundred-exercises': '/illustrations/badges/niveau-gagne.webp',
    'xp-1000': '/illustrations/badges/niveau-gagne.webp',
    'xp-10000': '/illustrations/badges/niveau-gagne.webp',
    'all-skills': '/illustrations/badges/niveau-gagne.webp',
};

interface Props {
    achievements: AchievementRecord[];
    earnedIds: number[];
}

export default function Achievements({ achievements, earnedIds }: Props) {
    const { t } = useTranslation();
    // Les badges sont enregistres en anglais : on les traduit par leur slug, et
    // un badge ajoute plus tard sans traduction garde son texte d'origine.
    const nom = (a: AchievementRecord) => t(`achievements.badges.${a.slug}.name`, a.name);
    const description = (a: AchievementRecord) => t(`achievements.badges.${a.slug}.description`, a.description);

    const ordonnes = [...achievements].sort((x, y) => Number(earnedIds.includes(y.id)) - Number(earnedIds.includes(x.id)));

    // Une liste dense (une ligne par badge, les gagnes d'abord) plutot qu'une
    // carte par badge ; sans badge du tout, le renard l'explique.
    return (
        <AppLayout>
            <Head title={t('achievements.title', 'Mes badges')} />
            <div className="mx-auto max-w-3xl space-y-4 px-4 pt-4 pb-6 md:p-6">
                <div>
                    <h1 className="text-xl font-bold tracking-tight md:text-2xl">{t('achievements.title', 'Mes badges')}</h1>
                    <p className="text-muted-foreground text-sm">
                        {t('achievements.unlocked', '{{earned}} sur {{total}} débloqués', { earned: earnedIds.length, total: achievements.length })}
                    </p>
                </div>

                {achievements.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-6 text-center">
                        <Renard pose="encourage" size={120} decoratif className="h-28 w-28" />
                        <p className="text-muted-foreground max-w-xs text-[15px]">{t('achievements.empty')}</p>
                    </div>
                ) : (
                    <ul className="divide-border/70 border-border/70 bg-card divide-y overflow-hidden rounded-2xl border lg:grid lg:grid-cols-2 lg:divide-y-0">
                        {ordonnes.map((achievement) => {
                            const earned = earnedIds.includes(achievement.id);
                            return (
                                <li key={achievement.id} className="lg:border-border/70 flex min-h-16 items-center gap-3 px-3 py-2 lg:border-b">
                                    {instanceCourante().mascotte && MEDAILLES[achievement.slug] ? (
                                        <Illustration
                                            src={MEDAILLES[achievement.slug]}
                                            alt=""
                                            size={44}
                                            className={`mx-0 h-11 w-11 shrink-0 ${earned ? '' : 'opacity-60 grayscale'}`}
                                        />
                                    ) : (
                                        <div
                                            className={`flex size-11 shrink-0 items-center justify-center rounded-full ${earned ? 'bg-primary/10' : 'bg-muted'}`}
                                        >
                                            <img
                                                src={earned ? '/icons/check-circle.png' : '/icons/shield.png'}
                                                alt=""
                                                width={20}
                                                height={20}
                                                style={{ objectFit: 'contain' }}
                                                className={earned ? '' : 'opacity-60 grayscale'}
                                            />
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <p className={`text-[15px] font-semibold ${earned ? 'text-foreground' : 'text-muted-foreground'}`}>
                                            {nom(achievement)}
                                        </p>
                                        <p className="text-muted-foreground text-[13px] leading-snug">{description(achievement)}</p>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${earned ? 'bg-primary/10 text-primary-texte' : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300'}`}
                                    >
                                        +{achievement.xp_reward} XP
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </AppLayout>
    );
}
