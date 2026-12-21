import { LigneVide, Liste } from '@/components/admin/admin-ui';
import { BadgeStatut } from '@/components/center/liste-centre';
import { MiseEnPageReleves, selectFiltre } from '@/components/onglets-releves';
import { Button } from '@/components/ui/button';
import { dateHeure } from '@/lib/suivi';
import { Link, router } from '@inertiajs/react';
import { ChevronRight, Download } from '@/components/prepla-icons';

interface LigneActifs {
    centre_id: number;
    centre: string;
    slug: string;
    is_active: boolean;
    periode: string;
    actifs: number | null;
    palier: string | null;
    computed_at: string | null;
    en_cours: boolean;
}

interface DonneesActifs {
    mois: string;
    centre: number | null;
    mois_disponibles: string[];
    centres: { id: number; name: string }[];
    mois_termine: boolean;
    non_calcules: number;
    lignes: LigneActifs[];
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** « 2026-10 » devient « octobre 2026 ». */
function libelleMois(periode: string): string {
    const [annee, mois] = periode.split('-').map(Number);
    return `${MOIS[mois - 1] ?? '?'} ${annee}`;
}

/** Le palier tel qu'on le lit : A1, A2, A3, ou « réseau » au-delà de 300. */
function libellePalier(palier: string | null): string {
    if (palier === null) return '—';
    return palier === 'reseau' ? 'Réseau' : palier;
}

/** Le detail d'une ligne : « 12 élèves actifs · Palier A1 ». */
function detail(l: LigneActifs): string {
    if (l.actifs === null) return 'Pas encore calculé';
    const eleves = `${l.actifs} élève${l.actifs > 1 ? 's' : ''} actif${l.actifs > 1 ? 's' : ''}`;
    return l.palier ? `${eleves} · Palier ${libellePalier(l.palier)}` : eleves;
}

function Etat({ l }: { l: LigneActifs }) {
    if (l.en_cours) return <BadgeStatut libelle="En cours" ton="primaire" />;
    if (l.actifs === null) return <BadgeStatut libelle="Non calculé" ton="alerte" />;
    return <BadgeStatut libelle="Arrêté" ton="succes" />;
}

/**
 * Les releves mensuels des centres (super administrateur). Onglet « Élèves
 * actifs » : par mois, tous les centres ; ou par centre, tous ses mois. Le mois
 * en cours est provisoire ; un mois termine montre ce qu'a arrete la commande.
 */
export default function Releves({ actifs }: { onglet: string; actifs: DonneesActifs }) {
    const filtre = actifs.centre !== null ? { centre: actifs.centre } : { mois: actifs.mois };
    const aller = (params: Record<string, string | number>) => router.get(route('admin.releves.index'), params, { preserveState: true });

    const calculer = (forcer: boolean) =>
        router.post(route('admin.releves.actifs.calculer'), { mois: actifs.mois, forcer }, { preserveScroll: true });

    const parCentre = actifs.centre !== null;
    const n = actifs.non_calcules;

    return (
        <MiseEnPageReleves
            actif="actifs"
            titreOnglet="Élèves actifs"
            explication={
                <details className="group">
                    <summary className="text-primary -my-1 inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium [&::-webkit-details-marker]:hidden">
                        Comment c'est calculé ?
                        <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden />
                    </summary>
                    <p className="pt-1 text-[15px] leading-relaxed">
                        Un élève actif a fait au moins un exercice dans le mois (heure de Douala) pendant qu'il était élève du centre. Palier A1
                        jusqu'à 50, A2 jusqu'à 150, A3 jusqu'à 300, réseau au-delà.
                    </p>
                </details>
            }
            filtres={
                <>
                    <select
                        className={selectFiltre}
                        aria-label="Centre"
                        value={actifs.centre ?? ''}
                        onChange={(e) => aller(e.target.value ? { centre: e.target.value } : { mois: actifs.mois })}
                    >
                        <option value="">Tous les centres</option>
                        {actifs.centres.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                    {!parCentre && (
                        <select className={selectFiltre} aria-label="Mois" value={actifs.mois} onChange={(e) => aller({ mois: e.target.value })}>
                            {actifs.mois_disponibles.map((m) => (
                                <option key={m} value={m}>
                                    {libelleMois(m)}
                                </option>
                            ))}
                        </select>
                    )}
                    <Button asChild variant="outline" className="h-11 w-full sm:ml-auto sm:w-auto">
                        <a href={route('admin.releves.actifs.csv', filtre)}>
                            <Download className="h-4 w-4" aria-hidden /> Exporter en CSV
                        </a>
                    </Button>
                </>
            }
        >
            {!parCentre && actifs.mois_termine && (
                <div
                    role="status"
                    className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                        n > 0 ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40' : 'border-border'
                    }`}
                >
                    <p className={`text-[15px] ${n > 0 ? 'text-amber-900 dark:text-amber-100' : 'text-muted-foreground'}`}>
                        {n > 0
                            ? `${n} centre${n > 1 ? 's' : ''} sans relevé arrêté pour ${libelleMois(actifs.mois)}.`
                            : `Le relevé de ${libelleMois(actifs.mois)} est arrêté pour tous les centres.`}
                    </p>
                    {n > 0 ? (
                        <Button className="h-11 w-full shrink-0 sm:w-auto" onClick={() => calculer(false)}>
                            Arrêter le relevé
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            className="h-11 w-full shrink-0 sm:w-auto"
                            onClick={() => {
                                if (confirm(`Recalculer ${libelleMois(actifs.mois)} pour tous les centres ? Les chiffres arrêtés seront remplacés.`))
                                    calculer(true);
                            }}
                        >
                            Recalculer
                        </Button>
                    )}
                </div>
            )}

            {actifs.lignes.length === 0 ? (
                <LigneVide>Aucun centre pour l'instant.</LigneVide>
            ) : (
                <Liste label={parCentre ? 'Mois du centre' : `Centres en ${libelleMois(actifs.mois)}`}>
                    {actifs.lignes.map((l) => {
                        const contenu = (
                            <>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-base font-semibold">
                                        {parCentre ? libelleMois(l.periode) : l.centre}
                                        {!parCentre && !l.is_active && (
                                            <span className="text-muted-foreground ml-1.5 text-[13px] font-normal">(inactif)</span>
                                        )}
                                    </p>
                                    <p className="text-muted-foreground text-[13px]">
                                        {detail(l)}
                                        {!l.en_cours && l.actifs !== null && l.computed_at && <> · le {dateHeure(l.computed_at)}</>}
                                    </p>
                                </div>
                                <Etat l={l} />
                            </>
                        );
                        return (
                            <li key={`${l.centre_id}-${l.periode}`}>
                                {parCentre ? (
                                    <div className="flex min-h-16 items-center gap-3 px-4 py-2.5">{contenu}</div>
                                ) : (
                                    <Link
                                        href={route('admin.releves.index', { centre: l.centre_id })}
                                        preserveState
                                        className="hover:bg-muted/40 active:bg-muted/60 flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors"
                                    >
                                        {contenu}
                                        <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                                    </Link>
                                )}
                            </li>
                        );
                    })}
                </Liste>
            )}
        </MiseEnPageReleves>
    );
}
