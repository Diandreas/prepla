import { Head, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import { Plus, Search, SlidersHorizontal, X } from '@/components/prepla-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BarreActionBas, champ, FeuilleBas, libelle, LienRetour, Liste, LigneVide, Onglets, Section, zoneTexte } from '@/components/center/mobile-ui';
import AppLayout from '@/layouts/app-layout';
import {
    cleDuDevoirEnCours,
    competenceDe,
    effacerObjet,
    ecrireObjet,
    filtrerExercices,
    libelleDuType,
    libelleExercice,
    lireObjet,
    optionsDeFiltre,
    stockageDuNavigateur,
    type LigneExercice,
} from '@/lib/createur-exercices';
import { useT } from '@/lib/i18n/traduire';
import { cn } from '@/lib/utils';

interface Classroom { id: number; name: string; exam_id: number | null; level: string | null }


type Formulaire = {
    classroom_id: string;
    title: string;
    instructions: string;
    due_at: string;
    exercise_ids: number[];
};

export default function AssignmentCreate({ classrooms, exercises, preselection = [], classeDemandee = null }: { classrooms: Classroom[]; exercises: LigneExercice[]; preselection?: number[]; classeDemandee?: number | null }) {
    const { t, locale } = useT();
    const nomExercice = (e: LigneExercice) => (String(e.titre ?? '').trim() !== '' ? libelleExercice(e) : t(libelleExercice(e)));
    const page = usePage();
    const compte = (page.props as { auth?: { user?: { id?: number } | null } }).auth?.user?.id ?? null;
    const cle = cleDuDevoirEnCours(compte);

    const form = useForm<Formulaire>({
        // Venu de la fiche d'un eleve : sa classe est deja choisie.
        classroom_id: classeDemandee && classrooms.some((c) => c.id === classeDemandee)
            ? String(classeDemandee)
            : classrooms[0]?.id ? String(classrooms[0].id) : '',
        title: '',
        instructions: '',
        due_at: '',
        exercise_ids: [...preselection],
    });

    const [onglet, setOnglet] = useState<'centre' | 'prepla'>('centre');
    const [recherche, setRecherche] = useState('');
    const [niveau, setNiveau] = useState('');
    const [competence, setCompetence] = useState('');
    const [feuille, setFeuille] = useState(false);
    const [vivier, setVivier] = useState<LigneExercice[]>([]);
    const [vivierEtat, setVivierEtat] = useState<'rien' | 'charge' | 'pret' | 'erreur'>('rien');
    // Les exercices du vivier deja coches, pour les afficher meme apres un
    // changement de classe ou de filtre.
    const [cochesDuVivier, setCochesDuVivier] = useState<Record<number, LigneExercice>>({});
    const restaure = useRef(false);

    // Retour du createur d'exercices : on reprend la saisie laissee en partant,
    // et l'exercice tout juste cree s'ajoute a ceux deja coches.
    useEffect(() => {
        if (restaure.current) return;
        restaure.current = true;
        const sauve = lireObjet(stockageDuNavigateur('sessionStorage'), cle);
        if (!sauve) return;
        const classe = classrooms.some((c) => String(c.id) === String(sauve.classroom_id)) ? String(sauve.classroom_id) : form.data.classroom_id;
        const ids = [...new Set([...(Array.isArray(sauve.exercise_ids) ? sauve.exercise_ids.map(Number) : []), ...preselection])];
        form.setData({
            classroom_id: classe,
            title: String(sauve.title ?? ''),
            instructions: String(sauve.instructions ?? ''),
            due_at: String(sauve.due_at ?? ''),
            exercise_ids: ids,
        });
        if (sauve.cochesDuVivier && typeof sauve.cochesDuVivier === 'object') setCochesDuVivier(sauve.cochesDuVivier);
        effacerObjet(stockageDuNavigateur('sessionStorage'), cle);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const classe = classrooms.find((c) => String(c.id) === form.data.classroom_id) ?? null;

    // La banque PrePla de l'examen et du niveau de la classe, chargee a la demande.
    useEffect(() => {
        if (onglet !== 'prepla' || !classe) return;
        let annule = false;
        setVivierEtat('charge');
        axios.get(route('center.assignments.vivier'), { params: { classroom_id: classe.id } })
            .then((res) => { if (!annule) { setVivier(res.data?.exercises ?? []); setVivierEtat('pret'); } })
            .catch(() => { if (!annule) setVivierEtat('erreur'); });
        return () => { annule = true; };
    }, [onglet, classe]);

    const liste = onglet === 'centre' ? exercises : vivier;
    const { niveaux, competences } = useMemo(() => optionsDeFiltre(liste), [liste]);
    const visibles = useMemo(() => filtrerExercices(liste, { recherche, niveau, competence }), [liste, recherche, niveau, competence]);
    const tous = useMemo(() => {
        const m = new Map<number, LigneExercice>();
        [...exercises, ...vivier, ...Object.values(cochesDuVivier)].forEach((e) => m.set(e.id, e));
        return m;
    }, [exercises, vivier, cochesDuVivier]);
    const coches = form.data.exercise_ids.map((id) => tous.get(id)).filter((e): e is LigneExercice => !!e);

    function toggleExercise(ex: LigneExercice) {
        const deja = form.data.exercise_ids.includes(ex.id);
        form.setData('exercise_ids', deja ? form.data.exercise_ids.filter((x) => x !== ex.id) : [...form.data.exercise_ids, ex.id]);
        if (ex.source === 'prepla') {
            setCochesDuVivier((c) => {
                const n = { ...c };
                if (deja) delete n[ex.id];
                else n[ex.id] = ex;
                return n;
            });
        }
    }

    function creerUnExercice() {
        // La saisie part avec nous, et revient au retour (sessionStorage : elle
        // ne survit pas a la fermeture de l'onglet, et reste sur cet appareil).
        ecrireObjet(stockageDuNavigateur('sessionStorage'), cle, { ...form.data, cochesDuVivier });
        router.visit(route('center.exercises.create', { retour: 'devoir' }));
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('center.assignments.store'), {
            onSuccess: () => effacerObjet(stockageDuNavigateur('sessionStorage'), cle),
        });
    }

    const nbChoisis = form.data.exercise_ids.length;
    const nbFiltres = (niveau ? 1 : 0) + (competence ? 1 : 0);
    const dateLisible = form.data.due_at ? new Date(`${form.data.due_at}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : null;

    return (
        <AppLayout>
            <Head title={t('Nouveau devoir')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.assignments.index')}>{t('Devoirs')}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Nouveau devoir')}</h1>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <Section titre={t('Détails')}>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label htmlFor="classe" className={libelle}>
                                    {t('Classe')}
                                </label>
                                <select id="classe" className={champ} value={form.data.classroom_id} onChange={(e) => form.setData('classroom_id', e.target.value)}>
                                    {classrooms.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                            {c.level ? ` · ${c.level}` : ''}
                                        </option>
                                    ))}
                                </select>
                                {form.errors.classroom_id && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{form.errors.classroom_id}</p>}
                            </div>
                            <div>
                                <label htmlFor="echeance" className={libelle}>
                                    {t('Échéance (facultatif)')}
                                </label>
                                <input id="echeance" type="date" lang={locale} className={champ} value={form.data.due_at} onChange={(e) => form.setData('due_at', e.target.value)} />
                                {dateLisible && <p className="mt-1 text-[13px] text-muted-foreground first-letter:uppercase">{dateLisible}</p>}
                            </div>
                        </div>
                        <div>
                            <label htmlFor="titre" className={libelle}>
                                {t('Titre')}
                            </label>
                            <input id="titre" className={champ} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder={t('Ex. : Révisions compréhension écrite, semaine 2')} />
                            {form.errors.title && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{form.errors.title}</p>}
                        </div>
                        <div>
                            <label htmlFor="consigne" className={libelle}>
                                {t('Consigne (facultatif)')}
                            </label>
                            <textarea id="consigne" rows={2} className={zoneTexte} value={form.data.instructions} onChange={(e) => form.setData('instructions', e.target.value)} />
                        </div>
                    </Section>

                    <Section
                        titre={nbChoisis > 1 ? t('Exercices ({n} sélectionnés)', { n: nbChoisis }) : t('Exercices ({n} sélectionné)', { n: nbChoisis })}
                        action={
                            <Button type="button" variant="ghost" size="touch" className="-mr-3 text-primary" onClick={creerUnExercice}>
                                <Plus className="h-4 w-4" aria-hidden="true" /> {t('Créer')}
                            </Button>
                        }
                    >
                        {coches.length > 0 && (
                            <ul className="flex flex-wrap gap-1.5" aria-label={t('Exercices choisis')}>
                                {coches.map((e) => (
                                    <li key={e.id}>
                                        <button
                                            type="button"
                                            onClick={() => toggleExercise(e)}
                                            className="inline-flex min-h-9 max-w-[16rem] items-center gap-1 rounded-full bg-primary/10 px-3 text-[13px] font-semibold text-primary hover:bg-primary/20"
                                            aria-label={t('Retirer « {nom} »', { nom: nomExercice(e) })}
                                        >
                                            <span className="truncate">{nomExercice(e)}</span> <X className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Onglets
                            libelle={t('Origine des exercices')}
                            valeur={onglet}
                            onChange={(v) => {
                                setOnglet(v);
                                setNiveau('');
                                setCompetence('');
                            }}
                            onglets={[
                                { valeur: 'centre', libelle: t('Exercices du centre') },
                                { valeur: 'prepla', libelle: t('Banque PrePla') },
                            ]}
                        />
                        <div className="flex gap-2">
                            <label className="relative min-w-0 flex-1">
                                <span className="sr-only">{t('Rechercher')}</span>
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <input type="search" className={cn(champ, 'pl-9')} placeholder={t('Rechercher un exercice…')} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
                            </label>
                            <Button type="button" variant="outline" size="touch" onClick={() => setFeuille(true)} aria-label={t('Filtres')}>
                                <SlidersHorizontal className="size-4" />
                                <span className="hidden min-[380px]:inline">{t('Filtres')}</span>
                                {nbFiltres > 0 && <span className="rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">{nbFiltres}</span>}
                            </Button>
                        </div>
                        <div role="tabpanel" className="space-y-2">
                            {onglet === 'prepla' && (
                                <p className="text-[13px] text-muted-foreground">
                                    {classe?.level
                                        ? t('Exercices PrePla de l’examen de la classe, niveau {niveau}. Ils restent dans la banque : vos élèves les font comme les vôtres.', { niveau: classe.level })
                                        : t('Exercices PrePla de l’examen de la classe. Ils restent dans la banque : vos élèves les font comme les vôtres.')}
                                </p>
                            )}
                            {onglet === 'prepla' && vivierEtat === 'charge' && (
                                <LigneVide>
                                    <span aria-live="polite">{t('Chargement de la banque…')}</span>
                                </LigneVide>
                            )}
                            {onglet === 'prepla' && vivierEtat === 'erreur' && (
                                <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
                                    {t('La banque n’a pas pu être chargée. Réessayez dans un instant.')}
                                </p>
                            )}
                            {onglet === 'centre' && exercises.length === 0 && <LigneVide>{t('Votre centre n’a pas encore d’exercice. Créez-en un, ou piochez dans la banque PrePla.')}</LigneVide>}
                            {onglet === 'prepla' && vivierEtat === 'pret' && vivier.length === 0 && <LigneVide>{t('Aucun exercice PrePla pour l’examen et le niveau de cette classe.')}</LigneVide>}
                            {liste.length > 0 && visibles.length === 0 && <LigneVide>{t('Aucun exercice ne correspond à ces filtres.')}</LigneVide>}
                            {visibles.length > 0 && (
                                <Liste>
                                    {visibles.map((ex) => {
                                        const choisi = form.data.exercise_ids.includes(ex.id);
                                        return (
                                            <li key={ex.id}>
                                                <label className={cn('flex min-h-16 cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors sm:px-3', choisi ? 'bg-primary/5' : 'hover:bg-muted/40')}>
                                                    <span className="-m-2.5 flex h-11 w-11 shrink-0 items-center justify-center">
                                                        <input type="checkbox" className="h-6 w-6 accent-primary" checked={choisi} onChange={() => toggleExercise(ex)} />
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-[15px] font-semibold">{nomExercice(ex)}</span>
                                                        <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
                                                            {[
                                                                t(libelleDuType({ slug: ex.type_slug, component_key: ex.component_key, name: ex.type })),
                                                                t(competenceDe(ex.skill_type).nom),
                                                                ex.difficulty,
                                                                (ex.questions_count ?? 0) > 1 ? t('{n} questions', { n: ex.questions_count }) : t('{n} question', { n: ex.questions_count }),
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </span>
                                                    </span>
                                                </label>
                                            </li>
                                        );
                                    })}
                                </Liste>
                            )}
                            {form.errors.exercise_ids && (
                                <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
                                    {form.errors.exercise_ids}
                                </p>
                            )}
                        </div>
                    </Section>

                    <BarreActionBas>
                        <Button type="submit" size="xl" className="w-full md:w-auto" disabled={form.processing || nbChoisis === 0}>
                            {form.processing
                                ? t('Création…')
                                : nbChoisis === 0
                                  ? t('Choisissez au moins un exercice')
                                  : nbChoisis > 1
                                    ? t('Donner le devoir ({n} exercices)', { n: nbChoisis })
                                    : t('Donner le devoir ({n} exercice)', { n: nbChoisis })}
                        </Button>
                    </BarreActionBas>
                </form>
            </div>

            <FeuilleBas
                ouverte={feuille}
                onOpenChange={setFeuille}
                titre={t('Filtres')}
                pied={
                    <>
                        {nbFiltres > 0 && (
                            <Button
                                type="button"
                                variant="outline"
                                size="xl"
                                onClick={() => {
                                    setNiveau('');
                                    setCompetence('');
                                }}
                            >
                                {t('Effacer')}
                            </Button>
                        )}
                        <Button type="button" size="xl" className="flex-1" onClick={() => setFeuille(false)}>
                            {t('Voir {n} exercices', { n: visibles.length })}
                        </Button>
                    </>
                }
            >
                <label className="block">
                    <span className={libelle}>{t('Compétence')}</span>
                    <select className={champ} value={competence} onChange={(e) => setCompetence(e.target.value)}>
                        <option value="">{t('Toutes les compétences')}</option>
                        {competences.map((c) => (
                            <option key={c.cle} value={c.cle}>
                                {t(c.nom)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block">
                    <span className={libelle}>{t('Niveau')}</span>
                    <select className={champ} value={niveau} onChange={(e) => setNiveau(e.target.value)}>
                        <option value="">{t('Tous les niveaux')}</option>
                        {niveaux.map((n) => (
                            <option key={n} value={n}>
                                {n}
                            </option>
                        ))}
                    </select>
                </label>
            </FeuilleBas>
        </AppLayout>
    );
}
