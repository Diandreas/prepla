import { Illustration } from '@/components/illustration';
import AppLayout from '@/layouts/app-layout';
import { instanceCourante } from '@/lib/instance';
import type { ExerciseAttempt } from '@/types';
import { Head, Link } from '@inertiajs/react';
import * as Flags from 'country-flag-icons/react/3x2';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { AttemptRow } from './index';

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map((c) => c.codePointAt(0)! - 0x1f1e6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImg({ flag, size = 16 }: { flag: string; size?: number }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) return <FlagComponent style={{ width: size, borderRadius: 2, display: 'inline-block', verticalAlign: 'middle' }} />;
    return <span>{flag}</span>;
}

interface Props {
    attempts: {
        data: ExerciseAttempt[];
        current_page: number;
        last_page: number;
        next_page_url: string | null;
        prev_page_url: string | null;
    };
}

export default function Attempts({ attempts }: Props) {
    return (
        <AppLayout>
            <Head title="Mes tentatives" />
            <div className="mx-auto max-w-3xl space-y-3 px-4 pt-3 pb-6 md:py-6">
                <div className="flex items-center gap-1">
                    <Link
                        href={route('results.index')}
                        aria-label="Retour aux résultats"
                        className="hover:bg-muted focus-visible:ring-ring -ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                    </Link>
                    <h1 className="text-foreground min-w-0 flex-1 text-lg font-extrabold">Mes tentatives</h1>
                    {attempts.last_page > 1 && (
                        <span className="text-muted-foreground text-xs font-semibold">
                            Page {attempts.current_page} / {attempts.last_page}
                        </span>
                    )}
                </div>

                {attempts.data.length === 0 ? (
                    <div className="border-border flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center">
                        {instanceCourante().mascotte ? (
                            <Illustration src="/illustrations/etats/carnet-vide.webp" alt="" size={112} className="mb-3" />
                        ) : (
                            <img src="/icons/tasks.png" alt="" width={48} height={48} className="mb-4 opacity-40" style={{ objectFit: 'contain' }} />
                        )}
                        <p className="text-foreground text-base font-bold">Aucune tentative pour le moment</p>
                        <p className="text-muted-foreground mt-1 text-sm">Complète des exercices pour voir tes résultats ici.</p>
                        <Link
                            href={route('practice.index')}
                            className="bg-primary text-primary-foreground mt-5 inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-bold transition-opacity hover:opacity-90"
                        >
                            Commencer à pratiquer
                        </Link>
                    </div>
                ) : (
                    <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                        {attempts.data.map((attempt) => (
                            <li key={attempt.id}>
                                <AttemptRow
                                    attempt={attempt}
                                    flag={
                                        attempt.exercise?.exam?.language?.flag ? (
                                            <span className="mr-1">
                                                <FlagImg flag={attempt.exercise.exam.language.flag} size={14} />
                                            </span>
                                        ) : null
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                )}

                {/* Pagination */}
                {attempts.last_page > 1 && (
                    <nav aria-label="Pages" className="grid grid-cols-2 gap-2">
                        {attempts.prev_page_url ? (
                            <Link
                                href={attempts.prev_page_url}
                                className="border-border hover:bg-muted inline-flex h-11 items-center justify-center gap-1 rounded-xl border text-sm font-bold"
                            >
                                <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Précédent
                            </Link>
                        ) : (
                            <span />
                        )}
                        {attempts.next_page_url && (
                            <Link
                                href={attempts.next_page_url}
                                className="border-border hover:bg-muted inline-flex h-11 items-center justify-center gap-1 rounded-xl border text-sm font-bold"
                            >
                                Suivant <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        )}
                    </nav>
                )}
            </div>
        </AppLayout>
    );
}
