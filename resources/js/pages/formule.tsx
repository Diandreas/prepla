import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { instanceCourante } from '@/lib/instance';
import { useT } from '@/lib/i18n/traduire';

/*
 * « CHOISIS TA FORMULE »
 *
 * L'apprenant independant de PrePla y arrive a la fin de l'onboarding, puis
 * chaque fois qu'une limite gratuite est atteinte (FormuleController). Premium
 * en premier, avec ce qu'il donne ; le gratuit juste dessous, avec ce qu'il
 * permet et ce qu'il ne permet pas : celui qui reste gratuit sait qu'il l'est.
 */

type Raison = 'bienvenue' | 'quota' | 'epreuve' | 'correction' | 'outil' | 'tableau';
type Formule = 'mensuel' | 'annuel';

interface Props {
    raison: Raison;
    prix: Record<Formule, number>;
    prixPlein: Record<Formule, number>;
    code: { code: string; reduction: number } | null;
    fapshi: boolean;
    carte: boolean;
    gratuit: { exercicesParJour: number; epreuves: number; corrections: number; outils: number };
    examen: string | null;
}

function Coche({ oui }: { oui: boolean }) {
    return oui ? (
        <svg className="mt-0.5 h-5 w-5 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
    ) : (
        <svg className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M7 7l10 10M17 7L7 17" />
        </svg>
    );
}

