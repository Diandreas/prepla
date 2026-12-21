import { Illustration } from '@/components/illustration';
import InputError from '@/components/input-error';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { champ, LienRetour, Liste, Ligne, LigneVide, MenuActions, Onglets, Repli, Section } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import { instanceCourante } from '@/lib/instance';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Check, Plus, Search } from '@/components/prepla-icons';
import { useRef, useState } from 'react';

interface Etape {
    id: number;
    numero: number;
    total: number;
    kind: 'exercice' | 'replay';
    exercise_id: number | null;
    live_session_id: number | null;
    url: string;
    titre: string;
    consigne: string | null;
    seuil_reussite: number | null;
    type: string;
    competence: string | null;
    niveau: string | null;
    source: 'centre' | 'prepla';
    /** Faux quand l'exercice n'est plus servi aux élèves (autre examen, exercice retiré). */
    jouable: boolean;
}
interface ExerciceChoisissable {
    id: number;
    titre: string;
    type: string;
    competence: string | null;
    niveau: string | null;
    deja_pris: boolean;
}
interface ReplayChoisissable {
    id: number;
    titre: string;
    date: string;
    deja_pris: boolean;
}
interface Avancement {
    id: number;
    name: string;
    faites: number;
    total: number;
    actuelle: { numero: number; titre: string } | null;
}
interface Props {
    classroom: { id: number; name: string; level: string | null; exam: string | null };
    contenuCentre: boolean;
    peutChangerLeReglage: boolean;
    etapes: Etape[];
    avancement: Avancement[];
    banque: ExerciceChoisissable[];
    exercicesCentre: ExerciceChoisissable[];
    replays: ReplayChoisissable[];
    filtres: { q: string; competence: string; niveau: string };
    competences: { value: string; label: string }[];
    autresClasses: { id: number; name: string; etapes: number }[];
}

