import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import { Download, FileUp, Upload } from '@/components/prepla-icons';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarreActionBas, Onglets, Repli, Section, TitrePage } from '@/components/center/mobile-ui';
import { useT } from '@/lib/i18n/traduire';

interface Ligne {
    ligne: number;
    statut: 'invitation' | 'existant' | 'doublon' | 'erreur' | 'valide';
    erreurs: string[];
    [cle: string]: unknown;
}

interface Props {
    classes: string[];
    examens: { slug: string; name: string }[];
    peutImporterExercices: boolean;
    limites: { taille_ko: number; eleves: number; exercices: number };
    places: number;
}

const TON: Record<Ligne['statut'], 'default' | 'secondary' | 'destructive' | 'outline'> = {
    invitation: 'default',
    existant: 'default',
    valide: 'default',
    doublon: 'secondary',
    erreur: 'destructive',
};

const LIBELLE: Record<Ligne['statut'], string> = {
    invitation: 'À inviter',
    existant: 'Déjà élève du centre',
    valide: 'Valide',
    doublon: 'Doublon ignoré',
    erreur: 'Erreur',
};

/** Une etape numerotee : un chiffre, un titre court, et son contenu. */
function Etape({ n, titre, children }: { n: number; titre: string; children?: React.ReactNode }) {
    return (
        <li className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[13px] font-bold text-primary">{n}</span>
            <div className="min-w-0 flex-1 space-y-2">
                <p className="pt-0.5 text-[15px] font-semibold">{titre}</p>
                {children}
            </div>
        </li>
    );
}

