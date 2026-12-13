import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useT } from '@/lib/i18n/traduire';
import AppLayout from '@/layouts/app-layout';
import type { UserProfile } from '@/types';

function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain' }} />;
}

interface Props {
    profile: UserProfile | null;
    totalAttempts: number;
    totalTime: number;
    avgAccuracy: number;
}

/** Six chiffres en grille 2x3 : tout tient dans le premier écran du téléphone. */
export default function Stats({ profile, totalAttempts, totalTime, avgAccuracy }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    const hours = Math.floor((totalTime ?? 0) / 3600);
    const minutes = Math.floor(((totalTime ?? 0) % 3600) / 60);
    const tuiles = [
        { icone: 'zap', valeur: profile?.xp_total ?? 0, libelle: t('mes_stats.xp') },
        { icone: 'flame', valeur: profile?.serie_effective ?? 0, libelle: t('mes_stats.serie') },
        { icone: 'target', valeur: profile?.current_level ?? '—', libelle: t('mes_stats.niveau') },
        { icone: 'trending-up', valeur: `${avgAccuracy} %`, libelle: t('mes_stats.reussite') },
        { icone: 'award', valeur: totalAttempts, libelle: t('mes_stats.exercices') },
        { icone: 'clock', valeur: hours > 0 ? tr('{h} h {m} min', { h: hours, m: minutes }) : tr('{m} min', { m: minutes }), libelle: t('mes_stats.temps') },
    ];

    return (
        <AppLayout>
            <Head title={t('mes_stats.title')} />
            <div className="mx-auto max-w-3xl space-y-4 px-4 pt-4 pb-6 md:p-6">
                <div>
                    <h1 className="text-xl font-bold tracking-tight md:text-2xl">{t('mes_stats.title')}</h1>
                    <p className="text-sm text-muted-foreground">{t('mes_stats.subtitle')}</p>
                </div>
                <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
                    {tuiles.map((tuile) => (
                        <li key={tuile.icone} className="flex min-h-[72px] items-center gap-3 rounded-2xl border border-border/70 bg-card p-3">
                            <Icon name={tuile.icone} size={28} className="shrink-0" />
                            <div className="min-w-0">
                                <p className="truncate text-xl font-bold leading-tight">{tuile.valeur}</p>
                                <p className="text-[13px] leading-snug text-muted-foreground">{tuile.libelle}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </AppLayout>
    );
}