const NIVEAUX = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** Une étape du parcours : titre, consigne, seuil, et les gestes pour la ranger. */
function LigneEtape({ classroomId, etape, premiere, derniere }: { classroomId: number; etape: Etape; premiere: boolean; derniere: boolean }) {
    const { t } = useT();
    const [ouverte, setOuverte] = useState(false);
    const form = useForm({
        titre: etape.titre === etape.type ? '' : etape.titre,
        consigne: etape.consigne ?? '',
        seuil_reussite: etape.seuil_reussite ? String(etape.seuil_reussite) : '',
    });

    function deplacer(sens: 'haut' | 'bas') {
        router.post(route('center.classes.parcours.deplacer', [classroomId, etape.id]), { sens }, { preserveScroll: true });
    }
    function retirer() {
        if (confirm(t("Retirer l'étape {numero} « {titre} » du parcours ?", { numero: etape.numero, titre: etape.titre }))) {
            router.delete(route('center.classes.parcours.destroy', [classroomId, etape.id]), { preserveScroll: true });
        }
    }
    function enregistrer(e: React.FormEvent) {
        e.preventDefault();
        form.transform((d) => ({ ...d, seuil_reussite: d.seuil_reussite === '' ? null : Number(d.seuil_reussite) }));
        form.patch(route('center.classes.parcours.update', [classroomId, etape.id]), { preserveScroll: true, onSuccess: () => setOuverte(false) });
    }

    return (
        <li className="px-4 py-2.5 sm:px-3">
            <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[13px] font-bold text-primary">{etape.numero}</span>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{etape.titre}</p>
                    <p className="truncate text-[13px] text-muted-foreground">
                        {[
                            t(etape.type),
                            etape.competence ? t(etape.competence) : null,
                            etape.niveau,
                            etape.kind === 'exercice' ? (etape.source === 'centre' ? t('Centre') : t('PrePla')) : null,
                            etape.seuil_reussite ? t('Réussite ≥ {seuil} %', { seuil: etape.seuil_reussite }) : null,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </div>
                <MenuActions
                    libelle={t("Actions de l'étape {numero}", { numero: etape.numero })}
                    actions={[
                        { libelle: ouverte ? t('Fermer') : t('Modifier'), onSelect: () => setOuverte((o) => !o) },
                        { libelle: t('Monter'), onSelect: () => deplacer('haut'), desactive: premiere },
                        { libelle: t('Descendre'), onSelect: () => deplacer('bas'), desactive: derniere },
                        { libelle: t('Retirer du parcours'), onSelect: retirer, danger: true },
                    ]}
                />
            </div>
            {etape.consigne && <p className="mt-1 pl-11 text-[13px]">{etape.consigne}</p>}
            {!etape.jouable && (
                <p className="mt-1 pl-11 text-[13px] font-medium text-amber-700 dark:text-amber-300">
                    {etape.kind === 'replay'
                        ? t(
                              "Vos élèves ne voient plus cette étape : le replay n'est plus publié, ou le live a été annulé. Republiez-le depuis le bilan du live, ou retirez l'étape.",
                          )
                        : t(
                              "Vos élèves ne voient plus cette étape : l'exercice n'appartient pas à l'examen actuel de la classe, ou il a été retiré. Retirez-la ou remplacez-la.",
                          )}
                </p>
            )}
            {ouverte && (
                <form onSubmit={enregistrer} className="mt-3 grid gap-3 border-t border-border pt-3">
                    <div className={`grid gap-3 ${etape.kind === 'exercice' ? 'sm:grid-cols-[1fr_9rem]' : ''}`}>
                        <div className="grid gap-1.5">
                            <label htmlFor={`titre-${etape.id}`} className="text-sm font-medium">
                                {t('Titre (facultatif)')}
                            </label>
                            <input
                                id={`titre-${etape.id}`}
                                className={champ}
                                maxLength={120}
                                placeholder={t(etape.type)}
                                value={form.data.titre}
                                onChange={(e) => form.setData('titre', e.target.value)}
                            />
                            <InputError message={form.errors.titre} />
                        </div>
                        {etape.kind === 'exercice' && (
                            <div className="grid gap-1.5">
                                <label htmlFor={`seuil-${etape.id}`} className="text-sm font-medium">
                                    {t('Seuil de réussite')}
                                </label>
                                <input
                                    id={`seuil-${etape.id}`}
                                    type="number"
                                    min={1}
                                    max={100}
                                    className={champ}
                                    placeholder={t('Aucun')}
                                    value={form.data.seuil_reussite}
                                    onChange={(e) => form.setData('seuil_reussite', e.target.value)}
                                />
                                <InputError message={form.errors.seuil_reussite} />
                            </div>
                        )}
                    </div>
                    <div className="grid gap-1.5">
                        <label htmlFor={`consigne-${etape.id}`} className="text-sm font-medium">
                            {t("Consigne pour l'élève (facultatif)")}
                        </label>
                        <textarea
                            id={`consigne-${etape.id}`}
                            rows={2}
                            maxLength={2000}
                            className={champ}
                            value={form.data.consigne}
                            onChange={(e) => form.setData('consigne', e.target.value)}
                        />
                        <InputError message={form.errors.consigne} />
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                        {etape.kind === 'replay'
                            ? t("L'étape est faite quand l'élève a assisté au live ou ouvert le replay.")
                            : t(
                                  "Sans seuil, l'étape est faite dès que l'élève a terminé l'exercice. Avec un seuil, il doit atteindre ce pourcentage de réussite.",
                              )}
                    </p>
                    <div>
                        <Button type="submit" size="touch" className="w-full sm:w-auto" disabled={form.processing}>
                            {form.processing ? t('Enregistrement…') : t('Enregistrer')}
                        </Button>
                    </div>
                </form>
            )}
        </li>
    );
}

/** Une ligne d'exercice à ajouter au parcours. */
function ExerciceAAjouter({ classroomId, exercice }: { classroomId: number; exercice: ExerciceChoisissable }) {
    const { t } = useT();
    const [envoi, setEnvoi] = useState(false);
    function ajouter() {
        router.post(
            route('center.classes.parcours.store', classroomId),
            { exercise_id: exercice.id },
            { preserveScroll: true, onStart: () => setEnvoi(true), onFinish: () => setEnvoi(false) },
        );
    }
    return (
        <li className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 sm:px-3">
            <div className="min-w-0">
                <p className="truncate text-[15px] font-medium">{exercice.titre}</p>
                <p className="truncate text-[13px] text-muted-foreground">
                    {t(exercice.type)}
                    {exercice.competence && ` · ${t(exercice.competence)}`}
                    {exercice.niveau && ` · ${exercice.niveau}`}
                    {exercice.deja_pris && ` · ${t('déjà dans le parcours')}`}
                </p>
            </div>
            {exercice.deja_pris ? (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center text-emerald-600 dark:text-emerald-400" title={t('Déjà ajouté')}>
                    <Check className="h-5 w-5" aria-label={t('Déjà ajouté')} role="img" />
                </span>
            ) : (
                <Button variant="outline" size="icon" onClick={ajouter} disabled={envoi} className="h-11 w-11 shrink-0 rounded-full" aria-label={t('Ajouter « {titre} »', { titre: exercice.titre })}>
                    <Plus className="size-5" />
                </Button>
            )}
        </li>
    );
}

/** Le replay publié d'un live de la classe, à ajouter comme étape. */
function ReplayAAjouter({ classroomId, replay }: { classroomId: number; replay: ReplayChoisissable }) {
    const { t, locale } = useT();
    const [envoi, setEnvoi] = useState(false);
    function ajouter() {
        router.post(
            route('center.classes.parcours.store', classroomId),
            { live_session_id: replay.id },
            { preserveScroll: true, onStart: () => setEnvoi(true), onFinish: () => setEnvoi(false) },
        );
    }
    return (
        <li className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 sm:px-3">
            <div className="min-w-0">
                <p className="truncate text-[15px] font-medium">{replay.titre}</p>
                <p className="truncate text-[13px] text-muted-foreground">
                    {t('Replay de live')} · {new Date(replay.date).toLocaleDateString(locale)}
                    {replay.deja_pris && ` · ${t('déjà dans le parcours')}`}
                </p>
            </div>
            {replay.deja_pris ? (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center text-emerald-600 dark:text-emerald-400" title={t('Déjà ajouté')}>
                    <Check className="h-5 w-5" aria-label={t('Déjà ajouté')} role="img" />
                </span>
            ) : (
                <Button variant="outline" size="icon" onClick={ajouter} disabled={envoi} className="h-11 w-11 shrink-0 rounded-full" aria-label={t('Ajouter « {titre} »', { titre: replay.titre })}>
                    <Plus className="size-5" />
                </Button>
            )}
        </li>
    );
}

/**
 * Le parcours d'une classe, construit par le centre : la liste ordonnée des
 * étapes, de quoi en ajouter (exercices du centre ou banque PrePla de l'examen
 * de la classe), et l'avancement de chaque élève.
 */
export default function ParcoursDeClasse({
    classroom,
    contenuCentre,
    peutChangerLeReglage,
    etapes,
    avancement,
    banque,
    exercicesCentre,
    replays,
    filtres,
    competences,
    autresClasses,
}: Props) {
    const { t } = useT();
    const { flash, errors } = usePage().props as { flash?: { success?: string }; errors?: Record<string, string> };
    const [source, setSource] = useState<'prepla' | 'centre' | 'replays'>('prepla');
    const [recherche, setRecherche] = useState(filtres);
    const [copieDepuis, setCopieDepuis] = useState('');
    const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

    function chercher(e?: React.FormEvent, valeurs = recherche) {
        e?.preventDefault();
        router.get(route('center.classes.parcours', classroom.id), valeurs, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['banque', 'filtres'],
        });
    }
    function copier() {
        const autre = autresClasses.find((c) => String(c.id) === copieDepuis);
        if (autre && confirm(t('Ajouter les {n} étapes de « {classe} » à la fin de ce parcours ?', { n: autre.etapes, classe: autre.name }))) {
            router.post(
                route('center.classes.parcours.copier', classroom.id),
                { source_id: autre.id },
                { preserveScroll: true, onSuccess: () => setCopieDepuis('') },
            );
        }
    }

    const mascotte = instanceCourante().mascotte;

    return (
        <AppLayout>
            <Head title={t('Parcours · {classe}', { classe: classroom.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.classes.show', classroom.id)}>{classroom.name}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Parcours de la classe')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {classroom.level ?? t('Niveau libre')} · {classroom.exam ?? t('Examen par défaut')}
                    </p>
                </div>

                {!contenuCentre && (
                    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                        <p>{t('Vos élèves suivent encore le parcours PrePla par défaut : ils ne voient pas celui-ci.')}</p>
                        {peutChangerLeReglage ? (
                            <Button asChild size="touch" variant="outline" className="w-full border-amber-400 bg-background sm:w-auto">
                                <Link href={`${route('center.personnalisation.edit')}#contenu-eleves`}>{t('Utiliser le parcours du centre')}</Link>
                            </Button>
                        ) : (
                            <p>{t('Le responsable de l’espace peut passer au « Parcours créé par le centre ».')}</p>
                        )}
                    </div>
                )}

                {flash?.success && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}
                <InputError message={errors?.exercise_id} />
                <InputError message={errors?.live_session_id} />

                <Section titre={t('Étapes ({n})', { n: etapes.length })}>
                    {etapes.length === 0 ? (
                        <div className="flex items-center gap-3 py-1">
                            {mascotte && <Illustration src="/illustrations/centre/parcours-vide.webp" alt="" size={64} />}
                            <p className="text-[15px] text-muted-foreground">{t('Aucune étape. Ajoutez des exercices ci-dessous, dans l’ordre voulu.')}</p>
                        </div>
                    ) : (
                        <Liste>
                            {etapes.map((etape, i) => (
                                <LigneEtape key={etape.id} classroomId={classroom.id} etape={etape} premiere={i === 0} derniere={i === etapes.length - 1} />
                            ))}
                        </Liste>
                    )}
                    {autresClasses.length > 0 && (
                        <Repli titre={t("Copier le parcours d'une autre classe")}>
                            <div className="flex gap-2">
                                <label htmlFor="copier-depuis" className="sr-only">
                                    {t("Copier le parcours d'une autre classe")}
                                </label>
                                <select id="copier-depuis" className={champ} value={copieDepuis} onChange={(e) => setCopieDepuis(e.target.value)}>
                                    <option value="">{t('Choisir une classe')}</option>
                                    {autresClasses.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} ({t(c.etapes > 1 ? '{n} étapes' : '{n} étape', { n: c.etapes })})
                                        </option>
                                    ))}
                                </select>
                                <Button variant="outline" size="touch" onClick={copier} disabled={!copieDepuis}>
                                    {t('Copier')}
                                </Button>
                            </div>
                        </Repli>
                    )}
                </Section>

                <Section titre={t('Ajouter une étape')}>
                    <Onglets
                        libelle={t('Origine des exercices')}
                        valeur={source}
                        onChange={setSource}
                        onglets={[
                            { valeur: 'prepla', libelle: t('PrePla') },
                            { valeur: 'centre', libelle: t('Centre'), compte: exercicesCentre.length },
                            { valeur: 'replays', libelle: t('Replays'), compte: replays.length },
                        ]}
                    />

                    {source === 'replays' ? (
                        replays.length === 0 ? (
                            <p className="py-2 text-[15px] text-muted-foreground">
                                {t("Aucun replay publié pour cette classe. Après un live, collez le lien de l'enregistrement dans son bilan et publiez le replay.")}{' '}
                                <Link href={route('center.lives.index', { classe: classroom.id })} className="font-semibold text-primary hover:underline">
                                    {t('Live class')}
                                </Link>
                            </p>
                        ) : (
                            <Liste>
                                {replays.map((r) => (
                                    <ReplayAAjouter key={r.id} classroomId={classroom.id} replay={r} />
                                ))}
                            </Liste>
                        )
                    ) : source === 'prepla' ? (
                        <>
                            <form onSubmit={chercher} className="space-y-2">
                                <label className="relative block">
                                    <span className="sr-only">{t('Rechercher un exercice')}</span>
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                                    <input
                                        type="search"
                                        placeholder={t('Rechercher (titre, format)')}
                                        className={`${champ} pl-9`}
                                        value={recherche.q}
                                        onChange={(e) => {
                                            const valeurs = { ...recherche, q: e.target.value };
                                            setRecherche(valeurs);
                                            // Recherche instantanee : on attend une courte pause dans la frappe.
                                            if (minuteur.current) clearTimeout(minuteur.current);
                                            minuteur.current = setTimeout(() => chercher(undefined, valeurs), 350);
                                        }}
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <select
                                        aria-label={t('Compétence')}
                                        className={champ}
                                        value={recherche.competence}
                                        onChange={(e) => {
                                            const valeurs = { ...recherche, competence: e.target.value };
                                            setRecherche(valeurs);
                                            chercher(undefined, valeurs);
                                        }}
                                    >
                                        <option value="">{t('Toutes compétences')}</option>
                                        {competences.map((c) => (
                                            <option key={c.value} value={c.value}>
                                                {t(c.label)}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label={t('Niveau')}
                                        className={champ}
                                        value={recherche.niveau}
                                        onChange={(e) => {
                                            const valeurs = { ...recherche, niveau: e.target.value };
                                            setRecherche(valeurs);
                                            chercher(undefined, valeurs);
                                        }}
                                    >
                                        <option value="">{t('Tous niveaux')}</option>
                                        {NIVEAUX.map((n) => (
                                            <option key={n} value={n}>
                                                {n}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </form>
                            <p className="text-[13px] text-muted-foreground">
                                {classroom.exam
                                    ? t("Les exercices PrePla de l'examen de la classe ({examen}), au niveau de la classe par défaut.", { examen: classroom.exam })
                                    : t("Les exercices PrePla de l'examen de la classe, au niveau de la classe par défaut.")}
                            </p>
                            {banque.length === 0 ? (
                                <LigneVide>{t('Aucun exercice ne correspond.')}</LigneVide>
                            ) : (
                                <Liste>
                                    {banque.map((e) => (
                                        <ExerciceAAjouter key={e.id} classroomId={classroom.id} exercice={e} />
                                    ))}
                                </Liste>
                            )}
                        </>
                    ) : exercicesCentre.length === 0 ? (
                        <p className="py-2 text-[15px] text-muted-foreground">
                            {t("Votre centre n'a pas encore d'exercice.")}{' '}
                            <Link href={route('center.exercises.create')} className="font-semibold text-primary hover:underline">
                                {t('Créer un exercice')}
                            </Link>
                        </p>
                    ) : (
                        <Liste>
                            {exercicesCentre.map((e) => (
                                <ExerciceAAjouter key={e.id} classroomId={classroom.id} exercice={e} />
                            ))}
                        </Liste>
                    )}
                </Section>

                <Section titre={t('Avancement des élèves')}>
                    {avancement.length === 0 ? (
                        <LigneVide>{t('Aucun élève dans cette classe.')}</LigneVide>
                    ) : (
                        <Liste>
                            {avancement.map((a) => (
                                <Ligne
                                    key={a.id}
                                    href={route('center.students.show', a.id)}
                                    debut={<AvatarInitiales nom={a.name} />}
                                    titre={a.name}
                                    meta={
                                        a.total === 0
                                            ? '—'
                                            : a.actuelle
                                              ? t('Étape {numero} : {titre}', { numero: a.actuelle.numero, titre: a.actuelle.titre })
                                              : t('Parcours terminé')
                                    }
                                    fin={
                                        <span className={`text-[13px] font-semibold tabular-nums ${a.total > 0 && a.faites === a.total ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                                            {t('{faites}/{total}', { faites: a.faites, total: a.total })}
                                        </span>
                                    }
                                />
                            ))}
                        </Liste>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
