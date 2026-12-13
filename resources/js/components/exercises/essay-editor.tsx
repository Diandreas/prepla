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
    // L'objectif vient de la question ; à défaut, on reprend « N mots » de la consigne.
    // On n'invente plus de fourchette par défaut (elle contredisait la consigne).
    const nombreConsigne = question.text.match(/(\d+)\s*mots/i)?.[1];
    const objectif =
        question.min_words && question.max_words
            ? `${question.min_words}–${question.max_words} mots`
            : question.min_words
              ? `${question.min_words} mots minimum`
              : question.max_words
                ? `${question.max_words} mots maximum`
                : nombreConsigne
                  ? `environ ${nombreConsigne} mots`
                  : null;
    const text = selectedAnswer ?? '';
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

    return (
        <div className="space-y-3">
            <p data-enonce className="text-[17px] leading-snug font-semibold">
                {question.text}
            </p>
            <textarea
                className="border-border bg-background focus:border-primary focus:ring-primary min-h-[34dvh] w-full rounded-xl border p-4 text-base leading-relaxed focus:ring-1 focus:outline-none sm:min-h-[220px]"
                placeholder="Rédige ton texte ici..."
                value={text}
                onChange={(e) => onAnswer(question.id, e.target.value)}
            />
            <div className="text-muted-foreground flex justify-between text-[13px]">
                <span>{wordCount} mots</span>
                {objectif && <span>Objectif : {objectif}</span>}
            </div>
        </div>
    );
}
