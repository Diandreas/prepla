import { LigneVide, Liste, Tuile } from '@/components/admin/admin-ui';
import { BadgeStatut } from '@/components/center/liste-centre';
import { MiseEnPageReleves, selectFiltre } from '@/components/onglets-releves';
import { Button } from '@/components/ui/button';
import { dateHeure } from '@/lib/suivi';
import { router, usePage } from '@inertiajs/react';
import { ChevronDown, RefreshCw } from '@/components/prepla-icons';
import { useState } from 'react';

interface Ligne {
    acces_id: number;
    eleve: string | null;
    ouvert_le: string | null;
    au: string | null;
    montant: number;
    moyen: string;
    reference: string | null;
    ouvert_par: string | null;
    coupe_le: string | null;
}

interface Releve {
    id: number | null;
    centre: string | null;
    centre_id: number;
    montant_brut: number;
    part_prepla: number;
    statut: string | null;
    computed_at: string | null;
    lignes: Ligne[];
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const STATUTS: Record<string, string> = { brouillon: 'Brouillon', envoye: 'Envoyé', paye: 'Payé' };
const MOYENS: Record<string, string> = { mobile_money: 'Mobile money', cash: 'Espèces', autre: 'Autre' };

function libelleMois(periode: string): string {
    const [annee, mois] = periode.split('-').map(Number);
    return `${MOIS[mois - 1] ?? '?'} ${annee}`;
}

function fcfa(n: number): string {
    return `${n.toLocaleString('fr-FR')} FCFA`;
}

const selectStatut =
    'h-11 shrink-0 rounded-lg border border-border bg-background px-2 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary md:text-sm';

/**
 * Onglet « Revente » des relevés : par mois, la part PrePla des accès vendus
 * par chaque centre en formule revente. Le mois en cours est provisoire ; un
 * mois passé montre ce qu'a écrit la commande centres:releves.
 */
export default function ReleveRevente({
    mois,
    en_cours,
    mois_disponibles,
    taux,
    releves,
    statuts,
}: {
    mois: string;
    en_cours: boolean;
    mois_disponibles: string[];
    taux: number;
    releves: Releve[];
    statuts: string[];
}) {
    const { flash } = usePage().props as { flash?: { success?: string } };
    const [deplie, setDeplie] = useState<number | null>(null);
    const total = releves.reduce((s, r) => s + r.part_prepla, 0);
    const encaisse = releves.reduce((s, r) => s + r.montant_brut, 0);

    const changerStatut = (r: Releve, statut: string) =>
        r.id !== null && router.patch(route('admin.releves.revente.statut', r.id), { statut }, { preserveScroll: true });

    return (
        <MiseEnPageReleves
            actif="revente"
            titreOnglet="Revente"
            explication={<>Part PrePla ({taux} %) des accès ouverts dans le mois par les centres en formule revente, coupés ou non.</>}
            filtres={
                <select
                    className={selectFiltre}
                    aria-label="Mois"
                    value={mois}
                    onChange={(e) => router.get(route('admin.releves.revente'), { mois: e.target.value }, { preserveState: true })}
                >
                    {mois_disponibles.map((m) => (
                        <option key={m} value={m}>
                            {libelleMois(m)}
                        </option>
                    ))}
                </select>
            }
        >
            {flash?.success && (
                <p
                    role="status"
                    className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[15px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                >
                    {flash.success}
                </p>
            )}

            <div className="grid grid-cols-3 gap-2">
                <Tuile libelle="Part PrePla" valeur={fcfa(total)} />
                <Tuile libelle="Encaissé" valeur={fcfa(encaisse)} />
                <Tuile libelle={releves.length > 1 ? 'Centres' : 'Centre'} valeur={releves.length} />
            </div>

            {en_cours ? (
                <p className="text-muted-foreground text-[13px]">Mois en cours : chiffres provisoires.</p>
            ) : (
                <Button
                    variant="outline"
                    className="h-11 w-full sm:w-auto"
                    onClick={() => router.post(route('admin.releves.revente.calculer'), { mois }, { preserveScroll: true })}
                >
                    <RefreshCw className="h-4 w-4" aria-hidden /> Recalculer les brouillons
                </Button>
            )}

            {releves.length === 0 ? (
                <LigneVide>{en_cours ? 'Aucun centre en formule revente.' : `Aucun relevé de revente pour ${libelleMois(mois)}.`}</LigneVide>
            ) : (
                <Liste label={`Relevés de revente de ${libelleMois(mois)}`}>
                    {releves.map((r) => (
                        <li key={r.centre_id} className="px-4 py-2.5">
                            <div className="flex min-h-12 items-center gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-base font-semibold">{r.centre ?? '—'}</p>
                                    <p className="text-muted-foreground text-[13px]">
                                        {fcfa(r.montant_brut)} encaissés · part PrePla{' '}
                                        <span className="text-foreground font-semibold">{fcfa(r.part_prepla)}</span>
                                        {r.computed_at && <> · calculé le {dateHeure(r.computed_at)}</>}
                                    </p>
                                </div>
                                {r.id !== null && r.statut !== null ? (
                                    <select
                                        className={selectStatut}
                                        value={r.statut}
                                        onChange={(e) => changerStatut(r, e.target.value)}
                                        aria-label={`Statut du relevé de ${r.centre ?? 'ce centre'}`}
                                    >
                                        {statuts.map((s) => (
                                            <option key={s} value={s}>
                                                {STATUTS[s] ?? s}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <BadgeStatut libelle="Provisoire" ton="neutre" />
                                )}
                            </div>
                            {r.lignes.length === 0 ? (
                                <p className="text-muted-foreground text-[13px]">Aucun accès ouvert ce mois-là.</p>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        aria-expanded={deplie === r.centre_id}
                                        className="text-primary -ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium"
                                        onClick={() => setDeplie(deplie === r.centre_id ? null : r.centre_id)}
                                    >
                                        {deplie === r.centre_id ? 'Masquer' : 'Voir'}{' '}
                                        {r.lignes.length > 1 ? `les ${r.lignes.length} accès` : "l'accès"}
                                        <ChevronDown
                                            className={`h-4 w-4 transition-transform ${deplie === r.centre_id ? 'rotate-180' : ''}`}
                                            aria-hidden
                                        />
                                    </button>
                                    {deplie === r.centre_id && (
                                        <ul className="divide-border border-border divide-y border-t">
                                            {r.lignes.map((l) => (
                                                <li key={l.acces_id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-[15px] font-medium">{l.eleve ?? '—'}</span>
                                                        <span className="text-muted-foreground block text-[13px]">
                                                            {dateHeure(l.ouvert_le)} · {MOYENS[l.moyen] ?? l.moyen}
                                                            {l.reference ? ` · ${l.reference}` : ''}
                                                            {l.ouvert_par ? ` · par ${l.ouvert_par}` : ''}
                                                        </span>
                                                    </span>
                                                    <span className="flex shrink-0 items-center gap-2 text-[15px] tabular-nums">
                                                        {l.coupe_le && <BadgeStatut libelle="Coupé" ton="neutre" />}
                                                        {fcfa(l.montant)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </>
                            )}
                        </li>
                    ))}
                </Liste>
            )}
        </MiseEnPageReleves>
    );
}
