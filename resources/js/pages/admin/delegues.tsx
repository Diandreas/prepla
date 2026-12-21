import { champ, erreur, libelle, LigneInterrupteur, LigneVide, Liste, MenuActions, TitreSection, Tuile } from '@/components/admin/admin-ui';
import { BadgeStatut } from '@/components/center/liste-centre';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, ChevronDown, Copy, Plus, X } from '@/components/prepla-icons';
import { useState } from 'react';

interface Bilan {
    inscrits: number;
    abonnes: number;
    encaisse: number;
    gagne: number;
    du: number;
    verse: number;
    a_reprendre: number;
}

interface Etudiant {
    nom: string;
    email: string;
    le: string | null;
    paye: number;
    acces_actif: boolean;
}

interface Delegue {
    id: number;
    nom: string;
    telephone: string | null;
    code: string;
    salle: string | null;
    taux: number;
    reduction: number;
    prix_mensuel: number | null;
    prix_barre: number | null;
    actif: boolean;
    email: string | null;
    lien: string;
    bilan: Bilan;
    etudiants: Etudiant[];
}

const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—');

type Donnees = {
    nom: string;
    telephone: string;
    code: string;
    salle: string;
    taux: string;
    reduction: string;
    prix_mensuel: string;
    prix_barre: string;
    actif: boolean;
    email: string;
};
const vide: Donnees = {
    nom: '',
    telephone: '',
    code: '',
    salle: '',
    taux: '20',
    reduction: '10',
    prix_mensuel: '',
    prix_barre: '',
    actif: true,
    email: '',
};

function Formulaire({ initial, onFini, delegue }: { initial: Donnees; onFini: () => void; delegue?: Delegue }) {
    const form = useForm<Donnees>(initial);
    function envoyer(e: React.FormEvent) {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onFini();
            },
        };
        if (delegue) form.put(route('admin.delegues.update', delegue.id), options);
        else form.post(route('admin.delegues.store'), options);
    }
    const ligne = (cle: keyof Donnees, etiquette: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
        <label className="block">
            <span className={libelle}>{etiquette}</span>
            <input
                id={`${cle}-${delegue?.id ?? 'n'}`}
                value={String(form.data[cle])}
                onChange={(e) => form.setData(cle, (cle === 'code' ? e.target.value.toUpperCase() : e.target.value) as never)}
                className={champ}
                {...props}
            />
            {form.errors[cle] && <span className={erreur}>{form.errors[cle]}</span>}
        </label>
    );
    return (
        <form onSubmit={envoyer} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ligne('nom', 'Nom', { required: true, placeholder: 'Marie Ngo' })}
            {ligne('code', 'Code promo', { required: true, placeholder: 'MARIE' })}
            {ligne('salle', 'Salle, classe ou établissement', { placeholder: 'L2 Lettres bilingues, UY1' })}
            {ligne('telephone', 'Téléphone (WhatsApp)', { placeholder: '6 90 00 00 00' })}
            {ligne('taux', 'Commission du délégué (%)', { type: 'number', min: 0, max: 100, required: true })}
            {ligne('reduction', "Réduction pour l'étudiant (%)", { type: 'number', min: 0, max: 90, required: true })}
            {ligne('email', 'E-mail de son compte PrePla (facultatif)', { type: 'email', placeholder: 'pour sa page « Mon code »' })}
            {ligne('prix_mensuel', 'Prix du mois imposé, FCFA (facultatif)', { type: 'number', min: 0, placeholder: 'ex. 5000 pour une offre' })}
            {ligne('prix_barre', 'Prix barré affiché, FCFA (facultatif)', { type: 'number', min: 0, placeholder: 'ex. 7500' })}
            <div className="sm:col-span-2 lg:col-span-4">
                <LigneInterrupteur
                    titre="Délégué actif"
                    aide={form.data.actif ? 'Son code promo fonctionne.' : 'Son code promo est coupé.'}
                    actif={form.data.actif}
                    onChange={(v) => form.setData('actif', v)}
                />
            </div>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" disabled={form.processing} className="h-11 flex-1 sm:flex-none sm:px-6">
                    {delegue ? 'Enregistrer' : 'Créer le délégué'}
                </Button>
                <Button type="button" variant="outline" className="h-11" onClick={onFini}>
                    Fermer
                </Button>
            </div>
        </form>
    );
}

/**
 * Les delegues : chacun son code promo, ses inscrits, ce qu'ils ont paye, et ce
 * qui lui est du. Les commissions naissent a l'activation Mobile Money.
 */