/** Un import en deux temps : apercu du fichier, puis validation. */
function BlocImport({
    format,
    accept,
    routeModele,
    routeApercu,
    routeImport,
    colonnes,
    bilanTexte,
}: {
    /** Le detail des colonnes, replie dans « Format attendu ». */
    format: React.ReactNode;
    accept: string;
    routeModele: string;
    routeApercu: string;
    routeImport: string;
    colonnes: { cle: string; titre: string }[];
    bilanTexte: (bilan: Record<string, number>) => string;
}) {
    const { t } = useT();
    const [fichier, setFichier] = useState<File | null>(null);
    const [lignes, setLignes] = useState<Ligne[] | null>(null);
    const [erreur, setErreur] = useState<string | null>(null);
    const [bilan, setBilan] = useState<string | null>(null);
    const [occupe, setOccupe] = useState(false);

    async function envoyer(url: string) {
        if (!fichier) return null;
        const donnees = new FormData();
        donnees.append('fichier', fichier);
        setOccupe(true);
        setErreur(null);
        try {
            const res = await axios.post(url, donnees);
            return res.data as { lignes: Ligne[]; bilan?: Record<string, number> };
        } catch (e) {
            const err = e as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
            setErreur(err.response?.data?.errors?.fichier?.[0] ?? err.response?.data?.message ?? t("L'envoi a échoué. Réessayez."));
            return null;
        } finally {
            setOccupe(false);
        }
    }

    async function apercu() {
        setBilan(null);
        const r = await envoyer(routeApercu);
        if (r) setLignes(r.lignes);
    }

    async function importer() {
        const r = await envoyer(routeImport);
        if (r?.bilan) {
            setBilan(bilanTexte(r.bilan));
            setLignes(null);
            setFichier(null);
        }
    }

    const aImporter = lignes?.filter((l) => ['invitation', 'existant', 'valide'].includes(l.statut)).length ?? 0;
    const cellule = (l: Ligne, cle: string) => (Array.isArray(l[cle]) ? (l[cle] as string[]).join(' · ') : String(l[cle] ?? ''));

    return (
        <div className="space-y-4">
            <ol className="space-y-4">
                <Etape n={1} titre={t('Télécharger le modèle')}>
                    <Button asChild variant="outline" size="touch">
                        <a href={routeModele}>
                            <Download className="h-4 w-4" aria-hidden="true" /> {t('Modèle CSV')}
                        </a>
                    </Button>
                </Etape>
                <Etape n={2} titre={t('Le remplir')}>
                    <Repli titre={<span className="text-sm font-medium text-primary">{t('Format attendu')}</span>}>
                        <div className="space-y-2 text-sm text-muted-foreground">{format}</div>
                    </Repli>
                </Etape>
                <Etape n={3} titre={t('Choisir le fichier')}>
                    <label className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3 text-[15px] hover:bg-muted sm:w-auto">
                        <FileUp className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="truncate">{fichier ? fichier.name : t('Choisir un fichier')}</span>
                        <input
                            type="file"
                            accept={accept}
                            className="sr-only"
                            onChange={(e) => {
                                setFichier(e.target.files?.[0] ?? null);
                                setLignes(null);
                                setBilan(null);
                                setErreur(null);
                            }}
                        />
                    </label>
                </Etape>
            </ol>

            {erreur && (
                <p className="text-sm text-destructive" role="alert">
                    {erreur}
                </p>
            )}
            {bilan && (
                <p className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm" role="status">
                    {bilan}
                </p>
            )}

            {lignes && (
                <Section titre={t('Aperçu ({n} lignes)', { n: lignes.length })}>
                    <p className="text-[13px] text-muted-foreground">{t('Les lignes en erreur et les doublons sont laissés de côté.')}</p>
                    {/* Telephone : une ligne par entree ; le tableau revient sur grand ecran. */}
                    <ul className="-mx-4 divide-y divide-border border-y border-border md:hidden">
                        {lignes.map((l) => (
                            <li key={l.ligne} className="px-4 py-2.5">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="min-w-0 text-[15px] font-medium break-words">{cellule(l, colonnes[0].cle)}</p>
                                    <Badge variant={TON[l.statut]} className="shrink-0">
                                        {t(LIBELLE[l.statut])}
                                    </Badge>
                                </div>
                                <p className="text-[13px] break-words text-muted-foreground">
                                    {[t('Ligne {n}', { n: l.ligne }), ...colonnes.slice(1).map((c) => cellule(l, c.cle)).filter(Boolean)].join(' · ')}
                                </p>
                                {l.erreurs.map((e) => (
                                    <p key={e} className="text-[13px] text-destructive">
                                        {e}
                                    </p>
                                ))}
                            </li>
                        ))}
                    </ul>
                    <div className="hidden overflow-x-auto rounded-md border md:block">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                                <tr>
                                    <th className="px-2 py-1.5">{t('Ligne')}</th>
                                    {colonnes.map((c) => (
                                        <th key={c.cle} className="px-2 py-1.5">
                                            {c.titre}
                                        </th>
                                    ))}
                                    <th className="px-2 py-1.5">{t('Statut')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lignes.map((l) => (
                                    <tr key={l.ligne} className="border-t align-top">
                                        <td className="px-2 py-1.5 text-muted-foreground tabular-nums">{l.ligne}</td>
                                        {colonnes.map((c) => (
                                            <td key={c.cle} className="max-w-[16rem] px-2 py-1.5 break-words">
                                                {cellule(l, c.cle)}
                                            </td>
                                        ))}
                                        <td className="px-2 py-1.5">
                                            <Badge variant={TON[l.statut]}>{t(LIBELLE[l.statut])}</Badge>
                                            {l.erreurs.map((e) => (
                                                <p key={e} className="mt-1 text-xs text-destructive">
                                                    {e}
                                                </p>
                                            ))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Section>
            )}

            {/* Le bouton suivant, colle en bas, des qu'il y a quelque chose a faire. */}
            {fichier && (
                <BarreActionBas>
                    {lignes ? (
                        <Button type="button" size="xl" className="w-full md:w-auto" onClick={importer} disabled={occupe || aImporter === 0}>
                            <Upload className="h-4 w-4" aria-hidden="true" /> {t('Importer {n} lignes', { n: aImporter })}
                        </Button>
                    ) : (
                        <Button type="button" size="xl" className="w-full md:w-auto" onClick={apercu} disabled={occupe}>
                            {occupe ? t('Lecture du fichier…') : t('Voir l’aperçu')}
                        </Button>
                    )}
                </BarreActionBas>
            )}
        </div>
    );
}

/** Import en masse du centre : liste d'eleves et QCM de la banque. */
export default function Import({ classes, examens, peutImporterExercices, limites, places }: Props) {
    const { t } = useT();
    const [onglet, setOnglet] = useState<'eleves' | 'exercices'>('eleves');

    return (
        <AppLayout>
            <Head title={t('Importer')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <TitrePage
                    titre={t('Importer')}
                    sousTitre={t('Fichiers de {ko} Ko au plus. Rien n’est enregistré avant l’aperçu.', { ko: limites.taille_ko })}
                />

                {peutImporterExercices && (
                    <Onglets
                        libelle={t('Que voulez-vous importer ?')}
                        valeur={onglet}
                        onChange={setOnglet}
                        onglets={[
                            { valeur: 'eleves', libelle: t('Élèves') },
                            { valeur: 'exercices', libelle: t('Exercices QCM') },
                        ]}
                    />
                )}

                {onglet === 'eleves' || !peutImporterExercices ? (
                    <>
                        {classes.length === 0 && (
                            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                                {t('Aucune classe ouverte que vous encadrez : créez-en une avant d’importer des élèves.')}{' '}
                                <Link href={route('center.classes.index')} className="font-semibold underline">
                                    {t('Classes')}
                                </Link>
                            </p>
                        )}
                        <BlocImport
                            key="eleves"
                            format={
                                <>
                                    <p>
                                        {t(
                                            'Colonnes : nom, email, telephone (facultatif), classe. {max} lignes au plus. Chaque élève reçoit une invitation par email ; une personne qui a déjà un compte PrePla n’entre dans la classe qu’en acceptant l’invitation. Licences disponibles : {places}.',
                                            { max: limites.eleves, places },
                                        )}
                                    </p>
                                    {classes.length > 0 && <p>{t('Classes acceptées : {liste}', { liste: classes.join(', ') })}</p>}
                                </>
                            }
                            accept=".csv,text/csv"
                            routeModele={route('center.import.eleves.modele')}
                            routeApercu={route('center.import.eleves.apercu')}
                            routeImport={route('center.import.eleves')}
                            colonnes={[
                                { cle: 'nom', titre: t('Nom') },
                                { cle: 'email', titre: t('Email') },
                                { cle: 'telephone', titre: t('Téléphone') },
                                { cle: 'classe', titre: t('Classe') },
                            ]}
                            bilanTexte={(b) =>
                                t('{invites} invitations envoyées, {rattaches} élèves du centre ajoutés à leur classe, {ignores} doublons ignorés, {erreurs} lignes en erreur.', {
                                    invites: b.invites ?? 0,
                                    rattaches: b.rattaches ?? 0,
                                    ignores: b.ignores ?? 0,
                                    erreurs: b.erreurs ?? 0,
                                })
                            }
                        />
                    </>
                ) : (
                    <BlocImport
                        key="exercices"
                        format={
                            <>
                                <p>
                                    {t(
                                        'CSV ou JSON. Champs : question, options (séparées par « | »), bonne_reponse (lettre ou texte), competence, niveau, examen, explication. {max} questions au plus. Chaque question devient un brouillon dans votre banque.',
                                        { max: limites.exercices },
                                    )}
                                </p>
                                <p>{t('Examens acceptés : {liste}', { liste: examens.map((e) => `${e.slug} (${e.name})`).join(', ') || '—' })}</p>
                            </>
                        }
                        accept=".csv,.json,text/csv,application/json"
                        routeModele={route('center.import.exercices.modele')}
                        routeApercu={route('center.import.exercices.apercu')}
                        routeImport={route('center.import.exercices')}
                        colonnes={[
                            { cle: 'question', titre: t('Question') },
                            { cle: 'options', titre: t('Options') },
                            { cle: 'bonne_reponse', titre: t('Réponse') },
                            { cle: 'competence', titre: t('Compétence') },
                            { cle: 'niveau', titre: t('Niveau') },
                            { cle: 'examen', titre: t('Examen') },
                        ]}
                        bilanTexte={(b) => t('{crees} brouillons créés, {erreurs} lignes en erreur.', { crees: b.crees ?? 0, erreurs: b.erreurs ?? 0 })}
                    />
                )}
            </div>
        </AppLayout>
    );
}
