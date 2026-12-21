import { Illustration } from '@/components/illustration';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import type { LeaderboardEntry } from '@/types';
import { Trophy } from '@/components/prepla-icons';
import { useT } from '@/lib/i18n/traduire';

interface Props {
    entries: LeaderboardEntry[];
    currentUserId: number;
}

// Or, argent, bronze : la couleur du rang suffit, sans podium qui prend un demi-écran.
const medailles = [
    'bg-amber-400 text-amber-950',
    'bg-slate-300 text-slate-900',
    'bg-orange-400 text-orange-950',
];

export default function Leaderboard({ entries, currentUserId }: Props) {
    const monRang = entries.findIndex((entry) => entry.user_id === currentUserId);
    const { t } = useT();

    return (
        <AppLayout>
            <Head title={t('Classement')} />
            <div className="mx-auto max-w-2xl space-y-3 px-4 pt-3 pb-6 md:py-8">
                {/* « Classement » est deja dans l'en-tete : le titre reste pour les lecteurs d'ecran. */}
                <h1 className="sr-only">{t('Classement')}</h1>
                <div className="flex min-h-11 items-center justify-between gap-3 px-1">
                    <p className="text-muted-foreground text-[15px]">{t('XP gagnés cette semaine')}</p>
                    {monRang >= 0 && <p className="text-primary-texte text-[15px] font-bold">{t('Tu es n° {rang}', { rang: monRang + 1 })}</p>}
                </div>

                {entries.length === 0 ? (
                    <div className="space-y-2 px-4 py-8 text-center">
                        <Illustration src="/illustrations/etats/classement-vide.webp" alt={t('Un podium encore vide')} size={130} />
                        <p className="text-foreground text-base font-bold">{t('Personne encore cette semaine.')}</p>
                        <p className="text-muted-foreground text-[15px]">{t('Termine un exercice pour gagner des XP et entrer au classement.')}</p>
                    </div>
                ) : (
                    <ol className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                        {entries.map((entry, i) => {
                            const moi = entry.user_id === currentUserId;
                            return (
                                <li
                                    key={entry.id}
                                    aria-current={moi ? 'true' : undefined}
                                    className={`flex min-h-14 items-center gap-3 px-3 py-2 ${moi ? 'bg-primary/5' : ''}`}
                                >
                                    <span className={`w-6 text-center text-sm font-black tabular-nums ${i < 3 ? 'text-foreground' : 'text-muted-foreground'}`}>
                                        {i + 1}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${i < 3 ? medailles[i] : 'bg-muted text-foreground'}`}
                                    >
                                        {(entry.user?.name ?? 'U').charAt(0).toUpperCase()}
                                    </span>
                                    <span className="text-foreground min-w-0 flex-1 truncate text-[15px] font-bold">
                                        {entry.user?.name ?? t('Utilisateur')}
                                        {moi && <span className="text-primary-texte ml-1.5 text-sm font-bold">{t('(toi)')}</span>}
                                    </span>
                                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-black text-amber-700 tabular-nums dark:text-amber-300">
                                        <Trophy className="h-4 w-4" aria-hidden="true" />
                                        {entry.xp} XP
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                )}

                {entries.length > 0 && entries.length < 3 && (
                    <div className="flex items-center gap-3 px-1 pt-2">
                        <Illustration src="/illustrations/etats/classement-vide.webp" alt="" size={72} className="mx-0 shrink-0" />
                        <p className="text-muted-foreground text-[15px] leading-snug">
                            {t("À plusieurs, c'est plus motivant : invite ta classe à faire un exercice cette semaine.")}
                        </p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
