import { Head, Link, usePage } from '@inertiajs/react';
import { BookOpen, ChevronDown, MessageCircle, PenLine } from '@/components/prepla-icons';
import { useEffect } from 'react';
import { EssaiEntete } from '@/components/essai/essai-entete';
import { useApparenceEnregistree } from '@/hooks/use-appearance';
import type { FicheCecrl, NiveauCecrl, SharedData } from '@/types';
import { useT } from '@/lib/i18n/traduire';

/*
 * LES SIX NIVEAUX DU CECRL, tels que PrePla les emploie partout : la meme
 * fiche (config/cecrl.php) nourrit l'onboarding, les resultats et les
 * consignes donnees a l'IA.
 *
 * Telephone d'abord : une ligne par niveau, le detail (comprendre, parler,
 * ecrire) replie ; le niveau de l'apprenant est ouvert et
 * marque. Chaque carte a une ancre (#B1) pour y renvoyer depuis l'application.
 */
interface Props {
    fiche: FicheCecrl;
    niveauActuel?: string | null;
}

const COMPETENCES = [
    { cle: 'comprendre', titre: 'Comprendre (écouter, lire)', icone: BookOpen },
    { cle: 'parler', titre: 'Parler (interagir, s’exprimer)', icone: MessageCircle },
    { cle: 'ecrire', titre: 'Écrire', icone: PenLine },
] as const;

function CarteNiveau({ niveau, couleur, actuel }: { niveau: NiveauCecrl; couleur: string; actuel: boolean }) {
    // Replie par defaut : une ligne de 64 px par niveau. Seul le niveau de
    // l'apprenant s'ouvre d'office.
    const { t } = useT();
    return (
        <details id={niveau.code} open={actuel} className={`group scroll-mt-20 ${actuel ? 'bg-primary/5' : ''}`}>
            <summary className="hover:bg-muted/60 flex min-h-16 cursor-pointer list-none items-center gap-3 px-3 py-2 transition-colors [&::-webkit-details-marker]:hidden">
                <span className="grid h-10 w-11 shrink-0 place-items-center rounded-lg text-[15px] font-black text-white" style={{ background: couleur }}>
                    {niveau.code}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2">
                        <span className="text-foreground text-base font-bold">{niveau.nom}</span>
                        {actuel && <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-bold">{t('Ton niveau')}</span>}
                    </span>
                    <span className="text-muted-foreground block truncate text-sm group-open:whitespace-normal">{niveau.profil}</span>
                </span>
                <ChevronDown className="text-muted-foreground h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="space-y-3 px-3 pt-1 pb-4 pl-[4.25rem]">
                {COMPETENCES.map(({ cle, titre, icone: Icone }) => (
                    <div key={cle}>
                        <dt className="text-foreground flex items-center gap-1.5 text-sm font-bold">
                            <Icone className="h-4 w-4 shrink-0" style={{ color: couleur }} aria-hidden="true" />
                            {t(titre)}
                        </dt>
                        <dd className="text-foreground/85 mt-0.5 text-[15px] leading-snug">{niveau[cle]}</dd>
                    </div>
                ))}
                {niveau.heures && <p className="text-muted-foreground text-sm">{t('Apprentissage guidé indicatif pour l’atteindre : {heures}.', { heures: niveau.heures })}</p>}
            </dl>
        </details>
    );
}

export default function Niveaux({ fiche, niveauActuel }: Props) {
    useApparenceEnregistree();
    const { auth } = usePage<SharedData>().props;
    const actuel = (niveauActuel ?? '').toUpperCase();
    const { t } = useT();

    // Venu par un lien « /niveaux#B1 » (onboarding) : ce niveau s'ouvre.
    useEffect(() => {
        const cible = window.location.hash.slice(1);
        if (!/^[ABC][12]$/.test(cible)) return;
        const detail = document.getElementById(cible);
        if (detail instanceof HTMLDetailsElement) {
            detail.open = true;
            detail.scrollIntoView({ block: 'start' });
        }
    }, []);

    return (
        <>
            <Head title={t('Les niveaux de langue (CECRL)')} />
            <div className="palette-lecteur min-h-screen bg-background">
                {auth?.user ? (
                    <header className="border-b bg-background/85 backdrop-blur-xl">
                        <div className="mx-auto flex max-w-3xl items-center px-4 py-3">
                            <Link href={route('dashboard')} className="text-primary-texte inline-flex min-h-11 items-center text-[15px] font-semibold">
                                {t('← Retour')}
                            </Link>
                        </div>
                    </header>
                ) : (
                    <EssaiEntete />
                )}

                <main className="mx-auto max-w-3xl px-4 pt-5 pb-16 sm:pt-8">
                    <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">{t('Les niveaux de langue (CECRL)')}</h1>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                        {t('Six niveaux, de A1 à C2, utilisés par les écoles, les certifications (DELF/DALF, Cambridge, Goethe, DELE…) et les CV.')}{' '}
                        {t('Ce sont ceux que nous employons dans tout ton parcours.')}
                    </p>

                    {actuel === 'A0' && (
                        <div id="A0" className="mt-4 rounded-2xl border-2 border-primary bg-primary/5 p-3 sm:p-4">
                            <p className="font-bold text-foreground">
                                {t('Ton niveau : {nom}', { nom: fiche.A0.nom })}
                            </p>
                            <p className="mt-1 text-[15px] text-muted-foreground">{fiche.A0.profil} {t('Prochaine étape : le A1.')}</p>
                        </div>
                    )}

                    {(['A', 'B', 'C'] as const).map((groupe) => (
                        <section key={groupe} className="mt-5 sm:mt-7" aria-labelledby={`groupe-${groupe}`}>
                            <h2 id={`groupe-${groupe}`} className="text-foreground mb-2 flex items-center gap-2 px-1 text-sm font-bold">
                                <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: fiche.groupes[groupe].couleur }} />
                                {groupe} — {fiche.groupes[groupe].nom}
                            </h2>
                            <div className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                                {fiche.niveaux
                                    .filter((n) => n.groupe === groupe)
                                    .map((n) => (
                                        <CarteNiveau key={n.code} niveau={n} couleur={fiche.groupes[groupe].couleur} actuel={n.code === actuel} />
                                    ))}
                            </div>
                        </section>
                    ))}

                    <p className="text-muted-foreground mt-6 text-sm leading-relaxed">
                        <strong className="text-foreground">{t('Repères :')}</strong> {fiche.reperes} {t('Le volume complémentaire ajoute un niveau Pré-A1 (notre A0) et distingue des niveaux « plus » (A2+, B1+, B2+).')}
                    </p>
                    <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                        {t('Source : {source}. Descripteurs reformulés de façon synthétique.', { source: fiche.source })}
                    </p>
                    <a
                        href={fiche.lien_officiel}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-texte mt-1 inline-flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4"
                    >
                        {t('Lire le texte officiel du Conseil de l’Europe')}
                    </a>
                </main>
            </div>
        </>
    );
}
