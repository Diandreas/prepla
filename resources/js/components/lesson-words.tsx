import axios from 'axios';
import { useState } from 'react';

export interface LessonWord {
    id: number;
    word: string;
    translation: string;
    example: string;
    saved: boolean;
}
export function LessonWords({ words }: { words: LessonWord[] }) {
    const [saved, setSaved] = useState(() => new Set(words.filter((w) => w.saved).map((w) => w.id)));
    const [pending, setPending] = useState<number | null>(null);
    const [error, setError] = useState('');
    if (!words.length) return null;
    return (
        <details className="border-primary/15 bg-primary/5 mb-5 rounded-2xl border p-4">
            <summary className="cursor-pointer text-sm font-bold">
                Les mots utiles de cette mission <span className="text-muted-foreground">· {words.length} mots</span>
            </summary>
            <p className="text-muted-foreground mt-2 text-xs">Observe leur utilisation, puis garde ceux que tu veux retrouver dans « Mes mots ».</p>
            <div className="mt-3 space-y-3">
                {words.map((word) => (
                    <div key={word.id} className="bg-card rounded-xl p-3">
                        <div className="flex items-start justify-between gap-3">
                            <p className="font-bold">
                                {word.word} <span className="text-muted-foreground font-normal">· {word.translation}</span>
                            </p>
                            <button
                                disabled={saved.has(word.id) || pending !== null}
                                className="text-primary disabled:text-muted-foreground shrink-0 text-xs font-semibold"
                                onClick={async () => {
                                    setPending(word.id);
                                    setError('');
                                    try {
                                        await axios.post(route('dictionary.save'), { dictionary_word_id: word.id });
                                        setSaved((previous) => new Set([...previous, word.id]));
                                    } catch {
                                        setError('Ce mot n’a pas été enregistré. Réessaie.');
                                    } finally {
                                        setPending(null);
                                    }
                                }}
                            >
                                {saved.has(word.id) ? '✓ Gardé' : pending === word.id ? '…' : '+ Garder'}
                            </button>
                        </div>
                        <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{word.example}</p>
                    </div>
                ))}
            </div>
            {error && (
                <p role="alert" className="text-destructive mt-3 text-sm">
                    {error}
                </p>
            )}
        </details>
    );
}
