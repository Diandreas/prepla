import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import OngletsParametresCentre from '@/components/onglets-parametres-centre';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { champ, FeuilleBas, Ligne as LigneListe, LigneVide, Liste, MenuActions, Section, Tuile, Tuiles } from '@/components/center/mobile-ui';
import { supportWhatsappUrl } from '@/lib/contact';
import { Button } from '@/components/ui/button';
import { KeyRound } from '@/components/prepla-icons';
import { useT, type Vars } from '@/lib/i18n/traduire';

interface Acces { id: number; du: string; au: string; en_cours: boolean }
interface Eleve { id: number; name: string; email: string; acces: Acces[] }
interface Ligne {
    acces_id: number;
    eleve: string | null;
    ouvert_le: string | null;
    au: string | null;
    montant: number;
    moyen: string;
    reference: string | null;
    ouvert_par: string | null;
    coupe_le: string | null;
}
interface Centre {
    id: number;
    name: string;
    formule: 'paliers' | 'revente' | 'libre_service';
    prix_acces: number | null;
    duree_acces_jours: number;
    devise: string;
}
interface Mois { periode: string; total: number; part_prepla: number; taux: number; lignes: Ligne[] }

const FUSEAU = 'Africa/Douala';

const MOYENS: Record<string, string> = { mobile_money: 'Mobile money', cash: 'Espèces', autre: 'Autre' };

/** Le franc CFA n'a pas de centimes : des montants entiers, groupés à la française. */
function montant(n: number, devise: string, locale = 'fr-FR'): string {
    return `${n.toLocaleString(locale)} ${devise === 'XAF' ? 'FCFA' : devise}`;
}

function jour(iso: string | null, locale = 'fr-FR'): string {
    return iso ? new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: FUSEAU }) : '—';
}

