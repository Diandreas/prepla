import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { avecMarque, instanceCourante } from '@/lib/instance';
import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';

export interface MobileMoney {
    orange: string;
    mtn: string;
    whatsapp: string;
    prix: { mensuel: number; annuel: number };
    /** Les prix sans reduction, pour barrer l'ancien prix quand un code s'applique. */
    prixPlein?: { mensuel: number; annuel: number };
    email: string;
    /** Le code delegue rattache au compte, s'il y en a un. */
    code?: { code: string; reduction: number } | null;
    /** Vrai si le paiement direct Fapshi est branche (cles dans le .env du serveur). */
    fapshi?: boolean;
    /** Un lien Fapshi deja ouvert, a reprendre au lieu d'en creer un autre. */
    fapshiEnAttente?: { formule: 'mensuel' | 'annuel'; montant: number; lien: string } | null;
}

/** « 693427913 » -> « 693 42 79 13 », comme on le lit au Cameroun. */
function numero(n: string): string {
    const chiffres = n.replace(/\D/g, '');
    return chiffres.length === 9 ? `${chiffres.slice(0, 3)} ${chiffres.slice(3, 5)} ${chiffres.slice(5, 7)} ${chiffres.slice(7)}` : n;
}

const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

/**
 * Payer PrePla Plus par Orange Money ou MTN MoMo.
 * - Avec Fapshi : un bouton ouvre la page securisee, l'acces s'ouvre tout seul.
 * - En secours (ou sans Fapshi) : on envoie le montant a la main, puis la
 *   capture sur WhatsApp ; l'equipe active le compte.
 */
