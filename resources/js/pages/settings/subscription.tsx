import { Illustration } from '@/components/illustration';
import { EtatOffreGratuite } from '@/components/offre-gratuite';
import type { SharedData } from '@/types';
import PaiementMobileMoney, { type MobileMoney } from '@/components/paiement-mobile-money';
import { Renard } from '@/components/renard';
import RetourFapshi, { type RetourFapshiInfo } from '@/components/retour-fapshi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { instanceCourante } from '@/lib/instance';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface Plan {
    id: string;
    amount: number;
    /** Devise du tarif Stripe — c'est elle qui débite, jamais un symbole écrit en dur. */
    currency: string;
    interval: 'month' | 'year';
}

function formatPrice(plan: Plan | undefined, locale: string): string {
    if (!plan) return '';
    try {
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: (plan.currency || 'usd').toUpperCase(),
            maximumFractionDigits: 2,
        }).format(plan.amount);
    } catch {
        return `${plan.amount} ${(plan.currency || '').toUpperCase()}`;
    }
}

interface Props {
    currentPlan: string;
    stripeEnabled: boolean;
    isSubscribed: boolean;
    onTrial: boolean;
    trialDaysLeft: number;
    cancelAtPeriodEnd: boolean;
    renewsAt: number | null;
    plans: { monthly: Plan; annual: Plan };
    mobileMoney?: MobileMoney;
    /** Fin de l'acces paye par Mobile Money, s'il est en cours. */
    premiumUntil?: string | null;
    /** Etat du paiement au retour de la page Fapshi. */
    fapshiRetour?: RetourFapshiInfo | null;
}

interface InvoiceItem {
    id: string;
    date: string;
    total: string;
    hosted_url: string | null;
    pdf_url: string | null;
}

