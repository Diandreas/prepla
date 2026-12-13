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
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
                ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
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
