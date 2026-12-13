import { EssaiEntete } from '@/components/essai/essai-entete';
import { useApparenceEnregistree } from '@/hooks/use-appearance';
import type { FicheCecrl, NiveauCecrl, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { BookOpen, ChevronDown, MessageCircle, PenLine } from 'lucide-react';

/*
 * LES SIX NIVEAUX DU CECRL, tels que PrePla les emploie partout : la meme
 * fiche (config/cecrl.php) nourrit l'onboarding, les resultats et les
 * consignes donnees a l'IA.
 *
 * Telephone d'abord : une carte par niveau, le profil visible, le detail
 * (comprendre, parler, ecrire) replie ; le niveau de l'apprenant est ouvert et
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
    return (
        <details
            id={niveau.code}
            open={actuel}
            className={`group bg-card scroll-mt-20 rounded-2xl border ${actuel ? 'ring-primary ring-2' : 'border-border'}`}
        >
            <summary className="flex cursor-pointer list-none items-start gap-3 p-3 sm:p-4 [&::-webkit-details-marker]:hidden">
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-white" style={{ background: couleur }}>
                    <span className="text-lg leading-none font-black">{niveau.code}</span>
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2">
                        <span className="text-foreground font-bold">{niveau.nom}</span>
                        {actuel && <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-bold">Ton niveau</span>}
                    </span>
                    <span className="text-muted-foreground mt-1 block text-sm leading-snug">{niveau.profil}</span>
                </span>
                <ChevronDown className="text-muted-foreground mt-1 h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="border-border space-y-2.5 border-t px-3 py-3 sm:px-4">
                {COMPETENCES.map(({ cle, titre, icone: Icone }) => (
                    <div key={cle} className="flex gap-2.5">
                        <Icone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: couleur }} aria-hidden="true" />
                        <div>
                            <dt className="text-foreground text-xs font-bold tracking-wide uppercase">{titre}</dt>
                            <dd className="text-muted-foreground mt-0.5 text-sm leading-snug">{niveau[cle]}</dd>
                        </div>
                    </div>
                ))}
                {niveau.heures && <p className="text-muted-foreground text-xs">Apprentissage guidé indicatif pour l’atteindre : {niveau.heures}.</p>}
            </dl>
        </details>
    );
}

export default function Niveaux({ fiche, niveauActuel }: Props) {
    useApparenceEnregistree();
    const { auth } = usePage<SharedData>().props;
    const actuel = (niveauActuel ?? '').toUpperCase();

    return (
        <>
            <Head title="Les niveaux de langue (CECRL)" />
            <div className="palette-lecteur bg-background min-h-screen">
                {auth?.user ? (
                    <header className="bg-background/85 border-b backdrop-blur-xl">
                        <div className="mx-auto flex max-w-3xl items-center px-4 py-3">
                            <Link href={route('dashboard')} className="text-primary inline-flex min-h-11 items-center text-sm font-semibold">
                                ← Retour
                            </Link>
                        </div>
                    </header>
                ) : (
                    <EssaiEntete />
                )}

                <main className="mx-auto max-w-3xl px-4 pt-5 pb-16 sm:pt-8">
                    <h1 className="text-foreground text-2xl font-black tracking-tight sm:text-3xl">Les niveaux de langue (CECRL)</h1>
                    <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed sm:text-base">
                        Six niveaux, de A1 à C2, utilisés par les écoles, les certifications (DELF/DALF, Cambridge, Goethe, DELE…) et les CV. Ce sont
                        ceux que nous employons dans tout ton parcours.
                    </p>

                    {actuel === 'A0' && (
                        <div id="A0" className="border-primary bg-primary/5 mt-4 rounded-2xl border-2 p-3 sm:p-4">
                            <p className="text-foreground font-bold">Ton niveau : {fiche.A0.nom}</p>
                            <p className="text-muted-foreground mt-1 text-sm">{fiche.A0.profil} Prochaine étape : le A1.</p>
                        </div>
                    )}

                    {(['A', 'B', 'C'] as const).map((groupe) => (
                        <section key={groupe} className="mt-5 sm:mt-7" aria-labelledby={`groupe-${groupe}`}>
                            <h2
                                id={`groupe-${groupe}`}
                                className="mb-2 rounded-lg px-3 py-1.5 text-sm font-bold text-white"
                                style={{ background: fiche.groupes[groupe].couleur }}
                            >
                                {groupe} — {fiche.groupes[groupe].nom}
                            </h2>
                            <div className="space-y-2">
                                {fiche.niveaux
                                    .filter((n) => n.groupe === groupe)
                                    .map((n) => (
                                        <CarteNiveau key={n.code} niveau={n} couleur={fiche.groupes[groupe].couleur} actuel={n.code === actuel} />
                                    ))}
                            </div>
                        </section>
                    ))}

                    <p className="text-muted-foreground mt-6 text-xs leading-relaxed">
                        <strong>Repères :</strong> {fiche.reperes} Le volume complémentaire ajoute un niveau Pré-A1 (notre A0) et distingue des
                        niveaux « plus » (A2+, B1+, B2+).
                    </p>
                    <p className="text-muted-foreground mt-2 text-xs">
                        Source : {fiche.source}. Descripteurs reformulés de façon synthétique ;{' '}
                        <a href={fiche.lien_officiel} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                            texte officiel du Conseil de l’Europe
                        </a>
                        .
                    </p>
                </main>
            </div>
        </>
    );
}
