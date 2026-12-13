import { ArtIcon } from '@/components/art-icon';
import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useT } from '@/lib/i18n/traduire';

type Outil = {
    nom: string;
    detail: string;
    icone: string;
    ton: 'blue' | 'mint' | 'amber' | 'rose';
    href: string;
};

// Le nom dit ce que fait l'outil : pas de slogan, pas de badge qui le répète.
const OUTILS: Outil[] = [
    {
        nom: 'Corriger ma rédaction',
        detail: 'Texte ou photo, corrections expliquées',
        icone: 'writing',
        ton: 'blue',
        href: '/ai-tools/writing-corrector',
    },
    { nom: 'Poser une question', detail: 'Ton coach répond, à ton rythme', icone: 'message-square', ton: 'mint', href: '/ai-tools/explainer' },
    { nom: 'Créer des exercices', detail: 'Choisis le type et le niveau', icone: 'puzzle', ton: 'amber', href: '/ai-tools/generator' },
    { nom: 'Mes conseils', detail: 'Ce qu’il faut travailler en priorité', icone: 'target', ton: 'rose', href: '/ai-tools/recommendations' },
];

export default function AiToolsIndex() {
    const { t } = useT();
    return (
        <AppLayout>
            <Head title={t('Outils IA')} />
            <div className="mx-auto w-full max-w-2xl px-4 pt-4 pb-6 sm:py-8">
                <div className="flex items-center gap-3">
                    <Renard pose="welcome" size={56} decoratif className="mx-0 h-14 w-14 shrink-0 drop-shadow-none" />
                    <div className="min-w-0">
                        <h1 className="text-foreground text-xl leading-tight font-bold">{t('Outils IA')}</h1>
                        <p className="text-muted-foreground mt-0.5 text-sm leading-snug">{t('Un coup de main quand tu en as besoin.')}</p>
                    </div>
                </div>

                <ul className="border-border divide-border bg-card mt-4 divide-y overflow-hidden rounded-2xl border" aria-label={t('Choisis un outil')}>
                    {OUTILS.map((outil) => (
                        <li key={outil.href}>
                            <Link
                                href={outil.href}
                                className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-[68px] items-center gap-3 px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                            >
                                <ArtIcon name={outil.icone} size={40} tone={outil.ton} className="shrink-0" />
                                <span className="min-w-0 flex-1">
                                    <span className="text-foreground block truncate text-base leading-tight font-semibold">{t(outil.nom)}</span>
                                    <span className="text-muted-foreground mt-0.5 block truncate text-[13px] leading-snug">{t(outil.detail)}</span>
                                </span>
                                <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>

                <p className="text-muted-foreground mt-4 px-1 text-[13px] leading-relaxed">
                    {t('L’IA peut se tromper : relis ses réponses et garde ce qui t’aide. Les notes proposées sont indicatives.')}
                </p>
            </div>
        </AppLayout>
    );
}
