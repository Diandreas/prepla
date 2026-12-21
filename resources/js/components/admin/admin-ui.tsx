import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Link } from '@inertiajs/react';
import { ArrowLeft, MoreHorizontal } from '@/components/prepla-icons';

/**
 * Briques communes du back-office du super administrateur (mobile d'abord) :
 * champs de 16 px, intertitres de section, interrupteur, menu « ... » et ligne
 * de liste. Sections a plat separees par un filet : jamais de carte dans une carte.
 */

/** Champ de saisie : 16 px (l'iPhone ne zoome pas), 44 px de haut. */
export const champ =
    'h-11 w-full rounded-lg border border-border bg-background px-3 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary md:text-sm';

export const libelle = 'mb-1 block text-sm font-medium';

export const erreur = 'mt-1 block text-sm text-rose-600 dark:text-rose-400';

/** Lien retour, au-dessus du titre, a gauche (comme les pages du centre). */
export function LienRetour({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <Link
            href={href}
            className="text-muted-foreground hover:text-foreground -ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium"
        >
            <ArrowLeft className="h-4 w-4" aria-hidden /> {children}
        </Link>
    );
}

/** Intertitre de section : 13 px, majuscules, discret. */
export function TitreSection({ children, action, id }: { children: React.ReactNode; action?: React.ReactNode; id?: string }) {
    return (
        <div className="flex min-h-8 items-center justify-between gap-2">
            <h2 id={id} className="text-muted-foreground text-[13px] font-bold tracking-wide uppercase">
                {children}
            </h2>
            {action}
        </div>
    );
}

/** Une section a plat ; la suivante est separee par un filet. */
export function Section({
    titre,
    action,
    children,
    className = '',
}: {
    titre?: React.ReactNode;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={`border-border space-y-3 border-t pt-5 first:border-t-0 first:pt-0 ${className}`}>
            {titre && <TitreSection action={action}>{titre}</TitreSection>}
            {children}
        </section>
    );
}

/** Interrupteur dans une ligne entiere de 56 px : tout la ligne est cliquable. */
export function LigneInterrupteur({
    titre,
    aide,
    actif,
    onChange,
}: {
    titre: string;
    aide?: string;
    actif: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={actif}
            onClick={() => onChange(!actif)}
            className="focus-visible:ring-ring flex min-h-14 w-full items-center justify-between gap-3 rounded-lg py-2 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
            <span className="min-w-0">
                <span className="block text-base font-medium">{titre}</span>
                {aide && <span className="text-muted-foreground block text-[13px]">{aide}</span>}
            </span>
            <span
                aria-hidden
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${actif ? 'bg-primary' : 'bg-muted-foreground/30'}`}
            >
                <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${actif ? 'translate-x-6' : 'translate-x-1'}`}
                />
            </span>
        </button>
    );
}

/** Choix exclusif : chaque option est une ligne entiere cliquable (56-64 px). */
export function ChoixEnLignes<T extends string>({
    nom,
    options,
    valeur,
    onChange,
}: {
    nom: string;
    options: { valeur: T; titre: string; aide?: string }[];
    valeur: T;
    onChange: (v: T) => void;
}) {
    return (
        <div role="radiogroup" aria-label={nom} className="divide-border border-border divide-y overflow-hidden rounded-xl border">
            {options.map((o) => {
                const choisi = o.valeur === valeur;
                return (
                    <label
                        key={o.valeur}
                        className={`flex min-h-14 cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors ${choisi ? 'bg-primary/5' : 'hover:bg-muted/40'}`}
                    >
                        <input type="radio" name={nom} className="peer sr-only" checked={choisi} onChange={() => onChange(o.valeur)} />
                        <span
                            aria-hidden
                            className={`peer-focus-visible:ring-ring flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 ${choisi ? 'border-primary' : 'border-muted-foreground/50'}`}
                        >
                            {choisi && <span className="bg-primary h-2.5 w-2.5 rounded-full" />}
                        </span>
                        <span className="min-w-0">
                            <span className="block text-base font-medium">{o.titre}</span>
                            {o.aide && <span className="text-muted-foreground block text-[13px] leading-snug">{o.aide}</span>}
                        </span>
                    </label>
                );
            })}
        </div>
    );
}

export interface ActionMenu {
    libelle: string;
    onSelect: () => void;
    danger?: boolean;
    desactive?: boolean;
    href?: string;
}

/** Menu « ... » de 44 px : les actions secondaires d'une ligne. */
export function MenuActions({ actions, libelle: etiquette }: { actions: ActionMenu[]; libelle: string }) {
    if (actions.length === 0) return null;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label={etiquette}
                className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg focus-visible:ring-2 focus-visible:outline-none"
            >
                <MoreHorizontal className="h-5 w-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
                {actions.map((a) =>
                    a.href ? (
                        <DropdownMenuItem key={a.libelle} asChild className="min-h-11 text-base">
                            <Link href={a.href}>{a.libelle}</Link>
                        </DropdownMenuItem>
                    ) : (
                        <DropdownMenuItem
                            key={a.libelle}
                            disabled={a.desactive}
                            onSelect={a.onSelect}
                            className={`min-h-11 text-base ${a.danger ? 'text-rose-600 focus:text-rose-700 dark:text-rose-400' : ''}`}
                        >
                            {a.libelle}
                        </DropdownMenuItem>
                    ),
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/** Une liste de lignes separees par un filet, a plat sur mobile. */
export function Liste({ children, label }: { children: React.ReactNode; label?: string }) {
    return (
        <ul aria-label={label} className="divide-border border-border -mx-4 divide-y border-y sm:mx-0 sm:overflow-hidden sm:rounded-xl sm:border">
            {children}
        </ul>
    );
}

/** Ligne vide d'une liste : une phrase grise, sans carte. */
export function LigneVide({ children }: { children: React.ReactNode }) {
    return <p className="text-muted-foreground py-3 text-[15px]">{children}</p>;
}

/** Tuile de chiffre compacte, trois par rangee sur telephone. */
export function Tuile({ libelle: l, valeur, ton }: { libelle: string; valeur: React.ReactNode; ton?: 'alerte' }) {
    return (
        <div className="border-border min-w-0 rounded-xl border px-3 py-2">
            <p className={`truncate text-base font-bold tabular-nums sm:text-xl ${ton === 'alerte' ? 'text-amber-700 dark:text-amber-400' : ''}`}>
                {valeur}
            </p>
            <p className="text-muted-foreground text-xs leading-4 sm:text-sm">{l}</p>
        </div>
    );
}

/** Barre d'action collee en bas sur telephone (au-dessus de la barre d'onglets), en ligne sur ordinateur. */
export function BarreActionBas({ children }: { children: React.ReactNode }) {
    return (
        <>
            <div className="h-20 md:hidden" aria-hidden />
            <div className="border-border/70 bg-background/95 fixed inset-x-0 bottom-[var(--app-tabbar-total)] z-30 border-t px-4 py-3 backdrop-blur md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
                {children}
            </div>
        </>
    );
}
