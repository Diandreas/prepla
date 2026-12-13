import { useState } from 'react';

interface EssayEditorProps {
    question: {
        id: string;
        text: string;
        min_words?: number;
        max_words?: number;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
}

export function EssayEditor({ question, onAnswer, selectedAnswer }: EssayEditorProps) {
    const minWords = question.min_words ?? 150;
    const maxWords = question.max_words ?? 300;
    const text = selectedAnswer ?? '';
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

    return (
        <div className="space-y-3">
            <p data-enonce className="text-[17px] font-semibold leading-snug">{question.text}</p>
            <textarea
                className="min-h-[34dvh] w-full rounded-xl border border-border bg-background p-4 text-base leading-relaxed focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:min-h-[220px]"
                placeholder="Rédigez votre texte ici..."
                value={text}
                onChange={(e) => onAnswer(question.id, e.target.value)}
            />
            <div className="flex justify-between text-[13px] text-muted-foreground">
                <span>{wordCount} mots</span>
                <span>Objectif : {minWords}–{maxWords} mots</span>
            </div>
        </div>
    );
}
