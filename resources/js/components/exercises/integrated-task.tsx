import { useState } from 'react';
import { useTts } from '@/hooks/use-tts';
import { useT } from '@/lib/i18n/traduire';
import { SpeakingRecorder } from './speaking-recorder';

interface IntegratedTaskProps {
    question: {
        id: string;
        text?: string;
        reading_passage?: { title: string; content: string };
        audio_text?: string;
        audio_url?: string;
        audio_lang?: string;
        writing_prompt?: string;
        speaking_prompt?: string;
        response_type?: 'writing' | 'speaking';
        min_words?: number;
        max_words?: number;
        prep_time?: number;
        speak_time?: number;
    };
    onAnswer: (questionId: string, answer: string | Blob) => void;
    selectedAnswer?: string | Blob;
    disabled?: boolean;
    lang?: string;
}

type Step = 'reading' | 'listening' | 'responding';

export function IntegratedTask({ question, onAnswer, selectedAnswer, disabled, lang = 'en' }: IntegratedTaskProps) {
    const { t } = useT();
    const hasReading = !!question.reading_passage;
    const hasAudio = !!(question.audio_text || question.audio_url);

    const initialStep: Step = hasReading ? 'reading' : hasAudio ? 'listening' : 'responding';
    const [step, setStep] = useState<Step>(selectedAnswer ? 'responding' : initialStep);
    // La reponse orale est un fichier : l'etat texte ne se remplit que depuis une
    // chaine, sinon value.trim() plantait l'ecran au remontage de la question.
    const [value, setValue] = useState(typeof selectedAnswer === 'string' ? selectedAnswer : '');
    const { speak, stop, isSpeaking, isSupported } = useTts();

    const minWords = question.min_words ?? 150;
    const maxWords = question.max_words ?? 225;
    const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
    const inRange = wordCount >= minWords && wordCount <= maxWords;

    const handleChange = (text: string) => {
        setValue(text);
        onAnswer(question.id, text);
    };

    const goToListening = () => {
        if (hasAudio) {
            setStep('listening');
        } else {
            setStep('responding');
        }
    };

    const goToResponding = () => {
        stop();
        setStep('responding');
    };

    const handlePlayAudio = () => {
        if (question.audio_text && isSupported) {
            // Priorité au audio_lang explicite de la question, sinon langue de l'examen.
            speak(question.audio_text, question.audio_lang ?? lang);
        }
    };

    const steps: { key: Step; label: string }[] = [];
    if (hasReading) steps.push({ key: 'reading', label: t('Lecture') });
    if (hasAudio) steps.push({ key: 'listening', label: t('Écoute') });
    steps.push({ key: 'responding', label: question.response_type === 'speaking' ? t('Expression orale') : t('Rédaction') });

    const currentIdx = steps.findIndex((s) => s.key === step);

    return (
        <div className="space-y-4">
            {/* Step indicator */}
            <div className="flex items-center gap-2">
                {steps.map((s, i) => (
                    <div key={s.key} className="flex items-center gap-2">
                        {i > 0 && <div className="h-px w-6 bg-border" />}
                        <div
                            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                                i === currentIdx
                                    ? 'bg-primary text-primary-foreground'
                                    : i < currentIdx
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-muted text-muted-foreground'
                            }`}
                        >
                            <span>{i + 1}</span>
                            <span>{s.label}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Reading step */}
            {step === 'reading' && question.reading_passage && (
                <div className="space-y-3">
                    <div className="rounded-xl border bg-muted/20 p-5">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                            {question.reading_passage.title}
                        </p>
                        <p className="text-sm leading-relaxed whitespace-pre-line">
                            {question.reading_passage.content}
                        </p>
                    </div>
                    {!disabled && (
                        <div className="flex justify-end">
                            <button
                                onClick={goToListening}
                                className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground"
                            >
                                {hasAudio ? t("Passer à l'écoute") : t('Passer à la rédaction')} →
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Listening step */}
            {step === 'listening' && (
                <div className="space-y-3">
                    <div className="flex flex-col items-center gap-4 rounded-xl border bg-muted/20 p-8">
                        {question.audio_url ? (
                            <audio controls src={question.audio_url} className="w-full max-w-md" />
                        ) : question.audio_text && isSupported ? (
                            <>
                                <div
                                    className={`flex h-20 w-20 items-center justify-center rounded-full ${
                                        isSpeaking ? 'bg-primary animate-pulse' : 'bg-muted'
                                    }`}
                                >
                                    <svg className="h-8 w-8 text-primary-foreground" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 8.5v7a4.49 4.49 0 002.5-3.5zM14 3.23v2.06a6.51 6.51 0 010 13.42v2.06A8.5 8.5 0 0014 3.23z" />
                                    </svg>
                                </div>
                                <button
                                    onClick={isSpeaking ? stop : handlePlayAudio}
                                    className={`rounded-xl px-6 py-3 text-sm font-bold text-white ${
                                        isSpeaking ? 'bg-red-500' : 'bg-primary'
                                    }`}
                                >
                                    {isSpeaking ? t('Arrêter') : t('Écouter le passage')}
                                </button>
                                <p className="text-xs text-muted-foreground">
                                    {t("Écoute attentivement : à l'examen, tu ne pourras écouter qu'une seule fois.")}
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">{t('Audio non disponible')}</p>
                        )}
                    </div>
                    {!disabled && (
                        <div className="flex justify-end">
                            <button
                                onClick={goToResponding}
                                className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground"
                            >
                                {t('Passer à la rédaction')} →
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Responding step — writing */}
            {step === 'responding' && question.response_type !== 'speaking' && (
                <div className="space-y-3">
                    <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
                        <p className="text-sm font-medium">{question.writing_prompt ?? question.text}</p>
                    </div>
                    <textarea
                        className="min-h-[200px] w-full rounded-lg border border-border bg-background p-4 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                        placeholder={t('Rédige ta réponse...')}
                        value={value}
                        onChange={(e) => handleChange(e.target.value)}
                        disabled={disabled}
                    />
                    <div className="flex justify-between text-sm">
                        <span
                            className={
                                inRange
                                    ? 'font-medium text-green-600'
                                    : wordCount > maxWords
                                      ? 'font-medium text-red-500'
                                      : 'text-muted-foreground'
                            }
                        >
                            {wordCount !== 1 ? t('{n} mots', { n: wordCount }) : t('{n} mot', { n: wordCount })}
                        </span>
                        <span className="text-muted-foreground">
                            {t('{min}–{max} mots', { min: minWords, max: maxWords })}
                        </span>
                    </div>
                </div>
            )}

            {/* Etape orale : l'ecran annoncait un enregistreur qui n'etait nulle part. */}
            {step === 'responding' && question.response_type === 'speaking' && (
                <SpeakingRecorder
                    question={{
                        id: question.id,
                        text: question.speaking_prompt ?? question.text ?? t('Réponds à l’oral.'),
                        prep_time: question.prep_time,
                        speak_time: question.speak_time,
                    }}
                    onAnswer={(_id, answer) => onAnswer(question.id, answer)}
                    selectedAnswer={selectedAnswer}
                    disabled={disabled}
                    lang={lang}
                />
            )}
        </div>
    );
}
