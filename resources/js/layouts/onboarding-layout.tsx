import { instanceCourante } from '@/lib/instance';
import { cn } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react';

/*
 * L'ONBOARDING, UN ECRAN = UNE QUESTION
 *
 * Structure commune a toutes les etapes, calquee sur les applis de langues :
 *   - en haut, une barre de 56 px : retour (44 px), progression fine, « 2/5 » ;
 *   - au milieu, la question et ses choix ;
 *   - en bas, le bouton principal colle (48 px, pleine largeur, safe-area).
 * Fond blanc uni : pas de halo, pas de degrade, pas d'animation qui tourne.
 * Le contenu prend toute la hauteur restante (100svh), si bien qu'un ecran
 * court ne defile pas et que le bouton reste dans la zone du pouce.
 */

interface OnboardingLayoutProps {
    title: string;
    step: number;
    totalSteps?: number;
    /** Lien de retour (page precedente). */
    backHref?: string;
    /** Retour gere par la page (sous-etape precedente). Prioritaire sur backHref. */
    onBack?: () => void;
    /** Aucun retour (ex. au milieu du test) : un espace garde l'alignement. */
    hideBack?: boolean;
    /** Progression fine (0 a 1) a l'interieur de l'etape ; par defaut la moitie. */
    progress?: number;
    /** Remplace le « 2/5 » a droite de la barre (ex. minuteur du test). */
    headerRight?: ReactNode;
    /** Bouton principal colle en bas. */
    footer?: ReactNode;
    /** Cle qui relance le court fondu d'entree (changement de sous-etape). */
    screenKey?: string | number;
    /** Le contenu remplit la hauteur (ex. zone de redaction). */
    fill?: boolean;
}

const BACK_CLASS =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

function BackIcon() {
    return (
        <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path d="M15 18l-6-6 6-6" />
        </svg>
    );
}

export default function OnboardingLayout({
    title,
    step,
    totalSteps = 5,
    backHref,
    onBack,
    hideBack = false,
    progress = 0.5,
    headerRight,
    footer,
    screenKey,
    fill = false,
    children,
}: PropsWithChildren<OnboardingLayoutProps>) {
    // Un message depose par le serveur avant une redirection (ex. « le test de niveau
    // n'est pas encore disponible dans cette langue ») doit etre lu, sinon l'eleve
    // est renvoye a l'etape precedente sans comprendre pourquoi.
    const flashError = (usePage().props as { flash?: { error?: string | null } }).flash?.error;
    const ratio = Math.min(1, Math.max(0, (step - 1 + Math.min(1, Math.max(0, progress))) / totalSteps));

    return (
        <>
            <Head title={`${title} - ${instanceCourante().nom}`} />
            <div className="text-foreground dark:bg-background flex min-h-[100svh] flex-col bg-white">
                <header className="dark:bg-background/95 sticky top-0 z-20 bg-white/95 backdrop-blur">
                    <div className="mx-auto flex h-14 w-full max-w-lg items-center gap-2 px-2 sm:px-4">
                        {hideBack ? (
                            <span className="h-11 w-11 shrink-0" aria-hidden />
                        ) : onBack ? (
                            <button type="button" onClick={onBack} className={BACK_CLASS} aria-label="Retour">
                                <BackIcon />
                            </button>
                        ) : backHref ? (
                            <Link href={backHref} className={BACK_CLASS} aria-label="Retour">
                                <BackIcon />
                            </Link>
                        ) : (
                            <Link href="/" className={BACK_CLASS} aria-label={instanceCourante().nom}>
                                <img src={instanceCourante().logo} alt="" width={24} height={24} className="object-contain" />
                            </Link>
                        )}
                        <div
                            className="bg-muted h-2 flex-1 overflow-hidden rounded-full"
                            role="progressbar"
                            aria-label={`Étape ${step} sur ${totalSteps}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(ratio * 100)}
                        >
                            <div
                                className="bg-primary h-full rounded-full transition-[width] duration-500 ease-out"
                                style={{ width: `${ratio * 100}%` }}
                            />
                        </div>
                        <div className="text-muted-foreground flex min-w-11 shrink-0 items-center justify-end pr-2 text-[13px] font-semibold tabular-nums">
                            {headerRight ?? `${step}/${totalSteps}`}
                        </div>
                    </div>
                </header>

                <main
                    key={screenKey}
                    className={cn(
                        'animate-in fade-in slide-in-from-bottom-1 mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-2 pb-4 duration-300 sm:flex-none sm:pt-10 sm:pb-6',
                        fill && 'min-h-0 sm:min-h-[420px]',
                    )}
                >
                    {flashError && (
                        <div
                            role="alert"
                            className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-[14px] leading-snug font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200"
                        >
                            {flashError}
                        </div>
                    )}
                    {children}
                </main>

                {footer && (
                    <footer className="dark:bg-background sticky bottom-0 z-20 bg-white">
                        <div className="mx-auto w-full max-w-lg px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>
                    </footer>
                )}
            </div>
        </>
    );
}

/** Titre d'ecran : une question, une ligne d'aide. */
/**
 * Titre d'une etape. `mascotte` : une pose du renard (chemin d'image) posee a
 * gauche du titre. 64 px de large, sur la hauteur du titre : elle donne une
 * presence a chaque etape sans ajouter de scroll. Une instance en marque
 * blanche sans mascotte retombe sur le titre seul.
 */
export function OnboardingTitle({ title, hint, mascotte, className }: { title: ReactNode; hint?: ReactNode; mascotte?: string; className?: string }) {
    const avecMascotte = Boolean(mascotte) && instanceCourante().mascotte;
    return (
        <div className={cn('mb-4', avecMascotte && 'flex items-center gap-3', className)}>
            {avecMascotte && (
                <img
                    src={mascotte}
                    alt=""
                    aria-hidden
                    width={72}
                    height={72}
                    decoding="async"
                    className="renard-entree h-[72px] w-[72px] shrink-0 object-contain"
                />
            )}
            <div className="min-w-0">
                <h1 className="text-foreground text-[22px] leading-tight font-bold tracking-tight">{title}</h1>
                {hint && <p className="text-muted-foreground mt-1.5 text-[15px] leading-snug">{hint}</p>}
            </div>
        </div>
    );
}

/** Bouton principal : 48 px, pleine largeur. */
export function OnboardingCta({ className, loading, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
    return (
        <button
            type="button"
            data-cta
            {...props}
            className={cn(
                'bg-primary text-primary-foreground flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-[opacity,transform] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40',
                className,
            )}
        >
            {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
            {children}
        </button>
    );
}

/** Classe d'un choix (carte selectionnable), claire et sombre. */
export function choiceClass(selected: boolean, extra?: string) {
    return cn(
        'focus-visible:ring-ring rounded-xl border-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none',
        selected ? 'border-primary bg-primary/8 text-foreground' : 'border-border hover:border-primary/40 dark:bg-card bg-white',
        extra,
    );
}
