import { useState } from 'react';
import { coerceOption } from './normalize-options';

interface InsertTextProps {
    question: {
        id: string;
        passage: string;
        sentence?: string;
        sentence_to_insert?: string;
        correct_answer?: string;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
}

export function InsertText({ question, onAnswer, selectedAnswer, disabled }: InsertTextProps) {
    const [selected, setSelected] = useState<string | null>(selectedAnswer ?? null);

    // Le passage est LU : rendu en liste de paragraphes ou en objet, .match
    // n'existait pas dessus et la question plantait au rendu.
    const passage = coerceOption(question.passage);
    const markers = passage.match(/\[([A-Z])\]/g) ?? [];
    const parts = passage.split(/\[[A-Z]\]/);

    const handleSelect = (marker: string) => {
        if (disabled) return;
        const letter = marker.replace(/[[\]]/g, '');
        setSelected(letter);
        onAnswer(question.id, letter);
    };

    return (
        <div className="space-y-4">
            {/* Sentence to insert */}
            <div className="border-primary/30 bg-primary/5 rounded-xl border-2 p-4">
                <p className="text-primary mb-1 text-xs font-bold tracking-wider uppercase">Phrase à insérer</p>
                <p className="text-sm font-medium italic">{question.sentence ?? question.sentence_to_insert}</p>
            </div>

            {/* Passage with markers */}
            <div className="bg-muted/30 rounded-xl border p-6 text-sm leading-relaxed">
                {parts.map((part, i) => (
                    <span key={i}>
                        {part}
                        {i < markers.length && (
                            <button
                                onClick={() => handleSelect(markers[i])}
                                disabled={disabled}
                                className={`mx-1 inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                                    selected === markers[i].replace(/[[\]]/g, '')
                                        ? 'bg-primary text-primary-foreground scale-110 shadow-md'
                                        : 'border-primary/40 bg-background text-primary hover:bg-primary/10 border-2'
                                } disabled:opacity-50`}
                            >
                                {markers[i].replace(/[[\]]/g, '')}
                            </button>
                        )}
                    </span>
                ))}
            </div>

            {selected && (
                <p className="text-muted-foreground text-sm">
                    Position sélectionnée : <span className="text-primary font-bold">[{selected}]</span>
                </p>
            )}
        </div>
    );
}
