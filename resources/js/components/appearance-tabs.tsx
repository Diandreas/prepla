import { Appearance, useAppearance } from '@/hooks/use-appearance';
import { useT } from '@/lib/i18n/traduire';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

const CHOIX: { value: Appearance; icon: string; label: string }[] = [
    { value: 'light', icon: 'sun', label: 'Clair' },
    { value: 'dark', icon: 'moon', label: 'Sombre' },
    { value: 'system', icon: 'monitor', label: 'Comme le téléphone' },
];

/**
 * Le choix du thème : trois lignes de 56 px, un bouton radio par ligne.
 * À placer dans une liste groupée (le parent porte la bordure).
 */
export default function AppearanceToggleTab({ className = '' }: { className?: string }) {
    const { appearance, updateAppearance } = useAppearance();
    const { t } = useT();

    return (
        <div role="radiogroup" aria-label={t('Thème de l’affichage')} className={cn('divide-border divide-y', className)}>
            {CHOIX.map(({ value, icon, label }) => {
                const actif = appearance === value;
                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={actif}
                        onClick={() => updateAppearance(value)}
                        className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                    >
                        <img src={`/icons/${icon}.png`} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0 object-contain" />
                        <span className={cn('min-w-0 flex-1 text-[15px]', actif ? 'text-foreground font-bold' : 'text-foreground font-medium')}>{t(label)}</span>
                        <span
                            aria-hidden="true"
                            className={cn(
                                'grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors',
                                actif ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40',
                            )}
                        >
                            {actif && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
