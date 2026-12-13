import { usePage } from '@inertiajs/react';
import type { Instance, Marque } from '@/types';
import { useT } from '@/lib/i18n/traduire';
import { pourFondSombre } from '@/lib/marque-centre.js';

/** Les initiales d'un nom de centre, quand il n'a pas (encore) de logo. */
function initiales(nom: string): string {
    const mots = nom.split(/[\s\-—–·]+/u).filter((m) => /\p{L}/u.test(m));
    return (mots.length > 1 ? mots[0][0] + mots[1][0] : nom.slice(0, 2)).toUpperCase();
}

/**
 * Le logo et le nom d'un centre. Sert a l'en-tete, et a l'apercu de la page
 * Personnalisation (couleurs passees en direct, avant d'enregistrer).
 */
export function LogoDeCentre({
    nom,
    logoUrl,
    masquerPrepla,
    primaire,
    texteSurPrimaire,
    accent,
}: {
    nom: string;
    logoUrl: string | null;
    masquerPrepla: boolean;
    /** Sans couleur passee : celles de la page (variables CSS de la marque). */
    primaire?: string;
    texteSurPrimaire?: string;
    accent?: string;
}) {
    const { t } = useT();
    // Un apercu passe la couleur d'accent brute : en mode sombre, un accent
    // fonce devenait illisible (1,3:1). On prend la variante pour fond sombre,
    // comme le fait deja l'en-tete reel (variable --marque-accent).
    const sombre = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const accentLisible = accent && sombre ? pourFondSombre(accent) : accent;
    return (
        <>
            <div className="flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-black/5">
                {logoUrl ? (
                    <img src={logoUrl} alt={t('Logo {nom}', { nom })} className="h-8 w-8 object-contain" />
                ) : (
                    <span
                        aria-hidden
                        className="flex h-full w-full items-center justify-center text-sm font-bold"
                        style={{ background: primaire ?? 'var(--primary)', color: texteSurPrimaire ?? 'var(--primary-foreground)' }}
                    >
                        {initiales(nom)}
                    </span>
                )}
            </div>
            <div className="ml-1 grid min-w-0 flex-1 text-left leading-tight">
                <span className="truncate font-bold tracking-tight" style={{ fontSize: '0.95rem', color: accentLisible ?? 'var(--marque-accent, currentColor)' }} title={nom}>
                    {nom}
                </span>
                {/* En marque blanche, PrePla n'apparait plus du tout. */}
                {!masquerPrepla && <span className="truncate text-[0.65rem] text-muted-foreground">{t('avec PrePla')}</span>}
            </div>
        </>
    );
}

/** Le logo de PrePla, tel qu'il a toujours ete. */
function LogoPrePla() {
    return (
        <>
            <div className="flex aspect-square size-9 items-center justify-center rounded-lg overflow-hidden shrink-0"
                style={{ background: 'linear-gradient(135deg, #ffffff, #e7f2ff)' }}>
                <img
                    src="/icons/logo.png?v=4"
                    alt="PrePla Logo"
                    className="h-7 w-7"
                    style={{ objectFit: 'contain' }}
                />
            </div>
            <div className="ml-1 grid flex-1 text-left leading-tight">
                <span className="truncate font-bold tracking-tight" style={{ fontSize: '0.95rem', letterSpacing: '-0.01em' }}>
                    {/* Le bleu ciel de la marque ne tenait qu'a 3:1 sur fond clair :
                        un bleu plus fonce en clair, plus clair en sombre (WCAG). */}
                    Pre<span className="text-[#1f5fb8] dark:text-[#7db4f0]">Pla</span>
                    <span
                        className="bg-[#1f5fb8]/10 text-[#1f5fb8] dark:bg-[#7db4f0]/15 dark:text-[#9cc6f5]"
                        style={{
                            marginLeft: '0.3rem',
                            padding: '0 0.25rem',
                            borderRadius: '0.2rem',
                            // 12 px : le minimum lisible pour un badge (8 px avant).
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase' as const,
                        }}
                    >IA</span>
                </span>
            </div>
        </>
    );
}

/**
 * Le logo de l'application : celui du centre quand la personne en voit la
 * marque (donnee partagee « marque »), sinon celui de PrePla.
 */
export default function AppLogo() {
    const marque = (usePage().props as { marque?: Marque }).marque;

    const instance = (usePage().props as { instance?: Instance }).instance;

    if (!marque || marque.centre_id == null) {
        // Instance en marque blanche (config/marque.php) : son logo et son nom.
        if (instance?.personnalisee) {
            return <LogoDeCentre nom={instance.nom} logoUrl={instance.logo} masquerPrepla />;
        }
        return <LogoPrePla />;
    }

    return <LogoDeCentre nom={marque.nom} logoUrl={marque.logo_url} masquerPrepla={marque.masquer_prepla} />;
}
