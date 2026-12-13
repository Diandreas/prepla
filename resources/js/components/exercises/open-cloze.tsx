import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';
import { CHAMP_DANS_LA_PHRASE } from './choice-option';

interface OpenClozeProps {
    question: {
        id: string;
        text: string;
        gap_count?: number;
        correct_answers?: Record<string, string>;
    };
    // Send a map keyed by gap number ("1","2",…) to match the generator's
    // correct_answers ({"1":ans,"2":ans}). Also writes 0-based keys as a fallback.
    onAnswer: (questionId: string, answer: Record<string, string>) => void;
    selectedAnswer?: Record<string, string>;
    disabled?: boolean;
}

export function OpenCloze({ question, onAnswer, selectedAnswer, disabled }: OpenClozeProps) {
    const { t } = useT();
    // Support both numbered gaps "(1)___" and plain "___".
    const text = question.text ?? '';
    const parts = text.split(/\(\d+\)___|___/);
    const gapCount = Math.max(parts.length - 1, 0);

    const [values, setValues] = useState<Record<string, string>>(selectedAnswer ?? {});

    const handleChange = (zeroIdx: number, val: string) => {
        setValues((prev) => {
            // Une seule clé, numérotée à partir de 1 comme celles du générateur. Le
            // double envoi 1-based + 0-based écrasait la valeur du trou précédent : le
            // trou 2 réécrivait la clé « 1 » du trou 1, et la réponse partait corrompue.
            const next = { ...prev, [String(zeroIdx + 1)]: val };
            // Un seul champ rempli suffit pour que la réponse existe. Tant qu'il en
            // manquait un, rien n'était transmis : « Vérifier » restait éteint et
            // l'apprenant qui butait sur un champ ne pouvait plus avancer du tout.
            // Se tromper vaut mieux que rester bloqué — la note reste calculée sur
            // l'ensemble des champs attendus.
            const answered = Array.from({ length: gapCount }).some((_, i) => (next[String(i + 1)] ?? '').trim() !== '');
            if (gapCount > 0 && answered) onAnswer(question.id, next);
            return next;
        });
    };

    return (
        <div className="space-y-4">
            <div data-enonce className="rounded-2xl border-[1.5px] bg-muted/30 p-4 text-base leading-[3.25rem] sm:p-6">
                {parts.map((part, i) => (
                    <span key={i}>
                        {part}
                        {i < parts.length - 1 && (
                            <input
                                type="text"
                                value={values[String(i + 1)] ?? ''}
                                onChange={(e) => handleChange(i, e.target.value)}
                                aria-label={t('Blanc {n} sur {total}', { n: i + 1, total: gapCount })}
                                autoComplete="off"
                                autoCapitalize="off"
                                spellCheck={false}
                                className={`${CHAMP_DANS_LA_PHRASE} w-32`}
                                disabled={disabled}
                                placeholder={`(${i + 1})`}
                            />
                        )}
                    </span>
                ))}
            </div>
        </div>
    );
}
