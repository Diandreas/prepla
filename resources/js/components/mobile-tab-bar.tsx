import { playSound } from '@/hooks/use-sound';
import { Link, usePage } from '@inertiajs/react';
import { BookOpen, ChartNoAxesColumn, House, Puzzle, Sparkles, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// `aussi` : d'autres adresses qui allument l'onglet (ex. les cours du centre
// sous « Mon parcours »).
interface Tab {
    labelKey: string;
    label?: string;
    href: string;
    icon: string;
    isCenter?: boolean;
    aussi?: string[];
}

const learnerIcons: Partial<Record<string, LucideIcon>> = {
    home: House,
    puzzle: Puzzle,
    sparkles: Sparkles,
    book: BookOpen,
    statistics: ChartNoAxesColumn,
};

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
const STUDENT_BASE_TABS: Tab[] = [
    { labelKey: 'sidebar.home', href: '/dashboard', icon: 'home' },
    { labelKey: 'sidebar.practice', href: '/practice', icon: 'puzzle' },
    { labelKey: 'sidebar.my_assignments', label: 'Mes devoirs', href: '/devoirs', icon: 'tasks', isCenter: true },
    { labelKey: 'sidebar.ai_tools', label: 'Outils IA', href: '/ai-tools', icon: 'sparkles' },
    { labelKey: 'sidebar.results', href: '/results', icon: 'statistics' },
];
// Contenu « libre » : les cours publies par le centre (/mes-cours, ou se font
// les seances) n'etaient joignables que par le menu lateral. Ils prennent la
// place de « Résultats », qui reste dans le menu et a un geste depuis l'accueil.
const STUDENT_TABS: Tab[] = STUDENT_BASE_TABS.map((tab) =>
    tab.href === '/results' ? { labelKey: 'sidebar.my_courses', label: 'Mes cours', href: '/mes-cours', icon: 'book' } : tab,
);
// Parcours créé par le centre : « Mon parcours » à la place de « Pratiquer », et
// « Mes mots » à la place des Outils IA, qui lui sont fermés.
const STUDENT_CENTRE_TABS: Tab[] = STUDENT_BASE_TABS.map((tab) =>
    tab.href === '/practice'
        ? { labelKey: 'sidebar.my_path', label: 'Mon parcours', href: '/mon-parcours', icon: 'puzzle', aussi: ['/mes-cours'] }
        : tab.href === '/ai-tools'
          ? { labelKey: 'sidebar.my_words', label: 'Mes mots', href: '/dictionary', icon: 'book' }
          : tab,
);

const CENTER_TABS: Tab[] = [
    { labelKey: 'sidebar.home', href: '/center', icon: 'home' },
    { labelKey: 'sidebar.classes', href: '/center/classes', icon: 'layout-grid' },
    { labelKey: 'sidebar.assignments', href: '/center/assignments', icon: 'tasks', isCenter: true, aussi: ['/center/corrections'] },
    { labelKey: 'sidebar.students', href: '/center/students', icon: 'profile' },
    // Les cours, la mediatheque et les examens blancs sont du contenu : sans ca,
    // « Accueil » (/center) restait allume sur ces pages.
    {
        labelKey: 'sidebar.content',
        href: '/center/exercises',
        icon: 'puzzle',
        aussi: ['/center/exercises-catalogue', '/center/cours', '/center/media', '/center/mediatheque', '/center/examens-blancs'],
    },
];

const ADMIN_TABS: Tab[] = [
    { labelKey: 'sidebar.centers', href: '/admin/centers', icon: 'layout-grid' },
    { labelKey: 'sidebar.profile', href: '/settings/profile', icon: 'profile' },
];

// `href` correspond a `chemin` : meme adresse, ou une page en dessous.
const correspond = (chemin: string, href: string) => chemin === href || chemin.startsWith(href + '/');

/**
 * L'onglet a allumer : l'adresse d'Inertia porte la requete (?page=2…), qu'on
 * retire, puis on garde l'onglet dont l'adresse correspond le plus longuement.
 * Sans ca, « Accueil » (/center) restait allume sur /center/classes, a cote de
 * « Classes ».
 */
export function ongletActif(tabs: Tab[], url: string): string | undefined {
    const chemin = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    let meilleur: { href: string; longueur: number } | undefined;
    for (const tab of tabs) {
        for (const href of [tab.href, ...(tab.aussi ?? [])]) {
            if (correspond(chemin, href) && (!meilleur || href.length > meilleur.longueur)) {
                meilleur = { href: tab.href, longueur: href.length };
            }
        }
    }
    return meilleur?.href;
}

/** Les onglets de la barre du bas pour ce compte (le profil s'en sert pour ne pas les repeter). */
export function ongletsPour(role?: string, centerRole?: string, eleveDeCentre?: { contenu: 'libre' | 'centre' } | null): Tab[] {
    return role === 'super_admin'
        ? ADMIN_TABS
        : centerRole === 'center_admin' || centerRole === 'teacher'
          ? CENTER_TABS
          : eleveDeCentre
            ? eleveDeCentre.contenu === 'centre'
                ? STUDENT_CENTRE_TABS
                : STUDENT_TABS
            : LEARNER_TABS;
}

export function MobileTabBar() {
    const { t } = useTranslation();
    const { url, props } = usePage();
    const auth = (props as { auth?: { role?: string; center?: { role?: string } | null } })?.auth;
    const role: string | undefined = auth?.role;
    const centerRole: string | undefined = auth?.center?.role;
    const eleveDeCentre = (props as { eleveDeCentre?: { contenu: 'libre' | 'centre' } })?.eleveDeCentre;

    const tabs = ongletsPour(role, centerRole, eleveDeCentre);

    const actif = ongletActif(tabs, url);

    return (
        <nav className="app-mobile-nav fixed inset-x-0 bottom-0 z-50 md:hidden">
            <div className="flex h-[var(--app-tabbar-h)] items-stretch justify-around px-0.5">
                {tabs.map((tab) => {
                    const isActive = tab.href === actif;
                    const Icon = tabs === LEARNER_TABS ? learnerIcons[tab.icon] : undefined;

                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            prefetch={['mount', 'hover']}
                            cacheFor="1m"
                            onClick={() => playSound('click')}
                            aria-current={isActive ? 'page' : undefined}
                            className="app-mobile-link group text-muted-foreground focus-visible:outline-ring flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl focus-visible:outline-2"
                        >
                            {/* L'icone seule, sans tuile : la pastille de l'onglet actif suffit. */}
                            <span className="app-mobile-icon" aria-hidden="true">
                                {Icon ? (
                                    <Icon
                                        size={21}
                                        strokeWidth={isActive ? 2.4 : 1.9}
                                        className={isActive ? 'text-primary' : 'text-muted-foreground'}
                                    />
                                ) : (
                                    <img src={`/icons/${tab.icon}.png`} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
                                )}
                            </span>
                            <span className="app-mobile-label text-muted-foreground max-w-full truncate text-xs leading-tight font-semibold tracking-tight">
                                {t(tab.labelKey, tab.label ?? tab.labelKey)}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
