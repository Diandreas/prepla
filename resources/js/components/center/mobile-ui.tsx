import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ChevronDown, ChevronRight, MoreHorizontal } from '@/components/prepla-icons';

/**
 * Briques mobiles des pages du centre (mobile d'abord) : sections a plat
 * separees par un filet, lignes de liste de 56-72 px, tuiles de chiffres
 * compactes, menu « ... » de 44 px, barre d'action collee en bas, feuille qui
 * s'ouvre du bas. Jamais de carte dans une carte.
 */

/** Champ de saisie : 16 px (l'iPhone ne zoome pas), 44 px de haut. */
export const champ =
    'h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-base text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary md:text-sm';

export const zoneTexte =
    'w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary md:text-sm';

export const libelle = 'mb-1 block text-sm font-medium';

/** Lien retour, au-dessus du titre, a gauche. */
export function LienRetour({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <Link href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {children}
        </Link>
    );
}

/** Titre de page : 20 px sur telephone, une phrase dessous, des actions a droite. */
export function TitrePage({ titre, sousTitre, actions }: { titre: React.ReactNode; sousTitre?: React.ReactNode; actions?: React.ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{titre}</h1>
                {sousTitre && <p className="mt-0.5 text-sm text-muted-foreground">{sousTitre}</p>}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
        </div>
    );
}

/** Intertitre de section : 13 px, majuscules, discret. */
export function TitreSection({ children, action, id }: { children: React.ReactNode; action?: React.ReactNode; id?: string }) {
    return (
        <div className="flex min-h-8 items-center justify-between gap-2">
            <h2 id={id} className="text-[13px] font-bold tracking-wide text-muted-foreground uppercase">
                {children}
            </h2>
            {action}
        </div>
    );
}

