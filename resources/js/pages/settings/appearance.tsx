import { Head, Link } from '@inertiajs/react';

import AppearanceTabs from '@/components/appearance-tabs';
import { SoundToggle } from '@/components/sound-toggle';
import { type BreadcrumbItem } from '@/types';

import AppLayout from '@/layouts/app-layout';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Profil',
        href: '/settings/profile',
    },
    {
        title: 'Apparence',
        href: '/settings/appearance',
    },
];

export default function Appearance() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Apparence" />

            <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 pb-24 md:py-10">
                {/* Mobile Back Button */}
                <div className="mb-6 md:hidden">
                    <Link
                        href={route('profile.edit')}
                        className="text-muted-foreground hover:text-foreground inline-flex items-center text-sm font-medium"
                    >
                        <img
                            src="/icons/chevron-right.png"
                            alt=""
                            width={16}
                            height={16}
                            style={{ objectFit: 'contain', transform: 'rotate(180deg)' }}
                            className="mr-1"
                        />
                        Retour au profil
                    </Link>
                </div>

                <div className="mb-6 flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
                        <img src="/icons/moon.png" alt="" width={20} height={20} style={{ objectFit: 'contain' }} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black">Apparence</h2>
                        <p className="text-muted-foreground text-sm">Personnalise le thème de l'application</p>
                    </div>
                </div>

                <div className="bg-card overflow-hidden rounded-2xl border p-4 shadow-sm md:p-6">
                    <AppearanceTabs />
                </div>

                {/* Sound effects toggle */}
                <SoundToggle />
            </div>
        </AppLayout>
    );
}
