import { useAudioRecorder } from '@/hooks/use-audio-recorder';
import { useTts } from '@/hooks/use-tts';
import { nomFichierAudio } from '@/lib/format-audio';
import { prefetchTts } from '@/lib/tts-cache';
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

// Read the freshest CSRF token (cookie tracks the live session).
function csrfToken(): string {
    const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
    if (cookie) return decodeURIComponent(cookie.split('=')[1]);
    return (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null)?.content ?? '';
}

interface DialogueTurn {
    speaker: 'examiner' | 'candidate';
    text?: string;
    prompt?: string;
}

interface TurnResult {
    accuracy: number;
    transcription: string;
    covered: string[];
    missing: string[];
    explanation: string;
    // Le tour n'a pas pu être analysé (panne réseau ou IA). Il ne doit pas peser
    // dans la moyenne : une indisponibilité de notre côté enregistrait 0 % et
    // tirait tout le jeu de rôle vers le bas.
    failed?: boolean;
}

interface RolePlayProps {
    question: {
        id: string;
        scenario?: string;
        role?: string;
        dialogue_turns?: DialogueTurn[];
        prep_time?: number;
        speak_time_per_turn?: number;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
    lang?: string;
}

function asText(v: unknown): string {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'object') {
        const o = v as { concept?: unknown; text?: unknown; hint?: unknown };
        return String(o.concept ?? o.text ?? o.hint ?? '');
    }
    return String(v);
}

