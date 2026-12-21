import { champ, erreur, libelle, LigneVide, Liste, MenuActions, Section } from '@/components/admin/admin-ui';
import { BadgeStatut } from '@/components/center/liste-centre';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Search, Smartphone } from '@/components/prepla-icons';
import { useState } from 'react';

interface Compte {
    id: number;
    name: string;
    email: string;
    inscrit_le: string | null;
    premium_until: string | null;
    acces_actif: boolean;
    abonne_stripe: boolean;
    delegue: { nom: string; code: string; reduction: number; taux: number } | null;
}

interface Activation {
    id: number;
    email: string;
    formule: string;
    jours: number;
    moyen: string;
    montant: number | null;
    reference: string | null;
    fin: string;
    le: string | null;
    par: string | null;
    annulee: boolean;
}

const MOYENS: Record<string, string> = { orange: 'Orange Money', mtn: 'MTN MoMo', autre: 'Autre' };
const FORMULES: Record<string, string> = { mensuel: '1 mois', trimestriel: '3 mois', annuel: '1 an', jours: 'Autre durée' };

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const dateCourte = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—');
const fcfa = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('fr-FR')} FCFA`);

/**
 * Activer un compte paye par Orange Money ou MTN MoMo : coller l'e-mail recu sur
 * WhatsApp, choisir la duree, valider (le personnel est vouvoye). Un acces en cours est prolonge.
 */
export default function Activations({
    recherche,
    compte,
    prix,
    activations,
}: {
    recherche: string;
    compte: Compte | null;
    formules: Record<string, number>;
    prix: { mensuel: number; annuel: number };
    activations: Activation[];
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [email, setEmail] = useState(recherche);
    const form = useForm({
        email: compte?.email ?? recherche,
        formule: 'mensuel',
        jours: '',
        moyen: 'orange',
        montant: String(prix.mensuel),
        reference: '',
        code_delegue: '',
    });

    function chercher(e: React.FormEvent) {
        e.preventDefault();
        router.get(route('admin.activations.index'), { email: email.trim() }, { preserveState: false });
    }

    function choisirFormule(f: string) {
        form.setData((d) => ({
            ...d,
            formule: f,
            montant:
                f === 'mensuel'
                    ? String(prix.mensuel)
                    : f === 'annuel'
                      ? String(prix.annuel)
                      : f === 'trimestriel'
                        ? String(prix.mensuel * 3)
                        : d.montant,
        }));
    }

    function activer(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('admin.activations.store'), { preserveScroll: true });
    }

    function annuler(a: Activation) {
        if (confirm(`Annuler cette activation pour ${a.email} ? Son accès recule de ${a.jours} jours.`)) {
            router.delete(route('admin.activations.destroy', a.id), { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title="Activations Mobile Money" />
            <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-3 pb-4 md:p-6">
                <div>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Activer un compte</h1>
                    <p className="text-muted-foreground text-sm">
                        Paiement reçu par Orange Money ou MTN MoMo : collez l'e-mail reçu sur WhatsApp, choisissez la durée, puis validez.
                    </p>
                </div>

                {flash?.success && (
                    <p
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[15px] font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                    >
                        <CheckCircle2 className="h-4 w-4 shrink-0" /> {flash.success}
                    </p>
                )}

                <div>
                    <form onSubmit={chercher} className="flex gap-2">
                        <label htmlFor="chercher-email" className="sr-only">
                            E-mail du compte
                        </label>
                        <input
                            id="chercher-email"
                            type="email"
                            inputMode="email"
                            autoCapitalize="none"
                            autoFocus
                            placeholder="email@exemple.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={champ}
                        />
                        <Button type="submit" className="h-11 shrink-0">
                            <Search className="h-4 w-4" aria-hidden /> Chercher
                        </Button>
                    </form>
                    {recherche && !compte && (
                        <p className="mt-2 text-[15px] text-rose-600 dark:text-rose-400">
                            Aucun compte avec l'e-mail « {recherche} ». Vérifiez l'orthographe, ou demandez à la personne de s'inscrire d'abord.
                        </p>
                    )}
                </div>

                {compte && (
                    <section className="border-border space-y-4 rounded-xl border p-4" aria-label={`Activer le compte de ${compte.name}`}>
                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-lg font-bold">{compte.name}</h2>
                                {compte.acces_actif ? (
                                    <BadgeStatut libelle="Accès Plus actif" ton="succes" />
                                ) : (
                                    <BadgeStatut libelle="Gratuit" ton="neutre" />
                                )}
                            </div>
                            <p className="text-muted-foreground text-sm break-words">
                                {compte.email} · inscrit le {date(compte.inscrit_le)}
                                {compte.premium_until && <> · Mobile Money jusqu'au {date(compte.premium_until)}</>}
                                {compte.abonne_stripe && <> · abonné par carte</>}
                            </p>
                            {compte.delegue && (
                                <p className="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                    Amené par {compte.delegue.nom} (code {compte.delegue.code}) · −{compte.delegue.reduction} % pour l'élève ·{' '}
                                    {compte.delegue.taux} % pour le délégué
                                </p>
                            )}
                        </div>

                        <form onSubmit={activer} className="space-y-4">
                            {!compte.delegue && (
                                <label className="block">
                                    <span className={libelle}>Code délégué envoyé avec la capture (facultatif)</span>
                                    <input
                                        id="code_delegue"
                                        autoCapitalize="characters"
                                        value={form.data.code_delegue}
                                        onChange={(e) => form.setData('code_delegue', e.target.value.toUpperCase())}
                                        placeholder="ex. MARIE"
                                        className={champ}
                                    />
                                    {form.errors.code_delegue && <span className={erreur}>{form.errors.code_delegue}</span>}
                                </label>
                            )}

                            <fieldset>
                                <legend className={libelle}>Durée</legend>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {Object.entries(FORMULES).map(([cle, l]) => (
                                        <button
                                            key={cle}
                                            type="button"
                                            aria-pressed={form.data.formule === cle}
                                            onClick={() => choisirFormule(cle)}
                                            className={`h-11 rounded-lg border px-3 text-[15px] font-medium transition-colors ${form.data.formule === cle ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/50'}`}
                                        >
                                            {l}
                                        </button>
                                    ))}
                                </div>
                                {form.data.formule === 'jours' && (
                                    <label className="mt-3 block max-w-[12rem]">
                                        <span className={libelle}>Nombre de jours</span>
                                        <input
                                            id="jours"
                                            type="number"
                                            inputMode="numeric"
                                            min={1}
                                            max={730}
                                            value={form.data.jours}
                                            onChange={(e) => form.setData('jours', e.target.value)}
                                            className={champ}
                                        />
                                    </label>
                                )}
                                {form.errors.jours && <span className={erreur}>{form.errors.jours}</span>}
                            </fieldset>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <label className="block">
                                    <span className={libelle}>Payé par</span>
                                    <select
                                        id="moyen"
                                        value={form.data.moyen}
                                        onChange={(e) => form.setData('moyen', e.target.value)}
                                        className={champ}
                                    >
                                        {Object.entries(MOYENS).map(([cle, l]) => (
                                            <option key={cle} value={cle}>
                                                {l}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block">
                                    <span className={libelle}>Montant (FCFA)</span>
                                    <input
                                        id="montant"
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        value={form.data.montant}
                                        onChange={(e) => form.setData('montant', e.target.value)}
                                        className={champ}
                                    />
                                </label>
                                <label className="col-span-2 block sm:col-span-1">
                                    <span className={libelle}>Référence (facultatif)</span>
                                    <input
                                        id="reference"
                                        placeholder="ID de transaction"
                                        value={form.data.reference}
                                        onChange={(e) => form.setData('reference', e.target.value)}
                                        className={champ}
                                    />
                                </label>
                            </div>

                            {form.errors.email && <span className={erreur}>{form.errors.email}</span>}

                            <Button type="submit" disabled={form.processing} className="h-12 w-full text-base font-semibold sm:w-auto sm:px-8">
                                <Smartphone className="h-4 w-4" aria-hidden />
                                {form.processing
                                    ? 'Activation…'
                                    : compte.premium_until && compte.acces_actif
                                      ? 'Prolonger l’accès'
                                      : 'Activer l’accès'}
                            </Button>
                            {compte.acces_actif && compte.premium_until && (
                                <p className="text-muted-foreground text-sm">
                                    L'accès en cours est prolongé : les jours qui restent ne sont pas perdus.
                                </p>
                            )}
                        </form>
                    </section>
                )}

                <Section titre="Dernières activations">
                    {activations.length === 0 ? (
                        <LigneVide>Aucune activation pour le moment.</LigneVide>
                    ) : (
                        <Liste label="Dernières activations">
                            {activations.map((a) => (
                                <li key={a.id} className={`flex min-h-16 items-center gap-3 px-4 py-2.5 ${a.annulee ? 'opacity-60' : ''}`}>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[15px] font-semibold">{a.email}</p>
                                        <p className="text-muted-foreground text-[13px]">
                                            {FORMULES[a.formule] ?? `${a.jours} jours`} · {fcfa(a.montant)} · {MOYENS[a.moyen] ?? a.moyen}
                                        </p>
                                        <p className="text-muted-foreground text-[13px]">
                                            le {dateCourte(a.le)}
                                            {!a.annulee && <> · jusqu'au {date(a.fin)}</>}
                                            {a.par && <> · par {a.par}</>}
                                            {a.reference && <> · réf. {a.reference}</>}
                                        </p>
                                    </div>
                                    {a.annulee ? (
                                        <BadgeStatut libelle="Annulée" ton="neutre" />
                                    ) : (
                                        <MenuActions
                                            libelle={`Actions pour l'activation de ${a.email}`}
                                            actions={[{ libelle: "Annuler l'activation", onSelect: () => annuler(a), danger: true }]}
                                        />
                                    )}
                                </li>
                            ))}
                        </Liste>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
