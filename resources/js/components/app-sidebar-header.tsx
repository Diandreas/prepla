import ChoixLangue from '@/components/choix-langue';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import i18n from '@/lib/i18n/i18n';
import { useT } from '@/lib/i18n/traduire';
import { instanceCourante } from '@/lib/instance';
import type { Auth, Marque, MenusDisponibles, SharedData, UserProfile } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Menu, Settings } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Path → i18n key under "page_titles". Order matters: more specific paths must
// come before their parent prefix so the first match wins (e.g.
// /ai-tools/writing-corrector before /ai-tools).
const PAGE_TITLE_KEYS: [string, string][] = [
    ['/dashboard', 'dashboard'],
    ['/guide', 'guide'],
    ['/practice', 'practice'],
    ['/dictionary', 'dictionary'],
    ['/ai-tools/writing-corrector', 'writing_corrector'],
    ['/ai-tools/explainer', 'explainer'],
    ['/ai-tools/generator', 'generator'],
    ['/ai-tools/recommendations', 'recommendations'],
    ['/ai-tools', 'ai_tools'],
    ['/errors', 'errors'],
    ['/results', 'results'],
    ['/settings/profile', 'profile'],
    ['/leaderboard', 'leaderboard'],
    // B2B — back-office & espace centre
    ['/admin/centers', 'centers'],
    ['/center/classes', 'classes'],
    ['/center/students', 'students'],
    ['/center/exercises', 'content'],
    ['/center/assignments', 'assignments'],
    ['/center/equipe', 'team'],
    ['/center/parametres', 'center_settings'],
    ['/center/personnalisation', 'center_settings'],
    ['/center/acces', 'center_settings'],
    ['/center/parrainage', 'center_settings'],
    ['/center', 'center'],
    ['/join', 'join'],
];

// Back-office du super administrateur : titres en francais (useT), sans cle i18n.
const TITRES_ADMIN: [string, string][] = [
    ['/admin/activations', 'Activations'],
    ['/admin/releves', 'Relevés'],
    ['/admin/commissions', 'Relevés'],
    ['/admin/delegues', 'Délégués'],
];

// Custom icon component using icons from /public/icons
function CustomIcon({ name, className, style }: { name: string; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt={name} className={className || 'h-5 w-5'} style={{ objectFit: 'contain', ...style }} />;
}

export function ThemeToggleButton() {
    const { appearance, updateAppearance } = useAppearance();
    const { t } = useT();

    const isDark =
        appearance === 'dark' ||
        (appearance === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    const toggle = () => {
        updateAppearance(isDark ? 'light' : 'dark');
    };

    return (
        <button
            onClick={toggle}
            title={isDark ? t('Passer en mode clair') : t('Passer en mode sombre')}
            className="flex items-center justify-center rounded-full transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
                width: 34,
                height: 34,
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(26,43,72,0.12)'}`,
                background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(26,43,72,0.04)',
                cursor: 'pointer',
            }}
        >
            {isDark ? (
                <img
                    src="/icons/sun.png"
                    alt={t('Mode clair')}
                    width={18}
                    height={18}
                    style={{
                        objectFit: 'contain',
                    }}
                />
            ) : (
                <img
                    src="/icons/moon.png"
                    alt={t('Mode sombre')}
                    width={18}
                    height={18}
                    style={{
                        objectFit: 'contain',
                    }}
                />
            )}
        </button>
    );
}

