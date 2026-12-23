import { Head, Link, router } from '@inertiajs/react';
import { X } from '@/components/prepla-icons';
import { createContext, PropsWithChildren, useContext, useMemo, useState } from 'react';
import { useApparenceEnregistree } from '@/hooks/use-appearance';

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
export default function ExerciseLayout({
    title,
    examName,
    backUrl = '/practice',
    essai = false,
    children,
}: PropsWithChildren<ExerciseLayoutProps>) {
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
            <div className="palette-lecteur flex flex-col bg-background" style={{ minHeight: '100dvh' }}>
                <header className="study-bar sticky top-0 z-30 border-b border-border/70 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                    <div className="mx-auto flex h-11 max-w-6xl items-center gap-1 px-1 sm:h-14 sm:gap-2 sm:px-4">
                        <button
                            type="button"
                            aria-label="Quitter l’exercice"
                            onClick={() => router.visit(backUrl)}
                            className="grid size-11 shrink-0 place-items-center rounded-full text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </button>
                        <div className="min-w-0 flex-1">
                            <h1 className="truncate text-[15px] font-semibold leading-tight">{title}</h1>
                            {examName && <p className="hidden truncate text-[13px] leading-tight text-muted-foreground sm:block">{examName}</p>}
                        </div>
                        {progression && (
                            <span className="shrink-0 px-1 text-[13px] font-medium tabular-nums text-muted-foreground" aria-hidden="true">
                                {progression.current}/{progression.total}
                            </span>
                        )}
                        <div ref={setOutils} className="flex shrink-0 items-center empty:hidden" />
                        {essai && (
                            <div className="flex shrink-0 items-center gap-2 pr-2">
                                <span className="rounded-full bg-[var(--essai)] px-2.5 py-1 text-[13px] font-bold text-[var(--sur-essai)]">Essai</span>
                                <Link
                                    href={route('register')}
                                    className="hidden min-h-11 items-center rounded-full px-3 text-[14px] font-semibold text-primary-texte underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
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
                                className="h-1 overflow-hidden rounded-full bg-muted"
                            >
                                <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${pourcent}%` }} />
                            </div>
                        </div>
                    )}
                </header>

                {/* Telephone : une seule ligne (« Rien n'est enregistre. Cree un compte »). */}
                {essai && (
                    <p className="mx-auto w-full max-w-6xl px-4 text-[14px] leading-snug text-muted-foreground">
                        <span className="sm:hidden">Rien n’est enregistré.</span>
                        <span className="hidden sm:inline">Tes réponses sont corrigées, pas enregistrées.</span>{' '}
                        <Link href={route('register')} className="inline-flex min-h-11 items-center font-semibold text-primary-texte underline underline-offset-4 sm:no-underline sm:hover:underline">
                            Crée un compte
                        </Link>{' '}
                        <span className="hidden sm:inline">pour suivre ta progression.</span>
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
