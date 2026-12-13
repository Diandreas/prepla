import { Illustration } from '@/components/illustration';
import AppLayout from '@/layouts/app-layout';
import type { LeaderboardEntry } from '@/types';
import { Head } from '@inertiajs/react';
import { Trophy } from 'lucide-react';

interface Props {
    entries: LeaderboardEntry[];
    currentUserId: number;
}

// Or, argent, bronze : la couleur du rang suffit, sans podium qui prend un demi-écran.
const medailles = ['bg-amber-400 text-amber-950', 'bg-slate-300 text-slate-900', 'bg-orange-400 text-orange-950'];

export default function Leaderboard({ entries, currentUserId }: Props) {
    const monRang = entries.findIndex((entry) => entry.user_id === currentUserId);

    return (
        <AppLayout>
            <Head title="Classement" />
            <div className="mx-auto max-w-2xl space-y-3 px-4 pt-3 pb-6 md:py-8">
                <div className="flex items-end justify-between gap-3 px-1">
                    <div>
                        <h1 className="text-foreground text-lg leading-tight font-extrabold md:text-2xl">Classement</h1>
                        <p className="text-muted-foreground text-sm">XP gagnés cette semaine</p>
                    </div>
                    {monRang >= 0 && (
                        <p className="text-primary-texte text-sm font-bold">
                            Tu es {monRang + 1}
                            <sup>{monRang === 0 ? 'er' : 'e'}</sup>
                        </p>
                    )}
                </div>

                {entries.length === 0 ? (
                    <div className="border-border space-y-2 rounded-2xl border px-4 py-8 text-center">
                        <Illustration src="/illustrations/etats/classement-vide.webp" alt="Un podium encore vide" size={130} />
                        <p className="text-foreground text-base font-bold">Personne encore cette semaine.</p>
                        <p className="text-muted-foreground text-sm">Termine un exercice pour gagner des XP et entrer au classement.</p>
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
                                    <span
                                        className={`w-6 text-center text-sm font-black tabular-nums ${i < 3 ? 'text-foreground' : 'text-muted-foreground'}`}
                                    >
                                        {i + 1}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${i < 3 ? medailles[i] : 'bg-muted text-foreground'}`}
                                    >
                                        {(entry.user?.name ?? 'U').charAt(0).toUpperCase()}
                                    </span>
                                    <span className="text-foreground min-w-0 flex-1 truncate text-[15px] font-bold">
                                        {entry.user?.name ?? 'Utilisateur'}
                                        {moi && <span className="text-primary-texte ml-1.5 text-xs font-bold">(toi)</span>}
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
            </div>
        </AppLayout>
    );
}
