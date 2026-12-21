import * as PP from '@/components/prepla-icons';
import { useTts } from '@/hooks/use-tts';
import { useT } from '@/lib/i18n/traduire';
import { coerceOption } from './normalize-options';
import { normalizeOptions } from './normalize-options';

interface ListenChooseResponseProps {
    question: {
        id: string;
        audio_text?: string;       // the prompt sentence/question heard
        options?: unknown;         // 4 possible replies (text)
        correct_answer?: unknown;  // letter
        audio_url?: string;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
    lang?: string;
}

/**
 * TOEFL 2026 "Listen and Choose a Response" : on entend une phrase/question, on
 * choisit la meilleure réponse (pragmatique). On peut écouter le prompt ET chaque
 * réponse via TTS.
 */
export function ListenChooseResponse({ question, onAnswer, selectedAnswer, disabled, lang = 'en' }: ListenChooseResponseProps) {
    const { t } = useT();
    const { speak, stop, isSpeaking } = useTts();
    const options = normalizeOptions(question.options);
    const correct = String(question.correct_answer ?? '').trim().toUpperCase();
    // Enonce LU : un objet est « vrai » mais n'a pas de .trim — la lecture a voix
    // haute levait une erreur dans le clic, hors de portee des barrieres React.
    const prompt = coerceOption(question.audio_text);

    const playPrompt = () => {
        if (isSpeaking) { stop(); return; }
        if (question.audio_url) { new Audio(question.audio_url).play().catch(() => speak(prompt, lang)); }
        else speak(prompt, lang);
    };

    return (
        <div className="space-y-3">
            <p className="text-sm font-bold text-muted-foreground">{t('Écoute, puis choisis la meilleure réponse.')}</p>

            <button onClick={playPrompt}
                className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-primary bg-primary/5 px-4 py-3 text-primary">
                <PP.Volume2 size={20} />
                <span className="text-sm font-bold">{isSpeaking ? t('Lecture…') : t('Écouter')}</span>
            </button>

            <div className="grid gap-2">
                {options.map((opt, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const sel = (selectedAnswer ?? '').toUpperCase() === letter;
                    const isCorrect = disabled && correct === letter;
                    const isWrong = disabled && sel && correct !== letter;
                    return (
                        <div key={i}
                            className={`flex items-center gap-2 rounded-xl border-2 p-2 ${
                                isCorrect ? 'border-emerald-400 bg-emerald-50'
                                : isWrong ? 'border-red-400 bg-red-50'
                                : sel ? 'border-primary bg-primary/5' : 'border-border'}`}>
                            <button onClick={() => !disabled && onAnswer(question.id, letter)} disabled={disabled}
                                className="flex flex-1 items-center gap-2.5 text-left text-sm">
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${sel || isCorrect ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{letter}</span>
                                {opt}
                            </button>
                            <button onClick={() => speak(opt, lang)} className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-primary" title={t('Écouter cette réponse')}>
                                <PP.Volume1 size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
