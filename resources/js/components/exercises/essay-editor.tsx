import { useT } from '@/lib/i18n/traduire';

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
    const { t } = useT();
    // L'objectif vient de la question ; à défaut, on reprend « N mots » de la consigne.
    // On n'invente plus de fourchette par défaut (elle contredisait la consigne).
    const nombreConsigne = question.text.match(/(\d+)\s*mots/i)?.[1];
    const objectif =
        question.min_words && question.max_words
            ? t('{min}–{max} mots', { min: question.min_words, max: question.max_words })
            : question.min_words
              ? t('{n} mots minimum', { n: question.min_words })
              : question.max_words
                ? t('{n} mots maximum', { n: question.max_words })
                : nombreConsigne
                  ? t('environ {n} mots', { n: nombreConsigne })
                  : null;
    const text = selectedAnswer ?? '';
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

    return (
        <div className="space-y-3">
            <p data-enonce className="text-[17px] font-semibold leading-snug">{question.text}</p>
            <textarea
                className="min-h-[34dvh] w-full rounded-xl border border-border bg-background p-4 text-base leading-relaxed focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:min-h-[220px]"
                placeholder={t('Rédige ton texte ici...')}
                value={text}
                onChange={(e) => onAnswer(question.id, e.target.value)}
            />
            <div className="flex justify-between text-[13px] text-muted-foreground">
                <span>{wordCount > 1 ? t('{n} mots', { n: wordCount }) : t('{n} mot', { n: wordCount })}</span>
                {objectif && <span>{t('Objectif : {objectif}', { objectif })}</span>}
            </div>
        </div>
    );
}
