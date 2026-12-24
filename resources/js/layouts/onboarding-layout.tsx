import * as PP from '@/components/prepla-icons';
import { StudyHeading, type StudySection } from '@/components/study-heading';
import { useT } from '@/lib/i18n/traduire';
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
 * Le décor tient dans le titre, sans ajouter une deuxième illustration.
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
        <PP.ChevronLeft size={22} />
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
    const { t } = useT();
    const ratio = Math.min(1, Math.max(0, (step - 1 + Math.min(1, Math.max(0, progress))) / totalSteps));

    return (
        <>
            <Head title={`${title} - ${instanceCourante().nom}`} />
            <div className="bg-background text-foreground flex min-h-[100svh] flex-col">
                <header className={cn('study-bar sticky top-0 z-20 border-b border-border/60 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur', step === 3 && 'study-bar-tools', step === 5 && 'study-bar-results')}>
                    <div className="mx-auto flex h-14 w-full max-w-lg items-center gap-2 px-2 sm:px-4">
                        {hideBack ? (
                            <span className="h-11 w-11 shrink-0" aria-hidden />
                        ) : onBack ? (
                            <button type="button" onClick={onBack} className={BACK_CLASS} aria-label={t('Retour')}>
                                <BackIcon />
                            </button>
                        ) : backHref ? (
                            <Link href={backHref} className={BACK_CLASS} aria-label={t('Retour')}>
                                <BackIcon />
                            </Link>
                        ) : (
                            <Link href="/" className={BACK_CLASS} aria-label={instanceCourante().nom}>
                                <img src={instanceCourante().logo} alt="" width={24} height={24} className="object-contain" />
                            </Link>
                        )}
                        <div
                            className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted ring-1 ring-border/50"
                            role="progressbar"
                            aria-label={t('Étape {n} sur {total}', { n: step, total: totalSteps })}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(ratio * 100)}
                        >
                            <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${ratio * 100}%` }} />
                        </div>
                        <div className="flex min-w-11 shrink-0 items-center justify-end pr-2 text-[13px] font-semibold text-muted-foreground tabular-nums">
                            {headerRight ?? `${step}/${totalSteps}`}
                        </div>
                    </div>
                </header>

                <main
                    key={screenKey}
                    className={cn(
                        'mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-3 pb-4 sm:flex-none sm:py-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 duration-200',
                        fill && 'min-h-0 sm:min-h-[420px]',
                    )}
                >
                    {flashError && (
                        <div role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-[14px] leading-snug font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                            {flashError}
                        </div>
                    )}
                    {children}
                </main>

                {footer && (
                    <footer className="sticky bottom-0 z-20 bg-background/95 backdrop-blur">
                        <div className="mx-auto w-full max-w-lg px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>
                    </footer>
                )}
            </div>
        </>
    );
}

interface OnboardingTitleProps {
    title: ReactNode;
    hint?: ReactNode;
    mascotte?: string;
    className?: string;
    page?: StudySection;
    city?: string;
}

export function OnboardingTitle({ title, hint, mascotte, className, page = 'practice', city }: OnboardingTitleProps) {
    return (
        <StudyHeading
            page={page}
            city={city}
            className={cn('mb-3 flex-none!', className)}
            title={title}
            subtitle={hint}
            guide={mascotte && instanceCourante().mascotte && (
                <img src={mascotte} alt="" aria-hidden width={64} height={64} decoding="async" className="renard-entree size-14 shrink-0 object-contain sm:size-16" />
            )}
        />
    );
}

/** Bouton principal : 48 px, pleine largeur. */
export function OnboardingCta({ className, loading, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
    return (
        <button
            type="button"
            data-cta
            data-action-principale
            {...props}
            className={cn(
                'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground transition-[opacity,transform] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40',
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
        'appui rounded-2xl border-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        selected ? 'border-primary bg-primary/10 text-foreground shadow-sm' : 'border-border bg-card hover:border-primary/40',
        extra,
    );
}
