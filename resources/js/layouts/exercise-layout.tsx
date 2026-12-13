import { useApparenceEnregistree } from '@/hooks/use-appearance';
import { Head, Link, router } from '@inertiajs/react';
import { X } from 'lucide-react';
import { createContext, PropsWithChildren, useContext, useMemo, useState } from 'react';

interface ExerciseLayoutProps {
    title: string;
    examName?: string;
    backUrl?: string;
    /** Essai sans compte : une pastille « Essai » et le lien vers l'inscription. */
    essai?: boolean;
}

interface Progression {
    current: number;
    total: number;
}

/**
 * La progression est tenue par le lecteur mais affichee dans l'en-tete collant :
 * le lecteur la confie a ce contexte. Hors de cette mise en page, il l'affiche
 * lui-meme.
 */
const ProgressionContext = createContext<((p: Progression | null) => void) | null>(null);

/** L'emplacement du minuteur dans la barre du haut (le lecteur y rend le sien par un portail). */
const EmplacementOutilsContext = createContext<HTMLElement | null>(null);

export function useProgressionDansLEntete() {
    return useContext(ProgressionContext);
}

export function useEmplacementOutilsDeLEntete() {
    return useContext(EmplacementOutilsContext);
}

/**
 * La barre du haut du lecteur d'exercices, sur le modele de la seance de cours :
 * une ligne de 44 px (fermer, titre, « 2/4 », minuteur) et une progression de
 * 4 px sur toute la largeur. Le nom de l'examen ne s'affiche que sur grand ecran :
 * sur telephone, chaque ligne gagnee remonte la question.
 */
export default function ExerciseLayout({ title, examName, backUrl = '/practice', essai = false, children }: PropsWithChildren<ExerciseLayoutProps>) {
    const [progression, setProgression] = useState<Progression | null>(null);
    const [outils, setOutils] = useState<HTMLElement | null>(null);
    const fournir = useMemo(() => setProgression, []);
    useApparenceEnregistree();
    const pourcent = progression && progression.total > 0 ? Math.min(100, (progression.current / progression.total) * 100) : 0;

    return (
        <>
            <Head title={title} />
            {/* Hauteur d'ecran en style en ligne : la barre d'actions du lecteur se
                pose en bas de l'ecran meme quand la question est courte. */}
            <div className="palette-lecteur bg-background flex flex-col" style={{ minHeight: '100dvh' }}>
                <header className="border-border/70 bg-background/95 sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                    <div className="mx-auto flex h-11 max-w-6xl items-center gap-1 px-1 sm:h-14 sm:gap-2 sm:px-4">
                        <button
                            type="button"
                            aria-label="Quitter l’exercice"
                            onClick={() => router.visit(backUrl)}
                            className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </button>
                        <div className="min-w-0 flex-1">
                            <h1 className="truncate text-[15px] leading-tight font-semibold">{title}</h1>
                            {examName && <p className="text-muted-foreground hidden truncate text-[13px] leading-tight sm:block">{examName}</p>}
                        </div>
                        {progression && (
                            <span className="text-muted-foreground shrink-0 px-1 text-[13px] font-medium tabular-nums" aria-hidden="true">
                                {progression.current}/{progression.total}
                            </span>
                        )}
                        <div ref={setOutils} className="flex shrink-0 items-center empty:hidden" />
                        {essai && (
                            <div className="flex shrink-0 items-center gap-2 pr-2">
                                <span className="rounded-full bg-[var(--essai)] px-2.5 py-1 text-[13px] font-bold text-[var(--sur-essai)]">
                                    Essai
                                </span>
                                <Link
                                    href={route('register')}
                                    className="text-primary-texte focus-visible:ring-ring hidden min-h-11 items-center rounded-full px-3 text-[14px] font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none sm:inline-flex"
                                >
                                    Crée un compte
                                </Link>
                            </div>
                        )}
                    </div>
                    {progression && (
                        <div className="mx-auto max-w-6xl px-3 pb-2 sm:px-4">
                            <span aria-live="polite" className="sr-only">
                                Question {progression.current}/{progression.total}
                            </span>
                            <div
                                role="progressbar"
                                aria-label="Progression dans l’exercice"
                                aria-valuemin={0}
                                aria-valuemax={progression.total}
                                aria-valuenow={progression.current}
                                aria-valuetext={`Question ${progression.current} sur ${progression.total}`}
                                className="bg-muted h-1 overflow-hidden rounded-full"
                            >
                                <div
                                    className="bg-primary h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
                                    style={{ width: `${pourcent}%` }}
                                />
                            </div>
                        </div>
                    )}
                </header>

                {essai && (
                    <p className="text-muted-foreground mx-auto w-full max-w-6xl px-4 pt-2 text-[13px]">
                        <span className="sm:hidden">Rien n’est enregistré.</span>
                        <span className="hidden sm:inline">Tes réponses sont corrigées, pas enregistrées.</span>{' '}
                        <Link
                            href={route('register')}
                            className="text-primary-texte font-semibold underline underline-offset-4 sm:no-underline sm:hover:underline"
                        >
                            Crée un compte
                        </Link>{' '}
                        <span className="hidden sm:inline">pour suivre ta progression.</span>
                        <span className="sm:hidden">pour garder tes progrès.</span>
                    </p>
                )}

                {/* La barre d'actions du lecteur est fixe en bas sur telephone : le
                    lecteur reserve lui-meme sa hauteur sous le contenu. */}
                <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-3 sm:pt-4 lg:pb-6">
                    <EmplacementOutilsContext.Provider value={outils}>
                        <ProgressionContext.Provider value={fournir}>{children}</ProgressionContext.Provider>
                    </EmplacementOutilsContext.Provider>
                </main>
            </div>
        </>
    );
}