export default function ChoisirFormule({ raison, prix, prixPlein, code, fapshi, carte, gratuit, examen }: Props) {
    const { t, locale } = useT();
    const [formule, setFormule] = useState<Formule>('mensuel');
    const [envoi, setEnvoi] = useState(false);
    const fcfa = (n: number) => `${n.toLocaleString(locale)} FCFA`;
    const nomExamen = examen ?? t('ton examen');
    const economie = Math.max(0, Math.round((1 - prix.annuel / (prix.mensuel * 12)) * 100));
    const montant = prix[formule];
    const barre = prixPlein[formule] > montant ? prixPlein[formule] : null;

    const entete: Record<Raison, { haut: string; titre: string; texte: string }> = {
        bienvenue: {
            haut: t('Ton programme est prêt'),
            titre: t('Choisis ta formule'),
            texte: t('Premium pour préparer {examen} sans limite, ou gratuit pour commencer doucement.', { examen: nomExamen }),
        },
        quota: {
            haut: t('Limite du jour atteinte'),
            titre: t('Tu as fait tes {n} exercices gratuits d’aujourd’hui', { n: gratuit.exercicesParJour }),
            texte: t('Passe au Premium pour continuer maintenant, ou reviens demain.'),
        },
        epreuve: {
            haut: t('Épreuve blanche'),
            titre: t('Ton épreuve blanche offerte est utilisée'),
            texte: t('Avec Premium, passe autant d’épreuves blanches complètes que tu veux.'),
        },
        correction: {
            haut: t('Correction par l’IA'),
            titre: t('Tes {n} corrections IA offertes sont utilisées', { n: gratuit.corrections }),
            texte: t('Avec Premium, chaque rédaction et chaque oral est corrigé par l’IA.'),
        },
        outil: {
            haut: t('Outils IA'),
            titre: t('Tes essais des outils IA sont utilisés'),
            texte: t('Avec Premium, le correcteur, le tuteur et le générateur sont illimités.'),
        },
        tableau: {
            haut: t('Formule gratuite'),
            titre: t('Passe au Premium'),
            texte: t('Prépare {examen} sans limite.', { examen: nomExamen }),
        },
    };
    const { haut, titre, texte } = entete[raison] ?? entete.tableau;

    const premium = [
        t('Exercices illimités, tous les jours'),
        t('Épreuves blanches complètes, autant que tu veux'),
        t('Correction IA de chaque rédaction et de chaque oral'),
        t('Outils IA illimités : correcteur, tuteur, générateur'),
        t('Ton parcours personnalisé jusqu’au jour de l’examen'),
    ];
    const gratuitOui = [
        t('{n} exercices par jour', { n: gratuit.exercicesParJour }),
        gratuit.epreuves > 1 ? t('{n} épreuves blanches offertes', { n: gratuit.epreuves }) : t('{n} épreuve blanche offerte', { n: gratuit.epreuves }),
        t('{n} corrections IA offertes', { n: gratuit.corrections }),
        t('{n} essais des outils IA', { n: gratuit.outils }),
    ];
    const gratuitNon = [t('Exercices illimités'), t('Épreuves blanches complètes'), t('Correction IA de chaque rédaction et oral')];

    const payer = () => {
        if (!fapshi) {
            router.visit(route('subscription.index'));
            return;
        }
        setEnvoi(true);
        router.post(route('subscription.fapshi'), { formule }, { preserveScroll: true, onFinish: () => setEnvoi(false) });
    };

    return (
        <div className="min-h-svh bg-background text-foreground">
            <Head title={t('Choisis ta formule')} />
            <main className="mx-auto max-w-md px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
                <p className="text-sm font-semibold tracking-wide text-primary uppercase">{haut}</p>
                <h1 className="mt-1 text-[26px] leading-tight font-bold">{titre}</h1>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{texte}</p>

                {/* PREMIUM */}
                <section className="relative mt-6 rounded-2xl border-2 border-primary bg-card p-5 shadow-sm" aria-labelledby="titre-premium">
                    <span className="absolute -top-3 left-5 rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-primary-foreground">{t('Recommandé')}</span>
                    <h2 id="titre-premium" className="text-lg font-bold">
                        {instanceCourante().nom} Premium
                    </h2>

                    <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="radiogroup" aria-label={t('Durée')}>
                        {(['mensuel', 'annuel'] as Formule[]).map((f) => (
                            <button
                                key={f}
                                type="button"
                                role="radio"
                                aria-checked={formule === f}
                                onClick={() => setFormule(f)}
                                className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${formule === f ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
                            >
                                {f === 'mensuel' ? t('1 mois') : t('1 an')}
                                {f === 'annuel' && economie > 0 && <span className="ml-1 text-primary">−{economie} %</span>}
                            </button>
                        ))}
                    </div>

                    <p className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold">{fcfa(montant)}</span>
                        <span className="text-sm text-muted-foreground">{formule === 'mensuel' ? t('par mois') : t('par an')}</span>
                    </p>
                    {barre !== null && <p className="text-sm text-muted-foreground line-through">{fcfa(barre)}</p>}
                    {formule === 'annuel' && (
                        <p className="mt-0.5 text-sm text-muted-foreground">{t('soit {prix} par mois', { prix: fcfa(Math.round(prix.annuel / 12)) })}</p>
                    )}
                    {code && <p className="mt-1 text-sm font-medium text-primary">{t('Code {code} appliqué : −{n} %', { code: code.code, n: code.reduction })}</p>}

                    <ul className="mt-4 space-y-2.5">
                        {premium.map((l) => (
                            <li key={l} className="flex gap-2.5 text-[15px]">
                                <Coche oui />
                                <span>{l}</span>
                            </li>
                        ))}
                    </ul>

                    <button
                        type="button"
                        onClick={payer}
                        disabled={envoi}
                        className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground shadow-sm transition-opacity disabled:opacity-60"
                    >
                        {envoi ? t('Ouverture du paiement…') : t('Payer {prix}', { prix: fcfa(montant) })}
                    </button>
                    <p className="mt-2 text-center text-xs text-muted-foreground">{t('Orange Money ou MTN MoMo · paiement sécurisé')}</p>

                    <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
                        {carte && (
                            <Link href={route('subscription.index')} className="font-medium text-primary underline-offset-2 hover:underline">
                                {t('Payer par carte bancaire')}
                            </Link>
                        )}
                        {!code && (
                            <Link href={route('subscription.index')} className="font-medium text-primary underline-offset-2 hover:underline">
                                {t('J’ai un code promo')}
                            </Link>
                        )}
                    </div>
                </section>

                {/* GRATUIT */}
                <section className="mt-5 rounded-2xl border border-border bg-card p-5" aria-labelledby="titre-gratuit">
                    <div className="flex items-baseline justify-between gap-3">
                        <h2 id="titre-gratuit" className="text-lg font-bold">
                            {t('Gratuit')}
                        </h2>
                        <span className="text-lg font-bold text-muted-foreground">0 FCFA</span>
                    </div>
                    <ul className="mt-3 space-y-2.5">
                        {gratuitOui.map((l) => (
                            <li key={l} className="flex gap-2.5 text-[15px]">
                                <Coche oui />
                                <span>{l}</span>
                            </li>
                        ))}
                        {gratuitNon.map((l) => (
                            <li key={l} className="flex gap-2.5 text-[15px] text-muted-foreground">
                                <Coche oui={false} />
                                <span>{l}</span>
                            </li>
                        ))}
                    </ul>
                    <Link
                        href={route('dashboard')}
                        className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl border border-border px-4 text-base font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                        {raison === 'quota' ? t('Revenir demain') : t('Continuer en gratuit')}
                    </Link>
                </section>
            </main>
        </div>
    );
}
