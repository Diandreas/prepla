import { useState } from 'react';
import { coerceOption } from './normalize-options';

interface Paragraph {
    id: string;
    text: string;
}

interface GappedTextProps {
    question: {
        id: string;
        text?: string;
        // Generator shape:
        passage_parts?: string[]; // text chunks; gaps are BETWEEN parts
        paragraphs?: Paragraph[]; // movable paragraphs {id, text}
        correct_order?: string[]; // paragraph ids in correct gap order
        // Legacy shape:
        passage_with_gaps?: (string | null)[];
        removed_paragraphs?: string[];
    };
    onAnswer: (questionId: string, answer: Record<string, string>) => void;
    selectedAnswer?: Record<string, string>;
    disabled?: boolean;
}

export function GappedText({ question, onAnswer, selectedAnswer, disabled }: GappedTextProps) {
    // Normalize to: an array of text blocks + gap slots, and a list of movable items
    // {key, label} where key is what we compare against correct_order/answer.
    const usingGenerator = Array.isArray(question.passage_parts) && Array.isArray(question.paragraphs);

    // Build the rendered sequence: [text, GAP, text, GAP, …]
    const textBlocks: string[] = usingGenerator
        ? (question.passage_parts as string[])
        : (question.passage_with_gaps ?? []).filter((x): x is string => typeof x === 'string');

    // gapCount = number of gaps. For generator: parts.length - 1. For legacy: count nulls.
    const gapCount = usingGenerator
        ? Math.max((question.passage_parts as string[]).length - 1, 0)
        : (question.passage_with_gaps ?? []).filter((x) => x === null).length;

    // Movable items: generator → paragraphs {id,text}; legacy → removed_paragraphs (text only).
    const items: { key: string; label: string }[] = usingGenerator
        ? (question.paragraphs as Paragraph[]).map((p) => ({ key: coerceOption(p?.id), label: coerceOption(p?.text) }))
        : (question.removed_paragraphs ?? []).map((t, i) => ({ key: String(i), label: coerceOption(t) }));

    const [placements, setPlacements] = useState<Record<string, string>>(selectedAnswer ?? {});
    const [selectedItem, setSelectedItem] = useState<string | null>(null);

    const placedKeys = new Set(Object.values(placements));

    // Un placement suffit pour que la reponse existe : il fallait avant remplir TOUS
    // les trous, sinon rien n'etait transmis et « Verifier » restait eteint. Retirer
    // un paragraphe ne changeait rien non plus a ce qui serait corrige.
    // La carte envoyee reste DENSE (une entree par trou, '' si vide) : le correcteur
    // trie les cles puis compacte les valeurs, donc un trou absent decalerait d'un
    // cran tous les paragraphes suivants et les compterait faux.
    const report = (next: Record<string, string>) => {
        if (gapCount <= 0) return;
        const dense = Object.fromEntries(Array.from({ length: gapCount }, (_, gi) => [String(gi), next[String(gi)] ?? '']));
        // Transmise meme entierement vide : sinon retirer le dernier paragraphe
        // laissait le lecteur sur le placement precedent, et c'est lui qui etait note.
        onAnswer(question.id, dense);
    };

    const handleGapClick = (gapKey: string) => {
        if (disabled) return;
        if (placements[gapKey]) {
            const next = { ...placements };
            delete next[gapKey];
            setPlacements(next);
            report(next);
            return;
        }
        if (selectedItem) {
            const next = { ...placements, [gapKey]: selectedItem };
            setPlacements(next);
            setSelectedItem(null);
            report(next);
        }
    };

    const handleItemClick = (key: string) => {
        if (disabled) return;
        setSelectedItem(selectedItem === key ? null : key);
    };

    const labelOf = (key: string) => items.find((it) => it.key === key)?.label ?? key;

    // Render the passage with gaps interleaved between text blocks.
    const sequence: { type: 'text' | 'gap'; value: string; gapIndex?: number }[] = [];
    textBlocks.forEach((block, i) => {
        sequence.push({ type: 'text', value: block });
        if (i < gapCount) sequence.push({ type: 'gap', value: '', gapIndex: i });
    });

    return (
        <div className="space-y-5">
            {question.text && (
                <p data-enonce className="lecteur-enonce">
                    {question.text}
                </p>
            )}

            {/* Passage with gaps */}
            <div className="space-y-3">
                {sequence.map((node, i) => {
                    if (node.type === 'text') {
                        if (!node.value) return null;
                        return (
                            <p key={i} className="lecteur-passage bg-muted/30 rounded-xl p-3">
                                {node.value}
                            </p>
                        );
                    }
                    const gapKey = String(node.gapIndex);
                    const placed = placements[gapKey];
                    return (
                        <button
                            key={i}
                            type="button"
                            onClick={() => handleGapClick(gapKey)}
                            disabled={disabled}
                            className={`focus-visible:ring-ring focus-visible:ring-offset-background min-h-14 w-full rounded-2xl border-[1.5px] border-dashed p-4 text-left text-base transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${
                                placed
                                    ? 'border-primary/50 bg-primary/5'
                                    : selectedItem
                                      ? 'border-primary bg-primary/10 cursor-pointer motion-safe:animate-pulse'
                                      : 'border-muted-foreground/30 bg-muted/10'
                            } disabled:opacity-50`}
                        >
                            {placed ? (
                                <div className="flex items-start gap-2">
                                    <span className="bg-primary text-primary-foreground mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-bold">
                                        {(node.gapIndex ?? 0) + 1}
                                    </span>
                                    <span className="italic">{labelOf(placed)}</span>
                                    {!disabled && (
                                        <span className="text-muted-foreground ml-auto shrink-0 text-[0.8125rem]" aria-label="Retirer">
                                            ✕
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <span className="text-muted-foreground">
                                    Espace {(node.gapIndex ?? 0) + 1} —{' '}
                                    {selectedItem ? 'Touche ici pour placer le paragraphe' : 'Choisis d’abord un paragraphe ci-dessous'}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Movable items */}
            <div>
                <p className="text-muted-foreground mb-2 text-[0.8125rem] font-semibold">Paragraphes à placer</p>
                <div className="space-y-2">
                    {items.map((it) => {
                        const isPlaced = placedKeys.has(it.key);
                        const isSelected = selectedItem === it.key;
                        return (
                            <button
                                key={it.key}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => !isPlaced && handleItemClick(it.key)}
                                disabled={disabled || isPlaced}
                                className={`focus-visible:ring-ring focus-visible:ring-offset-background min-h-14 w-full rounded-2xl border-[1.5px] p-3 text-left text-base transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${
                                    isPlaced
                                        ? 'border-muted bg-muted/30 text-muted-foreground line-through opacity-50'
                                        : isSelected
                                          ? 'border-primary bg-primary/10 shadow-sm'
                                          : 'border-border bg-background hover:border-primary/50'
                                } disabled:cursor-not-allowed`}
                            >
                                {it.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
