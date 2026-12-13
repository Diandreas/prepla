import { avecMarque } from '@/lib/instance';
import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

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

const fcfaDans = (n: number, locale: string) => `${n.toLocaleString(locale)} FCFA`;

/**
 * Payer PrePla Plus par Orange Money ou MTN MoMo.
 * - Avec Fapshi : un bouton ouvre la page securisee, l'acces s'ouvre tout seul.
 * - En secours (ou sans Fapshi) : on envoie le montant a la main, puis la
 *   capture sur WhatsApp ; l'equipe active le compte.
 */
/** sansTitre : la page affiche deja un onglet « Mobile Money ». */
export default function PaiementMobileMoney({ mobileMoney, sansTitre = false }: { mobileMoney: MobileMoney; sansTitre?: boolean }) {
    const { t, locale } = useT();
    const fcfa = (n: number) => fcfaDans(n, locale);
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
        `min-w-0 flex-1 rounded-xl border-2 px-2 py-2.5 text-center transition-all ${actif ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border hover:border-amber-300'}`;

    const moyens = [
        ['orange', 'Orange Money', mobileMoney.orange],
        ['mtn', 'MTN MoMo', mobileMoney.mtn],
    ] as const;
    const numeroChoisi = numero(moyen === 'orange' ? mobileMoney.orange : mobileMoney.mtn);
    const pastille = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-amber-950';

    // Paiement a la main : deux etapes, un seul numero affiche a la fois.
    const etapesManuelles = (
        <ol className="space-y-4">
            <li className="flex gap-3">
                <span className={pastille}>1</span>
                <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-[15px] font-semibold">{t('Envoie {montant} à ce numéro', { montant: fcfa(montant) })}</p>
                    <div role="radiogroup" aria-label={t('Moyen de paiement')} className="bg-muted grid grid-cols-2 gap-1 rounded-xl p-1">
                        {moyens.map(([cle, nom]) => (
                            <button
                                key={cle}
                                type="button"
                                role="radio"
                                aria-checked={moyen === cle}
                                onClick={() => setMoyen(cle)}
                                className={`h-10 rounded-lg text-sm font-bold transition ${moyen === cle ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
                            >
                                {nom}
                            </button>
                        ))}
                    </div>
                    <div className="border-border flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5">
                        <span className="text-xl font-black tabular-nums">{numeroChoisi}</span>
                        <button
                            type="button"
                            onClick={() => copier(numeroChoisi)}
                            className="text-primary -mr-1 h-11 shrink-0 rounded-lg px-3 text-sm font-bold"
                        >
                            {copie === numeroChoisi ? t('Copié ✓') : t('Copier')}
                        </button>
                    </div>
                </div>
            </li>
            <li className="flex gap-3">
                <span className={pastille}>2</span>
                <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-[15px] font-semibold">{t('Envoie la capture du paiement sur WhatsApp')}</p>
                    <p className="text-muted-foreground text-[13px]">
                        {t('Le message avec ton e-mail ({email}) est déjà écrit : il te reste à joindre la capture.', { email: mobileMoney.email })}
                    </p>
                    <a
                        href={lienWhatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f7a43] text-base font-black text-white shadow-md transition hover:bg-[#0d6b3b]"
                    >
                        {t('Envoyer sur WhatsApp')}
                    </a>
                    <p className="text-muted-foreground text-center text-[13px]">
                        {t('Accès activé en quelques minutes en journée · WhatsApp {numero}', { numero: numero(mobileMoney.whatsapp.replace(/^237/, '')) })}
                    </p>
                </div>
            </li>
        </ol>
    );

    return (
        <section className="space-y-4">
            {sansTitre ? (
                <p className="text-muted-foreground text-sm">
                    {fapshi ? t('Orange Money ou MTN MoMo · accès ouvert tout de suite') : t('Orange Money ou MTN MoMo')}
                </p>
            ) : (
                <div>
                    <h2 className="text-lg font-bold">{t('Payer par Mobile Money')}</h2>
                    <p className="text-muted-foreground text-sm">
                        {fapshi ? t('Orange Money ou MTN MoMo · accès ouvert tout de suite') : t('Orange Money ou MTN MoMo')}
                    </p>
                </div>
            )}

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
                    <div className="text-muted-foreground text-[13px]">{t('1 mois')}</div>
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
                    <div className="text-lg font-black whitespace-nowrap text-amber-600 tabular-nums sm:text-xl">{fcfa(mobileMoney.prix.annuel)}</div>
                    <div className="text-muted-foreground text-[13px]">
                        {t('1 an')}{economie > 0 && <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">· −{economie} %</span>}
                    </div>
                </button>
            </div>

            {code ? (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                    {code.reduction > 0 ? t('Code {code} appliqué : −{reduction} %', { code: code.code, reduction: code.reduction }) : t('Code {code} appliqué', { code: code.code })}
                </p>
            ) : (
                <details className="group" open={Boolean(form.errors.code) || undefined}>
                    <summary className="text-primary -my-2 inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold">
                        {t("J'ai un code promo")}
                        <span aria-hidden className="transition group-open:rotate-180">
                            ▾
                        </span>
                    </summary>
                    <form onSubmit={appliquer} className="mt-2 space-y-1">
                        <div className="flex gap-2">
                            <input
                                value={form.data.code}
                                onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                                placeholder={t('Code promo')}
                                aria-label={t('Code promo')}
                                className="border-border bg-background h-11 min-w-0 flex-1 rounded-xl border px-3 text-base font-semibold tracking-wide uppercase placeholder:font-normal placeholder:tracking-normal placeholder:normal-case"
                            />
                            <button
                                type="submit"
                                disabled={!form.data.code || form.processing}
                                className="bg-foreground text-background h-11 rounded-xl px-4 text-sm font-bold disabled:opacity-40"
                            >
                                {t('Appliquer')}
                            </button>
                        </div>
                        {form.errors.code && <p className="text-sm text-red-600">{form.errors.code}</p>}
                    </form>
                </details>
            )}

            {fapshi ? (
                <>
                    {enAttente && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
                            <p className="font-semibold text-amber-900 dark:text-amber-200">
                                {t('Tu as déjà un paiement commencé : {montant} pour {duree}.', { montant: fcfa(enAttente.montant), duree: enAttente.formule === 'annuel' ? t('1 an') : t('1 mois') })}
                            </p>
                            <a
                                href={enAttente.lien}
                                className="mt-1 inline-flex min-h-11 items-center font-bold text-amber-800 underline dark:text-amber-300"
                            >
                                {t('Reprendre mon paiement →')}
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
                            {envoi ? t('Ouverture du paiement…') : t('Payer {montant}', { montant: fcfa(montant) })}
                        </button>
                        <p className="text-muted-foreground text-center text-[13px]">
                            {t("Sur la page sécurisée Fapshi, choisis Orange Money ou MTN MoMo et valide avec ton code secret. Ton accès s'ouvre tout de suite.")}
                        </p>
                    </div>

                    <details className="group border-border rounded-xl border">
                        <summary className="text-muted-foreground flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold">
                            {t('Ça ne marche pas ? Paie via WhatsApp')}
                            <span aria-hidden className="transition group-open:rotate-180">
                                ▾
                            </span>
                        </summary>
                        <div className="border-border border-t p-3">{etapesManuelles}</div>
                    </details>
                </>
            ) : (
                etapesManuelles
            )}
        </section>
    );
}
