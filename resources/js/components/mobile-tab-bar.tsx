import { Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { playSound } from '@/hooks/use-sound';
import { ArtIcon } from '@/components/art-icon';

interface Tab { labelKey: string; label?: string; href: string; icon: string; isCenter?: boolean }

const LEARNER_TABS: Tab[] = [
    { labelKey: 'sidebar.home', href: '/dashboard', icon: 'home' },
    { labelKey: 'sidebar.practice', href: '/practice', icon: 'puzzle' },
    // Les Outils IA vivaient dans le menu lateral seulement : sur telephone, ou
    // se fait l'essentiel des seances, ils etaient hors d'atteinte. Au centre et
    // en relief, comme les devoirs cote enseignant.
    { labelKey: 'sidebar.ai_tools', label: 'Outils IA', href: '/ai-tools', icon: 'sparkles', isCenter: true },
    { labelKey: 'sidebar.my_words', label: 'Mes mots', href: '/dictionary', icon: 'book' },
    { labelKey: 'sidebar.results', href: '/results', icon: 'statistics' },
];

// L'eleve d'un centre : ses devoirs au centre de la barre. Quand son centre
// propose aussi l'entrainement PrePla, il garde les Outils IA comme
// l'apprenant libre (et comme son menu lateral) ; « Mes mots » reste a un
// geste depuis l'accueil.
const STUDENT_TABS: Tab[] = [
    { labelKey: 'sidebar.home', href: '/dashboard', icon: 'home' },
    { labelKey: 'sidebar.practice', href: '/practice', icon: 'puzzle' },
    { labelKey: 'sidebar.my_assignments', label: 'Mes devoirs', href: '/devoirs', icon: 'tasks', isCenter: true },
    { labelKey: 'sidebar.ai_tools', label: 'Outils IA', href: '/ai-tools', icon: 'sparkles' },
    { labelKey: 'sidebar.results', href: '/results', icon: 'statistics' },
];
// Parcours créé par le centre : « Mon parcours » à la place de « Pratiquer », et
// « Mes mots » à la place des Outils IA, qui lui sont fermés.
const STUDENT_CENTRE_TABS: Tab[] = STUDENT_TABS.map((tab) =>
    tab.href === '/practice'
        ? { labelKey: 'sidebar.my_path', label: 'Mon parcours', href: '/mon-parcours', icon: 'puzzle' }
        : tab.href === '/ai-tools'
          ? { labelKey: 'sidebar.my_words', label: 'Mes mots', href: '/dictionary', icon: 'book' }
          : tab,
);

const CENTER_TABS: Tab[] = [
    { labelKey: 'sidebar.home', href: '/center', icon: 'home' },
    { labelKey: 'sidebar.classes', href: '/center/classes', icon: 'layout-grid' },
    { labelKey: 'sidebar.assignments', href: '/center/assignments', icon: 'tasks', isCenter: true },
    { labelKey: 'sidebar.students', href: '/center/students', icon: 'profile' },
    { labelKey: 'sidebar.content', href: '/center/exercises', icon: 'puzzle' },
];

const ADMIN_TABS: Tab[] = [
    { labelKey: 'sidebar.centers', href: '/admin/centers', icon: 'layout-grid' },
    { labelKey: 'sidebar.profile', href: '/settings/profile', icon: 'profile' },
];

export function MobileTabBar() {
    const { t } = useTranslation();
    const { url, props } = usePage();
    const auth = (props as any)?.auth;
    const role: string | undefined = auth?.role;
    const centerRole: string | undefined = auth?.center?.role;
    const eleveDeCentre = (props as { eleveDeCentre?: { contenu: 'libre' | 'centre' } })?.eleveDeCentre;

    const tabs =
        role === 'super_admin'
            ? ADMIN_TABS
            : centerRole === 'center_admin' || centerRole === 'teacher'
              ? CENTER_TABS
              : eleveDeCentre
                ? eleveDeCentre.contenu === 'centre'
                    ? STUDENT_CENTRE_TABS
                    : STUDENT_TABS
                : LEARNER_TABS;

    return (
        <nav className="app-mobile-nav fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-background/85 backdrop-blur-xl md:hidden">
            <div className="flex min-h-[64px] items-center justify-around gap-1 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
                {tabs.map((tab) => {
                    const isActive = url === tab.href || url.startsWith(tab.href + '/');

                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            prefetch={['mount', 'hover']}
                            cacheFor="1m"
                            onClick={() => playSound('click')}
                            aria-current={isActive ? 'page' : undefined}
                            className="app-mobile-link group flex min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground"
                        >
                            <ArtIcon name={tab.icon} size={28} tone={tab.isCenter ? 'amber' : 'blue'} />
                            <span
                                className={`text-[10px] font-bold tracking-wide transition-colors ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}
                            >
                                {t(tab.labelKey, tab.label ?? tab.labelKey)}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
