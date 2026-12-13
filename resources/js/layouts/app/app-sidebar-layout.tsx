import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { NavigationOverlay } from '@/components/navigation-overlay';
import { PwaInstallPrompt } from '@/components/pwa-install-prompt';
import { SupportFab } from '@/components/support-fab';
import { type BreadcrumbItem } from '@/types';
import { usePage } from '@inertiajs/react';

export default function AppSidebarLayout({
    children,
    focusMode = false,
}: {
    children: React.ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    // Focus mode hides the sidebar, top header and mobile tab bar — used inside
    // lessons and exercises so nothing distracts from the learning task.
    focusMode?: boolean;
}) {
    // Re-key the content by URL so it replays a subtle enter animation on each navigation.
    const { url } = usePage();

    return (
        <AppShell variant="sidebar">
            {/* Le menu existe aux deux largeurs : panneau fixe sur ordinateur,
                tiroir sur telephone. Il n'etait monte que sur ordinateur, si bien
                que « Comment apprendre », le classement, « rejoindre une classe »
                et les parametres n'etaient atteignables par aucun chemin sur
                telephone — la barre d'onglets ne porte que cinq destinations. */}
            {!focusMode && <AppSidebar />}

            <AppContent variant="sidebar">
                {!focusMode && <AppSidebarHeader />}
                {/* overflow-x-clip (pas hidden) : les sticky des pages restent
                    possibles. Le bas reserve la hauteur de la barre d'onglets. */}
                <div
                    key={url}
                    className={`page-transition w-full min-w-0 overflow-x-clip ${focusMode ? '' : 'pb-[calc(var(--app-tabbar-total)+1rem)] md:pb-6'}`}
                >
                    {children}
                </div>
            </AppContent>

            {/* Mobile Navigation — hidden in focus mode */}
            {!focusMode && <MobileTabBar />}

            {/* Support WhatsApp / appel — joignable depuis n'importe quelle page */}
            {!focusMode && <SupportFab />}

            {/* Branded hourglass loader during page transitions (silent if instant) */}
            <NavigationOverlay />

            {/* En seance plein ecran, l'invite d'installation masquerait l'etape et sa barre d'action */}
            {!focusMode && <PwaInstallPrompt />}
        </AppShell>
    );
}
