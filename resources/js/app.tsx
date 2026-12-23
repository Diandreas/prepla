import '../css/app.css';

import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { route as routeFn } from 'ziggy-js';
import { PwaUpdatePrompt } from './components/pwa-update-prompt';
import { initializeTheme } from './hooks/use-appearance';
import { suivreLeCentreAffiche } from './lib/centre-affiche';
import { nomDuSiteCourant, suivreLaMarque } from './lib/marque-courante';
import i18n from './lib/i18n/i18n';
import { definirLangueDeSecours, type LanguesInterface } from './lib/i18n/langues';
import { chargerLangue } from './lib/i18n/traduire';
import { preloadAssets } from './lib/preload-assets';
import { definirInstance } from './lib/instance';
import type { Instance } from './types';

declare global {
    const route: typeof routeFn;
}

type InitialPageProps = {
    auth?: {
        user?: {
            profile?: { interface_language?: string };
        };
    };
    languesInterface?: LanguesInterface | null;
};

/**
 * Met l'interface dans la langue que le serveur indique pour l'apprenant
 * (maternelle ou apprise), apres avoir telecharge ses phrases. Rappelee a
 * chaque page : un changement d'examen change la langue apprise.
 */
function suivreLesLanguesDeLApprenant(langues: LanguesInterface | null | undefined): Promise<void> {
    if (!langues) return Promise.resolve();
    definirLangueDeSecours(langues.maternelle);

    // Toujours charger : le navigateur peut deja retenir la langue (i18nextLng)
    // sans que ses phrases soient telechargees dans cette visite.
    return chargerLangue(langues.active).then(() => {
        if (i18n.language === langues.active) {
            // Meme langue : redessiner pour que les phrases arrivees s'affichent.
            i18n.emit('languageChanged', langues.active);
        } else {
            void i18n.changeLanguage(langues.active);
        }
    });
}

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// Un visiteur sans compte ne verra ni les sons ni les animations de l'application :
// les precharger lui coutait environ 2,4 Mo, sur des donnees souvent cheres.
let visiteurConnecte = false;

createInertiaApp({
    // Le nom du site suit la marque : un centre en marque blanche remplace PrePla.
    title: (title) => `${title} - ${nomDuSiteCourant()}`,
    resolve: (name) => resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);

        // Une ecriture ne part que dans le centre que la page affiche.
        suivreLeCentreAffiche(props.initialPage);
        // Couleurs et nom du centre, avant le premier rendu (le titre en depend).
        // Marque de l'instance (config/marque.php) : nom par defaut du titre et des textes.
        const instance = (props.initialPage.props as { instance?: Instance }).instance;
        definirInstance(instance);
        document.documentElement.classList.toggle('prepla-original', !instance?.personnalisee);
        suivreLaMarque(props.initialPage, instance?.nom ?? appName);
        visiteurConnecte = !!(props.initialPage.props as InitialPageProps).auth?.user;

        // La langue de l'apprenant connecte : maternelle ou apprise (LanguesInterface.php).
        const languesApprenant = (props.initialPage.props as InitialPageProps).languesInterface;
        const userLanguage = (props.initialPage.props as InitialPageProps).auth?.user?.profile?.interface_language;
        if (languesApprenant) {
            definirLangueDeSecours(languesApprenant.maternelle);
        } else if (userLanguage) {
            i18n.changeLanguage(userLanguage);
        } else if (instance?.langue_defaut) {
            // Premiere visite : la langue par defaut de l'instance (une seule fois,
            // le visiteur peut ensuite en changer). Une langue non proposee aussi.
            const proposees = instance.langues_interface;
            const actuelle = i18n.language?.slice(0, 2);
            let dejaFait = false;
            try {
                dejaFait = localStorage.getItem('instance-langue') === '1';
                localStorage.setItem('instance-langue', '1');
            } catch {
                /* stockage indisponible */
            }
            if (!dejaFait || (proposees.length > 0 && !proposees.includes(actuelle))) {
                i18n.changeLanguage(instance.langue_defaut);
            }
        }

        router.on('navigate', (event) => {
            void suivreLesLanguesDeLApprenant((event.detail.page.props as InitialPageProps).languesInterface);
        });

        // Les phrases d'une langue autre que le francais et l'anglais se
        // telechargent avant le premier affichage : pas d'ecran a moitie traduit.
        void suivreLesLanguesDeLApprenant(languesApprenant).finally(() => {
            root.render(
                <>
                    <App {...props} />
                    <PwaUpdatePrompt />
                </>,
            );
        });
    },
    progress: {
        // Visible top loading bar (brand blue) so navigation feels responsive.
        color: '#4A90E2',
        showSpinner: false,
        delay: 120,
    },
});

// This will set light / dark mode on load...
initializeTheme();

// Register the service worker for PWA assets and push notifications. Updates are
// offered to the user instead of force-reloading: a deploy must never interrupt
// an exercise or a timed exam.
if ('serviceWorker' in navigator) {
    const UPDATE_REQUESTED_KEY = 'prepla-pwa-update-requested';
    let reloading = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading || sessionStorage.getItem(UPDATE_REQUESTED_KEY) !== '1') return;
        reloading = true;
        sessionStorage.removeItem(UPDATE_REQUESTED_KEY);
        window.location.reload();
    });

    window.addEventListener('load', () => {
        // Warm the cache with sounds/animations/icons so they're ready when needed —
        // for an account only, and never when the visitor asked to save data.
        const economie = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        if (visiteurConnecte && !economie) {
            preloadAssets();
        }
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
            const announceUpdate = () => {
                window.dispatchEvent(new CustomEvent('prepla:pwa-update-ready', { detail: reg }));
            };

            // An update may already be waiting when the page is opened.
            if (reg.waiting && navigator.serviceWorker.controller) announceUpdate();

            // Poll for updates on load and periodically.
            reg.update().catch(() => {});
            setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);

            reg.addEventListener('updatefound', () => {
                const newWorker = reg.installing;
                if (!newWorker) return;
                newWorker.addEventListener('statechange', () => {
                    // A fresh deploy is ready. Let the user decide when it is safe
                    // to activate it rather than disrupting their current work.
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        announceUpdate();
                    }
                });
            });
        }).catch(() => {});
    });
}
