import { ongletActif } from '@/components/mobile-tab-bar';
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { useT } from '@/lib/i18n/traduire';

export function NavMain({ items = [] }: { items: NavItem[] }) {
    const { t } = useT();
    const page = usePage();
    // Sur telephone ce menu est un tiroir, ferme la plupart du temps, mais ses
    // liens restent montes : precharger huit pages a chaque navigation ferait
    // payer de la donnee pour un menu que l'apprenant n'ouvre pas. Les cinq
    // destinations chaudes sont deja prechargees par la barre d'onglets.
    const isMobile = useIsMobile();
    const prefetch: 'hover' | ('mount' | 'hover')[] = isMobile ? 'hover' : ['mount', 'hover'];
    // Une seule entree allumee : celle dont l'adresse correspond le plus longuement,
    // comme la barre d'onglets (sinon « Tableau de bord » /center restait allume sur /center/classes).
    const actif = ongletActif(
        items.map((item) => ({ labelKey: item.title, href: item.url, icon: '', aussi: [item.url, ...(item.aussiActifSur ?? [])] })),
        page.url,
    );
    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel className="mb-1 text-[0.65rem] font-bold tracking-widest uppercase opacity-50">{t('Navigation')}</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => {
                    const isActive = item.url === actif;
                    return (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={isActive}
                                tooltip={item.title}
                                className="app-nav-item h-10 gap-3 rounded-lg transition-all"
                            >
                                <Link
                                    href={item.url}
                                    aria-label={item.title}
                                    aria-current={isActive ? 'page' : undefined}
                                    prefetch={prefetch}
                                    cacheFor="1m"
                                >
                                    {item.icon && (
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                                            <item.icon />
                                        </span>
                                    )}
                                    <span className="font-medium">{item.title}</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </SidebarGroup>
    );
}
