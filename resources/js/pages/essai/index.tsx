import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { BookOpen, ChevronRight, Headphones, PenLine, Puzzle, Sparkles } from '@/components/prepla-icons';
import { EssaiEntete } from '@/components/essai/essai-entete';
import { useApparenceEnregistree } from '@/hooks/use-appearance';

interface ExerciceCarte {
    id: number;
    titre: string;
    partie: string | null;
    niveau: string | null;
    competence: string | null;
    questions: number;
    officiel: boolean;
}

interface Examen {
    slug: string;
    nom: string;
    exercices: ExerciceCarte[];
}

interface Langue {
    slug: string;
    nom: string;
    examens: Examen[];
}

interface Props {
    langues: Langue[];
    /** Venu de la page d'accueil : la langue et l'examen sur lesquels ouvrir la page. */
    langueChoisie?: string | null;
    examenChoisi?: string | null;
}

const NOMS: Record<string, string> = {
    english: 'Anglais', french: 'Français', german: 'Allemand', spanish: 'Espagnol', italian: 'Italien', chinese: 'Chinois',
};

const COMPETENCES: Record<string, { nom: string; icone: typeof BookOpen }> = {
    reading: { nom: 'Lecture', icone: BookOpen },
    listening: { nom: 'Écoute', icone: Headphones },
    writing: { nom: 'Écrit', icone: PenLine },
    grammar: { nom: 'Grammaire', icone: Puzzle },
};

/**
 * Le choix d'un exercice a essayer, sans compte.
 *
 * Le visiteur choisit sa langue, puis l'examen qu'il vise, et lance un vrai
 * exercice. On dit ce qui est au format officiel de l'epreuve et ce qui est de
 * l'entrainement : promettre l'officiel partout serait mentir sur ce qu'il va
 * voir.
 */
export default function EssaiIndex({ langues, langueChoisie = null, examenChoisi = null }: Props) {
    useApparenceEnregistree();
    const [choisie, setChoisie] = useState(langueChoisie ?? langues[0]?.slug ?? '');
    const langue = langues.find((l) => l.slug === choisie);

    // Ouverte sur un examen depuis la page d'accueil : on y descend.
    useEffect(() => {
        if (!examenChoisi) return;
        const cible = document.getElementById(`examen-${examenChoisi}`);
        const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        cible?.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' });
    }, [examenChoisi]);

    return (
        <>
            <Head title="Essayer sans compte" />
            <div className="palette-lecteur min-h-screen bg-background">
                <EssaiEntete />

                <main className="mx-auto max-w-2xl px-4 pt-5 pb-16 sm:pt-10">
                    <p className="text-primary-texte inline-flex items-center gap-1.5 text-sm font-semibold">
                        <Sparkles className="h-4 w-4" aria-hidden="true" /> Sans inscription
                    </p>
                    <h1 className="text-foreground mt-1 text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl">Essaie un vrai exercice, tout de suite.</h1>
                    <p className="text-muted-foreground mt-2 text-[15px] leading-snug">
                        Choisis ta langue et ton examen, réponds, et vois la correction expliquée. Rien n'est enregistré.
                    </p>

                    {langues.length === 0 ? (
                        <p className="text-muted-foreground mt-10 text-[15px]">Aucun exercice n'est ouvert à l'essai pour le moment.</p>
                    ) : (
                        <>
                            <nav className="mt-5 flex flex-wrap gap-2" aria-label="Langue">
                                {langues.map((l) => {
                                    const actif = l.slug === choisie;
                                    return (
                                        <button
                                            key={l.slug}
                                            type="button"
                                            aria-pressed={actif}
                                            onClick={() => setChoisie(l.slug)}
                                            className={`focus-visible:ring-ring inline-flex h-11 items-center rounded-full border px-4 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${
                                                actif ? 'bg-primary text-primary-foreground border-transparent' : 'border-border text-foreground hover:bg-muted bg-transparent'
                                            }`}
                                        >
                                            {NOMS[l.slug] ?? l.nom}
                                        </button>
                                    );
                                })}
                            </nav>

                            <div className="mt-6 space-y-6">
                                {langue?.examens.map((examen) => (
                                    <section key={examen.slug} id={`examen-${examen.slug}`} className="scroll-mt-4" aria-labelledby={`titre-${examen.slug}`}>
                                        <h2
                                            id={`titre-${examen.slug}`}
                                            className={`px-1 text-base font-bold ${examen.slug === examenChoisi ? 'text-primary-texte' : 'text-foreground'}`}
                                        >
                                            {examen.nom}
                                        </h2>
                                        <ul className={`divide-border mt-2 divide-y overflow-hidden rounded-2xl border ${examen.slug === examenChoisi ? 'border-primary' : 'border-border'}`}>
                                            {examen.exercices.map((ex) => {
                                                const competence = COMPETENCES[ex.competence ?? ''];
                                                const Icone = competence?.icone ?? BookOpen;
                                                const details = [ex.niveau, competence?.nom ?? ex.competence, `${ex.questions} question${ex.questions > 1 ? 's' : ''}`].filter(Boolean).join(' · ');

                                                return (
                                                    <li key={ex.id}>
                                                        <Link
                                                            href={route('essai.show', ex.id)}
                                                            className="hover:bg-muted focus-visible:ring-ring flex min-h-16 items-center gap-3 px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                                                        >
                                                            <span aria-hidden="true" className="bg-primary/10 text-primary-texte grid size-10 shrink-0 place-items-center rounded-xl">
                                                                <Icone className="size-5" />
                                                            </span>
                                                            <span className="min-w-0 flex-1">
                                                                <span className="text-foreground block text-[15px] leading-snug font-semibold">{ex.titre}</span>
                                                                <span className="text-muted-foreground block text-sm leading-snug">
                                                                    {details}
                                                                    {' · '}
                                                                    {ex.officiel ? (
                                                                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">Format officiel</span>
                                                                    ) : (
                                                                        'Entraînement'
                                                                    )}
                                                                </span>
                                                                {ex.partie && <span className="text-muted-foreground block truncate text-sm">{ex.partie}</span>}
                                                            </span>
                                                            <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                                                        </Link>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </section>
                                ))}
                            </div>
                        </>
                    )}
                </main>
            </div>
        </>
    );
}
