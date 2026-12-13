import { Renard } from '@/components/renard';
import { instanceCourante } from '@/lib/instance';
import { Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export interface RetourFapshiInfo {
    etat: 'reussi' | 'attente' | 'verification' | 'echec' | 'expire';
    paiement: number;
    formule: 'mensuel' | 'annuel';
}

/** On relit le statut toutes les 15 s (le serveur limite a une lecture toutes les 12 s). */
const INTERVALLE_SECONDES = 15;
/** Au-dela de 8 essais (2 minutes), on arrete de rafraichir tout seul. */
const ESSAIS_MAX = 8;

const cleEssais = (paiement: number) => `fapshi-essais-${paiement}`;

function lireEssais(paiement: number): number {
    try {
        return Number(sessionStorage.getItem(cleEssais(paiement)) ?? 0);
    } catch {
        return 0;
    }
}

function ecrireEssais(paiement: number, n: number) {
    try {
        sessionStorage.setItem(cleEssais(paiement), String(n));
    } catch {
        /* navigation privee : on rafraichit quand meme, sans compter */
    }
}

/**
 * L'ecran affiche au retour de la page Fapshi : en attente (on verifie tout
 * seul), reussi (le renard applaudit) ou echoue (bouton pour reessayer).
 */
export default function RetourFapshi({ retour, message }: { retour: RetourFapshiInfo; message?: string }) {
    const { etat, paiement, formule } = retour;
    const [essais] = useState(() => lireEssais(paiement));
    const [envoi, setEnvoi] = useState(false);
    const rafraichitSeul = etat === 'attente' && essais < ESSAIS_MAX;

    const verifier = () => {
        setEnvoi(true);
        router.get(route('subscription.fapshi.retour', paiement), {}, { preserveScroll: true, onFinish: () => setEnvoi(false) });
    };

    // En attente : on repasse par la page de retour, qui redemande le statut a Fapshi.
    useEffect(() => {
        if (!rafraichitSeul) return;
        const minuteur = window.setTimeout(() => {
            ecrireEssais(paiement, essais + 1);
            verifier();
        }, INTERVALLE_SECONDES * 1000);
        return () => window.clearTimeout(minuteur);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rafraichitSeul, paiement, essais]);

    useEffect(() => {
        if (etat !== 'attente') ecrireEssais(paiement, 0);
    }, [etat, paiement]);

    const reessayer = () => {
        setEnvoi(true);
        router.post(route('subscription.fapshi'), { formule }, { preserveScroll: true, onFinish: () => setEnvoi(false) });
    };

    const boutonPrincipal =
        'flex h-12 w-full items-center justify-center rounded-2xl bg-primary px-4 text-base font-black text-primary-foreground shadow-md transition hover:bg-primary/90 disabled:opacity-60';

    if (etat === 'reussi') {
        return (
            <section
                aria-live="polite"
                className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30"
            >
                <Renard pose="bravo" size={144} decoratif className="mx-auto mb-2 h-32 w-32" />
                <h2 className="text-xl font-black text-emerald-900 dark:text-emerald-100">Bienvenue dans {instanceCourante().nom} Plus !</h2>
                <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">{message ?? `${instanceCourante().nom} Plus est ouvert.`}</p>
                <Link href={route('dashboard')} className={`${boutonPrincipal} mt-4`}>
                    Commencer à réviser
                </Link>
            </section>
        );
    }

    if (etat === 'echec' || etat === 'expire') {
        return (
            <section
                aria-live="polite"
                className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center dark:border-red-900/50 dark:bg-red-950/30"
            >
                <Renard pose="encourage" size={112} decoratif className="mx-auto mb-2 h-24 w-24" />
                <h2 className="text-lg font-black text-red-900 dark:text-red-100">
                    {etat === 'expire' ? 'Le lien a expiré' : "Le paiement n'a pas abouti"}
                </h2>
                <p className="mt-1 text-sm text-red-800 dark:text-red-200">
                    {etat === 'expire'
                        ? 'Pas de souci : relance le paiement, ça prend une minute.'
                        : 'Vérifie ton solde Mobile Money, puis réessaie.'}
                </p>
                <button type="button" onClick={reessayer} disabled={envoi} className={`${boutonPrincipal} mt-4`}>
                    {envoi ? 'Ouverture du paiement…' : 'Réessayer le paiement'}
                </button>
            </section>
        );
    }

    // En attente, ou paiement recu a verifier a la main.
    return (
        <section
            aria-live="polite"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center dark:border-amber-900/40 dark:bg-amber-950/30"
        >
            {rafraichitSeul || envoi ? (
                <span aria-hidden className="mx-auto mb-3 block h-10 w-10 animate-spin rounded-full border-4 border-amber-300 border-t-amber-700" />
            ) : (
                <Renard pose="reflechit" size={112} decoratif className="mx-auto mb-2 h-24 w-24" />
            )}
            <h2 className="text-lg font-black text-amber-900 dark:text-amber-100">
                {etat === 'verification' ? 'Paiement reçu, on vérifie' : 'On vérifie ton paiement…'}
            </h2>
            <p className="mt-1 text-sm text-amber-900 dark:text-amber-200">
                {etat === 'verification'
                    ? (message ?? "Ton accès s'ouvre très vite. Si rien ne bouge, écris-nous sur WhatsApp.")
                    : rafraichitSeul
                      ? 'Si tu as validé avec ton code secret, ne ferme pas cette page : elle se met à jour toute seule.'
                      : "Ça prend plus de temps que prévu. Dès que Fapshi confirme, ton accès s'ouvre tout seul."}
            </p>
            {etat === 'attente' && (
                <button
                    type="button"
                    onClick={verifier}
                    disabled={envoi}
                    className="bg-background mt-4 flex h-12 w-full items-center justify-center rounded-2xl border-2 border-amber-400 px-4 text-base font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60 dark:text-amber-100 dark:hover:bg-amber-900/40"
                >
                    {envoi ? 'Vérification…' : 'Vérifier maintenant'}
                </button>
            )}
        </section>
    );
}