export function AppSidebarHeader() {
    const { t } = useTranslation();
    const { t: tc } = useT();
    const { toggleSidebar } = useSidebar();
    const initiales = useInitials();
    const page = usePage<SharedData & { userProfile?: (UserProfile & { interface_language?: string | null }) | null }>();
    const { userProfile, isPremium, freeExercisesUsedToday, freeExercisesLimit, offre } = page.props;
    // Le compteur suit le middleware : un responsable d'espace libre-service est
    // limite, il doit le voir avant d'etre bloque.
    const quotaExempt = (page.props as { quotaExempt?: boolean }).quotaExempt ?? false;
    const url = page.url ?? '';

    // Le staff d'un centre (admin/prof) n'a pas de pratique d'élève — quota
    // d'exercices gratuits, série et XP n'ont aucun sens pour ces comptes et
    // s'affichaient quand même (ex: "0/3 exercices gratuits" pour un center_admin).
    const centerRole = (page.props.auth as Auth & { center?: { role?: string } | null })?.center?.role;
    const isCenterStaff = centerRole === 'center_admin' || centerRole === 'teacher';
    // Le super administrateur non plus : la pastille série/trophées affichait « 0 | 0 ».
    const isSuperAdmin = (page.props.auth as Auth & { role?: string | null })?.role === 'super_admin';
    const apprenant = !isSuperAdmin && centerRole !== 'center_admin' && centerRole !== 'teacher';
    // Le responsable cherchait « les parametres de son centre » : un engrenage
    // toujours visible en haut, en plus de l'entree du menu.
    const menus = (page.props as { menus?: MenusDisponibles }).menus;
    const voitParametresDuCentre = centerRole === 'center_admin' && !!menus?.parametres;
    const surLesParametres = ['/center/parametres', '/center/personnalisation', '/center/acces', '/center/parrainage'].some(
        (p) => url === p || url.startsWith(p + '/') || url.startsWith(p + '?'),
    );

    const utilisateur = (page.props.auth as Auth | undefined)?.user;
    const surLeProfil = url === '/settings' || url.startsWith('/settings/');

    // Find current page title (resolve its i18n key; fall back to the brand name)
    const titleKey = PAGE_TITLE_KEYS.find(([path]) => url === path || url.startsWith(path + '/'))?.[1];
    // Un centre en marque blanche remplace PrePla jusque dans ce titre par defaut.
    const marque = (page.props as { marque?: Marque }).marque;
    const titreAdmin = TITRES_ADMIN.find(([path]) => url === path || url.startsWith(path + '/') || url.startsWith(path + '?'))?.[1];
    const pageTitle = titreAdmin
        ? tc(titreAdmin)
        : titleKey
          ? t(`page_titles.${titleKey}`)
          : marque?.masquer_prepla
            ? marque.nom
            : instanceCourante().nom;

    // i18n est initialisé une seule fois au tout premier chargement de page
    // (createInertiaApp.setup, voir app.tsx) — la connexion se fait en
    // navigation SPA Inertia (useForm().post()), donc aucun rechargement complet
    // ne se produit après le login et la langue reste bloquée sur le fallback
    // 'en' même si le profil de l'utilisateur est en 'fr'. On resynchronise ici
    // à chaque rendu, dès que la prop partagée userProfile devient disponible.
    const interfaceLanguage = userProfile?.interface_language;
    useEffect(() => {
        if (interfaceLanguage && i18n.language !== interfaceLanguage) {
            i18n.changeLanguage(interfaceLanguage);
        }
    }, [interfaceLanguage]);

    // La série EFFECTIVE : `streak_current` garde sa dernière valeur tant que
    // l'apprenant ne revient pas, et affichait « 7 » à quelqu'un parti depuis
    // trois semaines.
    const streak = userProfile?.serie_effective ?? 0;
    const xp = userProfile?.xp_total ?? 0;

    // Bump the XP / streak chips briefly when their value increases.
    const [xpBump, setXpBump] = useState(false);
    const [streakBump, setStreakBump] = useState(false);
    const prevXp = useRef(xp);
    const prevStreak = useRef(streak);
    useEffect(() => {
        if (xp > prevXp.current) {
            setXpBump(true);
            const t = setTimeout(() => setXpBump(false), 450);
            prevXp.current = xp;
            return () => clearTimeout(t);
        }
        prevXp.current = xp;
    }, [xp]);
    useEffect(() => {
        if (streak > prevStreak.current) {
            setStreakBump(true);
            const t = setTimeout(() => setStreakBump(false), 450);
            prevStreak.current = streak;
            return () => clearTimeout(t);
        }
        prevStreak.current = streak;
    }, [streak]);

    return (
        <header className="app-topbar border-border/60 bg-background/80 sticky top-0 z-40 flex h-12 shrink-0 items-center justify-between border-b px-2 min-[375px]:px-4 backdrop-blur-md md:static md:h-14">
            {/* Left: sidebar toggle + page title */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                {/* Sur telephone, c'est le seul chemin vers les destinations que
                    la barre d'onglets ne tient pas : « Comment apprendre », le
                    classement, « rejoindre une classe », les parametres. */}
                {/* Apprenant : plus de burger sur telephone. La barre du bas tient
                    l'essentiel, le reste est dans le profil (avatar en haut a droite).
                    L'equipe d'un centre et le superadmin le gardent : leurs pages
                    ne tiennent pas dans cinq onglets. */}
                {!apprenant && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleSidebar}
                        aria-label={t('sidebar.open_menu', 'Ouvrir le menu')}
                        className="-ml-2 h-11 w-11 md:hidden"
                    >
                        <Menu className="h-5 w-5" />
                    </Button>
                )}
                <div className="hidden md:block">
                    <SidebarTrigger className="-ml-1" />
                </div>
                <span className="app-topbar-title text-foreground truncate text-base font-bold tracking-tight md:text-lg">{pageTitle}</span>
            </div>

            {/* Right: a single discreet stat group + theme toggle */}
            <div className="flex shrink-0 items-center gap-1 min-[375px]:gap-2">
                {offre ? (
                    // Apprenant gratuit de PrePla : le compteur se voit aussi sur
                    // telephone, et mene a « Choisis ta formule ».
                    <Link
                        href={route('formule', { raison: 'tableau' })}
                        className="flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-700 tabular-nums dark:bg-amber-950/30 dark:text-amber-300"
                        title={tc("Exercices gratuits aujourd'hui")}
                        aria-label={tc("Exercices gratuits aujourd'hui")}
                    >
                        {offre.exercicesParJour - offre.exercicesRestants}/{offre.exercicesParJour}
                    </Link>
                ) : !isPremium &&
                    !quotaExempt &&
                    (marque?.masquer_prepla ? (
                        // Marque blanche : le compteur reste, sans mener a l'offre PrePla Plus.
                        <span
                            className="hidden items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-black text-amber-700 tabular-nums sm:flex dark:bg-amber-950/30 dark:text-amber-300"
                            title={tc("Exercices gratuits aujourd'hui")}
                        >
                            {freeExercisesUsedToday}/{freeExercisesLimit}
                        </span>
                    ) : (
                        <Link
                            href={route('subscription.index')}
                            className="hidden items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-black text-amber-700 tabular-nums sm:flex dark:bg-amber-950/30 dark:text-amber-300"
                            title={tc("Exercices gratuits aujourd'hui")}
                        >
                            {freeExercisesUsedToday}/{freeExercisesLimit}
                        </Link>
                    ))}
                {!isCenterStaff && !isSuperAdmin && (
                    <div className="border-border/60 bg-card/60 flex items-center gap-1.5 rounded-full border px-1.5 py-1 min-[375px]:gap-2.5 min-[375px]:px-3">
                        <span
                            className={`flex items-center gap-1 text-xs font-extrabold text-orange-700 dark:text-orange-300 tabular-nums ${streakBump ? 'value-bump' : ''}`}
                        >
                            <img src="/animation/Fire.gif" alt={tc('Série de jours')} className="h-4 w-4 object-contain" />
                            {streak}
                        </span>
                        <span className="bg-border h-3 w-px" />
                        <span
                            data-compteur-xp
                            className={`flex items-center gap-1 text-xs font-extrabold text-amber-800 dark:text-amber-300 tabular-nums ${xpBump ? 'value-bump' : ''}`}
                        >
                            <CustomIcon name="trophy" className="h-3.5 w-3.5" style={{}} />
                            {xp}
                        </span>
                    </div>
                )}
                {voitParametresDuCentre && (
                    <Link
                        href="/center/parametres"
                        aria-label={tc('Paramètres du centre')}
                        title={tc('Paramètres du centre')}
                        aria-current={surLesParametres ? 'page' : undefined}
                        className={`flex h-[34px] items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                            surLesParametres
                                ? 'border-primary/40 bg-primary/10 text-primary'
                                : 'border-border/60 bg-card/60 text-foreground hover:bg-accent'
                        }`}
                    >
                        <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="hidden sm:inline">{tc('Paramètres du centre')}</span>
                    </Link>
                )}
                {/* Telephone : ces deux reglages passent dans le menu, pour que le
                    titre de la page tienne sur une ligne. */}
                <div className="hidden items-center gap-2 sm:flex">
                    <ChoixLangue />
                    <ThemeToggleButton />
                </div>
                {/* Telephone : l'apprenant n'a plus de menu lateral ; ses deux langues
                    (maternelle, apprise) restent a portee de pouce, en haut. */}
                {!isCenterStaff && !isSuperAdmin && (
                    <div className="sm:hidden">
                        <ChoixLangue compact />
                    </div>
                )}
                {/* Telephone : le profil etait au fond du menu, sous neuf entrees.
                    En haut a droite, la ou chaque appli le met, d'un seul geste. */}
                {utilisateur && (
                    <Link
                        href="/settings/profile"
                        aria-label={tc('Mon profil')}
                        title={tc('Mon profil')}
                        aria-current={surLeProfil ? 'page' : undefined}
                        className="-mr-1.5 flex h-11 w-11 items-center justify-center rounded-full sm:hidden"
                    >
                        <Avatar
                            className={`h-8 w-8 overflow-hidden rounded-full ${surLeProfil ? 'ring-primary ring-offset-background ring-2 ring-offset-1' : 'ring-border ring-1'}`}
                        >
                            <AvatarImage src={utilisateur.avatar} alt="" />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{initiales(utilisateur.name)}</AvatarFallback>
                        </Avatar>
                    </Link>
                )}
            </div>
        </header>
    );
}
