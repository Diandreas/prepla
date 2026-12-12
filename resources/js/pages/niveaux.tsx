import { Head, Link, usePage } from '@inertiajs/react';
import { BookOpen, ChevronDown, MessageCircle, PenLine } from 'lucide-react';
import { EssaiEntete } from '@/components/essai/essai-entete';
import { useApparenceEnregistree } from '@/hooks/use-appearance';
import type { FicheCecrl, NiveauCecrl, SharedData } from '@/types';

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
            className={`group scroll-mt-20 rounded-2xl border bg-card ${actuel ? 'ring-2 ring-primary' : 'border-border'}`}
        >
            <summary className="flex cursor-pointer list-none items-start gap-3 p-3 sm:p-4 [&::-webkit-details-marker]:hidden">
                <span
                    className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-white"
                    style={{ background: couleur }}
                >
                    <span className="text-lg leading-none font-black">{niveau.code}</span>
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2">
                        <span className="font-bold text-foreground">{niveau.nom}</span>
                        {actuel && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">Ton niveau</span>}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-muted-foreground">{niveau.profil}</span>
                </span>
                <ChevronDown className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="space-y-2.5 border-t border-border px-3 py-3 sm:px-4">
                {COMPETENCES.map(({ cle, titre, icone: Icone }) => (
                    <div key={cle} className="flex gap-2.5">
                        <Icone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: couleur }} aria-hidden="true" />
                        <div>
                            <dt className="text-xs font-bold tracking-wide text-foreground uppercase">{titre}</dt>
                            <dd className="mt-0.5 text-sm leading-snug text-muted-foreground">{niveau[cle]}</dd>
                        </div>
                    </div>
                ))}
                {niveau.heures && (
                    <p className="text-xs text-muted-foreground">Apprentissage guidé indicatif pour l’atteindre : {niveau.heures}.</p>
                )}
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
            <div className="palette-lecteur min-h-screen bg-background">
                {auth?.user ? (
                    <header className="border-b bg-background/85 backdrop-blur-xl">
                        <div className="mx-auto flex max-w-3xl items-center px-4 py-3">
                            <Link href={route('dashboard')} className="min-h-11 inline-flex items-center text-sm font-semibold text-primary">
                                ← Retour
                            </Link>
                        </div>
                    </header>
                ) : (
                    <EssaiEntete />
                )}

                <main className="mx-auto max-w-3xl px-4 pt-5 pb-16 sm:pt-8">
                    <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">Les niveaux de langue (CECRL)</h1>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Six niveaux, de A1 à C2, utilisés par les écoles, les certifications (DELF/DALF, Cambridge, Goethe, DELE…) et les CV.
                        Ce sont ceux que nous employons dans tout ton parcours.
                    </p>

                    {actuel === 'A0' && (
                        <div id="A0" className="mt-4 rounded-2xl border-2 border-primary bg-primary/5 p-3 sm:p-4">
                            <p className="font-bold text-foreground">
                                Ton niveau : {fiche.A0.nom}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">{fiche.A0.profil} Prochaine étape : le A1.</p>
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

                    <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
                        <strong>Repères :</strong> {fiche.reperes} Le volume complémentaire ajoute un niveau Pré-A1 (notre A0) et distingue des niveaux « plus » (A2+, B1+, B2+).
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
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
