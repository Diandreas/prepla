import { useAudioRecorder } from '@/hooks/use-audio-recorder';
import { useTts } from '@/hooks/use-tts';
import { nomFichierAudio } from '@/lib/format-audio';
import { useState } from 'react';

function csrfToken(): string {
    const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
    if (cookie) return decodeURIComponent(cookie.split('=')[1]);
    return (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null)?.content ?? '';
}

interface ListenRepeatProps {
    question: {
        id: string;
        audio_text?: string;
        correct_answer?: string;
        audio_url?: string;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
    lang?: string;
}

/**
 * Listen & Repeat (TOEFL 2026 / pronunciation) : on joue une phrase cible, l'élève
 * la répète, on transcrit son audio et on compare à la cible (score de fidélité).
 */
export function ListenRepeat({ question, onAnswer, selectedAnswer, disabled, lang = 'en' }: ListenRepeatProps) {
    const { speak, stop, isSpeaking } = useTts();
    const { isRecording, audioUrl, audioBlob, startRecording, stopRecording, error: micError } = useAudioRecorder();
    const [result, setResult] = useState<{ score: number; heard: string } | null>(null);
    const [evaluating, setEvaluating] = useState(false);
    const [evaluationFailed, setEvaluationFailed] = useState(false);

    const target = question.audio_text || question.correct_answer || '';

    const playTarget = () => {
        if (isSpeaking) {
            stop();
            return;
        }
        if (question.audio_url) {
            const a = new Audio(question.audio_url);
            a.play().catch(() => speak(target, lang));
        } else {
            speak(target, lang);
        }
    };

    const submit = async () => {
        if (!audioBlob || evaluating) return;
        setEvaluating(true);
        setEvaluationFailed(false);
        try {
            const fd = new FormData();
            fd.append('audio', audioBlob, nomFichierAudio(`repeat-${question.id}`, audioBlob));
            fd.append('prompt', `Repeat exactly this sentence: "${target}". Score how faithfully it was repeated.`);
            fd.append('lang', lang);
            const res = await fetch(route('api.exercise.evaluate-turn'), {
                method: 'POST',
                headers: { 'X-XSRF-TOKEN': csrfToken() },
                body: fd,
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const heard = (data.transcription ?? '').toString();
            // Fidelite = part des mots de la phrase retrouves dans ce qui a ete entendu.
            // Le chinois s'ecrit sans espace : on compare alors caractere par
            // caractere (sinon la phrase entiere comptait pour un seul « mot » et la
            // note tombait a 0 ou 100). La transcription ecrit les nombres en
            // chiffres (« 7 ») : on les remet en caracteres (« 七 ») avant.
            const CHIFFRES_HAN: Record<string, string> = {
                '0': '零',
                '1': '一',
                '2': '二',
                '3': '三',
                '4': '四',
                '5': '五',
                '6': '六',
                '7': '七',
                '8': '八',
                '9': '九',
                '10': '十',
            };
            const chinois = /\p{Script=Han}/u.test(target);
            const norm = (s: string) =>
                chinois
                    ? [...s.replace(/\d+/g, (n) => CHIFFRES_HAN[n] ?? n).replace(/[^\p{Script=Han}]/gu, '')]
                    : s
                          .toLowerCase()
                          .replace(/[^\p{L}\s]/gu, '')
                          .split(/\s+/)
                          .filter(Boolean);
            const t = norm(target),
                h = norm(heard);
            const restants = [...h];
            const hit = t.filter((w) => {
                const i = restants.indexOf(w);
                if (i < 0) return false;
                restants.splice(i, 1);
                return true;
            }).length;
            const score = t.length ? Math.round((hit / t.length) * 100) : (data.accuracy ?? 0);
            setResult({ score, heard });
            onAnswer(question.id, `repeat:${score}`);
        } catch {
            // Une panne de notre côté enregistrait 0 % de fidélité, définitivement, et
            // sans recours : l'apprenant payait notre indisponibilité. On ne note rien
            // et on lui rend la main.
            setEvaluationFailed(true);
        } finally {
            setEvaluating(false);
        }
    };

    return (
        <div className="space-y-4">
            <p className="text-muted-foreground text-sm font-bold">Écoute la phrase, puis répète-la le plus fidèlement possible.</p>

            <button
                onClick={playTarget}
                className="border-primary bg-primary/5 text-primary flex w-full items-center justify-center gap-3 rounded-xl border-2 px-4 py-3.5"
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <span className="text-sm font-bold">{isSpeaking ? 'Lecture…' : 'Écouter la phrase'}</span>
            </button>

            {micError && !disabled && (
                <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
                >
                    {micError} Sans micro, passe la question : elle ne comptera pas dans ton score.
                </p>
            )}

            {evaluationFailed && !disabled && (
                <div
                    role="alert"
                    className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                >
                    <p className="font-bold">Ta prononciation n'a pas pu être analysée.</p>
                    <p>Rien n'a été noté. Réessaie, ou passe la question — elle ne comptera pas dans ton score.</p>
                </div>
            )}

            {(micError || evaluationFailed) && !disabled && !selectedAnswer && (
                <button
                    onClick={() => onAnswer(question.id, '__skipped__')}
                    className="bg-primary text-primary-foreground rounded-lg px-4 py-2 text-xs font-bold"
                >
                    Passer cette question
                </button>
            )}

            {!result && !evaluating && !disabled && (
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => (isRecording ? stopRecording() : startRecording())}
                        className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${isRecording ? 'animate-pulse bg-red-600 text-white' : 'bg-primary text-primary-foreground'}`}
                    >
                        <div className={`h-3 w-3 rounded-full ${isRecording ? 'bg-white' : 'bg-white/60'}`} />
                        {isRecording ? 'Stop' : 'Répéter (enregistrer)'}
                    </button>
                    {audioUrl && !isRecording && (
                        <button onClick={submit} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white">
                            Valider
                        </button>
                    )}
                </div>
            )}
            {audioUrl && !isRecording && !result && <audio controls src={audioUrl} className="h-8 w-full" />}

            {evaluating && (
                <div className="text-primary flex items-center gap-2 text-xs font-bold">
                    <img src="/animation/loading.gif" alt="" width={20} height={20} /> Analyse de ta prononciation…
                </div>
            )}

            {result && (
                <div className="border-border bg-background space-y-2 rounded-xl border p-3">
                    <div className="flex items-center gap-2">
                        <span
                            className={`rounded-full px-2 py-0.5 text-xs font-black ${result.score >= 60 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}
                        >
                            {result.score}% fidélité
                        </span>
                    </div>
                    {result.heard && <p className="text-xs text-slate-600 italic">Entendu : « {result.heard} »</p>}
                    <p className="text-xs text-slate-500">Cible : {target}</p>
                </div>
            )}
        </div>
    );
}
