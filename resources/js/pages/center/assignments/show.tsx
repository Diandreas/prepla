import { Head, Link, router } from '@inertiajs/react';
import { Plus } from '@/components/prepla-icons';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { champ, libelle, LienRetour, Liste, Ligne, LigneVide, MenuActions, pourcent, Section, TitrePage, Tuile, Tuiles } from '@/components/center/mobile-ui';
import { Badge } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { useT } from '@/lib/i18n/traduire';
import { competenceDe, libelleDuType, libelleExercice, type LigneExercice } from '@/lib/createur-exercices';

interface Assignment { id: number; title: string; classroom: string | null; due_at: string | null; items_count: number }
interface Row {
    user_id: number;
    name: string;
    email: string;
    done: number;
    total: number;
    status: 'done' | 'in_progress' | 'late' | 'not_started';
    avg_accuracy: number | null;
}

const STATUS: Record<Row['status'], { label: string; variant: 'default' | 'secondary' | 'destructive' }> = {
    done: { label: 'Fait', variant: 'default' },
    in_progress: { label: 'En cours', variant: 'secondary' },
    late: { label: 'En retard', variant: 'destructive' },
    not_started: { label: 'Pas commencé', variant: 'secondary' },
};

export default function AssignmentShow({ assignment, rows, exercises = [], centerExercises = [], canEdit = false }: {
    assignment: Assignment;
    rows: Row[];
    exercises?: LigneExercice[];
    centerExercises?: LigneExercice[];
    canEdit?: boolean;
}) {
    const { t, locale } = useT();
    const nomExercice = (e: LigneExercice) => (String(e.titre ?? '').trim() !== '' ? libelleExercice(e) : t(libelleExercice(e)));
    const [ajout, setAjout] = useState(false);
    const [choix, setChoix] = useState('');
    const [envoi, setEnvoi] = useState(false);
    const dejaLa = new Set(exercises.map((e) => e.id));
    const ajoutables = centerExercises.filter((e) => !dejaLa.has(e.id));

    function ajouterExistant() {
        if (!choix) return;
        setEnvoi(true);
        router.post(route('center.assignments.exercises.add', assignment.id), { exercise_ids: [Number(choix)] }, {
            preserveScroll: true,
            onSuccess: () => { setAjout(false); setChoix(''); },
            onFinish: () => setEnvoi(false),
        });
    }

    const columns: Column<Row>[] = [
        { key: 'name', header: t('Élève'), cell: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'progress', header: t('Avancement'), cell: (r) => `${r.done} / ${r.total}`, sortValue: (r) => r.done },
        {
            key: 'avg_accuracy',
            header: t('Précision'),
            cell: (r) => pourcent(r.avg_accuracy, locale),
            sortValue: (r) => r.avg_accuracy ?? -1,
        },
        {
            key: 'status',
            header: t('Statut'),
            cell: (r) => <Badge variant={STATUS[r.status].variant}>{t(STATUS[r.status].label)}</Badge>,
            sortValue: (r) => r.status,
        },
    ];

    const doneCount = rows.filter((r) => r.status === 'done').length;
    const lateCount = rows.filter((r) => r.status === 'late').length;
    const precisions = rows.map((r) => r.avg_accuracy).filter((v): v is number => v != null);
    const moyenne = precisions.length ? precisions.reduce((a, b) => a + b, 0) / precisions.length : null;

    function destroyAssignment() {
        if (confirm(t('Supprimer « {titre} » ? Cette action est définitive.', { titre: assignment.title }))) {
            router.delete(route('center.assignments.destroy', assignment.id));
        }
    }

    return (
        <AppLayout>
            <Head title={assignment.title} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.assignments.index')}>{t('Devoirs')}</LienRetour>
                    <TitrePage
                        titre={assignment.title}
                        sousTitre={
                            <>
                                {assignment.classroom} · {assignment.items_count > 1 ? t('{n} exercices', { n: assignment.items_count }) : t('{n} exercice', { n: assignment.items_count })}
                                {assignment.due_at && <> · {t('échéance {date}', { date: new Date(assignment.due_at).toLocaleDateString(locale) })}</>}
                            </>
                        }
                        actions={
                            <MenuActions
                                libelle={t('Plus d’actions')}
                                actions={[
                                    canEdit && { libelle: t('Ajouter un exercice'), onSelect: () => setAjout(true) },
                                    { libelle: t('Supprimer le devoir'), onSelect: destroyAssignment, danger: true },
                                ]}
                            />
                        }
                    />
                </div>

                <Tuiles colonnes={3}>
                    <Tuile valeur={`${doneCount}/${rows.length}`} libelle={t('ont terminé')} ton={rows.length > 0 && doneCount === rows.length ? 'succes' : undefined} />
                    <Tuile valeur={pourcent(moyenne, locale, 0)} libelle={t('Moyenne')} />
                    <Tuile valeur={lateCount} libelle={t('En retard')} ton={lateCount > 0 ? 'danger' : undefined} />
                </Tuiles>

                <Section
                    titre={t('Exercices du devoir')}
                    action={
                        canEdit && !ajout ? (
                            <Button type="button" variant="ghost" size="touch" className="-mr-3 text-primary" onClick={() => setAjout(true)}>
                                <Plus className="h-4 w-4" aria-hidden="true" /> {t('Ajouter')}
                            </Button>
                        ) : undefined
                    }
                >
                    {exercises.length === 0 && <LigneVide>{t('Aucun exercice dans ce devoir.')}</LigneVide>}
                    {exercises.length > 0 && (
                        <Liste>
                            {exercises.map((e, i) => (
                                <Ligne
                                    key={e.id}
                                    debut={<span className="w-5 text-center text-[13px] font-bold text-muted-foreground tabular-nums">{i + 1}</span>}
                                    titre={nomExercice(e)}
                                    meta={[
                                        t(libelleDuType({ slug: e.type_slug, component_key: e.component_key, name: e.type })),
                                        t(competenceDe(e.skill_type).nom),
                                        e.difficulty,
                                        e.source === 'prepla' ? t('Banque PrePla') : null,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                />
                            ))}
                        </Liste>
                    )}
                    {canEdit && ajout && (
                        <div className="space-y-3 border-t border-border pt-3">
                            <label htmlFor="ajout-exercice" className={libelle}>
                                {t('Un exercice du centre')}
                            </label>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <select id="ajout-exercice" className={champ} value={choix} onChange={(e) => setChoix(e.target.value)}>
                                    <option value="">{ajoutables.length ? t('Choisir…') : t('Tous les exercices du centre y sont déjà')}</option>
                                    {ajoutables.map((e) => (
                                        <option key={e.id} value={e.id}>
                                            {nomExercice(e)}
                                            {e.difficulty ? ` · ${e.difficulty}` : ''}
                                        </option>
                                    ))}
                                </select>
                                <Button type="button" size="touch" onClick={ajouterExistant} disabled={!choix || envoi}>
                                    {envoi ? t('Ajout…') : t('Ajouter')}
                                </Button>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 text-sm">
                                <Link
                                    href={route('center.exercises.create', { assignment_id: assignment.id })}
                                    className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
                                >
                                    {t('Créer un nouvel exercice pour ce devoir')}
                                </Link>
                                <button type="button" className="ml-auto min-h-11 px-2 text-muted-foreground hover:text-foreground" onClick={() => setAjout(false)}>
                                    {t('Annuler')}
                                </button>
                            </div>
                        </div>
                    )}
                </Section>

                <Section titre={t('Suivi par élève')}>
                    <div className="hidden sm:block">
                        <DataTable columns={columns} rows={rows} rowKey={(r) => r.user_id} empty={t('Aucun élève dans cette classe.')} />
                    </div>
                    {/* Telephone : une ligne dense par eleve, sans tableau qui deborde. */}
                    {rows.length === 0 ? (
                        <LigneVide>{t('Aucun élève dans cette classe.')}</LigneVide>
                    ) : (
                        <Liste className="sm:hidden">
                            {rows.map((r) => (
                                <Ligne
                                    key={r.user_id}
                                    href={route('center.students.show', r.user_id)}
                                    debut={<AvatarInitiales nom={r.name} />}
                                    titre={r.name}
                                    meta={`${r.done} / ${r.total}${r.avg_accuracy != null ? ` · ${pourcent(r.avg_accuracy, locale)}` : ''}`}
                                    fin={<Badge variant={STATUS[r.status].variant}>{t(STATUS[r.status].label)}</Badge>}
                                />
                            ))}
                        </Liste>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
