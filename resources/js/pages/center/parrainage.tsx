import { Head } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import OngletsParametresCentre from '@/components/onglets-parametres-centre';
import { Ligne as LigneListe, LigneVide, Liste, Section, Tuile, Tuiles } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import { Check, Copy, Share2 } from '@/components/prepla-icons';
import { formaterMontant } from '@/lib/montant-stripe';
import { useT } from '@/lib/i18n/traduire';

interface Total { devise: string; encaisse: number; commission: number }
interface Ligne { id: number; type: 'charge' | 'remboursement'; encaisse: number; commission: number; devise: string; date: string | null }

/** « 2026-11 » -> « novembre 2026 ». */
function moisEnClair(periode: string, locale: string): string {
    const [annee, mois] = periode.split('-').map(Number);
    return new Date(annee, mois - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

/**
 * Le parrainage, pour le responsable du centre : le lien a partager, les comptes
 * qu'il a amenes, et ce que leurs abonnements lui rapportent ce mois-ci.
 */
export default function Parrainage({
    centre,
    lien,
    code,
    taux,
    comptesParraines,
    periode,
    totaux,
    lignes,
}: {
    centre: { id: number; name: string };
    lien: string;
    code: string;
    taux: number;
    comptesParraines: number;
    periode: string;
    totaux: Total[];
    lignes: Ligne[];
}) {
    const { t, locale } = useT();
    const [copie, setCopie] = useState(false);

    async function copier() {
        try {
            await navigator.clipboard.writeText(lien);
            setCopie(true);
        } catch {
            setCopie(false);
        }
    }
    const peutPartager = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    function partager() {
        navigator.share?.({ title: centre.name, url: lien }).catch(() => undefined);
    }

    return (
        <AppLayout>
            <Head title={t('Parrainage — {nom}', { nom: centre.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <OngletsParametresCentre />
                <div>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Parrainage')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {t('Chaque nouveau compte créé avec votre lien vous rapporte {taux} % de ses paiements d’abonnement, tant qu’il reste abonné.', { taux })}
                    </p>
                </div>

                <Section titre={t('Votre lien de parrainage')}>
                    <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-[15px] break-all">{lien}</p>
                    <div className="flex gap-2">
                        <Button type="button" size="touch" className="flex-1 sm:flex-none" onClick={copier}>
                            {copie ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copie ? t('Copié') : t('Copier le lien')}
                        </Button>
                        {peutPartager && (
                            <Button type="button" size="touch" variant="outline" className="flex-1 sm:flex-none" onClick={partager}>
                                <Share2 className="h-4 w-4" /> {t('Partager')}
                            </Button>
                        )}
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                        {t('Code du centre :')} <span className="font-medium tracking-wider">{code}</span>
                        {t(". Seuls les nouveaux comptes sont rattachés ; un membre de votre équipe ne peut pas l'être.")}
                    </p>
                </Section>

                <Tuiles colonnes={2}>
                    <Tuile valeur={comptesParraines} libelle={t('Comptes parrainés')} />
                    <Tuile
                        valeur={totaux.length === 0 ? '—' : totaux.map((m) => formaterMontant(m.commission, m.devise)).join(' · ')}
                        libelle={t('Commissions de {mois}', { mois: moisEnClair(periode, locale) })}
                    />
                </Tuiles>

                <Section titre={t('Détail du mois')}>
                    {lignes.length === 0 ? (
                        <LigneVide>{t('Aucun paiement parrainé ce mois-ci.')}</LigneVide>
                    ) : (
                        <>
                            <p className="text-[13px] text-muted-foreground">{t('Le montant dû est arrêté sur le relevé mensuel. Un remboursement fait une ligne négative.')}</p>
                            <Liste>
                                {lignes.map((l) => (
                                    <LigneListe
                                        key={l.id}
                                        titre={l.type === 'charge' ? t('Paiement') : t('Remboursement')}
                                        meta={[l.date ? new Date(l.date).toLocaleDateString(locale, { day: 'numeric', month: 'long' }) : null, formaterMontant(l.encaisse, l.devise)]
                                            .filter(Boolean)
                                            .join(' · ')}
                                        fin={<span className="text-[15px] font-semibold tabular-nums">{formaterMontant(l.commission, l.devise)}</span>}
                                    />
                                ))}
                            </Liste>
                        </>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
