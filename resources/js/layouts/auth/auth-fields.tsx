import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ComponentProps, useState } from 'react';

/** Champs des ecrans de connexion : 48 px de haut, 16 px de texte (pas de zoom iOS). */
export const AUTH_INPUT = 'h-12 rounded-xl bg-white text-base md:text-base dark:bg-card';

/** Bouton principal des ecrans de connexion : 48 px, pleine largeur. */
export const AUTH_BUTTON = 'h-12 w-full rounded-xl text-base font-semibold';

/** Le bouton Google, porte a 48 px sans toucher au composant partage. */
export const AUTH_GOOGLE = '[&>a]:h-12 [&>a]:rounded-xl [&>a]:text-[15px]';

/** Mot de passe avec un bouton « Afficher » : on voit ce qu'on tape. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<typeof Input>, 'type'>) {
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative">
            <Input {...props} type={visible ? 'text' : 'password'} className={cn(AUTH_INPUT, 'pr-24', className)} />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-pressed={visible}
                className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex min-w-11 items-center px-3.5 text-[14px] font-semibold"
            >
                {visible ? 'Masquer' : 'Afficher'}
            </button>
        </div>
    );
}

export function OrSeparator() {
    return (
        <div className="text-muted-foreground flex items-center gap-3 text-[13px]" aria-hidden>
            <span className="bg-border h-px flex-1" />
            ou
            <span className="bg-border h-px flex-1" />
        </div>
    );
}
