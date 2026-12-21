import { Head, Link, router } from '@inertiajs/react';
import { BookOpen, ClipboardList, Headphones, Mic, PenLine, Plus, Puzzle, Search, SlidersHorizontal, Sparkles } from '@/components/prepla-icons';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import {
    competenceDe,
    filtrerExercices,
    libelleDuType,
    libelleExercice,
    optionsDeFiltre,
    type LigneExercice,
} from '@/lib/createur-exercices';
import { useT } from '@/lib/i18n/traduire';
import { cn } from '@/lib/utils';
import { FeuilleBas, Ligne, Liste, MenuActions, Repli, TitrePage, Tuile, Tuiles, champ, libelle as classeLibelle, pourcent } from '@/components/center/mobile-ui';
import { CatalogueAdapter } from '@/components/createur-exercices/catalogue-adapter';

interface ExerciseRow extends LigneExercice {
    updated_at?: string | null;
    /** Tentatives des eleves du centre (ou de ses classes, pour un enseignant). */
    joue?: number;
    eleves?: number;
    reussite?: number | null;
    /** Banque de sujets : brouillon ou valide. */
    statut?: 'brouillon' | 'valide' | null;
    exercise_type_id?: number | null;
}

type Tri = 'recents' | 'joues' | 'difficiles';

/** Il faut quelques passages avant de dire qu'un exercice est difficile. */
const MIN_POUR_DIFFICULTE = 3;

