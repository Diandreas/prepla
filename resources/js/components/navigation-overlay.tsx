import { LoadingAnimation } from '@/components/loading-animation';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

/**
 * Branded loading overlay (the "sablier" / loading.gif) shown during Inertia page
 * transitions that take more than a short threshold. Instant/prefetched
 * navigations resolve faster than the delay and never flash the overlay.
 * This makes the hourglass the DEFAULT loader across the whole app, not just
 * for AI generation.
 */
export function NavigationOverlay() {
    const [active, setActive] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const clear = () => {
            if (timer.current) {
                clearTimeout(timer.current);
                timer.current = null;
            }
        };

        const offStart = router.on('start', () => {
            clear();
            timer.current = setTimeout(() => {
                // Don't stack on top of a page that already shows its own loader
                // (e.g. the dashboard "Préparation en cours" when generating a node).
                if (document.querySelector('[data-page-loader]')) return;
                setActive(true);
            }, 220);
        });
        const stop = () => {
            clear();
            setActive(false);
        };
        const offFinish = router.on('finish', stop);
        const offCancel = router.on('cancel', stop);

        return () => {
            clear();
            offStart();
            offFinish();
            offCancel();
        };
    }, []);

    if (!active) return null;

    return (
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center">
            <div className="bg-background/65 absolute inset-0 backdrop-blur-[2px]" />
            <div className="relative">
                <LoadingAnimation size={120} />
            </div>
        </div>
    );
}
