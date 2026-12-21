import { CalendarDays } from '@/components/prepla-icons';
import { useRef } from 'react';
import { useT } from '@/lib/i18n/traduire';
import { cn } from '@/lib/utils';

/**
 * Un champ de date affiché à la française (« 20 juin 2027 »), quel que
 * soit le réglage du navigateur : le champ natif montrait « mm/dd/yyyy ».
 * Le sélecteur natif du téléphone s'ouvre toujours au toucher : le vrai champ
 * date, transparent, recouvre le bouton.
 */
export function ChoixDate({
    value,
    onChange,
    labelledBy,
    className,
    placeholder,
}: {
    /** AAAA-MM-JJ, ou vide. */
    value: string;
    onChange: (v: string) => void;
    labelledBy?: string;
    className?: string;
    placeholder?: string;
}) {
    const { t, langue, locale } = useT();
    const champ = useRef<HTMLInputElement>(null);
    const date = value ? new Date(`${value}T12:00:00`) : null;
    const texte =
        date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : null;

    return (
        <div className={cn('relative flex items-center gap-2 px-3', className)}>
            <CalendarDays className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
            <span className={cn('min-w-0 flex-1 truncate', texte ? 'text-foreground' : 'text-muted-foreground font-medium')} aria-hidden="true">
                {texte ?? placeholder ?? t('Choisir')}
            </span>
            <input
                ref={champ}
                type="date"
                lang={langue}
                value={value}
                aria-labelledby={labelledBy}
                onChange={(e) => onChange(e.target.value)}
                onClick={() => {
                    // Sur ordinateur, le calendrier ne s'ouvre qu'avec showPicker.
                    try {
                        champ.current?.showPicker?.();
                    } catch {
                        // Navigateur sans showPicker : le toucher ouvre déjà le sélecteur.
                    }
                }}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
        </div>
    );
}
