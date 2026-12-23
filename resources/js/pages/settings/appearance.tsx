import { Head } from '@inertiajs/react';

import AppearanceTabs from '@/components/appearance-tabs';
import { EnTeteRetour } from '@/components/entete-retour';
import { SoundToggle } from '@/components/sound-toggle';
import { type BreadcrumbItem } from '@/types';

import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';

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
    const { t } = useT();
    return (
        <AppLayout breadcrumbs={breadcrumbs.map((b) => ({ ...b, title: t(b.title) }))}>
            <Head title={t('Apparence')} />

            <div className="mx-auto max-w-2xl space-y-4 px-4 pt-1 pb-6 md:py-10">
                <EnTeteRetour page="results" href={route('profile.edit')} libelleRetour={t('Retour au profil')} flecheMobileSeule titre={t('Apparence')} />

                {/* Une seule liste groupée : le thème (3 choix), puis les sons. */}
                <section aria-labelledby="titre-theme" className="space-y-2">
                    <h2 id="titre-theme" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                        {t('Thème et sons')}
                    </h2>
                    <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border">
                        <AppearanceTabs />
                        <SoundToggle />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
