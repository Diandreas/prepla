import * as PP from '@/components/prepla-icons';
import { useTts } from '@/hooks/use-tts';
import { useT } from '@/lib/i18n/traduire';

interface SpeakButtonProps {
    /** Texte à lire à voix haute (TTS Deepgram + fallback navigateur). */
    text: string;
    /** Langue : slug DB ("english"/"french"/"german") ou code court ("en"/"fr"/"de"). */
    lang?: string;
    /** Libellé optionnel à afficher à côté de l'icône. */
    label?: string;
    className?: string;
    /** Variante compacte (icône seule) pour intégration dans une bulle de dialogue. */
    compact?: boolean;
}

/**
 * Bouton "Écouter" réutilisable. Utilise Deepgram côté serveur avec repli
 * automatique sur la synthèse vocale du navigateur, dans la bonne langue.
 */
export function SpeakButton({ text, lang = 'en', label, className = '', compact = false }: SpeakButtonProps) {
    const { t } = useT();
    const { speak, stop, isSpeaking } = useTts();

    if (!text || !text.trim()) return null;

    const handleClick = () => (isSpeaking ? stop() : speak(text, lang));

    const Icon = isSpeaking ? (
        // Pause / stop
        <PP.Pause size={16} className="h-4 w-4" />
    ) : (
        // Speaker
        <PP.Volume2 size={16} className="h-4 w-4" />
    );

    if (compact) {
        return (
            <button
                type="button"
                onClick={handleClick}
                title={isSpeaking ? t('Arrêter') : t('Écouter')}
                className={`inline-flex size-11 items-center justify-center rounded-full text-primary-texte transition hover:bg-primary/10 ${isSpeaking ? 'bg-primary/15' : ''} ${className}`}
            >
                {Icon}
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-4 text-[15px] font-semibold text-primary-texte transition hover:bg-primary/10 ${isSpeaking ? 'bg-primary/15' : ''} ${className}`}
        >
            {Icon}
            <span>{label ?? (isSpeaking ? t('Arrêter') : t('Écouter'))}</span>
        </button>
    );
}
