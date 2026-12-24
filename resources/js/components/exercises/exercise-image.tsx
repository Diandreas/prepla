import { useT } from '@/lib/i18n/traduire';
import { illustrationUrl } from '@/lib/illustration';
import { useEffect, useState, type ReactNode } from 'react';

interface ImageSource {
    image_url?: string | null;
    image_prompt?: string | null;
}

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';

export function exerciseImageUrl({ image_url, image_prompt }: ImageSource) {
    return text(image_url) || (text(image_prompt) ? illustrationUrl(text(image_prompt)) : null);
}

/** Certaines épreuves partagent un visuel entre plusieurs questions. Une scène
 * propre à la question reste prioritaire, sans mélange avec la scène commune. */
export function questionImageFields(question: Record<string, unknown>, content?: Record<string, unknown>) {
    const own = text(question.image_url) || text(question.image_prompt);
    const source = own ? question : content;
    const credit = text(source?.image_credits);
    // Une liste de crédits appartient aux choix en images : on n'y touche pas.
    return { image_url: text(source?.image_url), image_prompt: text(source?.image_prompt), ...(credit ? { image_credits: credit } : {}) };
}

/** L'auteur et la licence : la condition pour montrer une photo Creative Commons. */
export function ImageCredit({ credit }: { credit?: unknown }) {
    return text(credit) ? <p className="mt-1 text-center text-xs leading-tight break-words text-muted-foreground">{text(credit)}</p> : null;
}

const ownImage = new Set(['picture-mcq', 'matching', 'diagram-labeling', 'graph-description', 'speaking-recorder']);

/** Dans les autres formats, seul le fichier fourni accompagne la question.
 * Ni la description de génération ni la correction ne servent de légende. */
export function QuestionImage({ componentKey, src, credit }: { componentKey?: string; src?: string | null; credit?: unknown }) {
    const { t } = useT();
    const image = text(src);
    if ((componentKey && ownImage.has(componentKey)) || !image) return null;
    // Les documents de rédaction peuvent contenir une page entière de texte.
    const size = componentKey === 'essay-editor' ? 'h-auto w-full' : 'max-h-56 sm:max-h-72';
    return (
        <div className="mb-3">
            <ExerciseImage src={image} alt={t('En images')} className={`mx-auto rounded-xl object-contain ${size}`} />
            <ImageCredit credit={credit} />
        </div>
    );
}

interface ExerciseImageProps {
    src: string;
    alt: string;
    className: string;
    compact?: boolean;
    /** L'image ne viendra pas : l'écran peut montrer les mots à la place. */
    onFailure?: () => void;
    /** Les repères d'un schéma ne doivent apparaître que sur l'image chargée. */
    children?: ReactNode;
}

const retryDelays = [600, 1800];

export function ExerciseImage(props: ExerciseImageProps) {
    // Une nouvelle source repart à zéro, même quand le lecteur réutilise le composant.
    return <ImageRequest key={props.src} {...props} />;
}

function ImageRequest({ src, alt, className, compact, children, onFailure }: ExerciseImageProps) {
    const { t } = useT();
    const [attempt, setAttempt] = useState(0);
    const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
    const [tour, setTour] = useState(0);
    const [slow, setSlow] = useState(false);
    const failed = status === 'error' && attempt === retryDelays.length;

    useEffect(() => {
        if (status === 'loaded' || failed) return;
        // Une connexion lente ne se relance pas toute seule : repartir de zéro
        // gaspillerait ses données. On propose le bouton, le chargement continue.
        const timer = status === 'loading'
            ? window.setTimeout(() => setSlow(true), 12000)
            : window.setTimeout(() => {
                setAttempt(attempt + 1);
                setStatus('loading');
            }, retryDelays[attempt]);
        return () => window.clearTimeout(timer);
    }, [attempt, failed, status]);

    useEffect(() => {
        if (failed) onFailure?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [failed]);

    return (
        <>
            <img
                key={`${tour}-${attempt}`}
                src={src}
                alt={alt}
                className={status === 'loaded' ? className : 'hidden'}
                onLoad={() => setStatus('loaded')}
                onError={() => setStatus('error')}
            />
            {status === 'loaded' ? children : (
                <div className={`flex flex-col items-center justify-center gap-1 bg-muted text-center text-muted-foreground ${compact ? 'aspect-[4/3] max-h-48 min-h-14 w-full rounded-lg text-xs' : 'min-h-32 rounded-xl px-2 py-4 text-sm'}`}>
                    <span role="status" className={failed && compact ? 'sr-only' : ''}>
                        <span className="sr-only">{alt} </span>
                        {failed ? t("Impossible de lire l'image. Vérifie ta connexion et réessaie.") : t('Chargement…')}
                    </span>
                    {(failed || slow) && (
                        <button
                            type="button"
                            className={`relative z-10 inline-flex min-h-11 max-w-full items-center rounded-lg bg-background font-semibold text-primary-texte underline focus-visible:outline-2 focus-visible:outline-ring ${compact ? 'px-1' : 'px-3'}`}
                            onClick={() => {
                                setSlow(false);
                                // Une clé neuve à chaque fois, sinon le navigateur ne redemande rien.
                                setTour(tour + 1);
                                setAttempt(0);
                                setStatus('loading');
                            }}
                        >
                            {t('Réessayer')}<span className="sr-only"> {alt}</span>
                        </button>
                    )}
                </div>
            )}
        </>
    );
}
