import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, Cloud, Copy, Gift, Globe, KeyRound, Palette, Users, Wallet } from '@/components/prepla-icons';
import AppLayout from '@/layouts/app-layout';
import { LogoDeCentre } from '@/components/app-logo';
import OngletsParametresCentre from '@/components/onglets-parametres-centre';
import { Badge } from '@/components/ui/badge';
import { PLATEFORME_WHATSAPP_URL } from '@/lib/contact';
import { texteSur } from '@/lib/marque-centre.js';
import { formaterMontant } from '@/lib/montant-stripe';
import type { EtatDrive } from '@/lib/drive';
import { useT } from '@/lib/i18n/traduire';

type Formule = 'paliers' | 'revente' | 'libre_service';

interface Props {
    centre: { id: number; name: string };
    identite: {
        nom_affiche: string;
        nom_personnalise: boolean;
        logo_url: string | null;
        primaire: string;
        accent: string;
        couleurs_personnalisees: boolean;
        masquer_prepla: boolean;
    };
    examens: {
        tous: boolean;
        total_proposables: number;
        liste: { id: number; name: string; langue: string | null }[];
        contenu_eleves?: 'libre' | 'centre';
    };
    adresse: {
        commune: string;
        domaines: { id: number; host: string; type: 'subdomain' | 'custom'; verifie: boolean; principal: boolean }[];
    };
    formule: {
        formule: Formule;
        sieges_utilises: number;
        sieges_limite: number;
        eleves_actifs: number;
        palier: string;
        mois: string;
    };
    acces: { en_cours: number; prix: number | null; duree_jours: number; devise: string } | null;
    parrainage: {
        lien: string;
        comptes: number;
        taux: number;
        periode: string;
        totaux: { devise: string; commission: number }[];
    } | null;
    equipe: { responsables: number; enseignants: number; classes: number; invitations: number };
    drive?: EtatDrive | null;
}

const FORMULES: Record<Formule, { titre: string; texte: string }> = {
    paliers: {
        titre: 'Abonnement par paliers',
        texte: 'Vos élèves travaillent sans limite ; le prix suit le nombre d’élèves actifs du mois.',
    },
    revente: {
        titre: 'Revente d’accès',
        texte: 'Vous encaissez vous-même l’accès de vos élèves et l’ouvrez dans PrePla.',
    },
    libre_service: {
        titre: 'Espace libre-service',
        texte: 'Espace ouvert par un enseignant : outils complets, entraînement personnel limité.',
    },
};

const PALIERS: Record<string, string> = {
    A1: 'Palier A1 · jusqu’à 50 actifs',
    A2: 'Palier A2 · jusqu’à 150 actifs',
    A3: 'Palier A3 · jusqu’à 300 actifs',
    reseau: 'Palier Réseau · plus de 300 actifs',
};

