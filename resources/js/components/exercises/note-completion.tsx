import { useState } from 'react';
import { CHAMP_SAISIE } from './choice-option';

interface Note {
    label: string;
    // Generator emits {label, value:""} where ""=blank. Older data used blank/answer.
    value?: string;
    blank?: boolean;
    answer?: string;
}

interface NoteCompletionProps {
    question: {
        id: string;
        notes: Note[];
        title?: string;
        text?: string;
        correct_answers?: Record<string, string>;
    };
    onAnswer: (questionId: string, answer: Record<string, string> | string) => void;
    selectedAnswer?: Record<string, string>;
    disabled?: boolean;
}

function isBlankNote(n: Note): boolean {
    if (typeof n.blank === 'boolean') return n.blank;
    return (n.value ?? '') === '';
}

export function NoteCompletion({ question, onAnswer, selectedAnswer, disabled }: NoteCompletionProps) {
    const [values, setValues] = useState<Record<string, string>>(selectedAnswer ?? {});
    const notes = question.notes || [];
    const blankAbsIndices = notes.map((n, i) => (isBlankNote(n) ? String(i) : null)).filter(Boolean) as string[];

    // Clés = index absolu 0-based UNIQUEMENT. L'ancien double-envoi (absolu +
    // relatif-aux-blancs dans la même map) se téléscopait dès que les blancs
    // n'étaient pas en tête de liste (la clé relative d'un blanc écrasait la clé
    // absolue d'un autre) → réponses corrompues, tout marqué faux. Le serveur
    // gère désormais lui-même les correct_answers aux clés désalignées.
    const setValue = (absKey: string, val: string) => {
        setValues((prev) => {
            const next = { ...prev, [absKey]: val };
            // Un seul champ rempli suffit pour que la réponse existe. Tant qu'il en
            // manquait un, rien n'était transmis : « Vérifier » restait éteint et
            // l'apprenant qui butait sur un champ ne pouvait plus avancer du tout.
            // Se tromper vaut mieux que rester bloqué — la note reste calculée sur
            // l'ensemble des champs attendus.
            const answered = blankAbsIndices.some((k) => (next[k] ?? '').trim() !== '');
            if (blankAbsIndices.length > 0 && answered) onAnswer(question.id, next);
            return next;
        });
    };

    return (
        <div className="space-y-4">
            {(question.title || question.text) && (
                <p data-enonce className="lecteur-enonce">
                    {question.title ?? question.text}
                </p>
            )}

            {blankAbsIndices.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                    Ces notes n'ont aucun champ à compléter.
                    {!disabled && (
                        <button
                            type="button"
                            className="bg-primary text-primary-foreground mt-2 block rounded-lg px-3 py-2"
                            onClick={() => onAnswer(question.id, '__skipped__')}
                        >
                            Signaler et passer sans pénalité
                        </button>
                    )}
                </div>
            ) : (
                <div className="bg-muted/30 space-y-2 rounded-xl border p-4">
                    {notes.map((note, i) => {
                        if (!isBlankNote(note)) {
                            return (
                                <div key={i} className="flex items-center gap-2">
                                    <span className="text-[0.9375rem] font-medium">
                                        {note.label}
                                        {note.value ? `: ${note.value}` : ''}
                                    </span>
                                </div>
                            );
                        }
                        return (
                            <div key={i} className="flex flex-col gap-2 py-2">
                                <label htmlFor={`note-${question.id}-${i}`} className="text-[0.9375rem] font-medium">
                                    {note.label}
                                </label>
                                <input
                                    id={`note-${question.id}-${i}`}
                                    type="text"
                                    value={values[String(i)] ?? ''}
                                    onChange={(e) => setValue(String(i), e.target.value)}
                                    className={CHAMP_SAISIE}
                                    disabled={disabled}
                                    placeholder="À compléter…"
                                />
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
