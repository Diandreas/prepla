import { Head, Link } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useT } from '@/lib/i18n/traduire';
import AppLayout from '@/layouts/app-layout';
import { Renard } from '@/components/renard';
import type { AchievementRecord } from '@/types';
import { Illustration } from '@/components/illustration';
import { instanceCourante } from '@/lib/instance';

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
    const { t: tr } = useT();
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
                    {/* « 0 sur 0 débloqués » ne disait rien : le compteur n'apparaît qu'avec des badges. */}
                    {achievements.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                            {t('achievements.unlocked', '{{earned}} sur {{total}} débloqués', { earned: earnedIds.length, total: achievements.length })}
                        </p>
                    )}
                </div>

                {achievements.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-6 text-center">
                        <Renard pose="encourage" size={120} decoratif className="h-28 w-28" />
                        <p className="max-w-xs text-[15px] text-muted-foreground">{t('achievements.empty')}</p>
                        <Link
                            href={route('practice.index')}
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring mt-3 flex h-12 w-full max-w-sm items-center justify-center rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {tr('Faire un exercice')}
                        </Link>
                    </div>
                ) : (
                <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card lg:grid lg:grid-cols-2 lg:divide-y-0">
                    {ordonnes.map((achievement) => {
                        const earned = earnedIds.includes(achievement.id);
                        return (
                            <li key={achievement.id} className="flex min-h-16 items-center gap-3 px-3 py-2 lg:border-b lg:border-border/70">
                                {instanceCourante().mascotte && MEDAILLES[achievement.slug] ? (
                                    <Illustration src={MEDAILLES[achievement.slug]} alt="" size={44} className={`mx-0 h-11 w-11 shrink-0 ${earned ? '' : 'opacity-60 grayscale'}`} />
                                ) : (
                                    <div className={`flex size-11 shrink-0 items-center justify-center rounded-full ${earned ? 'bg-primary/10' : 'bg-muted'}`}>
                                        <img src={earned ? '/icons/check-circle.png' : '/icons/shield.png'} alt="" width={20} height={20} style={{ objectFit: 'contain' }} className={earned ? '' : 'opacity-60 grayscale'} />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className={`text-[15px] font-semibold ${earned ? 'text-foreground' : 'text-muted-foreground'}`}>{nom(achievement)}</p>
                                    <p className="text-[13px] leading-snug text-muted-foreground">{description(achievement)}</p>
                                </div>
                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${earned ? 'bg-primary/10 text-primary-texte' : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300'}`}>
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