function nomDuMois(mois: string, locale: string): string {
    const [a, m] = mois.split('-').map(Number);
    if (!a || !m) return mois;
    return new Date(a, m - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

/** Une rubrique du hub : icone, titre, resume d'une ligne, chevron (lien ou repli). */
function Rubrique({
    icone,
    titre,
    resume,
    etat,
    href,
    externe,
    children,
}: {
    icone: ReactNode;
    titre: string;
    resume: ReactNode;
    etat?: ReactNode;
    href?: string;
    externe?: boolean;
    /** Sans page dediee : le detail se deplie sur place. */
    children?: ReactNode;
}) {
    const contenu = (
        <>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icone}</span>
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-semibold">{titre}</span>
                    {etat}
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{resume}</span>
            </span>
        </>
    );
    const ligne = 'flex min-h-[4.5rem] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/40 sm:px-3';
    if (children) {
        return (
            <li>
                <details className="group">
                    <summary className={`${ligne} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                        {contenu}
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <div className="space-y-2 px-4 pb-4 pl-[4.25rem] text-sm sm:px-3 sm:pl-16">{children}</div>
                </details>
            </li>
        );
    }
    return (
        <li>
            {externe ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className={ligne}>
                    {contenu}
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </a>
            ) : (
                <Link href={href ?? '#'} className={ligne}>
                    {contenu}
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
            )}
        </li>
    );
}

function EtatOk({ children }: { children: ReactNode }) {
    return (
        <Badge variant="outline" className="shrink-0 border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            {children}
        </Badge>
    );
}

function EtatNeutre({ children }: { children: ReactNode }) {
    return (
        <Badge variant="outline" className="shrink-0 text-muted-foreground">
            {children}
        </Badge>
    );
}

function Ligne({ libelle, children }: { libelle: string; children: ReactNode }) {
    return (
        <div className="flex items-baseline justify-between gap-3">
            <span className="text-muted-foreground">{libelle}</span>
            <span className="min-w-0 truncate text-right font-medium">{children}</span>
        </div>
    );
}

/**
 * Les parametres du centre, pour son responsable : une liste de rubriques,
 * comme des Reglages. Chaque ligne resume l'etat actuel et mene a la page ou
 * on le change.
 */
export default function ParametresDuCentre({ centre, identite, examens, adresse, formule, acces, parrainage, equipe, drive = null }: Props) {
    const { t, locale } = useT();
    const [copie, setCopie] = useState(false);
    const nombre = (n: number) => n.toLocaleString(locale);

    const f = FORMULES[formule.formule] ?? FORMULES.paliers;
    const limite = Math.max(0, formule.sieges_limite);
    const part = limite > 0 ? Math.min(100, Math.round((formule.sieges_utilises / limite) * 100)) : 0;
    const presquePlein = limite > 0 && part >= 90;

    const domainesActifs = adresse.domaines.filter((d) => d.verifie);
    const principal = adresse.domaines.find((d) => d.principal && d.verifie) ?? domainesActifs[0];
    const langues = [...new Set(examens.liste.map((e) => e.langue ?? '—'))];

    async function copier() {
        if (!parrainage) return;
        try {
            await navigator.clipboard.writeText(parrainage.lien);
            setCopie(true);
            setTimeout(() => setCopie(false), 2000);
        } catch {
            // Presse-papiers refuse : le lien reste lisible et selectionnable.
        }
    }

    return (
        <AppLayout>
            <Head title={t('Paramètres du centre — {nom}', { nom: centre.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Paramètres du centre')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">{t('Votre image, vos examens, votre formule et votre équipe.')}</p>
                </div>

                <OngletsParametresCentre />

                {/* Apercu de l'identite : tel que vos eleves le voient. */}
                <Link href="/center/personnalisation" className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 transition-colors hover:bg-muted/40">
                    <span className="flex min-w-0 flex-1 items-center">
                        <LogoDeCentre
                            nom={identite.nom_affiche}
                            logoUrl={identite.logo_url}
                            masquerPrepla={identite.masquer_prepla}
                            primaire={identite.primaire}
                            texteSurPrimaire={texteSur(identite.primaire)}
                            accent={identite.accent}
                        />
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>

                <ul className="-mx-4 divide-y divide-border border-y border-border bg-card sm:mx-0 sm:overflow-hidden sm:rounded-xl sm:border">
                    <Rubrique
                        icone={<Palette className="h-5 w-5" aria-hidden="true" />}
                        titre={t('Identité et marque')}
                        etat={identite.couleurs_personnalisees || identite.logo_url || identite.nom_personnalise ? <EtatOk>{t('Personnalisée')}</EtatOk> : undefined}
                        resume={
                            <>
                                <span className="mr-1 inline-block h-3 w-3 rounded-full align-[-1px] ring-1 ring-black/10" style={{ background: identite.primaire }} aria-hidden="true" />
                                {[identite.nom_affiche, identite.primaire, identite.masquer_prepla ? t('marque blanche') : t('avec PrePla')].join(' · ')}
                            </>
                        }
                        href="/center/personnalisation"
                    />
                    <Rubrique
                        icone={<BookOpen className="h-5 w-5" aria-hidden="true" />}
                        titre={t('Examens proposés')}
                        resume={[
                            examens.tous ? t('Tous les examens') : t('{n} sur {total}', { n: examens.liste.length, total: examens.total_proposables }),
                            langues.length ? langues.map((l) => t(l)).join(', ') : null,
                            examens.contenu_eleves ? (examens.contenu_eleves === 'centre' ? t('parcours du centre') : t('parcours PrePla')) : null,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                        href="/center/personnalisation#examens"
                    />
                    <Rubrique
                        icone={<Wallet className="h-5 w-5" aria-hidden="true" />}
                        titre={t('Formule et sièges')}
                        etat={presquePlein ? <EtatNeutre>{t('Presque plein')}</EtatNeutre> : undefined}
                        resume={`${t(f.titre)} · ${t('{u} / {l} sièges', { u: nombre(formule.sieges_utilises), l: nombre(limite) })}`}
                    >
                        <p className="text-muted-foreground">{t(f.texte)}</p>
                        <div
                            className="h-2 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-label={t('Sièges utilisés')}
                            aria-valuemin={0}
                            aria-valuemax={limite}
                            aria-valuenow={formule.sieges_utilises}
                        >
                            <div className={`h-full rounded-full ${presquePlein ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${part}%` }} />
                        </div>
                        {presquePlein && <p className="text-[13px] text-amber-700 dark:text-amber-300">{t('Presque plein : demandez des sièges en plus.')}</p>}
                        <Ligne libelle={t('Élèves actifs ({mois})', { mois: nomDuMois(formule.mois, locale) })}>
                            <span className="tabular-nums">{nombre(formule.eleves_actifs)}</span>
                        </Ligne>
                        {formule.formule === 'paliers' && <Ligne libelle={t('Palier du mois')}>{PALIERS[formule.palier] ? t(PALIERS[formule.palier]) : formule.palier}</Ligne>}
                        <a href={PLATEFORME_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary">
                            {t('Changer de formule')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    </Rubrique>
                    {acces && (
                        <Rubrique
                            icone={<KeyRound className="h-5 w-5" aria-hidden="true" />}
                            titre={t('Accès vendus')}
                            etat={acces.en_cours > 0 ? <EtatOk>{t('{n} en cours', { n: nombre(acces.en_cours) })}</EtatOk> : undefined}
                            resume={[
                                acces.prix !== null ? `${nombre(acces.prix)} ${acces.devise === 'XAF' ? 'FCFA' : acces.devise}` : t('Prix non fixé'),
                                acces.duree_jours > 1 ? t('{n} jours', { n: nombre(acces.duree_jours) }) : t('{n} jour', { n: nombre(acces.duree_jours) }),
                            ].join(' · ')}
                            href="/center/acces"
                        />
                    )}
                    {parrainage && (
                        <Rubrique
                            icone={<Gift className="h-5 w-5" aria-hidden="true" />}
                            titre={t('Parrainage')}
                            resume={`${t('{n} comptes', { n: nombre(parrainage.comptes) })} · ${t('Gains ({mois})', { mois: nomDuMois(parrainage.periode, locale) })} : ${
                                // Les gains arrivent en euros ou en francs selon le paiement : sans
                                // commission, on ne devine pas une devise, on le dit.
                                parrainage.totaux.length === 0
                                    ? t('Aucun pour l’instant')
                                    : parrainage.totaux.map((tot) => formaterMontant(tot.commission, tot.devise)).join(' + ')
                            }`}
                            href="/center/parrainage"
                        />
                    )}
                    <Rubrique
                        icone={<Users className="h-5 w-5" aria-hidden="true" />}
                        titre={t('Équipe')}
                        etat={
                            equipe.invitations > 0 ? (
                                <EtatNeutre>
                                    {equipe.invitations > 1 ? t('{n} invitations', { n: nombre(equipe.invitations) }) : t('{n} invitation', { n: nombre(equipe.invitations) })}
                                </EtatNeutre>
                            ) : undefined
                        }
                        resume={[
                            equipe.responsables > 1 ? t('{n} responsables', { n: nombre(equipe.responsables) }) : t('{n} responsable', { n: nombre(equipe.responsables) }),
                            equipe.enseignants > 1 ? t('{n} enseignants', { n: nombre(equipe.enseignants) }) : t('{n} enseignant', { n: nombre(equipe.enseignants) }),
                            equipe.classes > 1 ? t('{n} classes', { n: nombre(equipe.classes) }) : t('{n} classe', { n: nombre(equipe.classes) }),
                        ].join(' · ')}
                        href="/center/equipe"
                    />
                    <Rubrique
                        icone={<Globe className="h-5 w-5" aria-hidden="true" />}
                        titre={t('Adresse web')}
                        etat={domainesActifs.length > 0 ? <EtatOk>{t('Active')}</EtatOk> : undefined}
                        resume={principal ? principal.host : adresse.commune}
                    >
                        <Ligne libelle={t('Adresse PrePla')}>{adresse.commune}</Ligne>
                        {adresse.domaines.length > 0 ? (
                            <ul className="divide-y divide-border">
                                {adresse.domaines.map((d) => (
                                    <li key={d.id} className="flex min-h-12 items-center justify-between gap-2 py-1.5">
                                        <span className="min-w-0">
                                            <span className="block truncate font-medium">{d.host}</span>
                                            <span className="text-[13px] text-muted-foreground">
                                                {d.type === 'subdomain' ? t('Sous-domaine PrePla') : t('Domaine propre')}
                                                {d.principal ? t(' · principale') : ''}
                                            </span>
                                        </span>
                                        {d.verifie ? <EtatOk>{t('Active')}</EtatOk> : <EtatNeutre>{t('En attente')}</EtatNeutre>}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-muted-foreground">{t('Vos élèves peuvent entrer par une adresse à votre nom. L’équipe PrePla la met en place pour vous.')}</p>
                        )}
                        <a href={PLATEFORME_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary">
                            {adresse.domaines.length > 0 ? t('Demander un changement') : t('Demander une adresse à votre nom')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    </Rubrique>
                </ul>

                {parrainage && (
                    <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm" title={parrainage.lien}>
                            {parrainage.lien}
                        </span>
                        <button
                            type="button"
                            onClick={copier}
                            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted"
                        >
                            {copie ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                            {copie ? t('Copié') : t('Copier le lien')}
                        </button>
                    </div>
                )}

                {drive && <StockageDrive drive={drive} />}

                <p className="text-center text-[13px] text-muted-foreground">
                    {t('Votre compte personnel (nom, mot de passe, langue) se règle dans')}{' '}
                    <Link href="/settings/profile" className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2">
                        {t('Mon compte')}
                    </Link>
                    .
                </p>
            </div>
        </AppLayout>
    );
}

/** Stockage Google Drive : les contenus lourds et les sauvegardes du centre vivent dans son Drive. */
function StockageDrive({ drive }: { drive: EtatDrive }) {
    const { t, locale } = useT();
    const [occupe, setOccupe] = useState(false);
    const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' }) : t('jamais'));
    const action = (nom: string) => router.post(route(nom), {}, { preserveScroll: true, onStart: () => setOccupe(true), onFinish: () => setOccupe(false) });

    return (
        <section aria-labelledby="stockage-drive" className="space-y-3 border-t border-border pt-4">
            <header className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Cloud className="h-5 w-5" aria-hidden="true" /></span>
                    <h2 id="stockage-drive" className="truncate text-base font-bold tracking-tight">{t('Stockage Google Drive')}</h2>
                </div>
                {drive.connecte ? <EtatOk>{t('Connecté')}</EtatOk> : <EtatNeutre>{t('Non connecté')}</EtatNeutre>}
            </header>
            <p className="text-sm text-muted-foreground">
                {t('Vos vidéos, audios et PDF sont rangés dans votre propre Google Drive, comme une sauvegarde WhatsApp : PrePla ne les garde pas. Vos contenus y sont sauvegardés chaque semaine.')}
            </p>
            {drive.connecte ? (
                <div className="space-y-2 text-sm">
                    <Ligne libelle={t('Compte')}>{drive.email ?? '—'}</Ligne>
                    <Ligne libelle={t('Connecté le')}>{date(drive.connecte_le)}</Ligne>
                    <Ligne libelle={t('Dernière sauvegarde')}>{date(drive.derniere_sauvegarde_le)}</Ligne>
                    <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" disabled={occupe} onClick={() => action('center.google.backup')} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
                            {t('Sauvegarder maintenant')}
                        </button>
                        <button
                            type="button"
                            disabled={occupe}
                            onClick={() => { if (confirm(t('Déconnecter Google Drive ? Vos fichiers restent dans votre Drive, mais vos élèves ne pourront plus les lire dans PrePla.'))) action('center.google.disconnect'); }}
                            className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-60"
                        >
                            {t('Déconnecter')}
                        </button>
                    </div>
                </div>
            ) : (
                <a href={route('center.google.connect')} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                    {t('Connecter Google Drive')}
                </a>
            )}
        </section>
    );
}
