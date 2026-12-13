import { router, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { ETIQUETTES_LANGUES, NOMS_LANGUES, type LangueUI } from '@/lib/i18n/langues';
import { chargerLangue, langueInterface } from '@/lib/i18n/traduire';
import type { SharedData } from '@/types';

/**
 * Le choix de langue de l'en-tete : la langue maternelle ou la langue apprise,
 * et rien d'autre (app/Support/LanguesInterface.php). L'interface change tout
 * de suite, et le choix est garde sur le compte, sur tout appareil.
 */
export default function ChoixLangue({ compact = false }: { compact?: boolean }) {
    const { i18n } = useTranslation();
    const { languesInterface } = usePage<SharedData>().props;
    const actuelle = langueInterface(i18n.language);
    const proposees: LangueUI[] = languesInterface?.proposees ?? ['fr', 'en'];

    if (proposees.length < 2) return null;

    const choisir = async (langue: LangueUI) => {
        if (langue === actuelle) return;
        await chargerLangue(langue);
        void i18n.changeLanguage(langue);
        router.patch(route('langue.interface'), { langue }, { preserveScroll: true, preserveState: true });
    };

    return (
        <div className="flex items-center rounded-full border border-border/60 bg-card/60 p-0.5 text-xs font-bold" role="group" aria-label="Langue / Language">
            {proposees.map((l) => (
                <button
                    key={l}
                    type="button"
                    onClick={() => void choisir(l)}
                    aria-pressed={actuelle === l}
                    aria-label={NOMS_LANGUES[l]}
                    title={NOMS_LANGUES[l]}
                    lang={l}
                    className={`rounded-full ${compact ? 'min-h-7 px-2 text-[11px]' : 'px-2.5 py-1'} transition ${actuelle === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    {ETIQUETTES_LANGUES[l]}
                </button>
            ))}
        </div>
    );
}
