import { ArtIcon } from '@/components/art-icon';
import { MontrealBanner } from '@/components/montreal-banner';
import AppLayout from '@/layouts/app-layout';
import { coachStarters } from '@/lib/coach-starters';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, ChevronRight, MessageCircle } from '@/components/prepla-icons';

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
    { nom: 'Créer des exercices', detail: 'Choisis le type et le niveau', icone: 'puzzle', ton: 'amber', href: '/ai-tools/generator' },
    { nom: 'Mes conseils', detail: 'Ce qu’il faut travailler en priorité', icone: 'target', ton: 'rose', href: '/ai-tools/recommendations' },
];

export default function AiToolsIndex() {
    const { t } = useT();
    const coach = '/ai-tools/explainer';
    return (
        <AppLayout>
            <Head title={t('Outils IA')} />
            <div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-4 sm:py-5">
                <div className="bg-card ring-border overflow-hidden rounded-[20px] ring-1">
                    <MontrealBanner page="tools" pose="reflechit">
                        <h1 className="text-xl font-extrabold">{t('Ton coach')}</h1>
                        <p>{t('Un coup de main quand tu en as besoin.')}</p>
                    </MontrealBanner>
                    <div className="p-3">
                        <Link
                            href={coach}
                            data-action-principale
                            className="bg-primary text-primary-foreground flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-2 text-base font-bold transition hover:brightness-95 focus-visible:ring-2"
                        >
                            <MessageCircle size={18} aria-hidden />
                            {t('Poser une question')}
                            <ArrowRight size={18} aria-hidden />
                        </Link>
                        <div className="mt-2 grid gap-2 min-[355px]:grid-cols-2">
                            {(['bilan', 'suite'] as const).map((key) => (
                                <Link
                                    key={key}
                                    href={coach + '?suggestion=' + key}
                                    className="flex min-h-11 items-center justify-between gap-1 rounded-xl bg-violet-50 px-3 py-2 text-[13px] leading-snug font-semibold text-violet-950 transition-colors hover:bg-violet-100 dark:bg-violet-400/10 dark:text-violet-100 dark:hover:bg-violet-400/20"
                                >
                                    {t(coachStarters[key])}
                                    <ArrowUpRight size={15} aria-hidden className="shrink-0 text-violet-600 dark:text-violet-300" />
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
                <h2 className="mt-4 mb-2 px-1 text-[15px] font-bold">{t('Choisis un outil')}</h2>
                <ul className="border-border divide-border bg-card divide-y overflow-hidden rounded-2xl border" aria-label={t('Choisis un outil')}>
                    {OUTILS.map((outil) => (
                        <li key={outil.href}>
                            <Link
                                href={outil.href}
                                className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-[68px] items-center gap-3 px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                            >
                                <ArtIcon name={outil.icone} size={44} tone={outil.ton} className="shrink-0" />
                                <span className="min-w-0 flex-1">
                                    <span className="text-foreground block text-base leading-tight font-bold">{t(outil.nom)}</span>
                                    <span className="text-muted-foreground mt-0.5 block text-[13px] leading-snug">{t(outil.detail)}</span>
                                </span>
                                <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>

                <p className="text-muted-foreground mt-3 px-1 text-xs leading-relaxed">
                    {t('L’IA peut se tromper : relis ses réponses et garde ce qui t’aide. Les notes proposées sont indicatives.')}
                </p>
            </div>
        </AppLayout>
    );
}