export default function Subscription({
    stripeEnabled,
    isSubscribed,
    onTrial,
    trialDaysLeft,
    cancelAtPeriodEnd,
    renewsAt,
    plans,
    mobileMoney,
    premiumUntil,
    fapshiRetour,
}: Props) {
    const { t, locale } = useT();
    // Un apprenant renvoyé ici par la limite gratuite arrivait sur une page de
    // paiement sans la moindre explication : le message du serveur n'était pas lu.
    const flash = usePage().props.flash as { error?: string; success?: string } | undefined;
    const [processing, setProcessing] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');
    const [showSuccess, setShowSuccess] = useState(false);
    const [invoices, setInvoices] = useState<InvoiceItem[] | null>(null);
    const [loadingInvoices, setLoadingInvoices] = useState(false);
    const isPremium = isSubscribed;
    // Mobile Money et carte bancaire : l'apprenant choisit son moyen par onglet.
    const avecMobile = Boolean(mobileMoney) && !isPremium;
    const avecCarte = stripeEnabled && !isPremium;
    const [moyen, setMoyen] = useState<'mobile' | 'carte'>(avecMobile ? 'mobile' : 'carte');
    // Ce que l'annuel fait gagner par rapport a douze mois, calcule sur les vrais tarifs.
    const economieCarte =
        plans?.monthly?.amount && plans?.annual?.amount ? Math.round((1 - plans.annual.amount / (plans.monthly.amount * 12)) * 100) : 0;
    const hasAccess = isSubscribed || onTrial;

    const loadInvoices = () => {
        if (invoices !== null || loadingInvoices) return;
        setLoadingInvoices(true);
        fetch(route('subscription.invoices'), { headers: { Accept: 'application/json' } })
            .then((res) => res.json())
            .then((data) => setInvoices(data.invoices ?? []))
            .catch(() => setInvoices([]))
            .finally(() => setLoadingInvoices(false));
    };

    // Stripe Checkout redirects back here with ?success=1 on successful payment —
    // previously this was never read, so the user got no confirmation their
    // payment went through beyond the page silently showing "Premium actif".
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('success') === '1') {
            setShowSuccess(true);
            params.delete('success');
            const newUrl = window.location.pathname + (params.toString() ? `?${params}` : '');
            window.history.replaceState({}, '', newUrl);
        }
    }, []);

    const handleCheckout = () => {
        // Native form POST → browser follows 303 cross-origin to Stripe.
        // Inertia would abort the cross-origin redirect.
        setProcessing(true);
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = route('subscription.checkout');
        const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';
        const tokenInput = document.createElement('input');
        tokenInput.type = 'hidden';
        tokenInput.name = '_token';
        tokenInput.value = csrf;
        form.appendChild(tokenInput);
        const priceInput = document.createElement('input');
        priceInput.type = 'hidden';
        priceInput.name = 'price_id';
        priceInput.value = plans[selectedPlan].id;
        form.appendChild(priceInput);
        document.body.appendChild(form);
        form.submit();
    };

    const handleCancel = () => {
        if (confirm(t("Ton accès Premium restera actif jusqu'à la fin de la période payée. Confirmer ?"))) {
            setProcessing(true);
            router.post(route('subscription.cancel'), {}, { onFinish: () => setProcessing(false) });
        }
    };

    const handleResume = () => {
        setProcessing(true);
        router.post(route('subscription.resume'), {}, { onFinish: () => setProcessing(false) });
    };

    const renewDate = renewsAt ? new Date(renewsAt * 1000).toLocaleDateString(locale) : null;

    // Les memes avantages que « Choisis ta formule » (pages/formule.tsx) : une
    // liste qui annoncait l'audio des ecoutes, deja offert a tous, trompait.
    const features = [
        'Exercices illimités, tous les jours',
        'Épreuves blanches complètes, autant que tu veux',
        'Correction IA de chaque rédaction et de chaque oral',
        'Outils IA illimités : correcteur, tuteur, générateur',
        'Ton parcours personnalisé jusqu’au jour de l’examen',
    ];
    const gratuit = Boolean(usePage<SharedData>().props.offre);

    const carteStripe = (
        <Card
            className={`relative border-2 shadow-sm transition-all ${hasAccess ? 'border-amber-400 ring-1 ring-amber-400' : 'border-border hover:border-amber-400/50'}`}
        >
            <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-amber-500/5 to-transparent" />
            {onTrial && <Badge className="absolute top-3 right-3 border border-amber-300 bg-amber-100 text-amber-800">{t('ESSAI EN COURS')}</Badge>}
            {isPremium && !onTrial && <Badge className="absolute top-3 right-3 bg-amber-400 font-bold text-amber-950">{t('ACTIF')}</Badge>}

            <CardHeader>
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-amber-800 uppercase dark:text-amber-300">
                    <img src="/icons/star.png" alt="" width={12} height={12} style={{ objectFit: 'contain' }} />
                    {t('Recommandé')}
                </div>
                <CardTitle className="text-2xl font-black">{instanceCourante().nom} Plus</CardTitle>
                <CardDescription>{t("L'expérience complète sans limites")}</CardDescription>

                {!isPremium && (
                    <div className="mt-4 flex gap-2">
                        <button
                            onClick={() => setSelectedPlan('monthly')}
                            className={`flex-1 rounded-xl border-2 p-3 text-center transition-all ${selectedPlan === 'monthly' ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border'}`}
                        >
                            <div className="text-2xl font-black text-amber-700 dark:text-amber-300">{formatPrice(plans?.monthly, locale)}</div>
                            <div className="text-muted-foreground text-xs">{t('/ mois')}</div>
                        </button>
                        <button
                            onClick={() => setSelectedPlan('annual')}
                            className={`relative flex-1 rounded-xl border-2 p-3 text-center transition-all ${selectedPlan === 'annual' ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border'}`}
                        >
                            {economieCarte > 0 && (
                                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-emerald-700 px-2 text-xs font-bold text-white">
                                    −{economieCarte} %
                                </div>
                            )}
                            <div className="text-2xl font-black text-amber-700 dark:text-amber-300">{formatPrice(plans?.annual, locale)}</div>
                            <div className="text-muted-foreground text-xs">{t('/ an')}</div>
                        </button>
                    </div>
                )}
            </CardHeader>

            <CardContent className="space-y-1.5">
                <div className="bg-border mb-2 h-px" />
                {features.map((f, i) => (
                    <div key={i} className="flex gap-2 text-sm font-medium">
                        <img
                            src="/icons/check-circle.png"
                            alt=""
                            width={16}
                            height={16}
                            style={{ objectFit: 'contain' }}
                            className="mt-0.5 shrink-0"
                        />
                        <span>{t(f)}</span>
                    </div>
                ))}
            </CardContent>

            <CardFooter className="flex-col gap-3">
                {isPremium ? (
                    <>
                        <div className="w-full rounded-xl border border-amber-100 bg-amber-50 p-3 text-center text-sm font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                            {t('Abonnement Premium actif')}
                        </div>
                        {renewDate && !cancelAtPeriodEnd && (
                            <p className="text-muted-foreground text-center text-xs">{t('Prochain renouvellement : {date}', { date: renewDate })}</p>
                        )}
                        {cancelAtPeriodEnd ? (
                            <>
                                <p className="text-center text-xs font-medium text-orange-600">{t("Annulé — accès jusqu'au {date}", { date: renewDate })}</p>
                                <Button variant="outline" className="w-full" onClick={handleResume} disabled={processing}>
                                    {processing ? t('Chargement...') : t("Réactiver l'abonnement")}
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="ghost"
                                size="touch"
                                className="text-muted-foreground w-full text-sm"
                                onClick={handleCancel}
                                disabled={processing}
                            >
                                {processing ? t('Chargement...') : t("Annuler l'abonnement")}
                            </Button>
                        )}
                        <button
                            type="button"
                            onClick={loadInvoices}
                            className="text-muted-foreground hover:text-foreground min-h-11 text-center text-sm underline"
                        >
                            {loadingInvoices ? t('Chargement des factures…') : t('Voir mes factures')}
                        </button>
                        {invoices !== null &&
                            (invoices.length === 0 ? (
                                <p className="text-muted-foreground text-center text-xs">{t('Aucune facture pour le moment.')}</p>
                            ) : (
                                <ul className="divide-border border-border divide-y rounded-xl border">
                                    {invoices.map((inv) => (
                                        <li key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                            <span className="text-muted-foreground">{inv.date}</span>
                                            <span className="font-medium">{inv.total}</span>
                                            {(inv.pdf_url ?? inv.hosted_url) ? (
                                                <a
                                                    href={inv.pdf_url ?? inv.hosted_url ?? '#'}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-primary font-medium underline"
                                                >
                                                    PDF
                                                </a>
                                            ) : (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            ))}
                    </>
                ) : (
                    <Button
                        className="h-12 w-full rounded-xl bg-amber-400 text-base font-bold text-amber-950 hover:bg-amber-500 disabled:opacity-50"
                        onClick={handleCheckout}
                        disabled={processing || !stripeEnabled}
                    >
                        {processing
                            ? t('Redirection...')
                            : selectedPlan === 'monthly'
                              ? t("S'abonner {prix}/mois", { prix: formatPrice(plans?.[selectedPlan], locale) })
                              : t("S'abonner {prix}/an", { prix: formatPrice(plans?.[selectedPlan], locale) })}
                    </Button>
                )}
                <p className="text-muted-foreground text-center text-xs">
                    {stripeEnabled
                        ? t('Paiement sécurisé Stripe · Annulable à tout moment')
                        : t('Les abonnements sont temporairement indisponibles. Réessaie plus tard.')}
                </p>
                {!isPremium && stripeEnabled && (
                    <p className="text-muted-foreground text-center text-xs">{t('Le montant est converti dans ta devise au moment du paiement.')}</p>
                )}
            </CardFooter>
        </Card>
    );

    const choixCarte = (actif: boolean) =>
        `min-w-0 flex-1 rounded-xl border-2 px-2 py-2.5 text-center transition-all ${actif ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border hover:border-amber-300'}`;

    // Paiement par carte (Stripe), a plat, meme mise en page que le Mobile Money.
    const paiementCarte = (
        <section className="space-y-4">
            {!avecMobile && (
                <div>
                    <h2 className="text-lg font-bold">{t('Payer par carte bancaire')}</h2>
                    <p className="text-muted-foreground text-sm">{t('Visa ou Mastercard · paiement sécurisé Stripe')}</p>
                </div>
            )}
            <div className="flex gap-2">
                <button
                    type="button"
                    aria-pressed={selectedPlan === 'monthly'}
                    onClick={() => setSelectedPlan('monthly')}
                    className={choixCarte(selectedPlan === 'monthly')}
                >
                    <div className="text-lg font-black whitespace-nowrap text-amber-600 tabular-nums sm:text-xl">{formatPrice(plans?.monthly, locale)}</div>
                    <div className="text-muted-foreground text-[13px]">{t('1 mois')}</div>
                </button>
                <button
                    type="button"
                    aria-pressed={selectedPlan === 'annual'}
                    onClick={() => setSelectedPlan('annual')}
                    className={choixCarte(selectedPlan === 'annual')}
                >
                    <div className="text-lg font-black whitespace-nowrap text-amber-600 tabular-nums sm:text-xl">{formatPrice(plans?.annual, locale)}</div>
                    <div className="text-muted-foreground text-[13px]">
                        {t('1 an')}{economieCarte > 0 && <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">· −{economieCarte} %</span>}
                    </div>
                </button>
            </div>
            <div className="space-y-2">
                <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={processing}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 flex h-12 w-full items-center justify-center rounded-2xl px-4 text-base font-black shadow-md transition disabled:opacity-60"
                >
                    {processing ? t('Redirection…') : t('Payer {prix}', { prix: formatPrice(plans?.[selectedPlan], locale) })}
                </button>
                <p className="text-muted-foreground text-center text-[13px]">
                    {t('Paiement sécurisé Stripe, annulable à tout moment. Le montant est converti dans ta devise au moment du paiement.')}
                </p>
            </div>
        </section>
    );

    return (
        <AppLayout>
            <Head title={t('Abonnement')} />

            <div className="mx-auto max-w-2xl space-y-4 px-4 pt-3 pb-6 md:space-y-6 md:py-10">
                <div className="md:hidden">
                    <Link
                        href={route('profile.edit')}
                        className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center text-sm font-medium"
                    >
                        ← {t('Retour au profil')}
                    </Link>
                </div>

                {/* En-tete sur une ligne : l'illustration a cote du titre, pas au-dessus. */}
                <div className="flex items-center gap-3">
                    <Illustration src="/illustrations/abonnement/premium.webp" alt="" size={64} className="mx-0 h-16 w-16 shrink-0" />
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight">
                            {gratuit ? t('Passe à {marque} Plus', { marque: instanceCourante().nom }) : t('Ton abonnement')}
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            {gratuit ? t('Exercices illimités, épreuves blanches et correction IA.') : t('Booste ta préparation et réussis ton examen')}
                        </p>
                    </div>
                </div>

                {fapshiRetour && <RetourFapshi retour={fapshiRetour} message={flash?.success ?? flash?.error} />}

                {!fapshiRetour && flash?.success && (
                    <div
                        role="status"
                        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
                    >
                        {flash.success}
                    </div>
                )}

                {!fapshiRetour && flash?.error && (
                    <div
                        role="status"
                        className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200"
                    >
                        {flash.error}
                    </div>
                )}

                {/* Confirmation de paiement au retour de Stripe Checkout */}
                {showSuccess && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
                        <Renard pose="merci" size={120} decoratif className="mb-2 h-24 w-24" />
                        <p className="text-sm font-bold text-emerald-800">{t('✓ Paiement réussi — bienvenue dans {marque} Plus !')}</p>
                    </div>
                )}

                {/* Bandeau essai : une ligne */}
                {onTrial && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm font-semibold text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                        {trialDaysLeft > 1
                            ? t('Essai gratuit : encore {n} jours. Abonne-toi pour continuer ensuite.', { n: trialDaysLeft })
                            : t('Essai gratuit : encore {n} jour. Abonne-toi pour continuer ensuite.', { n: trialDaysLeft })}
                    </p>
                )}

                {/* Acces paye par Mobile Money, active par l'equipe */}
                {premiumUntil && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                            {t("✓ {marque} Plus actif jusqu'au {date}", {
                                date: new Date(premiumUntil).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
                            })}
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">
                            {t('Payé par Mobile Money. Pour prolonger, paie à nouveau ci-dessous : les jours restants sont conservés.')}
                        </p>
                    </div>
                )}

                {/* Apprenant gratuit de PrePla : sa formule et ce qu'il lui reste. */}
                <EtatOffreGratuite />

                {/* Ce que PrePla Plus debloque : avant le paiement, pas sous le pli. */}
                {!isPremium && (
                    <section className="bg-card rounded-2xl border p-4">
                        <h2 className="text-base font-bold">{t('Ce que {marque} Plus débloque')}</h2>
                        <ul className="mt-2 space-y-2">
                            {features.map((f) => (
                                <li key={f} className="flex gap-2.5 text-[15px]">
                                    <svg className="text-primary mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                                    </svg>
                                    <span>{t(f)}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* Deux moyens de paiement : on choisit par onglet, Mobile Money d'abord. */}
                {avecMobile && avecCarte && (
                    <div role="tablist" aria-label={t('Moyen de paiement')} className="bg-muted grid grid-cols-2 gap-1 rounded-xl p-1">
                        {(
                            [
                                ['mobile', 'Mobile Money'],
                                ['carte', 'Carte bancaire'],
                            ] as const
                        ).map(([cle, nom]) => (
                            <button
                                key={cle}
                                type="button"
                                role="tab"
                                aria-selected={moyen === cle}
                                onClick={() => setMoyen(cle)}
                                className={`h-11 rounded-lg text-[15px] font-bold transition ${moyen === cle ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
                            >
                                {t(nom)}
                            </button>
                        ))}
                    </div>
                )}

                {avecMobile && mobileMoney && (!avecCarte || moyen === 'mobile') && (
                    <PaiementMobileMoney mobileMoney={mobileMoney} sansTitre={avecCarte} />
                )}
                {avecCarte && (!avecMobile || moyen === 'carte') && paiementCarte}

                {!isPremium && !avecMobile && !avecCarte && (
                    <p className="text-muted-foreground rounded-xl border px-3 py-3 text-center text-sm">
                        {t('Les abonnements sont temporairement indisponibles. Réessaie plus tard.')}
                    </p>
                )}

                {/* Abonne par carte : gestion (renouvellement, annulation, factures). */}
                {isPremium && carteStripe}
            </div>
        </AppLayout>
    );
}