export function RolePlay({ question, onAnswer, selectedAnswer, disabled, lang = 'en' }: RolePlayProps) {
    const { t: tr } = useT();
    const { speak, stop, isSpeaking } = useTts();
    const [currentTurn, setCurrentTurn] = useState(0);
    const { isRecording, audioUrl, audioBlob, startRecording, stopRecording, clearRecording, error } = useAudioRecorder();
    // Per-turn live correction results, keyed by turn index.
    const [turnResults, setTurnResults] = useState<Record<number, TurnResult>>({});
    const [evaluatingTurn, setEvaluatingTurn] = useState<number | null>(null);

    const rawTurns = Array.isArray(question.dialogue_turns) ? question.dialogue_turns : [];
    const isExaminerTurn = (t?: DialogueTurn): boolean => {
        if (!t) return false;
        const s = (t.speaker ?? '').toLowerCase();
        if (['examiner', 'interviewer', 'teacher', 'examinateur', 'prof', 'professeur', 'agent', 'system'].some((k) => s.includes(k))) return true;
        if (['candidate', 'student', 'you', 'user', 'me', 'candidat', 'élève', 'eleve', 'client'].some((k) => s.includes(k))) return false;
        return !!(t.text && t.text.trim());
    };
    // If the AI emitted every turn as "examiner" with the candidate reply hidden in
    // `prompt`, expand each into [examiner, candidate(prompt)] so the user speaks.
    const hasRealCandidate = rawTurns.some((t) => !isExaminerTurn(t));
    const turns: DialogueTurn[] = (() => {
        if (hasRealCandidate) return rawTurns;
        const expanded: DialogueTurn[] = [];
        for (const t of rawTurns) {
            expanded.push(t);
            if (t?.prompt && t.prompt.trim()) expanded.push({ speaker: 'candidate', prompt: t.prompt });
        }
        return expanded.length ? expanded : rawTurns;
    })();

    const candidateTurns = turns.filter((t) => !isExaminerTurn(t));
    const answeredCount = Object.keys(turnResults).length;
    const allDone = !!selectedAnswer || (candidateTurns.length > 0 && answeredCount >= candidateTurns.length);
    const isMyTurn = !disabled && !allDone && !isExaminerTurn(turns[currentTurn]);
    const currentDone = turnResults[currentTurn] !== undefined;

    // Prefetch every examiner line at mount so each turn's audio plays instantly
    // (deduped with the session player's own prefetch — cache hits are free).
    useEffect(() => {
        const lines = rawTurns.filter((t) => isExaminerTurn(t) && t?.text).map((t) => ({ text: t.text, lang }));
        if (lines.length) void prefetchTts(lines);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Auto-play the examiner line when we reach their turn.
    useEffect(() => {
        if (disabled || allDone) return;
        const turn = turns[currentTurn];
        if (isExaminerTurn(turn) && turn?.text) speak(turn.text, lang);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentTurn]);

    useEffect(() => () => stop(), [stop]);

    const handleRecord = async () => {
        if (isRecording) stopRecording();
        else await startRecording();
    };

    // Evaluate the current candidate turn LIVE: send the audio blob + turn prompt.
    const submitTurn = async () => {
        if (!audioBlob || evaluatingTurn !== null) return;
        setEvaluatingTurn(currentTurn);
        try {
            const fd = new FormData();
            fd.append('audio', audioBlob, nomFichierAudio(`turn-${currentTurn}`, audioBlob));
            fd.append('prompt', turns[currentTurn]?.prompt ?? '');
            fd.append('lang', lang);
            const res = await fetch(route('api.exercise.evaluate-turn'), {
                method: 'POST',
                headers: { 'X-XSRF-TOKEN': csrfToken() },
                body: fd,
            });
            const data = await res.json();
            setTurnResults((prev) => ({
                ...prev,
                [currentTurn]: {
                    accuracy: data.accuracy ?? 0,
                    transcription: data.transcription ?? '',
                    covered: data.covered_points ?? [],
                    missing: data.missing_points ?? [],
                    explanation: asText(data.explanation),
                },
            }));
        } catch {
            setTurnResults((prev) => ({
                ...prev,
                [currentTurn]: {
                    accuracy: 0,
                    transcription: '',
                    covered: [],
                    missing: [],
                    explanation: tr("Ce tour n'a pas pu être analysé. Il ne compte pas dans ta moyenne."),
                    failed: true,
                },
            }));
        } finally {
            setEvaluatingTurn(null);
        }
    };

    const goNext = () => {
        stop();
        clearRecording();
        const nextIdx = currentTurn + 1;
        if (nextIdx >= turns.length) {
            // Synthèse : moyenne des tours réellement analysés. Les tours tombés en
            // panne sont écartés ; si aucun n'a pu l'être, rien n'est noté plutôt que
            // d'enregistrer un zéro qui n'appartient pas à l'apprenant.
            const scored = Object.values(turnResults).filter((r) => !r.failed);
            if (scored.length === 0) {
                onAnswer(question.id, '__no_dialogue__');
                return;
            }
            const avg = Math.round(scored.reduce((a, r) => a + r.accuracy, 0) / scored.length);
            onAnswer(question.id, `completed:${avg}`);
        } else {
            setCurrentTurn(nextIdx);
        }
    };

    return (
        <div className="space-y-4">
            {/* Scenario */}
            <div className="border-primary/20 bg-primary/5 rounded-xl border-2 p-4">
                <p className="text-primary mb-1 text-xs font-bold tracking-wider uppercase">{tr('Scénario')}</p>
                <p className="text-sm">{question.scenario}</p>
                <p className="text-primary mt-2 text-sm font-medium italic">{tr('Ton rôle : {role}', { role: question.role })}</p>
            </div>

            {/* Whose turn */}
            {turns.length > 0 &&
                !allDone &&
                !disabled &&
                (isMyTurn ? (
                    <div className="flex items-center gap-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4" />
                            </svg>
                        </span>
                        <p className="text-sm font-black text-emerald-700">{tr('À toi de parler')}</p>
                    </div>
                ) : (
                    <div className="border-border bg-muted/50 flex items-center gap-2 rounded-xl border px-4 py-2.5">
                        <span className="bg-muted text-muted-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                                <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                            </svg>
                        </span>
                        <p className="text-muted-foreground text-sm font-bold">{tr("L'examinateur parle — écoute puis « Continuer »")}</p>
                    </div>
                ))}

            {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
            {turns.length === 0 && (
                <div className="border-border bg-muted/50 text-muted-foreground space-y-3 rounded-xl border px-6 py-4 text-sm">
                    <p>{tr('Dialogue non disponible pour cet exercice.')}</p>
                    {!disabled && !selectedAnswer && (
                        <button
                            onClick={() => onAnswer(question.id, '__no_dialogue__')}
                            className="bg-primary text-primary-foreground rounded-lg px-4 py-2 text-xs font-bold"
                        >
                            {tr('Passer cette question')}
                        </button>
                    )}
                </div>
            )}

            {/* Dialogue */}
            <div className="space-y-3">
                {turns.map((turn, i) => {
                    const isCurrent = i === currentTurn;
                    const isFuture = i > currentTurn;
                    const isExaminer = isExaminerTurn(turn);
                    const result = turnResults[i];

                    if (isFuture && !allDone) return null;

                    return (
                        <div key={i} className={`flex ${isExaminer ? 'justify-start' : 'justify-end'}`}>
                            <div
                                className={`max-w-[85%] rounded-2xl p-3 ${isExaminer ? 'bg-muted/50 rounded-tl-sm' : 'bg-primary/10 rounded-tr-sm'}`}
                            >
                                <p className="text-muted-foreground mb-1 text-xs font-bold tracking-wider uppercase">
                                    {isExaminer ? tr('Examinateur') : tr('Toi')}
                                </p>

                                {isExaminer ? (
                                    <div className="space-y-2">
                                        <div className="flex items-start gap-2">
                                            <p className="flex-1 text-sm">{turn.text}</p>
                                            {turn.text && (
                                                // Reuses THIS component's own speak/stop/isSpeaking (not a separate
                                                // SpeakButton instance) so "replay" always stops the auto-played
                                                // audio first instead of overlapping it — two independent useTts()
                                                // instances each keep their own <audio>, with no way to stop the
                                                // other's, which is exactly what caused two overlapping voices.
                                                <button
                                                    type="button"
                                                    onClick={() => (isSpeaking ? stop() : speak(turn.text!, lang))}
                                                    title={isSpeaking ? tr('Arrêter') : tr('Écouter')}
                                                    className={`text-primary hover:bg-primary/10 inline-flex shrink-0 items-center justify-center rounded-full p-1.5 transition ${isSpeaking ? 'animate-pulse' : ''}`}
                                                >
                                                    {isSpeaking ? (
                                                        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                                                            <path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
                                                        </svg>
                                                    ) : (
                                                        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                                                            <path d="M10 3.75a.75.75 0 00-1.264-.546L5.203 6.5H3.667A1.667 1.667 0 002 8.167v3.666A1.667 1.667 0 003.667 13.5h1.536l3.533 3.296A.75.75 0 0010 16.25V3.75zM13.78 7.22a.75.75 0 10-1.06 1.06 2.5 2.5 0 010 3.54.75.75 0 101.06 1.06 4 4 0 000-5.66zM15.9 5.1a.75.75 0 10-1.06 1.06 5.5 5.5 0 010 7.78.75.75 0 101.06 1.06 7 7 0 000-9.9z" />
                                                        </svg>
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                        {isCurrent && !disabled && !allDone && (
                                            <button
                                                onClick={goNext}
                                                className="bg-primary text-primary-foreground rounded-xl px-4 py-2 text-sm font-bold"
                                            >
                                                {tr('Continuer')}
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {turn.prompt && <p className="text-muted-foreground text-xs italic">{turn.prompt}</p>}

                                        {/* Recording controls — only on the current unanswered candidate turn */}
                                        {isCurrent && !disabled && !currentDone && evaluatingTurn !== i && (
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    onClick={handleRecord}
                                                    className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all ${isRecording ? 'animate-pulse bg-red-600 text-white' : 'bg-primary text-primary-foreground'}`}
                                                >
                                                    <div className={`h-3 w-3 rounded-full ${isRecording ? 'bg-white' : 'bg-white/60'}`} />
                                                    {isRecording ? tr('Stop') : tr('Enregistrer@@audio')}
                                                </button>
                                                {audioUrl && !isRecording && (
                                                    <button
                                                        onClick={submitTurn}
                                                        className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white"
                                                    >
                                                        {tr('Valider ma réponse')}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                        {isCurrent && audioUrl && !isRecording && !currentDone && evaluatingTurn !== i && (
                                            <audio controls src={audioUrl} className="h-8 w-full" />
                                        )}

                                        {/* Mini-loader during evaluation */}
                                        {evaluatingTurn === i && (
                                            <div className="text-primary flex items-center gap-2 text-xs font-bold">
                                                <img src="/animation/loading.gif" alt="" width={20} height={20} />
                                                {tr('Analyse de ta réponse…')}
                                            </div>
                                        )}

                                        {/* Per-turn correction */}
                                        {result && (
                                            <div className="border-border bg-background space-y-2 rounded-xl border p-2.5">
                                                {result.transcription ? (
                                                    <p className="text-xs text-slate-600 italic">« {result.transcription} »</p>
                                                ) : (
                                                    <p className="text-xs text-amber-600 italic">{tr('Aucun son détecté.')}</p>
                                                )}
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-xs font-black ${result.accuracy >= 50 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}
                                                    >
                                                        {result.accuracy}%
                                                    </span>
                                                    {result.accuracy >= 50 && <span className="text-xs font-bold text-emerald-600">{tr('Validé@@exercice')}</span>}
                                                </div>
                                                {result.covered.length > 0 && (
                                                    <ul className="space-y-0.5">
                                                        {result.covered.map((p, k) => (
                                                            <li key={k} className="text-xs text-emerald-700">
                                                                ✓ {p}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                                {result.missing.length > 0 && (
                                                    <ul className="space-y-0.5">
                                                        {result.missing.map((p, k) => (
                                                            <li key={k} className="text-xs text-amber-700">
                                                                + {p}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                                {result.explanation && <p className="text-xs text-slate-600">{result.explanation}</p>}
                                                {isCurrent && !disabled && (
                                                    <button
                                                        onClick={goNext}
                                                        className="bg-primary text-primary-foreground mt-1 rounded-xl px-4 py-2 text-sm font-bold"
                                                    >
                                                        {tr('Continuer')}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {allDone && (
                <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center">
                    <p className="text-sm font-black text-emerald-700">{tr('Dialogue terminé !')}</p>
                    <p className="text-xs text-emerald-600">
                        {tr('Score moyen :')}{' '}
                        {Object.values(turnResults).filter((r) => !r.failed).length
                            ? Math.round(
                                  Object.values(turnResults)
                                      .filter((r) => !r.failed)
                                      .reduce((a, r) => a + r.accuracy, 0) / Object.values(turnResults).filter((r) => !r.failed).length,
                              )
                            : 0}
                        %
                    </p>
                </div>
            )}
        </div>
    );
}