function couleurReussite(p: number | null | undefined): string {
    if (p === null || p === undefined) return 'text-muted-foreground';
    if (p >= 75) return 'text-emerald-600 dark:text-emerald-400';
    if (p >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
}

const ICONES: Record<string, typeof BookOpen> = {
    reading: BookOpen,
    listening: Headphones,
    writing: PenLine,
    speaking: Mic,
    grammar: Puzzle,
    autre: ClipboardList,
};

export default function ExercisesIndex({ exercises, exams }: { exercises: ExerciseRow[]; exams: { id: number; name: string }[] }) {
    const { t, locale } = useT();
    const nomExercice = (e: ExerciseRow) => (String(e.titre ?? '').trim() !== '' ? libelleExercice(e) : t(libelleExercice(e)));
    const [recherche, setRecherche] = useState('');
    const [examen, setExamen] = useState('');
    const [niveau, setNiveau] = useState('');
    const [competence, setCompetence] = useState('');
    const [typeFiltre, setTypeFiltre] = useState('');
    const [statut, setStatut] = useState('');
    // Les parties / types presents dans la banque, pour ne proposer que des filtres utiles.
    const typesPresents = useMemo(() => {
        const vus = new Map<string, string>();
        for (const e of exercises) {
            const cle = String(e.type_slug ?? e.component_key ?? '');
            if (cle !== '' && !vus.has(cle)) vus.set(cle, libelleDuType({ slug: e.type_slug, component_key: e.component_key, name: e.type }));
        }
        return [...vus.entries()].map(([cle, nom]) => ({ cle, nom }));
    }, [exercises]);

    const { niveaux, competences } = useMemo(() => optionsDeFiltre(exercises), [exercises]);
    const examensPresents = useMemo(() => exams.filter((e) => exercises.some((x) => x.exam_id === e.id)), [exams, exercises]);
    const [tri, setTri] = useState<Tri>('recents');
    const visibles = useMemo(() => {
        const liste = filtrerExercices(exercises, { recherche, examen, niveau, competence })
            .filter((e) => typeFiltre === '' || String(e.type_slug ?? e.component_key ?? '') === typeFiltre)
            .filter((e) => statut === '' || (e.statut ?? 'valide') === statut);
        if (tri === 'joues') return [...liste].sort((a, b) => (b.joue ?? 0) - (a.joue ?? 0));
        if (tri === 'difficiles') {
            const cle = (e: ExerciseRow) => ((e.joue ?? 0) >= MIN_POUR_DIFFICULTE && e.reussite != null ? e.reussite : 1000 - (e.joue ?? 0));
            return [...liste].sort((a, b) => cle(a) - cle(b));
        }
        return liste;
    }, [exercises, recherche, examen, niveau, competence, typeFiltre, statut, tri]);

    // Les chiffres du haut, sur tout le contenu du centre (pas les filtres).
    const chiffres = useMemo(() => {
        const ia = exercises.filter((e) => e.is_ai_generated).length;
        const parties = exercises.reduce((t, e) => t + (e.joue ?? 0), 0);
        const joues = exercises.filter((e) => (e.joue ?? 0) > 0).sort((a, b) => (b.joue ?? 0) - (a.joue ?? 0));
        const difficile = exercises
            .filter((e) => (e.joue ?? 0) >= MIN_POUR_DIFFICULTE && e.reussite != null)
            .sort((a, b) => (a.reussite ?? 0) - (b.reussite ?? 0))[0];
        return { ia, parties, plusJoues: joues.slice(0, 3), jamais: exercises.length - joues.length, difficile };
    }, [exercises]);
    const filtresActifs = recherche !== '' || examen !== '' || niveau !== '' || competence !== '' || typeFiltre !== '' || statut !== '';

    // Creer et modifier etaient possibles, retirer ne l'etait pas : un brouillon
    // rate restait dans la liste pour toujours.
    function remove(exercise: ExerciseRow) {
        if (!confirm(t('Supprimer « {nom} » ? Il reste conservé s’il est déjà donné en devoir ou déjà travaillé par un élève.', { nom: nomExercice(exercise) }))) return;
        router.delete(route('center.exercises.destroy', exercise.id), { preserveScroll: true });
    }

    // La copie part en brouillon et s'ouvre aussitot dans l'editeur.
    function dupliquer(exercise: { id: number }) {
        router.post(route('center.exercises.dupliquer', exercise.id));
    }

    function basculerStatut(exercise: ExerciseRow) {
        const suivant = (exercise.statut ?? 'valide') === 'valide' ? 'brouillon' : 'valide';
        router.patch(route('center.exercises.statut', exercise.id), { statut: suivant }, { preserveScroll: true });
    }

    const [catalogueOuvert, setCatalogueOuvert] = useState(false);
    const [filtresOuverts, setFiltresOuverts] = useState(false);
    const [nbVisibles, setNbVisibles] = useState(30);
    const brouillons = exercises.filter((e) => (e.statut ?? 'valide') === 'brouillon').length;
    // Filtres de la feuille (le statut a ses compteurs, la recherche son champ).
    const nbFiltres = [examen, niveau, competence, typeFiltre].filter((v) => v !== '').length + (tri !== 'recents' ? 1 : 0);
    const nbEx = (n: number) => (n > 1 ? t('{n} exercices', { n }) : t('{n} exercice', { n }));

    return (
        <AppLayout>
            <Head title={t('Contenu du centre')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 md:p-6">
                <TitrePage
                    titre={t('Contenu')}
                    sousTitre={exercises.length > 0 ? nbEx(exercises.length) : t('Les exercices de votre centre, prêts à donner en devoir.')}
                    actions={
                        <MenuActions
                            libelle={t('Plus d’actions')}
                            actions={[
                                { libelle: t('Médiathèque'), href: route('center.media.page') },
                                { libelle: t('Importer des QCM'), href: route('center.import.page') },
                                { libelle: catalogueOuvert ? t('Fermer le catalogue PrePla') : t('Copier depuis le catalogue PrePla'), onSelect: () => setCatalogueOuvert((o) => !o) },
                            ]}
                        />
                    }
                />

                {exercises.length > 0 && (
                    <Button asChild size="touch" className="w-full sm:w-auto">
                        <Link href={route('center.exercises.create')}><Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> {t('Créer un exercice')}</Link>
                    </Button>
                )}

                {catalogueOuvert && <CatalogueAdapter exams={exams} onDupliquer={dupliquer} />}

                {exercises.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 px-2 py-10 text-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Sparkles className="h-7 w-7" aria-hidden="true" />
                        </span>
                        <h2 className="text-lg font-bold">{t('Votre premier exercice en quelques minutes')}</h2>
                        <p className="max-w-md text-[15px] text-muted-foreground">
                            {t('Choisissez l’examen, le niveau et le format : l’IA propose un brouillon, ou vous l’écrivez vous-même.')}
                        </p>
                        <Button asChild size="xl" className="mt-1 w-full sm:w-auto">
                            <Link href={route('center.exercises.create')}><Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> {t('Créer mon premier exercice')}</Link>
                        </Button>
                    </div>
                ) : (
                    <>
                        <Tuiles colonnes={3}>
                            <Tuile libelle={t('Tous')} valeur={exercises.length} onClick={() => setStatut('')} actif={statut === ''} />
                            <Tuile libelle={t('Brouillons')} valeur={brouillons} ton={brouillons > 0 ? 'alerte' : undefined} onClick={() => setStatut(statut === 'brouillon' ? '' : 'brouillon')} actif={statut === 'brouillon'} />
                            <Tuile libelle={t('Validés')} valeur={exercises.length - brouillons} onClick={() => setStatut(statut === 'valide' ? '' : 'valide')} actif={statut === 'valide'} />
                        </Tuiles>

                        <div className="flex gap-2" role="search">
                            <label className="relative block min-w-0 flex-1">
                                <span className="sr-only">{t('Rechercher un exercice')}</span>
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <input type="search" className={cn(champ, 'pl-9')} placeholder={t('Titre, type, examen…')} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
                            </label>
                            <Button type="button" variant="outline" size="touch" onClick={() => setFiltresOuverts(true)} aria-label={t('Filtres')}>
                                <SlidersHorizontal className="h-4 w-4" aria-hidden />
                                <span className="hidden sm:inline">{t('Filtres')}</span>
                                {nbFiltres > 0 && <span className="rounded-full bg-primary px-1.5 text-[13px] font-semibold text-primary-foreground">{nbFiltres}</span>}
                            </Button>
                        </div>

                        <p className="text-[13px] text-muted-foreground" aria-live="polite">
                            {filtresActifs ? t('{n} sur {total}', { n: visibles.length, total: exercises.length }) : nbEx(visibles.length)}
                            {filtresActifs && (
                                <button type="button" className="ml-2 inline-flex min-h-11 items-center font-semibold text-primary hover:underline" onClick={() => { setRecherche(''); setExamen(''); setNiveau(''); setCompetence(''); setTypeFiltre(''); setStatut(''); setTri('recents'); }}>
                                    {t('Effacer les filtres')}
                                </button>
                            )}
                        </p>

                        {visibles.length === 0 ? (
                            <p className="py-6 text-center text-[15px] text-muted-foreground">{t('Aucun exercice ne correspond à ces filtres.')}</p>
                        ) : (
                            <Liste label={t('Exercices')}>
                                {visibles.slice(0, nbVisibles).map((e) => {
                                    const comp = competenceDe(e.skill_type);
                                    const Icone = ICONES[comp.cle] ?? ClipboardList;
                                    const type = t(libelleDuType({ slug: e.type_slug, component_key: e.component_key, name: e.type }));
                                    const brouillon = (e.statut ?? 'valide') === 'brouillon';
                                    const jeu = (e.joue ?? 0) > 0
                                        ? [t('{n}× joué', { n: e.joue }), e.reussite != null ? pourcent(e.reussite, locale, 0) : null].filter(Boolean).join(' · ')
                                        : t('Pas encore joué');
                                    return (
                                        <Ligne
                                            key={e.id}
                                            href={route('center.exercises.edit', e.id)}
                                            className="min-h-16"
                                            chevron={false}
                                            debut={
                                                <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                    <Icone className="h-5 w-5" aria-hidden="true" />
                                                </span>
                                            }
                                            titre={nomExercice(e)}
                                            meta={
                                                <>
                                                    {brouillon && <span className="font-medium text-amber-700 dark:text-amber-400">{t('Brouillon')} · </span>}
                                                    {[type, e.exam, e.difficulty, e.is_ai_generated ? t('IA') : null].filter(Boolean).join(' · ')}
                                                    <span className="block truncate">
                                                        {(e.questions_count ?? 0) > 1 ? t('{n} questions', { n: e.questions_count }) : t('{n} question', { n: e.questions_count })} · <span className={cn((e.joue ?? 0) > 0 && couleurReussite(e.reussite))}>{jeu}</span>
                                                    </span>
                                                </>
                                            }
                                            apres={
                                                <MenuActions
                                                    libelle={t('Actions pour « {nom} »', { nom: nomExercice(e) })}
                                                    actions={[
                                                        { libelle: t('Modifier'), href: route('center.exercises.edit', e.id) },
                                                        { libelle: brouillon ? t('Valider') : t('Repasser en brouillon'), onSelect: () => basculerStatut(e) },
                                                        { libelle: t('Dupliquer'), onSelect: () => dupliquer(e) },
                                                        { libelle: t('Supprimer'), onSelect: () => remove(e), danger: true },
                                                    ]}
                                                />
                                            }
                                        />
                                    );
                                })}
                            </Liste>
                        )}
                        {visibles.length > nbVisibles && (
                            <Button type="button" variant="outline" size="touch" className="w-full" onClick={() => setNbVisibles((n) => n + 30)}>
                                {t('Voir {n} de plus', { n: Math.min(30, visibles.length - nbVisibles) })}
                            </Button>
                        )}

                        <Repli titre={t('Les plus joués et le plus difficile')}>
                            <div className="space-y-3 text-[15px]">
                                <p className="text-muted-foreground">
                                    {t('{n} fois joués au total', { n: chiffres.parties })} · {t('{ia} avec l’IA · {main} à la main', { ia: chiffres.ia, main: exercises.length - chiffres.ia })}
                                    {chiffres.jamais > 0 && <> · {chiffres.jamais > 1 ? t('{n} jamais joués', { n: chiffres.jamais }) : t('{n} jamais joué', { n: chiffres.jamais })}</>}
                                </p>
                                {chiffres.plusJoues.length === 0 ? (
                                    <p className="text-muted-foreground">{t('Pas encore joués par vos élèves.')}</p>
                                ) : (
                                    <ol className="divide-y divide-border">
                                        {chiffres.plusJoues.map((e, i) => (
                                            <li key={e.id}>
                                                <Link href={route('center.exercises.edit', e.id)} className="flex min-h-11 items-center justify-between gap-2 hover:underline">
                                                    <span className="min-w-0 truncate"><span className="text-muted-foreground">{i + 1}.</span> {nomExercice(e)}</span>
                                                    <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{e.joue}×</span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                                {chiffres.difficile ? (
                                    <p>
                                        {t('Le plus difficile :')}{' '}
                                        <Link href={route('center.exercises.edit', chiffres.difficile.id)} className="font-semibold underline-offset-2 hover:underline">{nomExercice(chiffres.difficile)}</Link>{' '}
                                        <span className="text-muted-foreground">({t('{p} de réussite sur {n} passages', { p: pourcent(chiffres.difficile.reussite, locale, 0), n: chiffres.difficile.joue })})</span>
                                    </p>
                                ) : (
                                    <p className="text-muted-foreground">{t('Il faut {n} passages sur un exercice pour dire lequel est le plus difficile.', { n: MIN_POUR_DIFFICULTE })}</p>
                                )}
                            </div>
                        </Repli>
                    </>
                )}
            </div>

            <FeuilleBas
                ouverte={filtresOuverts}
                onOpenChange={setFiltresOuverts}
                titre={t('Filtres')}
                pied={
                    <Button size="xl" className="w-full" onClick={() => setFiltresOuverts(false)}>
                        {t('Voir {n}', { n: nbEx(visibles.length) })}
                    </Button>
                }
            >
                <div className="space-y-4">
                    <div>
                        <label htmlFor="f-examen" className={classeLibelle}>{t('Examen')}</label>
                        <select id="f-examen" className={champ} value={examen} onChange={(e) => setExamen(e.target.value)}>
                            <option value="">{t('Tous les examens')}</option>
                            {examensPresents.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="f-niveau" className={classeLibelle}>{t('Niveau')}</label>
                        <select id="f-niveau" className={champ} value={niveau} onChange={(e) => setNiveau(e.target.value)}>
                            <option value="">{t('Tous les niveaux')}</option>
                            {niveaux.map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="f-competence" className={classeLibelle}>{t('Compétence')}</label>
                        <select id="f-competence" className={champ} value={competence} onChange={(e) => setCompetence(e.target.value)}>
                            <option value="">{t('Toutes les compétences')}</option>
                            {competences.map((c) => <option key={c.cle} value={c.cle}>{t(c.nom)}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="f-type" className={classeLibelle}>{t('Partie ou type')}</label>
                        <select id="f-type" className={champ} value={typeFiltre} onChange={(e) => setTypeFiltre(e.target.value)}>
                            <option value="">{t('Toutes les parties')}</option>
                            {typesPresents.map((x) => <option key={x.cle} value={x.cle}>{t(x.nom)}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="f-tri" className={classeLibelle}>{t('Trier par')}</label>
                        <select id="f-tri" className={champ} value={tri} onChange={(e) => setTri(e.target.value as Tri)}>
                            <option value="recents">{t('Plus récents')}</option>
                            <option value="joues">{t('Plus joués')}</option>
                            <option value="difficiles">{t('Plus difficiles')}</option>
                        </select>
                    </div>
                </div>
            </FeuilleBas>
        </AppLayout>
    );
}
