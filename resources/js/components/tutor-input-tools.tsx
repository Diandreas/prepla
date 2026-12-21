import axios from 'axios';
import { ImagePlus, Mic, Square } from '@/components/prepla-icons';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

/**
 * Dicter ou lire une photo, pour le coach. Le hook rend deux morceaux : les
 * boutons-icônes (44 px) à poser dans la barre de saisie, et la ligne d'état
 * (enregistrement, erreur) à poser au-dessus, seulement quand il y a à dire.
 */
export function useTutorInputTools({
    disabled,
    onText,
    onBusy,
}: {
    disabled: boolean;
    onText: (text: string) => void;
    onBusy: (busy: boolean) => void;
}) {
    const { t } = useT();
    const [phase, setPhase] = useState<'idle' | 'permission' | 'recording' | 'transcribing' | 'image'>('idle');
    const [error, setError] = useState('');
    const recorder = useRef<MediaRecorder | null>(null);
    const stream = useRef<MediaStream | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const alive = useRef(true);
    const discard = useRef(false);
    const fileInput = useRef<HTMLInputElement>(null);
    const abort = useRef<AbortController | null>(null);
    useEffect(() => {
        onBusy(phase !== 'idle');
    }, [phase, onBusy]);
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
            discard.current = true;
            if (timer.current) clearTimeout(timer.current);
            if (recorder.current?.state === 'recording') recorder.current.stop();
            stream.current?.getTracks().forEach((track) => track.stop());
            abort.current?.abort();
        };
    }, []);

    async function convert(file: Blob, kind: 'audio' | 'image', filename: string) {
        if (!alive.current) return;
        setPhase(kind === 'audio' ? 'transcribing' : 'image');
        setError('');
        const data = new FormData();
        data.append(kind, file, filename);
        abort.current = new AbortController();
        try {
            const response = await axios.post(route(kind === 'audio' ? 'ai-tools.explainer.transcribe' : 'ai-tools.explainer.image'), data, {
                signal: abort.current.signal,
            });
            const text = typeof response.data.text === 'string' ? response.data.text.trim() : '';
            if (!text) throw new Error(t('Aucun texte reconnu. Réessaie avec un enregistrement audible ou une photo plus nette.'));
            if (alive.current) onText(kind === 'image' ? t('Texte extrait de mon image :\n{texte}', { texte: text }) : text);
        } catch (e) {
            if (alive.current)
                setError(
                    axios.isAxiosError(e)
                        ? (e.response?.data?.error ?? t('Lecture impossible. Vérifie le fichier et ta connexion, puis réessaie.'))
                        : e instanceof Error
                          ? e.message
                          : t('Lecture impossible.'),
                );
        } finally {
            if (alive.current) setPhase('idle');
        }
    }

    function stop(cancel = false) {
        discard.current = cancel;
        if (timer.current) clearTimeout(timer.current);
        if (recorder.current?.state === 'recording') recorder.current.stop();
        stream.current?.getTracks().forEach((track) => track.stop());
        if (cancel) setPhase('idle');
    }

    async function start() {
        if (phase !== 'idle' || disabled) return;
        setError('');
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
            setError(t('Le micro n’est pas disponible dans ce navigateur. Tu peux écrire ta question ou joindre une photo.'));
            return;
        }
        setPhase('permission');
        try {
            const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!alive.current) {
                audio.getTracks().forEach((track) => track.stop());
                return;
            }
            stream.current = audio;
            discard.current = false;
            const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((type) => MediaRecorder.isTypeSupported(type));
            const recording = new MediaRecorder(audio, mime ? { mimeType: mime } : undefined);
            recorder.current = recording;
            const chunks: Blob[] = [];
            recording.ondataavailable = (event) => {
                if (event.data.size) chunks.push(event.data);
            };
            recording.onstop = () => {
                audio.getTracks().forEach((track) => track.stop());
                if (!alive.current || discard.current) return;
                const type = recording.mimeType || 'audio/webm';
                const blob = new Blob(chunks, { type });
                if (blob.size > 10 * 1024 * 1024) {
                    setError(t('Enregistrement trop volumineux. Fais une prise plus courte.'));
                    setPhase('idle');
                    return;
                }
                void convert(blob, 'audio', `question.${type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'}`);
            };
            recording.onerror = () => {
                stop(true);
                setError(t('Enregistrement interrompu. Réessaie.'));
            };
            recording.start(250);
            setPhase('recording');
            timer.current = setTimeout(() => stop(), 90000);
        } catch {
            stream.current?.getTracks().forEach((track) => track.stop());
            if (alive.current) {
                setPhase('idle');
                setError(t('Accès au micro refusé ou indisponible. Vérifie les autorisations du navigateur.'));
            }
        }
    }

    const enregistre = phase === 'recording';
    const message = enregistre
        ? t('Le micro enregistre… 90 secondes maximum.')
        : phase === 'permission'
          ? t('Autorise le micro dans ton navigateur.')
          : phase === 'transcribing'
            ? t('Transcription en cours…')
            : phase === 'image'
              ? t('Lecture du texte de la photo…')
              : '';
    const icone =
        'grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40';

    const boutons = (
        <>
            <button
                type="button"
                disabled={disabled || (phase !== 'idle' && !enregistre)}
                onClick={() => (enregistre ? stop() : void start())}
                aria-label={enregistre ? t('Arrêter et transcrire') : t('Dicter ma question')}
                aria-pressed={enregistre}
                title={enregistre ? t('Arrêter et transcrire') : t('Dicter ma question')}
                className={`${icone} ${enregistre ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : ''}`}
            >
                {enregistre ? <Square className="size-5" aria-hidden="true" /> : <Mic className="size-5" aria-hidden="true" />}
            </button>
            <button
                type="button"
                disabled={disabled || phase !== 'idle'}
                onClick={() => fileInput.current?.click()}
                aria-label={t('Lire une photo')}
                title={t('Lire une photo')}
                className={icone}
            >
                <ImagePlus className="size-5" aria-hidden="true" />
            </button>
            <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label={t('Photo du texte ou de l’exercice')}
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    if (file.size > 8 * 1024 * 1024) {
                        setError(t('Choisis une image de moins de 8 Mo.'));
                        return;
                    }
                    void convert(file, 'image', file.name);
                }}
            />
        </>
    );

    const statut =
        message || error ? (
            <div className="mb-2 space-y-1 px-1">
                {message && (
                    <div className="flex items-center justify-between gap-2">
                        <p role="status" className="text-muted-foreground text-[13px]">
                            {message}
                        </p>
                        {enregistre && (
                            <button
                                type="button"
                                onClick={() => stop(true)}
                                className="text-foreground min-h-11 shrink-0 px-2 text-[13px] font-semibold underline"
                            >
                                {t('Annuler')}
                            </button>
                        )}
                    </div>
                )}
                {error && (
                    <p role="alert" className="text-[13px] text-red-700 dark:text-red-400">
                        {error}
                    </p>
                )}
            </div>
        ) : null;

    return { boutons, statut };
}
