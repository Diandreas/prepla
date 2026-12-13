import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { useT } from '@/lib/i18n/traduire';

/**
 * Les onglets des relevés du super administrateur. Chaque lot livre son onglet
 * par sa route : un onglet ne s'affiche que si sa route existe côté serveur.
 */
const ONGLETS: { cle: string; titre: string; route: string }[] = [
    { cle: 'actifs', titre: 'Élèves actifs', route: 'admin.releves.index' },
    { cle: 'revente', titre: 'Revente', route: 'admin.releves.revente' },
    { cle: 'commissions', titre: 'Commissions', route: 'admin.commissions.index' },
];

/** Onglets soulignés de 44 px, qui défilent de côté s'ils ne tiennent pas. */
export default function OngletsReleves({ actif }: { actif: string }) {
    const { t } = useT();
    const disponibles = ONGLETS.filter((o) => route().has(o.route));

    return (
        <nav className="border-border -mx-4 flex gap-1 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0" aria-label={t('Relevés')}>
            {disponibles.map((o) => (
                <Link
                    key={o.cle}
                    href={route(o.route)}
                    aria-current={o.cle === actif ? 'page' : undefined}
                    className={
                        '-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-[15px] font-semibold whitespace-nowrap transition-colors ' +
                        (o.cle === actif ? 'border-primary text-foreground' : 'text-muted-foreground hover:text-foreground border-transparent')
                    }
                >
                    {t(o.titre)}
                </Link>
            ))}
        </nav>
    );
}

/** Le select des filtres des relevés : 44 px, 16 px sur téléphone. */
export const selectFiltre =
    'h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:flex-none md:text-sm';

/**
 * La mise en page commune aux trois onglets : titre « Relevés », onglets en
 * premier, une ligne d'explication, puis la ligne de filtres et le contenu.
 */
export function MiseEnPageReleves({
    actif,
    titreOnglet,
    explication,
    filtres,
    children,
}: {
    actif: string;
    titreOnglet: string;
    explication?: React.ReactNode;
    filtres?: React.ReactNode;
    children: React.ReactNode;
}) {
    const { t } = useT();
    return (
        <AppLayout>
            <Head title={t('Relevés — {onglet}', { onglet: titreOnglet })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-3 pb-4 md:p-6">
                <div>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Relevés')}</h1>
                    <p className="text-muted-foreground text-sm">{t('Ce que chaque centre doit à PrePla, mois par mois.')}</p>
                </div>
                <OngletsReleves actif={actif} />
                {explication && <div className="text-muted-foreground text-sm">{explication}</div>}
                {filtres && <div className="flex flex-wrap items-center gap-2">{filtres}</div>}
                {children}
            </div>
        </AppLayout>
    );
}
