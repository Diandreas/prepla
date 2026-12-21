import * as PP from '@/components/prepla-icons';
import { useEffect, useState } from 'react';
import { setSoundMuted, playSound } from '@/hooks/use-sound';
import { useT } from '@/lib/i18n/traduire';

const STORAGE_KEY = 'prepla-sound-muted';

/**
 * Settings control to mute/unmute the app's UI sound effects. Haptics (vibration)
 * are unaffected. Persists in localStorage (read by use-sound).
 */
export function SoundToggle({ className = '' }: { className?: string }) {
    const { t } = useT();
    const [muted, setMuted] = useState(false);

    useEffect(() => {
        try {
            setMuted(localStorage.getItem(STORAGE_KEY) === '1');
        } catch {
            /* no-op */
        }
    }, []);

    const toggle = () => {
        const next = !muted;
        setMuted(next);
        setSoundMuted(next);
        if (!next) playSound('pop'); // little confirmation when re-enabling
    };

    // Toute la ligne est le bouton (56 px) : plus besoin de viser le petit interrupteur.
    return (
        <button
            type="button"
            onClick={toggle}
            role="switch"
            aria-checked={!muted}
            className={`hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset ${className}`}
        >
            <span className="text-foreground grid h-[22px] w-[22px] shrink-0 place-items-center" aria-hidden="true">
                {muted ? (
                    <PP.VolumeX size={20} />
                ) : (
                    <PP.Volume2 size={20} />
                )}
            </span>
            <span className="min-w-0 flex-1">
                <span className="text-foreground block text-[15px] font-medium">{t('Effets sonores')}</span>
                <span className="text-muted-foreground block text-[13px]">{muted ? t('Désactivés') : t('Sons de réussite, d’erreur et de navigation')}</span>
            </span>
            <span aria-hidden="true" className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${muted ? 'bg-muted-foreground/30' : 'bg-primary'}`}>
                <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${muted ? 'translate-x-1' : 'translate-x-6'}`} />
            </span>
        </button>
    );
}
