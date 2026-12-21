import TableauDeClasse from '@/components/center/tableau-de-classe';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { champ, libelle, LienRetour, Liste, Ligne, MenuActions, Onglets, Section } from '@/components/center/mobile-ui';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { dateHeure, duree, ilYA } from '@/lib/suivi';
import type { MenusDisponibles } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Archive, ClipboardList, Download } from '@/components/prepla-icons';
import { useState } from 'react';

interface Classroom {
    id: number;
    name: string;
    level: string | null;
    room: string | null;
    schedule: string | null;
    exam: string | null;
    exam_id: number | null;
    invite_code: string;
}
interface ExamOption {
    id: number;
    name: string;
    language?: string | null;
}
interface Student {
    id: number;
    name: string;
    email: string;
}
interface Weakness {
    category: string;
    subcategory: string | null;
    libelle: string;
    count: number;
}
interface SuiviEleve {
    user_id: number;
    attempts: number;
    avg_accuracy: number | null;
    last_active: string | null;
    temps_total_secondes: number;
}
interface Stats {
    student_count: number;
    class_avg_accuracy: number | null;
    dropouts: { user_id: number; name: string; attempts: number }[];
    common_weaknesses: Weakness[];
    per_student: SuiviEleve[];
}

export default function ClassShow({
    classroom,
    students,
    stats,
    exams,
    parcoursEtapes = 0,
    contenuCentre = false,
}: {
    classroom: Classroom;
    students: Student[];
    stats: Stats;
    exams: ExamOption[];
    parcoursEtapes?: number;
    contenuCentre?: boolean;
}) {
    const { t } = useT();
    const page = usePage().props as {
        flash?: { success?: string };
        auth?: { role?: string; center?: { role?: string } | null };
        menus?: MenusDisponibles;
    };
    const { flash } = page;
    // Archiver est reserve au responsable de l'espace : le bouton etait aussi
    // montre aux enseignants, chez qui il ne pouvait que renvoyer un refus.
    const peutArchiver = page.auth?.center?.role === 'center_admin' || page.auth?.role === 'super_admin';

    // Renommer une classe, corriger son niveau ou changer son examen etait possible
    // cote serveur depuis le debut, mais aucun bouton n'y menait.
    const [editing, setEditing] = useState(false);
    const edit = useForm({
        name: classroom.name,
        level: classroom.level ?? '',
        room: classroom.room ?? '',
        schedule: classroom.schedule ?? '',
        exam_id: classroom.exam_id ? String(classroom.exam_id) : '',
    });

    function saveClass(event: React.FormEvent) {
        event.preventDefault();
        edit.patch(route('center.classes.update', classroom.id), {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    }

    function regenerate() {
        router.post(route('center.classes.regenerate-code', classroom.id), {}, { preserveScroll: true });
    }

    function removeStudent(studentId: number) {
        router.delete(route('center.classes.students.remove', [classroom.id, studentId]), { preserveScroll: true });
    }

    function archiveClass() {
        if (
            confirm(
                t("Archiver « {nom} » ? Les élèves n'y auront plus accès. L'historique des devoirs et des tentatives est conservé.", {
                    nom: classroom.name,
                }),
            )
        ) {
            router.delete(route('center.classes.archive', classroom.id));
        }
    }

    const champClasse = champ;
    const [onglet, setOnglet] = useState<'eleves' | 'progres' | 'reglages'>('eleves');
    const [copie, setCopie] = useState(false);
    const relancer = new Set(stats.dropouts.map((d) => d.user_id));

    function copierCode() {
        navigator.clipboard?.writeText(classroom.invite_code).then(() => {
            setCopie(true);
            setTimeout(() => setCopie(false), 2000);
        });
    }

    return (
        <AppLayout>
            <Head title={classroom.name} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.classes.index')}>{t('Classes')}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{classroom.name}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {[
                            classroom.level ?? t('Niveau libre'),
                            classroom.exam ?? t('Examen par défaut'),
                            classroom.room ? t('Salle {salle}', { salle: classroom.room }) : null,
                            classroom.schedule,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </div>

                {/* Une action principale, le live en secondaire, le reste dans « ... ». */}
                <div className="flex items-center gap-2">
                    <Button asChild size="touch" className="flex-1 sm:flex-none">
                        <Link href={route('center.assignments.create', { classe: classroom.id })}>
                            <ClipboardList className="size-4" /> {t('Donner un devoir')}
                        </Link>
                    </Button>
                    {page.menus?.live && (
                        <Button asChild size="touch" variant="outline">
                            <Link href={route('center.lives.index', { classe: classroom.id, nouveau: 1 })}>
                                <span aria-hidden className="h-2 w-2 rounded-full bg-rose-500" /> {t('Live')}
                            </Link>
                        </Button>
                    )}
                    <MenuActions
                        libelle={t('Plus d’actions')}
                        actions={[
                            { libelle: t('Modifier la classe'), onSelect: () => { setOnglet('reglages'); setEditing(true); } },
                            { libelle: t("Code d'invitation"), onSelect: () => setOnglet('reglages') },
                            { libelle: t('Vocabulaire de la classe'), href: route('center.classes.vocabulaire', classroom.id) },
                            { libelle: t('Exporter en CSV'), href: route('center.classes.export', classroom.id), externe: true },
                            peutArchiver && { libelle: t('Archiver la classe'), onSelect: archiveClass, danger: true },
                        ]}
                    />
                </div>

                {flash?.success && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}

                <Onglets
                    libelle={t('Sections de la classe')}
                    valeur={onglet}
                    onChange={setOnglet}
                    onglets={[
                        { valeur: 'eleves', libelle: t('Élèves'), compte: students.length },
                        { valeur: 'progres', libelle: t('Progrès') },
                        { valeur: 'reglages', libelle: t('Réglages') },
                    ]}
                />

                {onglet === 'eleves' && (
                    <div className="space-y-4">
                        {students.length === 0 ? (
                            <div className="space-y-2 py-2">
                                <p className="text-[15px] text-muted-foreground">{t("Aucun élève n'a encore rejoint cette classe.")}</p>
                                <p className="text-[15px]">
                                    {t('Code à donner :')} <code className="rounded bg-muted px-2 py-1 font-bold tracking-widest">{classroom.invite_code}</code>
                                </p>
                            </div>
                        ) : (
                            <Liste label={t('Élèves ({n})', { n: students.length })}>
                                {students.map((s) => {
                                    // Le suivi de chaque eleve etait deja calcule et envoye ;
                                    // la liste n'en montrait que le nom.
                                    const suivi = stats.per_student?.find((p) => p.user_id === s.id);
                                    const resume = suivi
                                        ? [
                                              suivi.last_active ? t('Actif {quand}', { quand: ilYA(suivi.last_active) }) : t('Jamais actif'),
                                              t('{n} ex.', { n: suivi.attempts }),
                                              duree(suivi.temps_total_secondes),
                                          ]
                                              .filter(Boolean)
                                              .join(' · ')
                                        : s.email;
                                    const aRelancer = relancer.has(s.id);
                                    return (
                                        <Ligne
                                            key={s.id}
                                            href={route('center.students.show', s.id)}
                                            debut={
                                                <span className="relative">
                                                    <AvatarInitiales nom={s.name} />
                                                    {aRelancer && (
                                                        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-amber-500 ring-2 ring-card" title={t('À relancer')} />
                                                    )}
                                                </span>
                                            }
                                            titre={s.name}
                                            meta={<span title={suivi ? dateHeure(suivi.last_active) : undefined}>{resume}</span>}
                                            fin={
                                                suivi?.avg_accuracy != null ? (
                                                    <span className="text-[13px] font-semibold tabular-nums">{Math.round(suivi.avg_accuracy)} %</span>
                                                ) : undefined
                                            }
                                            apres={
                                                <MenuActions
                                                    libelle={t('Actions pour {nom}', { nom: s.name })}
                                                    actions={[
                                                        { libelle: t('Voir la fiche'), href: route('center.students.show', s.id) },
                                                        { libelle: t('Retirer de la classe'), onSelect: () => removeStudent(s.id), danger: true },
                                                    ]}
                                                />
                                            }
                                        />
                                    );
                                })}
                            </Liste>
                        )}
                        {stats.dropouts.length > 0 && (
                            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
                                <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                                {t('À relancer ({n})', { n: stats.dropouts.length })} : {t('aucune activité depuis 7 jours ou plus.')}
                            </p>
                        )}
                    </div>
                )}

                {onglet === 'progres' && (
                    <TableauDeClasse
                        classroomId={classroom.id}
                        apres={
                            stats.common_weaknesses.length > 0 && (
                                <Section titre={t('Faiblesses communes de la classe')}>
                                    <Liste>
                                        {stats.common_weaknesses.map((w, i) => (
                                            <Ligne
                                                key={i}
                                                titre={<span className="font-medium">{w.libelle.split(' · ').map((morceau) => t(morceau)).join(' · ')}</span>}
                                                fin={<Badge variant="secondary">{w.count}</Badge>}
                                            />
                                        ))}
                                    </Liste>
                                </Section>
                            )
                        }
                    />
                )}

                {onglet === 'reglages' && (
                    <div className="space-y-4">
                        <Section titre={t("Code d'invitation")}>
                            <div className="flex items-center gap-2">
                                <code className="min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2 text-xl font-bold tracking-widest">{classroom.invite_code}</code>
                                <Button variant="outline" size="touch" onClick={copierCode}>
                                    {copie ? t('Copié') : t('Copier')}
                                </Button>
                                <MenuActions libelle={t('Plus d’actions sur le code')} actions={[{ libelle: t('Régénérer le code'), onSelect: regenerate }]} />
                            </div>
                            <p className="text-[13px] text-muted-foreground">{t('Vos élèves saisissent ce code sur /join pour rejoindre la classe.')}</p>
                        </Section>

                        {/* Le parcours que le centre construit pour la classe : sa page à lui. */}
                        <Section titre={t('Parcours de la classe')}>
                            <Liste>
                                <Ligne
                                    href={route('center.classes.parcours', classroom.id)}
                                    titre={parcoursEtapes === 0 ? t('Créer le parcours') : t('Gérer le parcours')}
                                    meta={
                                        parcoursEtapes === 0
                                            ? t('Aucune étape pour le moment')
                                            : `${parcoursEtapes > 1 ? t('{n} étapes', { n: parcoursEtapes }) : t('{n} étape', { n: parcoursEtapes })} · ${
                                                  contenuCentre ? t('suivi par vos élèves') : t('pas encore visible des élèves')
                                              }`
                                    }
                                />
                                {/* Le createur complet : modules, seances, blocs video, audio, texte... */}
                                <Ligne href={`/center/cours?classe=${classroom.id}`} titre={t('Cours de la classe')} meta={t('Modules, séances, vidéos, textes')} />
                                <Ligne href={route('center.classes.vocabulaire', classroom.id)} titre={t('Vocabulaire de la classe')} />
                            </Liste>
                        </Section>

                        <Section
                            titre={t('Modifier la classe')}
                            action={
                                !editing ? (
                                    <Button variant="ghost" size="touch" className="-mr-3 text-primary" onClick={() => setEditing(true)} aria-expanded={editing}>
                                        {t('Modifier')}
                                    </Button>
                                ) : undefined
                            }
                        >
                            {editing ? (
                                <form onSubmit={saveClass} className="space-y-3">
                                    <div>
                                        <label htmlFor="class-edit-name" className={libelle}>
                                            {t('Nom')}
                                        </label>
                                        <input id="class-edit-name" className={champClasse} value={edit.data.name} onChange={(event) => edit.setData('name', event.target.value)} />
                                        {edit.errors.name && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{edit.errors.name}</p>}
                                    </div>
                                    <div className="grid grid-cols-[6rem_1fr] gap-3">
                                        <div>
                                            <label htmlFor="class-edit-level" className={libelle}>
                                                {t('Niveau')}
                                            </label>
                                            <input
                                                id="class-edit-level"
                                                placeholder="A2"
                                                className={`${champClasse} uppercase`}
                                                value={edit.data.level}
                                                onChange={(event) => edit.setData('level', event.target.value.toUpperCase())}
                                                maxLength={10}
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <label htmlFor="class-edit-exam" className={libelle}>
                                                {t('Examen')}
                                            </label>
                                            <select id="class-edit-exam" className={champClasse} value={edit.data.exam_id} onChange={(event) => edit.setData('exam_id', event.target.value)}>
                                                <option value="">{t("Examen par défaut de l'espace")}</option>
                                                {exams.map((exam) => (
                                                    <option key={exam.id} value={exam.id}>
                                                        {exam.language ? `${exam.language} — ${exam.name}` : exam.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                                        <div>
                                            <label htmlFor="class-edit-room" className={libelle}>
                                                {t('Salle')}
                                            </label>
                                            <input
                                                id="class-edit-room"
                                                placeholder={t('Salle 2')}
                                                maxLength={60}
                                                className={champClasse}
                                                value={edit.data.room}
                                                onChange={(event) => edit.setData('room', event.target.value)}
                                            />
                                            {edit.errors.room && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{edit.errors.room}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="class-edit-schedule" className={libelle}>
                                                {t('Horaire')}
                                            </label>
                                            <input
                                                id="class-edit-schedule"
                                                placeholder={t('Lun et mer 17 h – 19 h')}
                                                maxLength={120}
                                                className={champClasse}
                                                value={edit.data.schedule}
                                                onChange={(event) => edit.setData('schedule', event.target.value)}
                                            />
                                            {edit.errors.schedule && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{edit.errors.schedule}</p>}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button type="submit" size="touch" className="flex-1 sm:flex-none" disabled={edit.processing || !edit.data.name.trim()}>
                                            {edit.processing ? t('Enregistrement…') : t('Enregistrer')}
                                        </Button>
                                        <Button type="button" variant="outline" size="touch" onClick={() => setEditing(false)}>
                                            {t('Annuler')}
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <p className="text-[13px] text-muted-foreground">{t('Nom, niveau, examen, salle et horaire.')}</p>
                            )}
                        </Section>

                        <Section titre={t('Données')}>
                            <Liste>
                                <li>
                                    <a href={route('center.classes.export', classroom.id)} className="flex min-h-14 items-center gap-3 px-4 py-2.5 text-[15px] font-semibold hover:bg-muted/40 sm:px-3">
                                        <Download className="h-4 w-4 text-muted-foreground" aria-hidden /> {t('Exporter en CSV')}
                                    </a>
                                </li>
                                {peutArchiver && (
                                    <li>
                                        <button
                                            type="button"
                                            onClick={archiveClass}
                                            className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] font-semibold text-rose-600 hover:bg-rose-50 sm:px-3 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                        >
                                            <Archive className="h-4 w-4" aria-hidden /> {t('Archiver la classe')}
                                        </button>
                                    </li>
                                )}
                            </Liste>
                        </Section>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
