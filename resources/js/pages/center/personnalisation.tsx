import { Head, router, useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import OngletsParametresCentre from '@/components/onglets-parametres-centre';
import { LogoDeCentre } from '@/components/app-logo';
import InputError from '@/components/input-error';
import { BarreActionBas, LigneInterrupteur, Onglets, Section, champ, libelle as classeLibelle } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import { contraste, estHexa, texteSur } from '@/lib/marque-centre.js';
import ReglageContenuEleves, { type ContenuEleves } from '@/components/reglage-contenu-eleves';
import ReglageLangueAnalyses from '@/components/reglage-langue-analyses';
import { useT } from '@/lib/i18n/traduire';

interface Centre {
    id: number;
    name: string;
    display_name: string | null;
    logo_url: string | null;
    brand_primary: string | null;
    brand_accent: string | null;
    hide_prepla_branding: boolean;
}
interface GroupeDExamens { langue: string; examens: { id: number; name: string }[] }

type Onglet = 'identite' | 'examens' | 'parcours' | 'langue';

/** Contraste confortable pour du texte (WCAG AA). En dessous, la couleur est acceptée mais signalée. */
const CONTRASTE_TEXTE = 4.5;

/** L'onglet ouvert d'après l'ancre de l'adresse (#examens, #contenu-eleves, #langue-analyses). */
function ongletDepuisAncre(): Onglet {
    if (typeof window === 'undefined') return 'identite';
    const ancre = window.location.hash.replace('#', '');
    if (ancre === 'examens') return 'examens';
    if (ancre === 'contenu-eleves') return 'parcours';
    if (ancre === 'langue-analyses') return 'langue';
    return 'identite';
}

/** Une couleur de marque : pastille, saisie hexadecimale et contraste annonce avant d'enregistrer. */
function ChampCouleur({
    id,
    libelle,
    aide,
    valeur,
    parDefaut,
    minimum,
    erreur,
    onChange,
}: {
    id: string;
    libelle: string;
    aide: string;
    valeur: string | null;
    parDefaut: string;
    minimum: number;
    erreur?: string;
    onChange: (v: string | null) => void;
}) {
    const { t, langue } = useT();
    // Separateur decimal : virgule en francais, point en anglais.
    const decimal = (n: string) => (langue === 'en' ? n : n.replace('.', ','));
    const affichee = valeur ?? parDefaut;
    const valide = estHexa(affichee);
    const rapport = valide ? contraste(affichee, '#FFFFFF') : 0;
    const etat = rapport >= CONTRASTE_TEXTE ? 'lisible' : rapport >= minimum ? 'limite' : 'refuse';

    return (
        <div>
            <label htmlFor={id} className={classeLibelle}>{libelle}</label>
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    aria-label={t('{libelle} : choisir dans la palette', { libelle })}
                    className="h-11 w-14 shrink-0 cursor-pointer rounded-md border bg-background p-1"
                    value={valide ? affichee.toLowerCase() : '#000000'}
                    onChange={(e) => onChange(e.target.value.toUpperCase())}
                />
                <input
                    id={id}
                    className={`${champ} w-36 font-mono uppercase`}
                    maxLength={7}
                    value={valeur ?? ''}
                    placeholder={parDefaut}
                    onChange={(e) => {
                        const v = e.target.value.trim();
                        onChange(v === '' ? null : (v.startsWith('#') ? v : `#${v}`).toUpperCase());
                    }}
                />
                {valeur !== null && (
                    <Button type="button" variant="ghost" size="touch" onClick={() => onChange(null)}>
                        {t('Couleur PrePla')}
                    </Button>
                )}
            </div>
            <p className="mt-1 text-[13px] text-muted-foreground">{aide}</p>
            {valide ? (
                <p
                    className={`text-[13px] ${
                        etat === 'lisible'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : etat === 'limite'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                    }`}
                >
                    {t('Contraste sur fond blanc : {rapport}:1', { rapport: decimal(rapport.toFixed(1)) })}
                    {etat === 'lisible'
                        ? t(' — lisible.')
                        : etat === 'limite'
                          ? t(' — accepté, mais un peu clair pour du texte.')
                          : t(' — trop clair (minimum {minimum}:1). Choisissez une teinte plus foncée.', { minimum: decimal(String(minimum)) })}
                </p>
            ) : (
                <p className="text-[13px] text-rose-600 dark:text-rose-400">{t('Format attendu : #RRGGBB.')}</p>
            )}
            <InputError message={erreur ? t(erreur) : erreur} />
        </div>
    );
}

/**
 * La personnalisation d'un centre, pour son responsable : nom affiché, logo,
 * couleurs, marque blanche, examens proposés, parcours des élèves et langue
 * des analyses. Chaque onglet a un seul bouton « Enregistrer », collé en bas.
 */
export default function Personnalisation({
    centre,
    examens,
    retenus,
    defauts,
    contrasteMinimal,
    logoKoMax,
    contenuEleves,
    langueAnalyses,
}: {
    centre: Centre;
    examens: GroupeDExamens[];
    retenus: number[];
    defauts: { primaire: string; accent: string };
    contrasteMinimal: number;
    logoKoMax: number;
    contenuEleves?: ContenuEleves;
    langueAnalyses?: 'fr' | 'en';
}) {
    const { t } = useT();
    const tous = examens.flatMap((g) => g.examens.map((e) => e.id));
    const [onglet, setOnglet] = useState<Onglet>(ongletDepuisAncre);

    const form = useForm<{
        display_name: string;
        brand_primary: string | null;
        brand_accent: string | null;
        hide_prepla_branding: boolean;
        examens: number[];
    }>({
        display_name: centre.display_name ?? '',
        brand_primary: centre.brand_primary,
        brand_accent: centre.brand_accent,
        hide_prepla_branding: centre.hide_prepla_branding,
        // Aucune sélection enregistrée : le centre propose tout, tout est coché.
        examens: retenus.length > 0 ? retenus : tous,
    });

    const [envoiLogo, setEnvoiLogo] = useState(false);
    const [erreurLogo, setErreurLogo] = useState<string | undefined>();
    const champFichier = useRef<HTMLInputElement>(null);

    const nomApercu = form.data.display_name.trim() || centre.name;
    const primaire = estHexa(form.data.brand_primary) ? form.data.brand_primary : defauts.primaire;
    const accent = estHexa(form.data.brand_accent) ? form.data.brand_accent : defauts.accent;

    function basculer(id: number, coche: boolean) {
        form.setData('examens', coche ? [...new Set([...form.data.examens, id])] : form.data.examens.filter((e) => e !== id));
    }

    function basculerGroupe(ids: number[], coche: boolean) {
        form.setData('examens', coche ? [...new Set([...form.data.examens, ...ids])] : form.data.examens.filter((e) => !ids.includes(e)));
    }

    function enregistrer(e: React.FormEvent) {
        e.preventDefault();
        form.patch(route('center.personnalisation.update'), { preserveScroll: true });
    }

    function envoyerLogo(fichier: File | undefined) {
        if (!fichier) return;
        setErreurLogo(undefined);
        // Vérifié aussi par le serveur : ici, on évite seulement un envoi inutile.
        if (fichier.size > logoKoMax * 1024) {
            setErreurLogo('Le logo ne doit pas dépasser 1 Mo.');
            return;
        }
        router.post(route('center.personnalisation.logo.store'), { logo: fichier }, {
            forceFormData: true,
            preserveScroll: true,
            onStart: () => setEnvoiLogo(true),
            onFinish: () => {
                setEnvoiLogo(false);
                if (champFichier.current) champFichier.current.value = '';
            },
            onError: (erreurs) => setErreurLogo(erreurs.logo),
        });
    }

    function retirerLogo() {
        router.delete(route('center.personnalisation.logo.destroy'), { preserveScroll: true });
    }

    const erreurExamens = form.errors.examens ?? Object.entries(form.errors).find(([k]) => k.startsWith('examens.'))?.[1];
    const erreursIdentite = !!(form.errors.display_name || form.errors.brand_primary || form.errors.brand_accent);

    const boutonEnregistrer = (
        <BarreActionBas>
            {form.recentlySuccessful && <span className="text-sm text-emerald-600 dark:text-emerald-400">{t('Enregistré.')}</span>}
            <Button type="submit" size="xl" className="flex-1 md:flex-none" disabled={form.processing || !form.isDirty}>
                {form.processing ? t('Enregistrement…') : t('Enregistrer')}
            </Button>
        </BarreActionBas>
    );

    return (
        <AppLayout>
            <Head title={t('Identité et examens — {nom}', { nom: centre.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 md:p-6">
                <OngletsParametresCentre />
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{t('Identité et examens')}</h1>
                    <p className="mt-0.5 text-[15px] text-muted-foreground">{centre.name}</p>
                </div>

                <Onglets
                    libelle={t('Rubriques de la personnalisation')}
                    valeur={onglet}
                    onChange={setOnglet}
                    onglets={[
                        { valeur: 'identite', libelle: t('Identité') },
                        { valeur: 'examens', libelle: t('Examens'), compte: form.data.examens.length },
                        { valeur: 'parcours', libelle: t('Parcours') },
                        { valeur: 'langue', libelle: t('Langue IA') },
                    ]}
                />

                {onglet === 'identite' && (
                    <div className="space-y-6">
                        {/* Aperçu de l'en-tête, avec les valeurs en cours de saisie */}
                        <Section titre={t('Aperçu')}>
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background p-3">
                                <div className="flex min-w-0 max-w-xs flex-1 items-center">
                                    <LogoDeCentre
                                        nom={nomApercu}
                                        logoUrl={centre.logo_url}
                                        masquerPrepla={form.data.hide_prepla_branding}
                                        primaire={primaire}
                                        texteSurPrimaire={texteSur(primaire)}
                                        accent={accent}
                                    />
                                </div>
                                <span className="rounded-md px-3 py-1.5 text-sm font-semibold" style={{ background: primaire, color: texteSur(primaire) }}>
                                    {t("Commencer l'exercice")}
                                </span>
                            </div>
                            <p className="mt-1.5 text-[13px] text-muted-foreground">{t("Rien n'est appliqué avant d'enregistrer.")}</p>
                        </Section>

                        <Section titre={t('Logo')}>
                            <div className="flex items-center gap-3">
                                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white">
                                    {centre.logo_url ? (
                                        <img src={centre.logo_url} alt={t('Logo actuel de {nom}', { nom: nomApercu })} className="h-14 w-14 object-contain" />
                                    ) : (
                                        <span className="text-[13px] text-muted-foreground">{t('Aucun')}</span>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <input
                                        ref={champFichier}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        className="hidden"
                                        onChange={(e) => envoyerLogo(e.target.files?.[0])}
                                    />
                                    <Button type="button" size="touch" variant="outline" disabled={envoiLogo} onClick={() => champFichier.current?.click()}>
                                        {envoiLogo ? t('Envoi…') : centre.logo_url ? t('Remplacer') : t('Ajouter un logo')}
                                    </Button>
                                    {centre.logo_url && (
                                        <Button type="button" variant="ghost" size="touch" disabled={envoiLogo} onClick={retirerLogo}>
                                            {t('Retirer')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                            <p className="mt-1.5 text-[13px] text-muted-foreground">{t('PNG, JPG ou WebP, 1 Mo au plus. De préférence carré, sur fond clair.')}</p>
                            <InputError message={erreurLogo ? t(erreurLogo) : erreurLogo} />
                        </Section>

                        <form onSubmit={enregistrer} className="space-y-6">
                            <Section titre={t('Nom et couleurs')}>
                                <div className="space-y-5">
                                    <div>
                                        <label htmlFor="display_name" className={classeLibelle}>{t('Nom affiché')}</label>
                                        <input
                                            id="display_name"
                                            className={champ}
                                            maxLength={80}
                                            value={form.data.display_name}
                                            placeholder={centre.name}
                                            onChange={(e) => form.setData('display_name', e.target.value)}
                                        />
                                        <p className="mt-1 text-[13px] text-muted-foreground">{t('Vide : « {nom} » s’affiche.', { nom: centre.name })}</p>
                                        <InputError message={form.errors.display_name} />
                                    </div>
                                    <div className="grid gap-5 md:grid-cols-2">
                                        <ChampCouleur
                                            id="brand_primary"
                                            libelle={t('Couleur principale')}
                                            aide={t('Boutons, liens et éléments actifs.')}
                                            valeur={form.data.brand_primary}
                                            parDefaut={defauts.primaire}
                                            minimum={contrasteMinimal}
                                            erreur={form.errors.brand_primary}
                                            onChange={(v) => form.setData('brand_primary', v)}
                                        />
                                        <ChampCouleur
                                            id="brand_accent"
                                            libelle={t("Couleur d'accent")}
                                            aide={t('Le nom du centre dans le menu.')}
                                            valeur={form.data.brand_accent}
                                            parDefaut={defauts.accent}
                                            minimum={contrasteMinimal}
                                            erreur={form.errors.brand_accent}
                                            onChange={(v) => form.setData('brand_accent', v)}
                                        />
                                    </div>
                                </div>
                            </Section>
                            <Section>
                                <div className="-mx-4 border-y border-border bg-card px-4 sm:mx-0 sm:rounded-xl sm:border">
                                    <LigneInterrupteur
                                        titre={t('Masquer la marque PrePla')}
                                        aide={t('Votre nom remplace « PrePla » partout. L’offre PrePla Plus n’est plus présentée à vos élèves.')}
                                        actif={form.data.hide_prepla_branding}
                                        onChange={(v) => form.setData('hide_prepla_branding', v)}
                                    />
                                </div>
                            </Section>
                            {erreurExamens && <InputError message={t(erreurExamens)} />}
                            {boutonEnregistrer}
                        </form>
                    </div>
                )}

                {onglet === 'examens' && (
                    <form id="examens" onSubmit={enregistrer} className="scroll-mt-20 space-y-5">
                        <p className="text-[15px] text-muted-foreground">{t('Seuls les examens activés apparaissent à vos élèves et à votre équipe.')}</p>
                        {examens.map((g) => {
                            const ids = g.examens.map((e) => e.id);
                            const tousActifs = ids.every((id) => form.data.examens.includes(id));
                            return (
                                <Section
                                    key={g.langue}
                                    titre={t(g.langue)}
                                    action={
                                        <button
                                            type="button"
                                            onClick={() => basculerGroupe(ids, !tousActifs)}
                                            className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-primary"
                                        >
                                            {tousActifs ? t('Tout désactiver') : t('Tout activer')}
                                        </button>
                                    }
                                >
                                    <div className="-mx-4 divide-y divide-border border-y border-border bg-card px-4 sm:mx-0 sm:rounded-xl sm:border">
                                        {g.examens.map((ex) => (
                                            <LigneInterrupteur
                                                key={ex.id}
                                                titre={ex.name}
                                                actif={form.data.examens.includes(ex.id)}
                                                onChange={(v) => basculer(ex.id, v)}
                                            />
                                        ))}
                                    </div>
                                </Section>
                            );
                        })}
                        <InputError message={erreurExamens ? t(erreurExamens) : erreurExamens} />
                        {erreursIdentite && <InputError message={t('Vérifiez l’onglet Identité.')} />}
                        {boutonEnregistrer}
                    </form>
                )}

                {onglet === 'parcours' && <ReglageContenuEleves valeur={contenuEleves ?? 'libre'} />}
                {onglet === 'langue' && <ReglageLangueAnalyses valeur={langueAnalyses ?? 'fr'} />}
            </div>
        </AppLayout>
    );
}
