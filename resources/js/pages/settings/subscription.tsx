import { Illustration } from '@/components/illustration';
import PaiementMobileMoney, { type MobileMoney } from '@/components/paiement-mobile-money';
import { Renard } from '@/components/renard';
import RetourFapshi, { type RetourFapshiInfo } from '@/components/retour-fapshi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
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

function formatPrice(plan?: Plan): string {
    if (!plan) return '';
    try {
        return new Intl.NumberFormat('fr-FR', {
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
    // Un apprenant renvoyé ici par la limite gratuite arrivait sur une page de
    // paiement sans la moindre explication : le message du serveur n'était pas lu.
    const flash = usePage().props.flash as { error?: string; success?: string } | undefined;
    const [processing, setProcessing] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');
    // Deux moyens de payer, au choix de l'apprenant : Mobile Money (FCFA) ou
    // carte bancaire (Stripe). Ils s'empilaient en deux blocs complets, chacun
    // avec son choix mois/an : la carte arrivait apres deux ecrans de defilement.
    const carteDispo = stripeEnabled;
    const [moyen, setMoyen] = useState<'mobile' | 'carte'>(mobileMoney ? 'mobile' : 'carte');
    const [showSuccess, setShowSuccess] = useState(false);
    const [invoices, setInvoices] = useState<InvoiceItem[] | null>(null);
    const [loadingInvoices, setLoadingInvoices] = useState(false);
    const isPremium = isSubscribed;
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
        if (confirm("Ton accès Premium restera actif jusqu'à la fin de la période payée. Confirmer ?")) {
            setProcessing(true);
            router.post(route('subscription.cancel'), {}, { onFinish: () => setProcessing(false) });
        }
    };

    const handleResume = () => {
        setProcessing(true);
        router.post(route('subscription.resume'), {}, { onFinish: () => setProcessing(false) });
    };

    const renewDate = renewsAt ? new Date(renewsAt * 1000).toLocaleDateString('fr-FR') : null;

    const features = [
        'Accès illimité à tous les examens (IELTS, DELF, Goethe...)',
        'Correction IA instantanée pour rédactions et oraux',
        "Expliqueur d'erreurs illimité sur chaque exercice",
        "Générateur d'exercices IA sans limites quotidiennes",
        'Statistiques de progression avancées',
        "Audio TTS pour tous les exercices d'écoute",
    ];

    return (
        <AppLayout>
            <Head title="Abonnement" />

            <div className="mx-auto max-w-2xl space-y-4 px-4 pt-3 pb-6 md:space-y-6 md:py-10">
                <div className="md:hidden">
                    <Link
                        href={route('profile.edit')}
                        className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center text-sm font-medium"
                    >
                        ← Retour au profil
                    </Link>
                </div>

                {/* En-tete sur une ligne : l'illustration a cote du titre, pas au-dessus. */}
                <div className="flex items-center gap-3">
                    <Illustration src="/illustrations/abonnement/premium.webp" alt="" size={64} className="mx-0 h-16 w-16 shrink-0" />
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight">Ton abonnement</h1>
                        <p className="text-muted-foreground text-sm">Booste ta préparation et réussis ton examen</p>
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
                        <p className="text-sm font-bold text-emerald-800">✓ Paiement réussi — bienvenue dans {instanceCourante().nom} Plus !</p>
                    </div>
                )}

                {/* Bandeau essai */}
                {onTrial && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
                        <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                            Essai gratuit en cours — il te reste{' '}
                            <span className="text-amber-700 dark:text-amber-300">
                                {trialDaysLeft} jour{trialDaysLeft > 1 ? 's' : ''}
                            </span>
                        </p>
                        <p className="mt-0.5 text-[13px] text-amber-800 dark:text-amber-300">
                            Abonne-toi maintenant pour continuer après la fin de l'essai
                        </p>
                    </div>
                )}

                {/* Acces paye par Mobile Money, active par l'equipe */}
                {premiumUntil && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                            ✓ {instanceCourante().nom} Plus actif jusqu'au{' '}
                            {new Date(premiumUntil).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">
                            Payé par Mobile Money. Pour prolonger, paie à nouveau ci-dessous : les jours restants sont conservés.
                        </p>
                    </div>
                )}

                {/* Ce que comprend l'offre : une fois, court, quel que soit le moyen de payer. */}
                <Card className={`relative border-2 shadow-sm ${hasAccess ? 'border-amber-400 ring-1 ring-amber-400' : 'border-border'}`}>
                    {onTrial && <Badge className="absolute top-3 right-3 border border-amber-300 bg-amber-100 text-amber-800">ESSAI EN COURS</Badge>}
                    {isPremium && !onTrial && <Badge className="absolute top-3 right-3 bg-amber-400 font-bold text-amber-950">ACTIF</Badge>}
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xl font-black">{instanceCourante().nom} Plus</CardTitle>
                        <CardDescription>L'expérience complète, sans limites</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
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
                                <span>{f}</span>
                            </div>
                        ))}
                    </CardContent>
                    {isPremium && (
                        <CardFooter className="flex-col gap-3">
                            <>
                                <div className="w-full rounded-xl border border-amber-100 bg-amber-50 p-3 text-center text-sm font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                                    Abonnement Premium actif
                                </div>
                                {renewDate && !cancelAtPeriodEnd && (
                                    <p className="text-muted-foreground text-center text-xs">Prochain renouvellement : {renewDate}</p>
                                )}
                                {cancelAtPeriodEnd ? (
                                    <>
                                        <p className="text-center text-xs font-medium text-orange-600">Annulé — accès jusqu'au {renewDate}</p>
                                        <Button variant="outline" className="w-full" onClick={handleResume} disabled={processing}>
                                            {processing ? 'Chargement...' : "Réactiver l'abonnement"}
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
                                        {processing ? 'Chargement...' : "Annuler l'abonnement"}
                                    </Button>
                                )}
                                <button
                                    type="button"
                                    onClick={loadInvoices}
                                    className="text-muted-foreground hover:text-foreground min-h-11 text-center text-sm underline"
                                >
                                    {loadingInvoices ? 'Chargement des factures…' : 'Voir mes factures'}
                                </button>
                                {invoices !== null &&
                                    (invoices.length === 0 ? (
                                        <p className="text-muted-foreground text-center text-xs">Aucune facture pour le moment.</p>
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
                        </CardFooter>
                    )}
                </Card>

                {!isPremium && (mobileMoney || carteDispo) && (
                    <section aria-labelledby="titre-moyen" className="space-y-3">
                        {mobileMoney && carteDispo && (
                            <>
                                <h2 id="titre-moyen" className="text-base font-bold">
                                    Comment veux-tu payer ?
                                </h2>
                                <div role="radiogroup" aria-labelledby="titre-moyen" className="grid grid-cols-2 gap-2">
                                    {(
                                        [
                                            {
                                                cle: 'mobile',
                                                titre: 'Mobile Money',
                                                detail: 'Orange Money · MTN MoMo',
                                                prix: `${mobileMoney.prix.mensuel.toLocaleString('fr-FR')} FCFA`,
                                            },
                                            {
                                                cle: 'carte',
                                                titre: 'Carte bancaire',
                                                detail: 'Visa · Mastercard',
                                                prix: formatPrice(plans?.monthly),
                                            },
                                        ] as const
                                    ).map((option) => (
                                        <button
                                            key={option.cle}
                                            type="button"
                                            role="radio"
                                            aria-checked={moyen === option.cle}
                                            onClick={() => setMoyen(option.cle)}
                                            className={`min-h-11 rounded-2xl border-2 p-3 text-left transition-all ${
                                                moyen === option.cle
                                                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30'
                                                    : 'border-border hover:border-amber-300'
                                            }`}
                                        >
                                            <span className="flex items-center justify-between gap-2">
                                                <span className="text-sm font-black">{option.titre}</span>
                                                <span
                                                    aria-hidden
                                                    className={`h-4 w-4 shrink-0 rounded-full border-2 ${moyen === option.cle ? 'border-amber-500 bg-amber-400' : 'border-border'}`}
                                                />
                                            </span>
                                            <span className="text-muted-foreground mt-0.5 block text-xs">{option.detail}</span>
                                            <span className="mt-1 block text-xs font-bold">dès {option.prix}/mois</span>
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}

                        {mobileMoney && (moyen === 'mobile' || !carteDispo) && <PaiementMobileMoney mobileMoney={mobileMoney} />}

                        {carteDispo && (moyen === 'carte' || !mobileMoney) && (
                            <Card className="border-2 border-amber-400/70 shadow-lg">
                                <CardHeader>
                                    <CardTitle className="text-xl font-black">Payer par carte bancaire</CardTitle>
                                    <CardDescription>Visa ou Mastercard · paiement sécurisé Stripe · annulable à tout moment</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            aria-pressed={selectedPlan === 'monthly'}
                                            onClick={() => setSelectedPlan('monthly')}
                                            className={`flex-1 rounded-xl border-2 p-3 text-center transition-all ${selectedPlan === 'monthly' ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border'}`}
                                        >
                                            <div className="text-xl font-black text-amber-700 dark:text-amber-300">{formatPrice(plans?.monthly)}</div>
                                            <div className="text-muted-foreground text-xs">1 mois</div>
                                        </button>
                                        <button
                                            type="button"
                                            aria-pressed={selectedPlan === 'annual'}
                                            onClick={() => setSelectedPlan('annual')}
                                            className={`relative flex-1 rounded-xl border-2 p-3 text-center transition-all ${selectedPlan === 'annual' ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border'}`}
                                        >
                                            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-emerald-700 px-2 text-xs font-bold text-white">
                                                -33%
                                            </div>
                                            <div className="text-xl font-black text-amber-700 dark:text-amber-300">{formatPrice(plans?.annual)}</div>
                                            <div className="text-muted-foreground text-xs">1 an</div>
                                        </button>
                                    </div>
                                    <Button
                                        className="h-12 w-full rounded-2xl bg-amber-400 text-base font-black text-amber-950 hover:bg-amber-500 disabled:opacity-50"
                                        onClick={handleCheckout}
                                        disabled={processing}
                                    >
                                        {processing
                                            ? 'Redirection...'
                                            : `Payer ${formatPrice(plans?.[selectedPlan])}${selectedPlan === 'monthly' ? '/mois' : '/an'} par carte`}
                                    </Button>
                                    <p className="text-muted-foreground text-center text-xs">
                                        Le montant est converti dans ta devise au moment du paiement. Le renouvellement est automatique, annulable ici
                                        à tout moment.
                                    </p>
                                </CardContent>
                            </Card>
                        )}
                    </section>
                )}

                {!isPremium && !mobileMoney && !carteDispo && (
                    <p className="text-muted-foreground text-center text-sm">
                        Les abonnements sont temporairement indisponibles. Réessaie plus tard.
                    </p>
                )}
            </div>
        </AppLayout>
    );
}
