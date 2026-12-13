import { LigneVide, Liste } from '@/components/admin/admin-ui';
import { MiseEnPageReleves, selectFiltre } from '@/components/onglets-releves';
import { formaterMontant } from '@/lib/montant-stripe';
import { router } from '@inertiajs/react';

interface LigneCentre {
    center_id: number;
    centre: string;
    devise: string;
    lignes: number;
    comptes: number;
    encaisse: number;
    commission: number;
}

function moisEnClair(periode: string): string {
    const [annee, mois] = periode.split('-').map(Number);
    return new Date(annee, mois - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${Math.abs(n) > 1 ? plusieurs : un}`;

/**
 * Commissions de parrainage, par centre et par mois, pour le super
 * administrateur. Lecture seule : le paiement passe par le releve mensuel.
 */
export default function Commissions({
    periode,
    periodes,
    taux,
    parCentre,
}: {
    periode: string;
    periodes: string[];
    taux: number;
    parCentre: LigneCentre[];
}) {
    return (
        <MiseEnPageReleves
            actif="commissions"
            titreOnglet="Commissions"
            explication={<>Commissions de parrainage : {taux} % des factures payées par les comptes qu'un centre a amenés, remboursements déduits.</>}
            filtres={
                <select
                    aria-label="Mois"
                    value={periode}
                    onChange={(e) => router.get(route('admin.commissions.index'), { periode: e.target.value }, { preserveScroll: true })}
                    className={selectFiltre}
                >
                    {periodes.map((p) => (
                        <option key={p} value={p}>
                            {moisEnClair(p)}
                        </option>
                    ))}
                </select>
            }
        >
            {parCentre.length === 0 ? (
                <LigneVide>Aucune commission en {moisEnClair(periode)}.</LigneVide>
            ) : (
                <Liste label={`Commissions de ${moisEnClair(periode)}`}>
                    {parCentre.map((c) => (
                        <li key={`${c.center_id}-${c.devise}`} className="flex min-h-16 items-center gap-3 px-4 py-2.5">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-base font-semibold">{c.centre}</p>
                                <p className="text-muted-foreground text-[13px]">
                                    {pluriel(c.comptes, 'compte', 'comptes')} · {pluriel(c.lignes, 'facture', 'factures')} ·{' '}
                                    {formaterMontant(c.encaisse, c.devise)} encaissés
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-base font-bold tabular-nums">{formaterMontant(c.commission, c.devise)}</p>
                                <p className="text-muted-foreground text-xs">commission</p>
                            </div>
                        </li>
                    ))}
                </Liste>
            )}
        </MiseEnPageReleves>
    );
}
