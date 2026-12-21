import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, ChevronDown, X, XCircle } from '@/components/prepla-icons';
import { Fragment, type ReactNode } from 'react';
import { Renard } from '@/components/renard';
import { useApparenceEnregistree } from '@/hooks/use-appearance';

interface QuestionCorrigee {
    id: string | null;
    texte: string | null;
    options: unknown[];
    ta_reponse: unknown;
    bonne_reponse: unknown;
    juste: boolean;
    explication: string | null;
}

interface Props {
    exercise: { id: number; titre: string; examen: string; niveau: string | null; officiel: boolean; langue?: string | null };
    score: { justes: number; total: number; pourcentage: number };
    questions: QuestionCorrigee[];
    /** Secondes passees sur l'exercice (envoyees par le lecteur). */
    temps?: number;
}

/** Le texte d'une option, quelle que soit sa forme dans le contenu. */
function texteOption(option: unknown): string {
    if (option && typeof option === 'object') {
        const o = option as Record<string, unknown>;
        return String(o.text ?? o.label ?? Object.values(o)[0] ?? '');
    }
    return String(option ?? '');
}

/**
 * Une reponse lisible : « B » devient « B — le texte de l'option », un
 * formulaire devient « champ : valeur ». Une lettre seule ne dit rien a quelqu'un
 * qui relit sa copie.
 */
function lisible(valeur: unknown, options: unknown[]): string {
    if (valeur === null || valeur === undefined || valeur === '') return '—';
    if (Array.isArray(valeur)) return valeur.map((v) => lisible(v, options)).join(' · ');
    if (typeof valeur === 'object') {
        return Object.entries(valeur as Record<string, unknown>)
            .map(([cle, v]) => `${cle} : ${String(v)}`)
            .join(' · ');
    }
    const texte = String(valeur).trim();
    if (/^[A-Z]$/.test(texte) && options.length > 0) {
        const option = options[texte.charCodeAt(0) - 65];
        if (option !== undefined) return `${texte} — ${texteOption(option)}`;
    }
    return texte;
}

const BLANC = /\(\d+\)_{2,}|_{2,}/;

/**
 * La phrase a trous reconstituee, le mot juste surligne a la place du blanc.
 * Relire « Ich ___ zwanzig » ne montre pas la phrase a retenir ; « Ich bin
 * zwanzig », si. Rien si la phrase n'a pas de blanc ou si la reponse manque.
 */
function phraseReconstituee(texte: string | null, bonne: unknown, options: unknown[]): ReactNode | null {
    if (!texte || !BLANC.test(texte)) return null;
    const morceaux = texte.split(BLANC);
    const blancs = morceaux.length - 1;

    let reponses: string[];
    if (Array.isArray(bonne)) {
        // Un seul blanc : le tableau liste des variantes acceptees, on montre la premiere.
        reponses = blancs === 1 ? [String(bonne[0] ?? '')] : bonne.map((v) => String(v ?? ''));
    } else if (bonne && typeof bonne === 'object') {
        const carte = bonne as Record<string, unknown>;
        reponses = Object.keys(carte)
            .sort((a, b) => Number(a) - Number(b))
            .map((cle) => String(carte[cle] ?? ''));
    } else {
        reponses = [String(bonne ?? '')];
    }
    reponses = reponses.map((r) => {
        const t = r.trim();
        if (/^[A-Z]$/.test(t) && options.length > 0 && options[t.charCodeAt(0) - 65] !== undefined) {
            return texteOption(options[t.charCodeAt(0) - 65]);
        }
        return t;
    });
    if (reponses.length < blancs || reponses.slice(0, blancs).some((r) => r === '')) return null;

    return morceaux.map((morceau, i) => (
        <Fragment key={i}>
            {morceau}
            {i < blancs && (
                <mark className="rounded-md bg-emerald-100 px-1.5 font-semibold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-50">
                    {reponses[i]}
                </mark>
            )}
        </Fragment>
    ));
}

