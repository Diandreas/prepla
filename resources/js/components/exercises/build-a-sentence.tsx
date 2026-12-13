import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

interface BuildASentenceProps {
    question: {
        id: string;
        text?: string;            // instruction / context (e.g. the preceding line of an exchange)
        // Generator emits: words (array of tokens in CORRECT order) → we shuffle for display;
        // correct_answer can be the full sentence string.
        words?: string[];
        correct_answer?: string;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
}

/**
 * Les tuiles sont etiquetees « mot <nul> index » pour accepter les doublons : une
 * seule fonction lit donc l'etiquette, utilisee a l'affichage comme a la
 * restauration. La restauration la cherchait avant apres le TEXTE de six
 * caracteres au lieu du caractere nul : elle ne retrouvait jamais aucune tuile,
 * donc revenir sur une phrase deja reconstruite vidait l'ecran.
 */
const label = (tagged: string) => tagged.split('\u0000')[0];

/**
 * TOEFL 2026 "Build a Sentence" : remettre des tuiles de mots dans le bon ordre
 * pour former une phrase correcte. On clique les mots dans l'ordre voulu.
 */
export function BuildASentence({ question, onAnswer, selectedAnswer, disabled }: BuildASentenceProps) {
    const { t: tr } = useT();
    const correctWords = Array.isArray(question.words) ? question.words : [];
    // Stable shuffled pool (once).
    const [pool] = useState<string[]>(() => {
        const arr = correctWords.map((w, i) => `${w}\u0000${i}`); // tag to allow duplicates
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
        return arr;
    });
    const [chosen, setChosen] = useState<string[]>(() => {
        const restored: string[] = [];
        let rest = (selectedAnswer ?? '').trim();
        while (rest) {
            const token = pool.find(t => !restored.includes(t) && (rest === label(t) || rest.startsWith(label(t) + ' ')));
            if (!token) break;
            restored.push(token);
            rest = rest.slice(label(token).length).trimStart();
        }
        return restored;
    });

    const display = label;
    const remaining = pool.filter((t) => !chosen.includes(t));

    // La phrase en cours part à chaque changement. Elle n'était transmise qu'une fois
    // toutes les tuiles posées, et retirer une tuile ne transmettait rien : l'écran
    // montrait une phrase incomplète pendant que la correction jugeait la précédente,
    // complète. Une phrase partielle ne pouvait pas non plus être vérifiée du tout.
    const apply = (next: string[]) => {
        setChosen(next);
        onAnswer(question.id, next.map(display).join(' '));
    };

    const pick = (t: string) => {
        if (disabled) return;
        apply([...chosen, t]);
    };
    const unpick = (idx: number) => {
        if (disabled) return;
        apply(chosen.filter((_, i) => i !== idx));
    };

    if (correctWords.length === 0) {
        return (
            <div className="space-y-3 rounded-xl border border-border bg-muted/50 px-6 py-4 text-sm text-muted-foreground">
                <p>{tr('Exercice non disponible.')}</p>
                {!disabled && !selectedAnswer && (
                    <button
                        onClick={() => onAnswer(question.id, '__skipped__')}
                        className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                    >
                        {tr('Passer cette question')}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {question.text && <p className="text-sm font-medium">{question.text}</p>}
            <p className="text-sm font-bold text-muted-foreground">{tr('Construis la réponse complète avec tous les mots. Clique sur un mot placé pour le retirer.')}</p>

            {/* Sentence being built */}
            <div className="min-h-[52px] rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-2 flex flex-wrap gap-2">
                {chosen.length === 0 && <span className="text-sm text-muted-foreground self-center px-2">{tr('Clique les mots ci-dessous…')}</span>}
                {chosen.map((t, i) => (
                    <button key={i} onClick={() => unpick(i)} disabled={disabled}
                        className="rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">
                        {display(t)}
                    </button>
                ))}
            </div>

            {/* Word pool */}
            <p className="text-sm font-semibold" aria-live="polite">
                {remaining.length > 0
                    ? remaining.length > 1
                        ? tr('{n} mots encore à placer', { n: remaining.length })
                        : tr('{n} mot encore à placer', { n: remaining.length })
                    : tr('Tous les mots sont placés. Relis ta phrase avant de vérifier.')}
            </p>
            <div className="flex flex-wrap gap-2">
                {remaining.map((t) => (
                    <button key={t} onClick={() => pick(t)} disabled={disabled}
                        className="rounded-lg border-2 border-border bg-background px-3 py-1.5 text-sm font-bold hover:border-primary/50">
                        {display(t)}
                    </button>
                ))}
            </div>
            {chosen.length > 0 && <p className="rounded-lg bg-muted/50 p-3 text-base leading-relaxed" aria-label={tr('Ta phrase')}>{chosen.map(display).join(' ')}</p>}
        </div>
    );
}
