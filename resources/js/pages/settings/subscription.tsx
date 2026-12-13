import { instanceCourante } from '@/lib/instance';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Illustration } from '@/components/illustration';
import { Renard } from '@/components/renard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEffect, useState } from 'react';
import PaiementMobileMoney, { type MobileMoney } from '@/components/paiement-mobile-money';
import RetourFapshi, { type RetourFapshiInfo } from '@/components/retour-fapshi';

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

export default function Subscription({ currentPlan, stripeEnabled, isSubscribed, onTrial, trialDaysLeft, cancelAtPeriodEnd, renewsAt, plans, mobileMoney, premiumUntil, fapshiRetour }: Props) {
    // Un apprenant renvoyé ici par la limite gratuite arrivait sur une page de
    // paiement sans la moindre explication : le message du serveur n'était pas lu.
    const flash = usePage().props.flash as { error?: string; success?: string } | undefined;
    const [processing, setProcessing] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');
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
        if (confirm('Ton accès Premium restera actif jusqu\'à la fin de la période payée. Confirmer ?')) {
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
        'Expliqueur d\'erreurs illimité sur chaque exercice',
        'Générateur d\'exercices IA sans limites quotidiennes',
        'Statistiques de progression avancées',
        'Audio TTS pour tous les exercices d\'écoute',
    ];

    return (
        <AppLayout>
            <Head title="Abonnement" />

            <div className="mx-auto max-w-2xl space-y-4 px-4 pt-3 pb-6 md:space-y-6 md:py-10">
                <div className="md:hidden">
                    <Link href={route('profile.edit')} className="-my-2 inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground hover:text-foreground">
                        ← Retour au profil
                    </Link>
                </div>

                {/* En-tete sur une ligne : l'illustration a cote du titre, pas au-dessus. */}
                <div className="flex items-center gap-3">
                    <Illustration src="/illustrations/abonnement/premium.webp" alt="" size={64} className="mx-0 h-16 w-16 shrink-0" />
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight">Ton abonnement</h1>
                        <p className="text-sm text-muted-foreground">Booste ta préparation et réussis ton examen</p>
                    </div>
                </div>

                {fapshiRetour && <RetourFapshi retour={fapshiRetour} message={flash?.success ?? flash?.error} />}

                {!fapshiRetour && flash?.success && (
                    <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                        {flash.success}
                    </div>
                )}

                {!fapshiRetour && flash?.error && (
                    <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                        {flash.error}
                    </div>
                )}

                {/* Confirmation de paiement au retour de Stripe Checkout */}
                {showSuccess && (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-center">
                        <Renard pose="merci" size={120} decoratif className="mb-2 h-24 w-24" />
                        <p className="text-sm font-bold text-emerald-800">✓ Paiement réussi — bienvenue dans {instanceCourante().nom} Plus !</p>
                    </div>
                )}

                {/* Bandeau essai */}
                {onTrial && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
                        <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                            Essai gratuit en cours — il te reste <span className="text-amber-700 dark:text-amber-300">{trialDaysLeft} jour{trialDaysLeft > 1 ? 's' : ''}</span>
                        </p>
                        <p className="text-[13px] text-amber-800 dark:text-amber-300 mt-0.5">Abonne-toi maintenant pour continuer après la fin de l'essai</p>
                    </div>
                )}

                {/* Acces paye par Mobile Money, active par l'equipe */}
                {premiumUntil && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                            ✓ {instanceCourante().nom} Plus actif jusqu'au {new Date(premiumUntil).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">Payé par Mobile Money. Pour prolonger, paie à nouveau ci-dessous : les jours restants sont conservés.</p>
                    </div>
                )}

                {/* Paiement le plus simple au Cameroun : Orange Money ou MTN MoMo */}
                {mobileMoney && !isPremium && <PaiementMobileMoney mobileMoney={mobileMoney} />}

                {/* Plan Premium — toujours affiché en premier */}
                <Card className={`relative border-2 shadow-sm transition-all ${hasAccess ? 'border-amber-400 ring-1 ring-amber-400' : 'border-border hover:border-amber-400/50'}`}>
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none rounded-xl" />
                    {onTrial && (
                        <Badge className="absolute top-3 right-3 bg-amber-100 text-amber-800 border border-amber-300">
                            ESSAI EN COURS
                        </Badge>
                    )}
                    {isPremium && !onTrial && (
                        <Badge className="absolute top-3 right-3 bg-amber-400 text-amber-950 font-bold">ACTIF</Badge>
                    )}

                    <CardHeader>
                        <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-bold text-xs uppercase tracking-wide mb-1">
                            <img src="/icons/star.png" alt="" width={12} height={12} style={{ objectFit: 'contain', }} />
                            Recommandé
                        </div>
                        <CardTitle className="text-2xl font-black">{instanceCourante().nom} Plus</CardTitle>
                        <CardDescription>L'expérience complète sans limites</CardDescription>

                        {!isPremium && (
                            <div className="mt-4 flex gap-2">
                                <button
                                    onClick={() => setSelectedPlan('monthly')}
                                    className={`flex-1 rounded-xl border-2 p-3 text-center transition-all ${selectedPlan === 'monthly' ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border'}`}
                                >
                                    <div className="text-2xl font-black text-amber-700 dark:text-amber-300">{formatPrice(plans?.monthly)}</div>
                                    <div className="text-xs text-muted-foreground">/ mois</div>
                                </button>
                                <button
                                    onClick={() => setSelectedPlan('annual')}
                                    className={`flex-1 rounded-xl border-2 p-3 text-center transition-all relative ${selectedPlan === 'annual' ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border'}`}
                                >
                                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-emerald-700 text-white text-xs font-bold px-2 rounded-full">-33%</div>
                                    <div className="text-2xl font-black text-amber-700 dark:text-amber-300">{formatPrice(plans?.annual)}</div>
                                    <div className="text-xs text-muted-foreground">/ an</div>
                                </button>
                            </div>
                        )}
                    </CardHeader>

                    <CardContent className="space-y-1.5">
                        <div className="h-px bg-border mb-2" />
                        {features.map((f, i) => (
                            <div key={i} className="flex gap-2 text-sm font-medium">
                                <img src="/icons/check-circle.png" alt="" width={16} height={16} style={{ objectFit: 'contain', }} className="mt-0.5 shrink-0" />
                                <span>{f}</span>
                            </div>
                        ))}
                    </CardContent>

                    <CardFooter className="flex-col gap-3">
                        {isPremium ? (
                            <>
                                <div className="w-full rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-800 p-3 text-center text-sm font-bold text-amber-700 dark:text-amber-300">
                                    Abonnement Premium actif
                                </div>
                                {renewDate && !cancelAtPeriodEnd && (
                                    <p className="text-xs text-muted-foreground text-center">Prochain renouvellement : {renewDate}</p>
                                )}
                                {cancelAtPeriodEnd ? (
                                    <>
                                        <p className="text-xs text-orange-600 text-center font-medium">Annulé — accès jusqu'au {renewDate}</p>
                                        <Button variant="outline" className="w-full" onClick={handleResume} disabled={processing}>
                                            {processing ? 'Chargement...' : 'Réactiver l\'abonnement'}
                                        </Button>
                                    </>
                                ) : (
                                    <Button variant="ghost" size="touch" className="w-full text-muted-foreground text-sm" onClick={handleCancel} disabled={processing}>
                                        {processing ? 'Chargement...' : 'Annuler l\'abonnement'}
                                    </Button>
                                )}
                                <button
                                    type="button"
                                    onClick={loadInvoices}
                                    className="min-h-11 text-center text-sm text-muted-foreground underline hover:text-foreground"
                                >
                                    {loadingInvoices ? 'Chargement des factures…' : 'Voir mes factures'}
                                </button>
                                {invoices !== null && (
                                    invoices.length === 0 ? (
                                        <p className="text-center text-xs text-muted-foreground">Aucune facture pour le moment.</p>
                                    ) : (
                                        <ul className="divide-y divide-border rounded-xl border border-border">
                                            {invoices.map((inv) => (
                                                <li key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                                    <span className="text-muted-foreground">{inv.date}</span>
                                                    <span className="font-medium">{inv.total}</span>
                                                    {(inv.pdf_url ?? inv.hosted_url) ? (
                                                        <a
                                                            href={inv.pdf_url ?? inv.hosted_url ?? '#'}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="font-medium text-primary underline"
                                                        >
                                                            PDF
                                                        </a>
                                                    ) : (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )
                                )}
                            </>
                        ) : (
                            <Button
                                className="w-full h-12 bg-amber-400 hover:bg-amber-500 text-amber-950 font-bold text-base rounded-xl disabled:opacity-50"
                                onClick={handleCheckout}
                                disabled={processing || !stripeEnabled}
                            >
                                {processing ? 'Redirection...' : `S'abonner ${formatPrice(plans?.[selectedPlan])}${selectedPlan === 'monthly' ? '/mois' : '/an'}`}
                            </Button>
                        )}
                        <p className="text-center text-xs text-muted-foreground">{stripeEnabled ? 'Paiement sécurisé Stripe · Annulable à tout moment' : 'Les abonnements sont temporairement indisponibles. Réessaie plus tard.'}</p>
                        {!isPremium && stripeEnabled && (
                            <p className="text-center text-xs text-muted-foreground">Le montant est converti dans ta devise au moment du paiement.</p>
                        )}
                    </CardFooter>
                </Card>
            </div>
        </AppLayout>
    );
}