export default function PaiementMobileMoney({ mobileMoney }: { mobileMoney: MobileMoney }) {
    const [formule, setFormule] = useState<'mensuel' | 'annuel'>('mensuel');
    const [moyen, setMoyen] = useState<'orange' | 'mtn'>('orange');
    const [copie, setCopie] = useState<string | null>(null);
    const montant = mobileMoney.prix[formule];
    // Ce que l'annuel fait gagner par rapport a douze mois payes un par un.
    const economie = Math.round((1 - mobileMoney.prix.annuel / (mobileMoney.prix.mensuel * 12)) * 100);
    const code = mobileMoney.code ?? null;
    const plein = mobileMoney.prixPlein;
    const form = useForm({ code: '' });
    const appliquer = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(route('delegue.appliquer'), { preserveScroll: true, onSuccess: () => form.reset() });
    };
    const [envoi, setEnvoi] = useState(false);
    const fapshi = mobileMoney.fapshi === true;
    const enAttente = fapshi ? (mobileMoney.fapshiEnAttente ?? null) : null;

    // Le serveur calcule le montant et repond par une redirection vers Fapshi.
    function payerAvecFapshi() {
        setEnvoi(true);
        router.post(route('subscription.fapshi'), { formule }, { preserveScroll: true, onFinish: () => setEnvoi(false) });
    }

    const message = [
        avecMarque('Bonjour, je viens de payer PrePla Plus par Mobile Money.'),
        `Formule : ${formule === 'mensuel' ? '1 mois' : '1 an'} (${fcfa(montant)})`,
        `Paiement : ${moyen === 'orange' ? 'Orange Money' : 'MTN MoMo'}`,
        `E-mail de mon compte : ${mobileMoney.email}`,
        ...(code ? [`Code promo : ${code.code}`] : []),
        'Voici la capture du paiement :',
    ].join('\n');
    const lienWhatsapp = `https://wa.me/${mobileMoney.whatsapp}?text=${encodeURIComponent(message)}`;

    function copier(texte: string) {
        try {
            navigator.clipboard?.writeText(texte.replace(/\s/g, ''));
            setCopie(texte);
            setTimeout(() => setCopie(null), 1500);
        } catch {
            /* le numero reste lisible a l'ecran */
        }
    }

    const choix = (actif: boolean) =>
        `min-w-0 flex-1 rounded-xl border-2 px-2 py-3 text-center transition-all ${actif ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border hover:border-amber-300'}`;

    const etapesManuelles = (
        <>
            <ol className="space-y-4 text-sm">
                <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-amber-950">
                        1
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                        <p className="font-semibold">Envoie {fcfa(montant)} à l'un de ces numéros</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {(
                                [
                                    ['orange', 'Orange Money', mobileMoney.orange],
                                    ['mtn', 'MTN MoMo', mobileMoney.mtn],
                                ] as const
                            ).map(([cle, nom, num]) => (
                                <button
                                    key={cle}
                                    type="button"
                                    onClick={() => {
                                        setMoyen(cle);
                                        copier(numero(num));
                                    }}
                                    aria-pressed={moyen === cle}
                                    className={`rounded-xl border-2 px-3 py-2 text-left transition ${moyen === cle ? (cle === 'orange' ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30' : 'border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30') : 'border-border'}`}
                                >
                                    <span className="text-muted-foreground block text-xs font-bold tracking-wide uppercase">{nom}</span>
                                    <span className="block text-lg font-black tabular-nums">{numero(num)}</span>
                                    <span className="text-muted-foreground block text-xs">
                                        {copie === numero(num) ? 'Numéro copié ✓' : 'Toucher pour copier'}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </li>
                <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-amber-950">
                        2
                    </span>
                    <p className="font-semibold">Fais une capture d'écran du message de confirmation du paiement.</p>
                </li>
                <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-amber-950">
                        3
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                        <p className="font-semibold">Envoie la capture sur WhatsApp, avec l'e-mail de ton compte</p>
                        <p className="text-muted-foreground text-xs">
                            Ton e-mail : <span className="text-foreground font-semibold">{mobileMoney.email}</span>. Le message est déjà écrit, il te
                            reste à joindre la capture.
                        </p>
                        <a
                            href={lienWhatsapp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f7a43] text-base font-black text-white shadow-md transition hover:bg-[#0d6b3b]"
                        >
                            Envoyer la capture sur WhatsApp
                        </a>
                        <p className="text-muted-foreground text-center text-xs">WhatsApp : {numero(mobileMoney.whatsapp.replace(/^237/, ''))}</p>
                    </div>
                </li>
            </ol>

            <p className="bg-muted/60 text-muted-foreground rounded-xl px-3 py-2 text-center text-xs">
                Ton accès {instanceCourante().nom} Plus est activé dès réception, en quelques minutes en journée. Recharge cette page pour le voir.
            </p>
        </>
    );

    return (
        <Card className="border-2 border-amber-400/70 shadow-lg">
            <CardHeader>
                <CardTitle className="text-xl font-black">Payer par Mobile Money</CardTitle>
                <CardDescription>
                    {fapshi ? 'Orange Money ou MTN MoMo · accès ouvert tout de suite' : 'Orange Money ou MTN MoMo · activation en quelques minutes'}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
                <div className="flex gap-2">
                    <button
                        type="button"
                        aria-pressed={formule === 'mensuel'}
                        onClick={() => setFormule('mensuel')}
                        className={choix(formule === 'mensuel')}
                    >
                        {code && plein && plein.mensuel !== mobileMoney.prix.mensuel && (
                            <div className="text-muted-foreground text-xs line-through">{fcfa(plein.mensuel)}</div>
                        )}
                        <div className="text-lg font-black whitespace-nowrap text-amber-600 tabular-nums sm:text-xl">
                            {fcfa(mobileMoney.prix.mensuel)}
                        </div>
                        <div className="text-muted-foreground text-xs">1 mois</div>
                    </button>
                    <button
                        type="button"
                        aria-pressed={formule === 'annuel'}
                        onClick={() => setFormule('annuel')}
                        className={choix(formule === 'annuel')}
                    >
                        {code && plein && plein.annuel !== mobileMoney.prix.annuel && (
                            <div className="text-muted-foreground text-xs line-through">{fcfa(plein.annuel)}</div>
                        )}
                        <div className="text-lg font-black whitespace-nowrap text-amber-600 tabular-nums sm:text-xl">
                            {fcfa(mobileMoney.prix.annuel)}
                        </div>
                        <div className="text-muted-foreground text-xs">
                            1 an{economie > 0 && <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">· −{economie} %</span>}
                        </div>
                    </button>
                </div>

                {code ? (
                    <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        Code {code.code} appliqué{code.reduction > 0 ? ` : −${code.reduction} %` : ''}
                    </p>
                ) : (
                    <form onSubmit={appliquer} className="space-y-1">
                        <div className="flex gap-2">
                            <input
                                value={form.data.code}
                                onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                                placeholder="Code promo"
                                aria-label="Code promo"
                                className="border-border bg-background h-11 min-w-0 flex-1 rounded-xl border px-3 text-base font-semibold tracking-wide uppercase placeholder:font-normal placeholder:tracking-normal placeholder:normal-case"
                            />
                            <button
                                type="submit"
                                disabled={!form.data.code || form.processing}
                                className="bg-foreground text-background h-11 rounded-xl px-4 text-sm font-bold disabled:opacity-40"
                            >
                                Appliquer
                            </button>
                        </div>
                        {form.errors.code && <p className="text-xs text-red-600">{form.errors.code}</p>}
                    </form>
                )}

                {fapshi ? (
                    <>
                        {enAttente && (
                            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
                                <p className="font-semibold text-amber-900 dark:text-amber-200">
                                    Tu as déjà un paiement commencé : {fcfa(enAttente.montant)} pour{' '}
                                    {enAttente.formule === 'annuel' ? '1 an' : '1 mois'}.
                                </p>
                                <a
                                    href={enAttente.lien}
                                    className="mt-1 inline-flex min-h-11 items-center font-bold text-amber-800 underline dark:text-amber-300"
                                >
                                    Reprendre mon paiement →
                                </a>
                            </div>
                        )}

                        <div className="space-y-2">
                            <button
                                type="button"
                                onClick={payerAvecFapshi}
                                disabled={envoi}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 flex h-12 w-full items-center justify-center rounded-2xl px-4 text-base font-black shadow-md transition disabled:opacity-60"
                            >
                                {envoi ? 'Ouverture du paiement…' : `Payer ${fcfa(montant)}`}
                            </button>
                            <p className="text-muted-foreground text-center text-xs">
                                Sur la page sécurisée Fapshi, choisis Orange Money (ou MTN MoMo) et valide sur ton téléphone avec ton code secret. Ton
                                accès s'ouvre tout de suite.
                            </p>
                        </div>

                        <details className="group border-border rounded-xl border">
                            <summary className="text-muted-foreground flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold">
                                Ça ne marche pas ? Paie via WhatsApp
                                <span aria-hidden className="transition group-open:rotate-180">
                                    ▾
                                </span>
                            </summary>
                            <div className="border-border space-y-4 border-t p-3">{etapesManuelles}</div>
                        </details>
                    </>
                ) : (
                    etapesManuelles
                )}
            </CardContent>
        </Card>
    );
}
