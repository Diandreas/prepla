import { Head, router } from '@inertiajs/react';
import { ClipboardCheck, Search, SlidersHorizontal } from '@/components/prepla-icons';
import { useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { AvatarInitiales, EtatVide } from '@/components/center/liste-centre';
import { champ, FeuilleBas, libelle, Liste, Ligne, LigneVide, Onglets, TitrePage } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import { ilYALangue } from '@/components/center/statistiques';
import { useT } from '@/lib/i18n/traduire';

interface Production {
    id: number;
    eleve: string | null;
    competence: 'writing' | 'speaking';
    examen: string | null;
    note_ia: number;
    note_enseignant: string | null;
    date: string | null;
}

interface Props {
    productions: Production[];
    classes: Array<{ id: number; name: string }>;
    filtres: { classe: number | null; vue: 'a_corriger' | 'revues' };
}

const PAR_PAGE = 20;

/** La file des redactions et prises de parole a relire par l'equipe du centre. */
export default function ACorriger({ productions, classes, filtres }: Props) {
    const { t, langue } = useT();
    const [recherche, setRecherche] = useState('');
    const [type, setType] = useState<'' | 'writing' | 'speaking'>('');
    const [tri, setTri] = useState<'anciennes' | 'recentes'>('anciennes');
    const [visibles, setVisibles] = useState(PAR_PAGE);
    const [feuille, setFeuille] = useState(false);

    const filtrer = (changes: Partial<{ classe: number | null; vue: string }>) => {
        const suivant = { ...filtres, ...changes };
        const params: Record<string, string> = {};
        if (suivant.classe) params.classe = String(suivant.classe);
        if (suivant.vue === 'revues') params.vue = 'revues';
        router.get('/center/corrections', params, { preserveState: true, replace: true });
    };

    const liste = useMemo(() => {
        const q = recherche.trim().toLocaleLowerCase('fr');
        return productions
            .filter((p) => (!type || p.competence === type) && (!q || (p.eleve ?? '').toLocaleLowerCase('fr').includes(q) || (p.examen ?? '').toLocaleLowerCase('fr').includes(q)))
            .sort((a, b) => {
                const d = (a.date ?? '').localeCompare(b.date ?? '');
                // Les plus anciennes d'abord : l'eleve attend depuis plus longtemps.
                return tri === 'anciennes' ? d : -d;
            });
    }, [productions, recherche, type, tri]);

    const nbFiltres = (filtres.classe ? 1 : 0) + (type ? 1 : 0) + (tri !== 'anciennes' ? 1 : 0);
    const compteur =
        filtres.vue === 'a_corriger'
            ? productions.length > 1
                ? t('{n} copies à corriger', { n: productions.length })
                : t('{n} copie à corriger', { n: productions.length })
            : productions.length > 1
              ? t('{n} copies corrigées', { n: productions.length })
              : t('{n} copie corrigée', { n: productions.length });

    return (
        <AppLayout>
            <Head title={t('À corriger')} />
            <div className="mx-auto w-full max-w-3xl space-y-3 p-4 md:p-6">
                <TitrePage titre={t('À corriger')} sousTitre={productions.length > 0 ? compteur : t('Rédactions et prises de parole de vos élèves.')} />

                <Onglets
                    libelle={t('Vue')}
                    valeur={filtres.vue}
                    onChange={(vue) => filtrer({ vue })}
                    onglets={[
                        { valeur: 'a_corriger', libelle: t('Non revues') },
                        { valeur: 'revues', libelle: t('Déjà corrigées') },
                    ]}
                />

                {(productions.length > 0 || filtres.classe) && (
                    <div className="flex gap-2">
                        <label className="relative min-w-0 flex-1">
                            <span className="sr-only">{t('Chercher un élève')}</span>
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                            <input
                                type="search"
                                value={recherche}
                                onChange={(e) => {
                                    setRecherche(e.target.value);
                                    setVisibles(PAR_PAGE);
                                }}
                                placeholder={t('Chercher un élève')}
                                className={`${champ} pl-9`}
                            />
                        </label>
                        <Button type="button" variant="outline" size="touch" onClick={() => setFeuille(true)} aria-label={t('Filtres')}>
                            <SlidersHorizontal className="size-4" />
                            <span className="hidden min-[380px]:inline">{t('Filtres')}</span>
                            {nbFiltres > 0 && <span className="rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">{nbFiltres}</span>}
                        </Button>
                    </div>
                )}

                {productions.length === 0 ? (
                    <EtatVide
                        icone={ClipboardCheck}
                        illustration={filtres.vue === 'revues' ? '/illustrations/etats/carnet-vide.webp' : '/illustrations/etats/zero-erreur.webp'}
                        titre={filtres.vue === 'revues' ? t('Aucune production corrigée') : t('Rien à corriger pour le moment')}
                        texte={t('Les rédactions et prises de parole de vos élèves apparaissent ici dès qu’ils les envoient.')}
                    />
                ) : liste.length === 0 ? (
                    <LigneVide>{t('Aucune copie ne correspond à ces critères.')}</LigneVide>
                ) : (
                    <>
                        <Liste label={t('Copies')}>
                            {liste.slice(0, visibles).map((p) => (
                                <Ligne
                                    key={p.id}
                                    href={`/center/corrections/${p.id}`}
                                    debut={<AvatarInitiales nom={p.eleve ?? '?'} />}
                                    titre={p.eleve ?? t('Élève')}
                                    meta={[p.competence === 'speaking' ? t('Oral') : t('Écrit'), p.examen, p.date ? ilYALangue(p.date, langue) : null].filter(Boolean).join(' · ')}
                                    fin={
                                        <span className="flex flex-col items-end gap-0.5 text-[13px] tabular-nums">
                                            <span className="rounded-full bg-muted px-2 py-0.5 font-semibold" title={t('Note de l’IA')}>
                                                {t('IA')} {p.note_ia} %
                                            </span>
                                            {p.note_enseignant && <span className="font-semibold text-emerald-700 dark:text-emerald-400">{p.note_enseignant}</span>}
                                        </span>
                                    }
                                />
                            ))}
                        </Liste>
                        {liste.length > visibles && (
                            <Button type="button" variant="outline" size="touch" className="w-full" onClick={() => setVisibles((v) => v + PAR_PAGE)}>
                                {t('Voir {n} de plus', { n: Math.min(PAR_PAGE, liste.length - visibles) })}
                            </Button>
                        )}
                        <p className="text-center text-[13px] text-muted-foreground">
                            {t('{v} sur {n}', { v: Math.min(visibles, liste.length), n: liste.length })}
                        </p>
                    </>
                )}
            </div>

            <FeuilleBas
                ouverte={feuille}
                onOpenChange={setFeuille}
                titre={t('Filtres')}
                pied={
                    <Button type="button" size="xl" className="w-full" onClick={() => setFeuille(false)}>
                        {t('Voir les copies')}
                    </Button>
                }
            >
                <label className="block">
                    <span className={libelle}>{t('Classe')}</span>
                    <select className={champ} value={filtres.classe ?? ''} onChange={(e) => filtrer({ classe: e.target.value ? Number(e.target.value) : null })}>
                        <option value="">{t('Toutes les classes')}</option>
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block">
                    <span className={libelle}>{t('Type')}</span>
                    <select className={champ} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                        <option value="">{t('Écrit et oral')}</option>
                        <option value="writing">{t('Écrit')}</option>
                        <option value="speaking">{t('Oral')}</option>
                    </select>
                </label>
                <label className="block">
                    <span className={libelle}>{t('Ordre')}</span>
                    <select className={champ} value={tri} onChange={(e) => setTri(e.target.value as typeof tri)}>
                        <option value="anciennes">{t('Les plus anciennes d’abord')}</option>
                        <option value="recentes">{t('Les plus récentes d’abord')}</option>
                    </select>
                </label>
            </FeuilleBas>
        </AppLayout>
    );
}
