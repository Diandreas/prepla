import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';
import { ExerciseImage, exerciseImageUrl } from './exercise-image';

interface Label {
    id: string;
    x: number;
    y: number;
    answer?: string;
}

interface DiagramLabelingProps {
    question: {
        id: string;
        text: string;
        image_url?: string;
        image_prompt?: string;
        labels: Label[] | Record<string, Omit<Label, 'id'> & { id?: string }>;
    };
    onAnswer: (questionId: string, answer: Record<string, string>) => void;
    selectedAnswer?: Record<string, string>;
    disabled?: boolean;
}

export function DiagramLabeling({ question, onAnswer, selectedAnswer, disabled }: DiagramLabelingProps) {
    const { t } = useT();
    const [values, setValues] = useState<Record<string, string>>(selectedAnswer ?? {});

    const image = exerciseImageUrl(question);
    const labels = Array.isArray(question.labels)
        ? question.labels
        : Object.entries(question.labels ?? {}).map(([key, label]) => ({ ...label, id: label.id ?? key }));

    const handleChange = (labelId: string, val: string) => {
        // Depuis l'etat precedent : deux saisies dans le meme cycle de rendu
        // repartaient sinon du meme etat et la premiere etiquette etait perdue.
        setValues((prev) => {
            const next = { ...prev, [labelId]: val };
            // Transmise des la premiere etiquette : le bouton « Valider » cache dans
            // l'exercice exigeait TOUTES les etiquettes, et « Verifier » restait eteint.
            onAnswer(question.id, next);

            return next;
        });
    };

    return (
        <div className="space-y-4">
            <p className="text-sm font-medium">{question.text}</p>

            {/* Diagram with markers */}
            {image ? (
                <div className="relative overflow-hidden rounded-xl border bg-white">
                    <ExerciseImage src={image} alt={t('Diagramme')} className="w-full object-contain">
                        {labels.map((label, i) => (
                            <div
                                key={label.id}
                                aria-hidden="true"
                                className="absolute flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-md"
                                style={{
                                    left: `${label.x}%`,
                                    top: `${label.y}%`,
                                    transform: 'translate(-50%, -50%)',
                                }}
                            >
                                {i + 1}
                            </div>
                        ))}
                    </ExerciseImage>
                </div>
            ) : (
                <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 py-16">
                    <p className="text-sm text-muted-foreground">{t('Diagramme non disponible')}</p>
                </div>
            )}

            {/* Label inputs */}
            <div className="space-y-2">
                {labels.map((label, i) => (
                    <div key={label.id} className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                            {i + 1}
                        </span>
                        <input
                            type="text"
                            value={values[label.id] ?? ''}
                            onChange={(e) => handleChange(label.id, e.target.value)}
                            disabled={disabled}
                            aria-label={t('Étiquette {n}...', { n: i + 1 })}
                            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-base focus:border-primary focus:outline-none disabled:opacity-50"
                            placeholder={t('Étiquette {n}...', { n: i + 1 })}
                        />
                    </div>
                ))}
            </div>

        </div>
    );
}
