import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';
import { coerceOption } from './normalize-options';

interface FlowStep {
    text?: string;
    // The generator emits `is_blank`; older data used `blank`. Support both.
    is_blank?: boolean;
    blank?: boolean;
    answer?: string;
}

interface FlowChartCompletionProps {
    question: {
        id: string;
        title?: string;
        text?: string;
        steps: FlowStep[];
        correct_answers?: Record<string, string>;
    };
    onAnswer: (questionId: string, answer: Record<string, string>) => void;
    selectedAnswer?: Record<string, string>;
    disabled?: boolean;
}

function isBlankStep(s: FlowStep): boolean {
    if (typeof s.is_blank === 'boolean') return s.is_blank;
    if (typeof s.blank === 'boolean') return s.blank;
    // New shape sometimes marks a blank by an empty text. Le texte est lu : un
    // objet n'est pas '' et l'etape passait pour pleine, donc aucun champ de saisie.
    return coerceOption(s.text) === '';
}

export function FlowChartCompletion({ question, onAnswer, selectedAnswer, disabled }: FlowChartCompletionProps) {
    const { t } = useT();
    const [values, setValues] = useState<Record<string, string>>(selectedAnswer ?? {});

    const steps = question.steps || [];
    const blankIndices = steps
        .map((s, i) => (isBlankStep(s) ? String(i) : null))
        .filter(Boolean) as string[];

    // Cles = index absolu uniquement. L'ancien double-envoi (absolu + relatif) se
    // telescopait des que les trous n'etaient pas en tete : la cle relative d'un trou
    // valait la cle absolue d'un autre, donc taper dans un champ reecrivait un autre
    // champ sous les yeux de l'apprenant. Le serveur rattrape lui-meme les
    // correct_answers aux cles desalignees.
    const setBoth = (absKey: string, val: string) => {
        setValues((prev) => {
            const next = { ...prev, [absKey]: val };
            // Transmise a chaque frappe, meme partielle, meme vide. Tant qu'il
            // manquait un champ, rien n'etait transmis : « Verifier » restait eteint et
            // l'apprenant qui butait sur un champ ne pouvait plus avancer du tout. Se
            // tromper vaut mieux que rester bloque — la note reste calculee sur
            // l'ensemble des champs attendus.
            if (blankIndices.length > 0) onAnswer(question.id, next);
            return next;
        });
    };

    return (
        <div className="space-y-4">
            {(question.title || question.text) && <p className="text-lg font-bold">{question.title ?? question.text}</p>}

            <div className="flex flex-col items-center gap-0">
                {steps.map((step, i) => {
                    const blank = isBlankStep(step);
                    return (
                        <div key={i} className="flex flex-col items-center w-full">
                            {/* Arrow connector */}
                            {i > 0 && (
                                <div className="flex flex-col items-center">
                                    <div className="h-6 w-0.5 bg-primary/40" />
                                    <div className="h-0 w-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-primary/40" />
                                </div>
                            )}

                            {/* Step card */}
                            {blank ? (
                                <div className="w-full max-w-md rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-3">
                                    <div className="mb-1 text-center text-xs font-bold uppercase tracking-wider text-primary/60">
                                        {t('Étape {n}', { n: i + 1 })}
                                    </div>
                                    <input
                                        type="text"
                                        value={values[String(i)] ?? ''}
                                        onChange={(e) => setBoth(String(i), e.target.value)}
                                        disabled={disabled}
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-center text-base focus:border-primary focus:outline-none disabled:opacity-50"
                                        placeholder={t('Complète cette étape...')}
                                    />
                                </div>
                            ) : (
                                <div className="w-full max-w-md rounded-xl border-2 border-border bg-background p-3 text-center text-sm font-medium shadow-sm">
                                    {coerceOption(step.text)}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