export default function Delegues({ delegues, totaux }: { delegues: Delegue[]; totaux: { du: number; verse: number; encaisse: number } }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [creer, setCreer] = useState(delegues.length === 0);
    const [ouvert, setOuvert] = useState<number | null>(null);
    const [edition, setEdition] = useState<number | null>(null);
    const [copie, setCopie] = useState<string | null>(null);

    const copier = (lien: string) => {
        navigator.clipboard?.writeText(lien);
        setCopie(lien);
        setTimeout(() => setCopie(null), 1500);
    };
    const verser = (d: Delegue) => {
        if (window.confirm(`Marquer ${fcfa(d.bilan.du)} comme versés à ${d.nom} ?`))
            router.post(route('admin.delegues.verser', d.id), {}, { preserveScroll: true });
    };

    const nb = (n: number, un: string, plusieurs: string) => `${n} ${Math.abs(n) > 1 ? plusieurs : un}`;

    return (
        <AppLayout>
            <Head title="Délégués" />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-3 pb-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Délégués</h1>
                        <p className="text-muted-foreground text-sm">
                            Chaque délégué a son code promo : l'étudiant paie moins cher, le délégué touche sa part de chaque paiement Mobile Money.
                        </p>
                    </div>
                    <Button
                        onClick={() => setCreer((v) => !v)}
                        variant={creer ? 'outline' : 'default'}
                        aria-expanded={creer}
                        className="h-11 w-full shrink-0 sm:w-auto"
                    >
                        {creer ? <X className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}{' '}
                        {creer ? 'Fermer' : 'Nouveau délégué'}
                    </Button>
                </div>

                {flash?.success && (
                    <p
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[15px] font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                    >
                        <CheckCircle2 className="h-4 w-4 shrink-0" /> {flash.success}
                    </p>
                )}

                <div className="grid grid-cols-3 gap-2">
                    <Tuile libelle="Encaissé grâce à eux" valeur={fcfa(totaux.encaisse)} />
                    <Tuile libelle="À verser" valeur={fcfa(totaux.du)} ton={totaux.du > 0 ? 'alerte' : undefined} />
                    <Tuile libelle="Déjà versé" valeur={fcfa(totaux.verse)} />
                </div>

                {creer && (
                    <section className="border-border space-y-3 rounded-xl border p-4" aria-labelledby="titre-nouveau-delegue">
                        <TitreSection id="titre-nouveau-delegue">Nouveau délégué</TitreSection>
                        <Formulaire initial={vide} onFini={() => setCreer(false)} />
                    </section>
                )}

                {delegues.length === 0 ? (
                    <LigneVide>Aucun délégué pour l'instant.</LigneVide>
                ) : (
                    <Liste label="Délégués">
                        {delegues.map((d) => {
                            const deplie = ouvert === d.id || edition === d.id;
                            return (
                                <li key={d.id} className={d.actif ? '' : 'bg-muted/30'}>
                                    <div className="flex min-h-[72px] items-center gap-1 pr-4">
                                        <button
                                            type="button"
                                            aria-expanded={deplie}
                                            onClick={() => {
                                                setOuvert(deplie ? null : d.id);
                                                if (deplie) setEdition(null);
                                            }}
                                            className="hover:bg-muted/40 flex min-h-[72px] min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 text-left transition-colors"
                                        >
                                            <span className="min-w-0 flex-1">
                                                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                    <span className={`truncate text-base font-semibold ${d.actif ? '' : 'text-muted-foreground'}`}>
                                                        {d.nom}
                                                    </span>
                                                    <code className="bg-muted rounded px-1.5 py-0.5 text-xs font-semibold">{d.code}</code>
                                                    {!d.actif && <BadgeStatut libelle="Inactif" ton="neutre" />}
                                                </span>
                                                <span className="text-muted-foreground block text-[13px]">
                                                    {nb(d.bilan.inscrits, 'inscrit', 'inscrits')} ·{' '}
                                                    <span className={d.bilan.du > 0 ? 'font-semibold text-amber-700 dark:text-amber-400' : ''}>
                                                        {fcfa(d.bilan.du)} à verser
                                                    </span>
                                                </span>
                                            </span>
                                            <ChevronDown
                                                className={`text-muted-foreground h-4 w-4 shrink-0 transition-transform ${deplie ? 'rotate-180' : ''}`}
                                                aria-hidden
                                            />
                                        </button>
                                        <MenuActions
                                            libelle={`Actions pour ${d.nom}`}
                                            actions={[
                                                { libelle: 'Kit du délégué', href: route('admin.delegues.kit', d.id), onSelect: () => {} },
                                                {
                                                    libelle: 'Modifier',
                                                    onSelect: () => {
                                                        setOuvert(d.id);
                                                        setEdition(d.id);
                                                    },
                                                },
                                                { libelle: copie === d.lien ? 'Lien copié' : 'Copier le lien', onSelect: () => copier(d.lien) },
                                                {
                                                    libelle: d.bilan.du > 0 ? `Marquer ${fcfa(d.bilan.du)} versés` : 'Rien à verser',
                                                    onSelect: () => verser(d),
                                                    desactive: d.bilan.du <= 0,
                                                },
                                            ]}
                                        />
                                    </div>

                                    {deplie && (
                                        <div className="space-y-3 px-4 pb-4">
                                            <p className="text-muted-foreground text-sm">
                                                {[d.salle, d.telephone, d.email].filter(Boolean).join(' · ') || 'Aucune coordonnée'}
                                            </p>
                                            <p className="text-sm">
                                                {d.taux} % pour lui ·{' '}
                                                {d.prix_mensuel ? (
                                                    <>
                                                        mois à {fcfa(d.prix_mensuel)}
                                                        {d.prix_barre ? <> au lieu de {fcfa(d.prix_barre)}</> : null}
                                                    </>
                                                ) : (
                                                    <>−{d.reduction} % pour l'étudiant</>
                                                )}
                                            </p>
                                            <p className="text-sm">
                                                {nb(d.bilan.abonnes, 'abonné', 'abonnés')} · {fcfa(d.bilan.encaisse)} encaissés ·{' '}
                                                {fcfa(d.bilan.verse)} versés
                                            </p>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => copier(d.lien)}
                                                className="h-11 w-full justify-start overflow-hidden sm:w-auto"
                                            >
                                                <Copy className="h-4 w-4" aria-hidden />{' '}
                                                <span className="truncate">{copie === d.lien ? 'Lien copié' : d.lien}</span>
                                            </Button>
                                            {d.bilan.a_reprendre > 0 && (
                                                <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
                                                    {fcfa(d.bilan.a_reprendre)} versés sur des paiements annulés depuis : à reprendre.
                                                </p>
                                            )}

                                            {edition === d.id && (
                                                <div className="border-border border-t pt-3">
                                                    <Formulaire
                                                        delegue={d}
                                                        onFini={() => setEdition(null)}
                                                        initial={{
                                                            nom: d.nom,
                                                            telephone: d.telephone ?? '',
                                                            code: d.code,
                                                            salle: d.salle ?? '',
                                                            taux: String(d.taux),
                                                            reduction: String(d.reduction),
                                                            prix_mensuel: d.prix_mensuel ? String(d.prix_mensuel) : '',
                                                            prix_barre: d.prix_barre ? String(d.prix_barre) : '',
                                                            actif: d.actif,
                                                            email: d.email ?? '',
                                                        }}
                                                    />
                                                </div>
                                            )}

                                            <div>
                                                <h3 className="text-muted-foreground text-[13px] font-bold tracking-wide uppercase">
                                                    {nb(d.etudiants.length, 'étudiant rattaché', 'étudiants rattachés')}
                                                </h3>
                                                {d.etudiants.length > 0 && (
                                                    <ul className="divide-border border-border mt-1 divide-y border-t">
                                                        {d.etudiants.map((e) => (
                                                            <li key={e.email} className="flex min-h-14 items-center justify-between gap-3 py-2">
                                                                <span className="min-w-0">
                                                                    <span className="block truncate text-[15px] font-medium">{e.nom}</span>
                                                                    <span className="text-muted-foreground block truncate text-[13px]">
                                                                        {e.email} · le {date(e.le)}
                                                                    </span>
                                                                </span>
                                                                <span className="flex shrink-0 flex-col items-end gap-0.5 text-[13px]">
                                                                    {e.acces_actif ? (
                                                                        <BadgeStatut libelle="Plus" ton="succes" />
                                                                    ) : (
                                                                        <span className="text-muted-foreground">gratuit</span>
                                                                    )}
                                                                    <span className="tabular-nums">{e.paye > 0 ? fcfa(e.paye) : '—'}</span>
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </Liste>
                )}
            </div>
        </AppLayout>
    );
}