export default function EssaiResultat({ exercise, score, questions, temps = 0 }: Props) {
    useApparenceEnregistree();
    const reussi = score.total > 0 && score.justes / score.total >= 0.6;
    // « Essayer un autre exercice » rouvre la liste dans la langue de l'exercice.
    const autreExercice = exercise.langue ? route('essai.index', { langue: exercise.langue }) : route('essai.index');
    const pourcent = score.total > 0 ? Math.round((score.justes / score.total) * 100) : 0;
    const mins = Math.floor(temps / 60);
    const secs = temps % 60;
    // La premiere erreur est ouverte d'office : on voit tout de suite a quoi
    // ressemble une explication ; les autres se deplient au toucher.
    const premiereErreur = questions.findIndex((q) => !q.juste);

    return (
        <>
            <Head title={`Résultat — ${exercise.titre}`} />
            <div className="palette-lecteur bg-background text-foreground" style={{ minHeight: '100dvh' }}>
                {/* Barre haute fine : fermer, titre */}
                <header className="border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                    <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                        <Link
                            href={autreExercice}
                            aria-label="Fermer et revenir aux essais"
                            className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </Link>
                        <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{exercise.titre}</p>
                        <span className="mr-2 shrink-0 rounded-full bg-[var(--essai)] px-2.5 py-1 text-[13px] font-bold text-[var(--sur-essai)]">Essai</span>
                    </div>
                </header>

                <main className="mx-auto max-w-2xl space-y-4 px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
                    {/* Le score et le renard */}
                    <section className="flex items-center gap-4">
                        <Renard pose={reussi ? 'bravo' : 'encourage'} size={96} className="mx-0 h-24 w-24 shrink-0" />
                        <div className="min-w-0 flex-1">
                            <h1 className="text-2xl leading-tight font-black tracking-tight">{reussi ? 'Excellent !' : 'Exercice terminé !'}</h1>
                            <p className="text-muted-foreground mt-1 text-sm leading-snug">
                                {exercise.examen}
                                {exercise.niveau ? ` · ${exercise.niveau}` : ''}
                                {' · '}
                                {exercise.officiel ? <span className="font-semibold text-emerald-700 dark:text-emerald-400">Format officiel</span> : 'Entraînement'}
                            </p>
                        </div>
                    </section>

                    {/* Les chiffres, en une bande */}
                    <div className="border-border divide-border grid grid-cols-3 divide-x rounded-2xl border">
                        <div className="flex flex-col items-center justify-center px-2 py-2.5">
                            <p className={`text-xl font-black tabular-nums ${reussi ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>{pourcent} %</p>
                            <p className="text-muted-foreground text-xs font-semibold">Score</p>
                        </div>
                        <div className="flex flex-col items-center justify-center px-2 py-2.5">
                            <p className="text-xl font-black tabular-nums">
                                {score.justes}/{score.total}
                            </p>
                            <p className="text-muted-foreground text-xs font-semibold">Justes</p>
                        </div>
                        <div className="flex flex-col items-center justify-center px-2 py-2.5">
                            <p className="text-xl font-black tabular-nums">
                                {mins}:{String(secs).padStart(2, '0')}
                            </p>
                            <p className="text-muted-foreground text-xs font-semibold">Temps</p>
                        </div>
                    </div>

                    <p className="text-muted-foreground text-[15px] leading-snug">
                        Rien n'est enregistré. Avec un compte : test de niveau, parcours fait pour ton examen et suivi de tes erreurs.
                    </p>

                    {/* La correction, question par question */}
                    <section className="space-y-2" aria-labelledby="revoir-reponses">
                        <h2 id="revoir-reponses" className="text-muted-foreground px-1 pt-1 text-xs font-bold tracking-wider uppercase">
                            Comprendre tes réponses
                        </h2>
                        {questions.map((q, i) => {
                            const phrase = q.bonne_reponse === null ? null : phraseReconstituee(q.texte, q.bonne_reponse, q.options);
                            return (
                                <details
                                    key={q.id ?? i}
                                    open={i === premiereErreur}
                                    className={`group rounded-2xl border border-l-4 ${q.juste ? 'border-border border-l-emerald-500' : 'border-red-200 border-l-red-500 bg-red-50/50 dark:border-red-900 dark:bg-red-950/20'}`}
                                >
                                    <summary className="flex min-h-14 cursor-pointer list-none items-start gap-2.5 p-3 [&::-webkit-details-marker]:hidden">
                                        {q.juste ? (
                                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                        ) : (
                                            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                                        )}
                                        <span className="min-w-0 flex-1">
                                            <span className={`block text-xs font-bold ${q.juste ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                                                Question {i + 1} · {q.juste ? 'Bonne réponse' : 'À revoir'}
                                            </span>
                                            <span className="block text-[15px] leading-snug font-bold break-words whitespace-pre-line">{q.texte ?? `Question ${i + 1}`}</span>
                                        </span>
                                        <ChevronDown className="text-muted-foreground mt-0.5 size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                                    </summary>
                                    <div className="space-y-1 px-3 pb-3 pl-[2.625rem]">
                                        <p className="text-muted-foreground text-[15px] break-words">
                                            Ta réponse : <span className={q.juste ? 'text-foreground' : 'text-foreground line-through decoration-red-500 decoration-2'}>{lisible(q.ta_reponse, q.options)}</span>
                                        </p>
                                        {!q.juste && (
                                            <p className="text-foreground text-[15px] break-words">
                                                Bonne réponse : <strong className="text-emerald-700 dark:text-emerald-300">{lisible(q.bonne_reponse, q.options)}</strong>
                                            </p>
                                        )}
                                        {phrase && (
                                            <p className="text-[15px] leading-relaxed">
                                                <span className="sr-only">La phrase complète : </span>
                                                {phrase}
                                            </p>
                                        )}
                                        {q.explication && (
                                            <p className="border-border/70 text-muted-foreground mt-1 border-t pt-2 text-[15px] leading-relaxed break-words">
                                                <span className="mr-1 font-bold text-indigo-700 dark:text-indigo-300">Explication :</span>
                                                {q.explication}
                                            </p>
                                        )}
                                    </div>
                                </details>
                            );
                        })}
                    </section>
                </main>

                {/* La suite, toujours visible : barre collee en bas */}
                <nav className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl" aria-label="Et maintenant ?">
                    <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                        <Link
                            href={autreExercice}
                            className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-12 shrink-0 items-center justify-center rounded-xl border px-4 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            Autre exercice
                        </Link>
                        <Link
                            href={route('register')}
                            data-action-principale
                            className="focus-visible:ring-ring inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-xl bg-[var(--essai)] px-4 text-base font-bold text-[var(--sur-essai)] transition hover:brightness-105 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <span className="truncate">Créer mon compte gratuit</span>
                        </Link>
                    </div>
                </nav>
            </div>
        </>
    );
}