function nomDuMois(periode: string, locale = 'fr-FR'): string {
    const [a, m] = periode.split('-').map(Number);
    return new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Les messages du serveur (AccesController) : fixes, ou avec un nom et une date. */
function messageTraduit(message: string, t: (fr: string, vars?: Vars) => string): string {
    const ouvert = /^Accès ouvert pour (.+) jusqu'au (\d{2}\/\d{2}\/\d{4})\.$/.exec(message);
    if (ouvert) return t("Accès ouvert pour {nom} jusqu'au {date}.", { nom: ouvert[1], date: ouvert[2] });
    return t(message);
}

const inputClass = `${champ} mt-1`;

function FormulaireOuverture({ eleve, centre, moyens, onFermer }: { eleve: Eleve; centre: Centre; moyens: string[]; onFermer: () => void }) {
    const { t, locale } = useT();
    const form = useForm({
        user_id: eleve.id,
        duree_jours: centre.duree_acces_jours,
        montant: centre.prix_acces ?? 0,
        moyen: moyens[0] ?? 'mobile_money',
        reference: '',
    });

    function envoyer(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('center.acces.store'), { preserveScroll: true, onSuccess: onFermer });
    }

    const prolonge = eleve.acces.length > 0;

    return (
        <form onSubmit={envoyer} className="space-y-3">
            {prolonge && (
                <p className="text-[13px] text-muted-foreground">
                    {t("Cet élève a déjà un accès jusqu'au {date} : le nouvel accès commencera à cette date.", { date: jour(eleve.acces[eleve.acces.length - 1].au, locale) })}
                </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <label className="text-sm font-medium">{t('Durée (jours)')}</label>
                    <input type="number" min={1} max={366} className={inputClass} value={form.data.duree_jours}
                        onChange={(e) => form.setData('duree_jours', Number(e.target.value))} />
                    {form.errors.duree_jours && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{form.errors.duree_jours}</p>}
                </div>
                <div>
                    <label className="text-sm font-medium">{t('Montant encaissé ({devise})', { devise: centre.devise === 'XAF' ? 'FCFA' : centre.devise })}</label>
                    <input type="number" min={0} step={1} className={inputClass} value={form.data.montant}
                        onChange={(e) => form.setData('montant', Number(e.target.value))} />
                    {form.errors.montant && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{form.errors.montant}</p>}
                </div>
                <div>
                    <label className="text-sm font-medium">{t('Moyen de paiement')}</label>
                    <select className={inputClass} value={form.data.moyen} onChange={(e) => form.setData('moyen', e.target.value)}>
                        {moyens.map((m) => <option key={m} value={m}>{MOYENS[m] ? t(MOYENS[m]) : m}</option>)}
                    </select>
                </div>
                <div>
                    <label className="text-sm font-medium">{t('Référence')} <span className="font-normal text-muted-foreground">{t('(facultatif)')}</span></label>
                    <input className={inputClass} value={form.data.reference} maxLength={120} placeholder={t('N° de transaction, reçu…')}
                        onChange={(e) => form.setData('reference', e.target.value)} />
                </div>
            </div>
            {form.errors.user_id && <p className="text-sm text-red-600 dark:text-red-400">{t(form.errors.user_id)}</p>}
            <Button type="submit" size="xl" className="w-full" disabled={form.processing}>
                {form.processing ? t('Ouverture…') : t("Ouvrir l'accès")}
            </Button>
        </form>
    );
}

/**
 * Les accès vendus par le centre (formule revente), pour son responsable :
 * qui a un accès et jusqu'à quand, ouvrir ou couper un accès, et ce qui a été
 * encaissé ce mois-ci avec la part reversée à PrePla.
 */
export default function AccesVendus({ centre, eleves, mois, moyens }: { centre: Centre; eleves: Eleve[]; mois: Mois; moyens: string[] }) {
    const { t, locale } = useT();
    const { flash } = usePage().props as { flash?: { success?: string } };
    const [ouvertPour, setOuvertPour] = useState<number | null>(null);
    const enRevente = centre.formule === 'revente';

    function couper(acces: Acces, eleve: Eleve) {
        if (!confirm(t("Couper l'accès de {nom} ? Il retrouvera la limite d'exercices gratuits.", { nom: eleve.name }))) return;
        router.post(route('center.acces.couper', acces.id), {}, { preserveScroll: true });
    }

    const eleveOuvert = eleves.find((e) => e.id === ouvertPour) ?? null;

    return (
        <AppLayout>
            <Head title={t('Accès vendus — {nom}', { nom: centre.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <OngletsParametresCentre />
                <div>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Accès vendus')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">{t('Vous encaissez l’accès, vous l’ouvrez ici : l’élève n’a plus de limite d’exercices.')}</p>
                </div>

                {flash?.success && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {messageTraduit(flash.success, t)}
                    </div>
                )}

                {/* Hors formule revente, la page n'a pas d'objet : l'encadre seul. */}
                {!enRevente ? (
                    <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-[15px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                        <p>{t('Votre centre n’est pas en formule « revente » : vos élèves travaillent déjà sans limite d’exercices.')}</p>
                        <Button asChild size="touch" variant="outline" className="w-full border-amber-400 bg-background sm:w-auto">
                            <a href={supportWhatsappUrl()} target="_blank" rel="noopener noreferrer">
                                {t('Contacter PrePla')}
                            </a>
                        </Button>
                    </div>
                ) : (
                    <>
                        <Section titre={t('Encaissements de {mois}', { mois: nomDuMois(mois.periode, locale) })}>
                            <Tuiles colonnes={2}>
                                <Tuile valeur={montant(mois.total, centre.devise, locale)} libelle={t('Total encaissé')} />
                                <Tuile valeur={montant(mois.part_prepla, centre.devise, locale)} libelle={t('Part PrePla ({taux} %)', { taux: mois.taux })} />
                            </Tuiles>
                            <p className="text-[13px] text-muted-foreground">{t('Accès ouverts ce mois-ci, coupés ou non. La part PrePla est calculée au relevé du mois.')}</p>
                            {mois.lignes.length === 0 ? (
                                <LigneVide>{t('Aucun accès ouvert ce mois-ci.')}</LigneVide>
                            ) : (
                                <Liste>
                                    {mois.lignes.map((l) => (
                                        <LigneListe
                                            key={l.acces_id}
                                            titre={l.eleve ?? '—'}
                                            meta={[
                                                jour(l.ouvert_le, locale),
                                                MOYENS[l.moyen] ? t(MOYENS[l.moyen]) : l.moyen,
                                                l.reference,
                                                l.ouvert_par ? t('par {nom}', { nom: l.ouvert_par }) : null,
                                                l.coupe_le ? t('Coupé le {date}', { date: jour(l.coupe_le, locale) }) : null,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                            fin={<span className="text-[15px] font-semibold tabular-nums">{montant(l.montant, centre.devise, locale)}</span>}
                                        />
                                    ))}
                                </Liste>
                            )}
                        </Section>

                        <Section titre={t('Élèves ({n})', { n: eleves.length })}>
                            {centre.prix_acces !== null && (
                                <p className="text-[13px] text-muted-foreground">
                                    {t('Prix de votre centre : {prix} pour {jours} jours.', { prix: montant(centre.prix_acces, centre.devise, locale), jours: centre.duree_acces_jours })}
                                </p>
                            )}
                            {eleves.length === 0 ? (
                                <LigneVide>{t("Aucun élève n'a encore rejoint le centre.")}</LigneVide>
                            ) : (
                                <Liste>
                                    {eleves.map((e) => {
                                        const dernier = e.acces[e.acces.length - 1];
                                        return (
                                            <LigneListe
                                                key={e.id}
                                                debut={<AvatarInitiales nom={e.name} />}
                                                titre={e.name}
                                                meta={
                                                    dernier ? (
                                                        <span className="font-medium text-emerald-700 dark:text-emerald-400">{t("Accès jusqu'au {date}", { date: jour(dernier.au, locale) })}</span>
                                                    ) : (
                                                        t('Limite gratuite')
                                                    )
                                                }
                                                apres={
                                                    <span className="flex shrink-0 items-center gap-1">
                                                        <Button size="touch" variant="outline" onClick={() => setOuvertPour(e.id)}>
                                                            {dernier ? t('Prolonger') : t('Ouvrir')}
                                                        </Button>
                                                        {e.acces.length > 0 && (
                                                            <MenuActions
                                                                libelle={t('Accès de {nom}', { nom: e.name })}
                                                                actions={e.acces.map((a) => ({
                                                                    libelle: a.en_cours
                                                                        ? t('Couper l’accès en cours (jusqu’au {au})', { au: jour(a.au, locale) })
                                                                        : t('Couper l’accès à venir (du {du})', { du: jour(a.du, locale) }),
                                                                    onSelect: () => couper(a, e),
                                                                    danger: true,
                                                                }))}
                                                            />
                                                        )}
                                                    </span>
                                                }
                                            />
                                        );
                                    })}
                                </Liste>
                            )}
                        </Section>
                    </>
                )}
            </div>

            <FeuilleBas
                ouverte={eleveOuvert !== null}
                onOpenChange={(o) => !o && setOuvertPour(null)}
                titre={eleveOuvert ? (eleveOuvert.acces.length ? t('Prolonger l’accès de {nom}', { nom: eleveOuvert.name }) : t('Ouvrir un accès pour {nom}', { nom: eleveOuvert.name })) : ''}
                description={eleveOuvert?.email}
            >
                {eleveOuvert && (
                    <>
                        {eleveOuvert.acces.length > 0 && (
                            <ul className="space-y-1 text-[13px] text-muted-foreground">
                                {eleveOuvert.acces.map((a) => (
                                    <li key={a.id}>
                                        <KeyRound className="mr-1.5 inline h-3.5 w-3.5" aria-hidden />
                                        {a.en_cours
                                            ? t('En cours : du {du} au {au}', { du: jour(a.du, locale), au: jour(a.au, locale) })
                                            : t('À venir : du {du} au {au}', { du: jour(a.du, locale), au: jour(a.au, locale) })}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <FormulaireOuverture key={eleveOuvert.id} eleve={eleveOuvert} centre={centre} moyens={moyens} onFermer={() => setOuvertPour(null)} />
                    </>
                )}
            </FeuilleBas>
        </AppLayout>
    );
}
