import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Gift, KeyRound, LayoutGrid, Palette } from '@/components/prepla-icons';
import type { MenusDisponibles } from '@/types';
import { useT } from '@/lib/i18n/traduire';

type Onglet = { titre: string; url: string; icone: typeof Palette; present: boolean };

/**
 * La barre commune « Paramètres du centre », en haut de chaque page de reglage
 * du responsable : on circule entre elles sans repasser par le menu. Un onglet
 * n'apparait que si sa route existe cote serveur (prop partagee menus).
 */
export default function OngletsParametresCentre() {
    const { t } = useT();
    const page = usePage();
    const props = page.props as { menus?: MenusDisponibles; auth?: { center?: { formule?: string } | null } };
    const menus = props.menus;
    // Hors formule revente, il n'y a rien a vendre : pas d'onglet, comme pour la carte.
    const enRevente = props.auth?.center?.formule === 'revente';
    const url = (page.url ?? '').split('?')[0];

    const onglets: Onglet[] = [
        { titre: t("Vue d'ensemble"), url: '/center/parametres', icone: LayoutGrid, present: !!menus?.parametres },
        { titre: t('Identité et examens'), url: '/center/personnalisation', icone: Palette, present: !!menus?.personnalisation },
        { titre: t('Accès vendus'), url: '/center/acces', icone: KeyRound, present: !!menus?.acces && enRevente },
        { titre: t('Parrainage'), url: '/center/parrainage', icone: Gift, present: !!menus?.parrainage },
    ];
    const visibles = onglets.filter((o) => o.present);

    // Sans accueil des parametres, la barre n'a pas de sens : chaque page reste seule.
    if (!menus?.parametres) return null;

    const surLAccueil = url === '/center/parametres';

    return (
        // Sur telephone, l'accueil des parametres est deja une liste des rubriques :
        // la barre n'y apparait qu'a partir de la tablette.
        <nav aria-label={t('Paramètres du centre')} className={surLAccueil ? 'hidden md:block' : 'space-y-1'}>
            {!surLAccueil && (
                <Link
                    href="/center/parametres"
                    className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium text-muted-foreground hover:text-foreground md:min-h-0"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    {t('Paramètres du centre')}
                </Link>
            )}
            {/* Defilement horizontal sur telephone, avec un degrade de bord qui montre qu'il y a la suite. */}
            <div className="relative -mx-4 md:mx-0">
                <div className="overflow-x-auto px-4 [scrollbar-width:none] md:px-0">
                    <ul className="flex w-max min-w-full gap-1 border-b border-border md:rounded-xl md:border md:bg-card md:p-1">
                        {visibles.map((o) => {
                            const actif = url === o.url || url.startsWith(o.url + '/');
                            const Icone = o.icone;
                            return (
                                <li key={o.url} className="shrink-0">
                                    <Link
                                        href={o.url}
                                        aria-current={actif ? 'page' : undefined}
                                        className={`relative flex min-h-11 items-center gap-1.5 px-3 text-sm font-semibold whitespace-nowrap transition-colors md:min-h-9 md:rounded-lg md:font-medium ${
                                            actif
                                                ? 'text-foreground md:bg-primary md:text-primary-foreground md:shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground md:hover:bg-muted'
                                        }`}
                                    >
                                        <Icone className="h-4 w-4" aria-hidden="true" />
                                        {o.titre}
                                        {actif && <span aria-hidden className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary md:hidden" />}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>
                <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent md:hidden" />
            </div>
        </nav>
    );
}