/** Une section a plat ; la suivante est separee par un filet. */
export function Section({ titre, action, children, className = '' }: { titre?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
    return (
        <section className={`space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0 ${className}`}>
            {titre && <TitreSection action={action}>{titre}</TitreSection>}
            {children}
        </section>
    );
}

/** Une liste de lignes separees par un filet, bord a bord sur telephone. */
export function Liste({ children, label, className = '' }: { children: React.ReactNode; label?: string; className?: string }) {
    return (
        <ul aria-label={label} className={`-mx-4 divide-y divide-border border-y border-border bg-card sm:mx-0 sm:overflow-hidden sm:rounded-xl sm:border ${className}`}>
            {children}
        </ul>
    );
}

/**
 * Une ligne de liste (56-72 px) : un debut (avatar, icone), un titre de 15 px,
 * une meta de 13 px sur une ligne, une fin (pastille, bouton) et un chevron si
 * la ligne mene quelque part.
 */
export function Ligne({
    href,
    onClick,
    debut,
    titre,
    meta,
    fin,
    chevron,
    className = '',
    apres,
}: {
    href?: string;
    onClick?: () => void;
    debut?: React.ReactNode;
    titre: React.ReactNode;
    meta?: React.ReactNode;
    fin?: React.ReactNode;
    chevron?: boolean;
    className?: string;
    /** Hors du lien : un menu « ... » ou un bouton propre a la ligne. */
    apres?: React.ReactNode;
}) {
    const contenu = (
        <>
            {debut && <span className="flex shrink-0 items-center">{debut}</span>}
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] leading-5 font-semibold">{titre}</span>
                {meta && <span className="mt-0.5 block truncate text-[13px] leading-5 text-muted-foreground">{meta}</span>}
            </span>
            {fin && <span className="flex shrink-0 items-center gap-2">{fin}</span>}
            {(chevron ?? (!!href || !!onClick)) && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
        </>
    );
    const base = `flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left sm:px-3 ${className}`;
    if (href) {
        return (
            <li className={apres ? 'flex items-center pr-2 sm:pr-1' : undefined}>
                <Link href={href} className={`${base} min-w-0 flex-1 transition-colors hover:bg-muted/40 active:bg-muted/60`}>
                    {contenu}
                </Link>
                {apres}
            </li>
        );
    }
    if (onClick) {
        return (
            <li>
                <button type="button" onClick={onClick} className={`${base} transition-colors hover:bg-muted/40 active:bg-muted/60`}>
                    {contenu}
                </button>
            </li>
        );
    }
    return (
        <li className={base}>
            {contenu}
            {apres}
        </li>
    );
}

/** Ligne vide d'une liste : une phrase grise, sans carte. */
export function LigneVide({ children }: { children: React.ReactNode }) {
    return <p className="py-2 text-[15px] text-muted-foreground">{children}</p>;
}

/** Rangee de tuiles de chiffres compactes (environ 64-72 px de haut). */
export function Tuiles({ children, colonnes = 3 }: { children: React.ReactNode; colonnes?: 2 | 3 | 4 }) {
    const grille = colonnes === 2 ? 'grid-cols-2' : colonnes === 4 ? 'grid-cols-4' : 'grid-cols-3';
    return <div className={`grid gap-2 ${grille}`}>{children}</div>;
}

export function Tuile({
    libelle: l,
    valeur,
    ton,
    onClick,
    actif,
}: {
    libelle: React.ReactNode;
    valeur: React.ReactNode;
    ton?: 'alerte' | 'succes' | 'danger';
    onClick?: () => void;
    actif?: boolean;
}) {
    const couleur =
        ton === 'alerte'
            ? 'text-amber-700 dark:text-amber-400'
            : ton === 'succes'
              ? 'text-emerald-700 dark:text-emerald-400'
              : ton === 'danger'
                ? 'text-rose-700 dark:text-rose-400'
                : '';
    const classe = `min-w-0 rounded-xl border bg-card px-3 py-2 text-left ${actif ? 'border-primary ring-1 ring-primary' : 'border-border'}`;
    const contenu = (
        <>
            <span className={`block truncate text-lg leading-7 font-bold tabular-nums sm:text-xl ${couleur}`}>{valeur}</span>
            <span className="block text-[13px] leading-4 text-muted-foreground">{l}</span>
        </>
    );
    return onClick ? (
        <button type="button" onClick={onClick} aria-pressed={actif} className={`${classe} min-h-14 transition-colors hover:bg-muted/40`}>
            {contenu}
        </button>
    ) : (
        <div className={classe}>{contenu}</div>
    );
}

export interface ActionMenu {
    libelle: string;
    onSelect?: () => void;
    href?: string;
    /** Lien hors Inertia (telechargement, autre site). */
    externe?: boolean;
    danger?: boolean;
    desactive?: boolean;
}

/** Menu « ... » de 44 px : les actions secondaires d'une page ou d'une ligne. */
export function MenuActions({ actions, libelle: etiquette, texte }: { actions: (ActionMenu | false | null | undefined)[]; libelle: string; texte?: string }) {
    const liste = actions.filter((a): a is ActionMenu => !!a);
    if (liste.length === 0) return null;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label={etiquette}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                    texte ? 'border border-border px-3 text-sm font-medium text-foreground' : 'w-11'
                }`}
            >
                <MoreHorizontal className="h-5 w-5" aria-hidden />
                {texte}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
                {liste.map((a) =>
                    a.href ? (
                        <DropdownMenuItem key={a.libelle} asChild className="min-h-11 text-base">
                            {a.externe ? <a href={a.href}>{a.libelle}</a> : <Link href={a.href}>{a.libelle}</Link>}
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

/** Barre d'action collee en bas sur telephone (au-dessus de la barre d'onglets), en ligne sur ordinateur. */
export function BarreActionBas({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return (
        <>
            <div className="h-20 md:hidden" aria-hidden />
            <div
                className={`fixed inset-x-0 bottom-[var(--app-tabbar-total)] z-30 border-t border-border/70 bg-background/95 px-4 py-3 backdrop-blur md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none ${className}`}
            >
                <div className="mx-auto flex max-w-3xl items-center gap-2 md:mx-0 md:max-w-none">{children}</div>
            </div>
        </>
    );
}

/** Repli simple, sans carte : un titre de 44 px et un chevron. */
export function Repli({ titre, children, ouvert, resume }: { titre: React.ReactNode; children: React.ReactNode; ouvert?: boolean; resume?: React.ReactNode }) {
    return (
        <details className="group" open={ouvert}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                    {titre}
                    {resume && <span className="block truncate text-[13px] font-normal text-muted-foreground">{resume}</span>}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="pt-1 pb-2">{children}</div>
        </details>
    );
}

/** Onglets internes d'une page : une rangee de 44 px, defilante, avec un degrade de bord. */
export function Onglets<T extends string>({
    onglets,
    valeur,
    onChange,
    libelle: etiquette,
}: {
    onglets: { valeur: T; libelle: React.ReactNode; compte?: number }[];
    valeur: T;
    onChange: (v: T) => void;
    libelle: string;
}) {
    return (
        <div className="relative -mx-4 border-b border-border sm:mx-0">
            <div role="tablist" aria-label={etiquette} className="flex overflow-x-auto px-4 [scrollbar-width:none] sm:px-0">
                {onglets.map((o) => {
                    const actif = o.valeur === valeur;
                    return (
                        <button
                            key={o.valeur}
                            type="button"
                            role="tab"
                            aria-selected={actif}
                            onClick={() => onChange(o.valeur)}
                            className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 text-[15px] font-semibold whitespace-nowrap transition-colors ${
                                actif ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {o.libelle}
                            {o.compte !== undefined && <span className="rounded-full bg-muted px-1.5 text-xs font-semibold text-muted-foreground tabular-nums">{o.compte}</span>}
                            {actif && <span aria-hidden className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
                        </button>
                    );
                })}
            </div>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent sm:hidden" />
        </div>
    );
}

/** Feuille qui s'ouvre du bas (telephone) : filtres, formulaire court. */
export function FeuilleBas({
    ouverte,
    onOpenChange,
    titre,
    description,
    children,
    pied,
}: {
    ouverte: boolean;
    onOpenChange: (o: boolean) => void;
    titre: string;
    description?: string;
    children: React.ReactNode;
    pied?: React.ReactNode;
}) {
    return (
        <Sheet open={ouverte} onOpenChange={onOpenChange}>
            <SheetContent side="bottom" className="mx-auto max-h-[88vh] max-w-xl overflow-y-auto rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6">
                <SheetHeader className="pr-8 text-left">
                    <SheetTitle>{titre}</SheetTitle>
                    {description ? <SheetDescription>{description}</SheetDescription> : <SheetDescription className="sr-only">{titre}</SheetDescription>}
                </SheetHeader>
                <div className="mt-3 space-y-3">{children}</div>
                {pied && <div className="mt-4 flex gap-2">{pied}</div>}
            </SheetContent>
        </Sheet>
    );
}

/** Interrupteur dans une ligne entiere (48-56 px) : toute la ligne est cliquable. */
export function LigneInterrupteur({
    titre,
    aide,
    actif,
    onChange,
    desactive,
}: {
    titre: React.ReactNode;
    aide?: React.ReactNode;
    actif: boolean;
    onChange: (v: boolean) => void;
    desactive?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={actif}
            disabled={desactive}
            onClick={() => onChange(!actif)}
            className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
        >
            <span className="min-w-0">
                <span className="block text-[15px] font-medium">{titre}</span>
                {aide && <span className="block text-[13px] text-muted-foreground">{aide}</span>}
            </span>
            <Interrupteur actif={actif} />
        </button>
    );
}

/** Le dessin d'un interrupteur (decoratif : le bouton parent porte le role switch). */
export function Interrupteur({ actif }: { actif: boolean }) {
    return (
        <span aria-hidden className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${actif ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${actif ? 'translate-x-6' : 'translate-x-1'}`} />
        </span>
    );
}

/** Un nombre au format de la langue : « 67,1 % » en francais. */
export function pourcent(valeur: number | null | undefined, locale = 'fr-FR', decimales = 1): string {
    if (valeur === null || valeur === undefined || Number.isNaN(valeur)) return '—';
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: decimales }).format(valeur)} %`;
}
