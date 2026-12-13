import { SidebarInset } from '@/components/ui/sidebar';
import * as React from 'react';

interface AppContentProps extends React.ComponentProps<'div'> {
    variant?: 'header' | 'sidebar';
}

export function AppContent({ variant = 'header', children, ...props }: AppContentProps) {
    if (variant === 'sidebar') {
        // min-w-0 + w-full so the inset can shrink to the viewport on mobile
        // (otherwise flex-1 keeps it at the sidebar-based width and content overflows).
        // overflow-x-clip et non hidden : hidden en fait un conteneur de
        // defilement, et la barre du haut (sticky) partait avec la page.
        return (
            <SidebarInset className="app-main-surface w-full max-w-full min-w-0 overflow-x-clip" {...props}>
                {children}
            </SidebarInset>
        );
    }

    return (
        <main className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-4 rounded-xl" {...props}>
            {children}
        </main>
    );
}
