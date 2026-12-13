import { optionList } from '@/lib/scoring';
import { useState } from 'react';
import { CHAMP_SAISIE } from './choice-option';
import { coerceOption } from './normalize-options';

interface FormField {
    label: string;
    type?: 'text' | 'date' | 'select';
    // The generator emits `value`: a non-empty string for a pre-filled (display)
    // field, or "" for a blank the student must fill. Older data used `blank`/
    // `answer`; we support both so existing exercises keep working.
    value?: string;
    blank?: boolean;
    answer?: string;
    options?: string[];
}

interface FormCompletionProps {
    question: {
        id: string;
        title?: string;
        text?: string;
        fields: FormField[];
    };
    onAnswer: (questionId: string, answer: Record<string, string>) => void;
    selectedAnswer?: Record<string, string>;
    disabled?: boolean;
}

// A field is a blank if it explicitly says so, or (new shape) its value is empty.
function isBlankField(f: FormField): boolean {
    if (typeof f.blank === 'boolean') return f.blank;
    return (f.value ?? '') === '';
}

export function FormCompletion({ question, onAnswer, selectedAnswer, disabled }: FormCompletionProps) {
    const [values, setValues] = useState<Record<string, string>>(selectedAnswer ?? {});
    const fields = question.fields || [];

    const blankCount = fields.filter(isBlankField).length;

    return (
        <div className="space-y-4">
            {(question.title || question.text) && (
                <p data-enonce className="lecteur-enonce">
                    {question.title ?? question.text}
                </p>
            )}

            {blankCount === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                    Ce formulaire n'a aucun champ à compléter.
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border-[1.5px]">
                    {fields.map((field, i) => {
                        const blank = isBlankField(field);
                        // Clés = index absolu 0-based uniquement. L'ancien double-envoi
                        // (absolu + relatif) se téléscopait dès que les blancs n'étaient
                        // pas en tête (clé relative d'un blanc = clé absolue d'un autre)
                        // → réponses corrompues. Le serveur rattrape désormais lui-même
                        // les correct_answers aux clés désalignées.
                        const absKey = String(i);
                        // Valeur LUE : un objet n'etait ni vide ni affichable —
                        // le trou passait pour rempli (aucun champ de saisie) et la
                        // valeur partait brute dans le JSX, ce qui vide l'ecran.
                        const display = coerceOption(field.answer ?? field.value) || '—';
                        const setValue = (val: string) => {
                            setValues((prev) => {
                                const next = { ...prev, [absKey]: val };
                                // Transmise a chaque frappe, meme partielle, meme vide
                                // (meme raison que les composants freres) : exiger le
                                // formulaire entier laissait « Verifier » eteint sans un
                                // mot d'explication, et ne rien transmettre sur un champ
                                // vide laissait noter la reponse precedente.
                                if (blankCount > 0) {
                                    onAnswer(question.id, next);
                                }
                                return next;
                            });
                        };

                        return (
                            <div
                                key={i}
                                className={`flex flex-col gap-1.5 border-b px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-3 ${blank ? 'bg-primary/5' : 'bg-muted/30'}`}
                            >
                                <label
                                    htmlFor={blank ? `champ-${question.id}-${i}` : undefined}
                                    className="text-foreground text-[0.9375rem] font-semibold sm:w-40 sm:shrink-0"
                                >
                                    {field.label}
                                </label>
                                {blank ? (
                                    field.type === 'select' && field.options ? (
                                        <select
                                            value={values[absKey] ?? ''}
                                            onChange={(e) => setValue(e.target.value)}
                                            disabled={disabled}
                                            id={`champ-${question.id}-${i}`}
                                            className={`${CHAMP_SAISIE} sm:flex-1`}
                                        >
                                            <option value="">—</option>
                                            {optionList(field.options).map((opt, j) => (
                                                <option key={j} value={opt}>
                                                    {opt}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        // Always a plain text input. We deliberately do NOT use
                                        // <input type="date">: the AI mislabels many text fields as
                                        // "date", and a native date picker forces a locale format
                                        // that never matches the expected answer string → 0%.
                                        <input
                                            type="text"
                                            value={values[absKey] ?? ''}
                                            onChange={(e) => setValue(e.target.value)}
                                            disabled={disabled}
                                            id={`champ-${question.id}-${i}`}
                                            className={`${CHAMP_SAISIE} sm:flex-1`}
                                            placeholder={field.type === 'date' ? 'JJ/MM/AAAA…' : 'À compléter…'}
                                        />
                                    )
                                ) : (
                                    <span className="text-muted-foreground flex-1 text-[0.9375rem]">{display}</span>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
