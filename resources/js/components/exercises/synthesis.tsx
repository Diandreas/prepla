import { useState } from 'react';
import { coerceOption, collection } from './normalize-options';
import { useT } from '@/lib/i18n/traduire';

interface SynthesisProps {
    question: {
        id: string;
        documents: { title: string; content: string }[];
        sources?: { title?: unknown; content?: unknown }[];
        writing_prompt: string;
        min_words?: number;
        max_words?: number;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
}

export function Synthesis({ question, onAnswer, selectedAnswer, disabled }: SynthesisProps) {
    const { t } = useT();
    const [value, setValue] = useState(selectedAnswer ?? '');
    const [expandedDoc, setExpandedDoc] = useState<number | null>(0);
    const minWords = question.min_words ?? 220;
    const maxWords = question.max_words ?? 250;
    const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
    const inRange = wordCount >= minWords && wordCount <= maxWords;

    const handleChange = (text: string) => {
        setValue(text);
        onAnswer(question.id, text);
    };

    return (
        <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
                <p className="text-muted-foreground text-xs font-bold tracking-wider uppercase">{t('Documents sources')}</p>
                {collection<{ title?: unknown; content?: unknown } | null>(question.documents ?? question.sources).map((doc, i) => {
                    const title = coerceOption(doc?.title);
                    const content = coerceOption(doc?.content);
                    return (
                        <div key={i} className="overflow-hidden rounded-xl border">
                            <button
                                onClick={() => setExpandedDoc(expandedDoc === i ? null : i)}
                                className="bg-muted/30 flex w-full items-center justify-between px-4 py-3 text-left"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="bg-primary text-primary-foreground flex h-6 w-6 items-center justify-center rounded text-xs font-bold">
                                        {i + 1}
                                    </span>
                                    <span className="text-sm font-semibold">{title}</span>
                                </div>
                                <span className="text-muted-foreground text-xs">{expandedDoc === i ? '▲' : '▼'}</span>
                            </button>
                            {expandedDoc === i && (
                                <div className="bg-background border-t p-4">
                                    <p className="text-sm leading-relaxed whitespace-pre-line">{content}</p>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Writing prompt */}
            <div className="border-primary/20 bg-primary/5 rounded-xl border-2 p-4">
                <p className="text-sm font-medium">{coerceOption(question.writing_prompt)}</p>
            </div>

            {/* Textarea */}
            <textarea
                className="border-border bg-background focus:border-primary focus:ring-primary min-h-[200px] w-full rounded-lg border p-4 text-base focus:ring-1 focus:outline-none disabled:opacity-50"
                placeholder={t('Rédige ta synthèse ici...')}
                value={value}
                onChange={(e) => handleChange(e.target.value)}
                disabled={disabled}
            />

            <div className="flex justify-between text-sm">
                <span
                    className={inRange ? 'font-medium text-green-600' : wordCount > maxWords ? 'font-medium text-red-500' : 'text-muted-foreground'}
                >
                    {wordCount !== 1 ? t('{n} mots', { n: wordCount }) : t('{n} mot', { n: wordCount })}
                </span>
                <span className="text-muted-foreground">
                    {t('{min}–{max} mots', { min: minWords, max: maxWords })}
                </span>
            </div>
        </div>
    );
}
