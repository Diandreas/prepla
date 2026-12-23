import { ArtIcon } from '@/components/art-icon';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Download, Info, LoaderCircle } from '@/components/prepla-icons';
import { StudyHeading } from '@/components/study-heading';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { nomDuSiteCourant } from '@/lib/marque-courante';
import { rememberOwner, savePack } from '@/lib/offline/db';
import type { ExamRecord, ExamSection, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ExerciseTypeItem {
    id: number;
    name: string;
    skill_type: string;
    component_key: string;
    starter_available?: boolean;
    /** Le nom officiel de la partie de l'épreuve, quand ce format en est une. */
    exam_part_name?: string | null;
    exam_part_task?: string | null;
    exam_part_source?: string | null;
}

interface Props {
    exam: ExamRecord;
    section: ExamSection;
    exerciseTypes: ExerciseTypeItem[];
    learnerLevel?: string;
}

const skills: Record<string, { icon: string; tone: 'blue' | 'mint' | 'amber' | 'rose' }> = {
    reading: { icon: 'book', tone: 'blue' },
    listening: { icon: 'listening', tone: 'mint' },
    writing: { icon: 'writing', tone: 'rose' },
    speaking: { icon: 'speaking', tone: 'amber' },
};

function exercisePresentation(component: string) {
    if (['mcq', 'picture-mcq', 'listen-choose-response', 'true-false-ng'].includes(component))
        return { icon: 'tasks', hint: 'Observe les propositions et choisis la bonne réponse.', key: 'choice' };
    if (['matching', 'multiple-matching', 'ordering', 'build-a-sentence'].includes(component))
        return { icon: 'puzzle', hint: 'Fais les bonnes associations et remets les idées en place.', key: 'matching' };
    if (['speaking-recorder', 'role-play', 'listen-repeat'].includes(component))
        return { icon: 'speaking', hint: 'Prépare tes idées, puis entraîne-toi à voix haute.', key: 'speaking' };
    if (['essay-editor', 'short-writing', 'guided-writing', 'academic-discussion', 'synthesis', 'graph-description'].includes(component))
        return { icon: 'writing', hint: 'Organise tes idées et rédige une réponse claire.', key: 'writing' };
    if (component === 'dictation') return { icon: 'listening', hint: 'Écoute attentivement et retranscris ce que tu entends.', key: 'dictation' };
    if (component === 'vocabulary-card') return { icon: 'vocabulary', hint: 'Enrichis ton vocabulaire, un mot à la fois.', key: 'vocabulary' };
    if (component.includes('completion') || ['gap-fill', 'open-cloze', 'complete-the-words', 'gapped-text'].includes(component))
        return { icon: 'file-edit', hint: 'Repère les indices et complète les éléments manquants.', key: 'completion' };
    return { icon: 'lightbulb', hint: 'Lis la consigne et mets tes connaissances en pratique.', key: 'default' };
}

function csrfToken(): string {
    const cookie = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='));
    if (cookie) return decodeURIComponent(cookie.split('=')[1]);
    return (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null)?.content ?? '';
}

export default function SectionDrills({ exam, section, exerciseTypes = [], learnerLevel = 'A1' }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    const { flash } = usePage<SharedData & { flash?: { error?: string } }>().props;
    const [launching, setLaunching] = useState<number | null>(null);
    const launchPending = useRef(false);
    const [downloading, setDownloading] = useState<number | null>(null);
    const [downloaded, setDownloaded] = useState<Record<number, boolean>>({});
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const skill = skills[section.skill_type] ?? skills.reading;

    // A downloaded series stays on the device: the same exercise, with its corrections,
    // can then be done in the offline space with no connection at all.
    const downloadPack = async (typeId: number) => {
        setDownloading(typeId);
        setDownloadError(null);
        try {
            const response = await fetch(route('offline.packs.store', [exam.id, typeId]), {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': csrfToken(),
                },
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const pack = await response.json();
            await rememberOwner({ id: pack.user_id, name: pack.user_name });
            await savePack(pack);
            setDownloaded((previous) => ({ ...previous, [typeId]: true }));
        } catch {
            setDownloadError(tr("Le téléchargement n'a pas abouti. Vérifie ta connexion, puis réessaie."));
        } finally {
            setDownloading(null);
        }
    };

    return (
        <AppLayout>
            <Head title={`${section.name} - ${exam.name}`} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-2 pb-6 sm:px-6 sm:py-8">
                <header className="flex items-center gap-2">
                    <Link
                        href={route('practice.exam', exam.id)}
                        aria-label={t('practice.back_to_skills', 'Toutes les compétences')}
                        className="hover:bg-muted focus-visible:ring-ring -ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                    </Link>

                    <div className="min-w-0 flex-1">
                        <StudyHeading
                            page="practice"
                            title={section.name}
                            guide={<ArtIcon name={skill.icon} size={36} tone={skill.tone} />}
                            subtitle={
                                <>
                                    {' '}
                                    {exam.name} · {t('practice.section_exercise_types', { count: exerciseTypes.length })}
                                    {!['A0', 'A1', 'A2'].includes(learnerLevel) && section.time_limit != null && section.time_limit > 0 && (
                                        <>
                                            {' '}
                                            ·{' '}
                                            {t('practice.section_exam_duration', {
                                                minutes: section.time_limit,
                                                defaultValue: '{{minutes}} min à l’examen',
                                            })}
                                        </>
                                    )}{' '}
                                </>
                            }
                        />
                    </div>
                </header>

                {flash?.error && (
                    <div
                        role="alert"
                        className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                    >
                        <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <p>{flash.error}</p>
                    </div>
                )}

                {exerciseTypes.length === 0 ? (
                    <div className="border-border flex flex-col items-center rounded-2xl border px-5 py-8 text-center">
                        <ArtIcon name="courses" size={60} tone="blue" />
                        <h2 className="text-foreground mt-4 text-lg font-extrabold">
                            {t('practice.no_types', 'Cette compétence se prépare encore')}
                        </h2>
                        <p className="text-muted-foreground mt-2 max-w-md text-sm leading-relaxed">
                            {t(
                                'practice.no_types_hint',
                                'Aucun exercice n’est disponible ici pour le moment. Tu peux continuer avec une autre compétence.',
                            )}
                        </p>
                        <Link
                            href={route('practice.exam', exam.id)}
                            className="bg-primary text-primary-foreground mt-5 inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-bold"
                        >
                            {t('practice.other_skill', 'Choisir une autre compétence')}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                ) : (
                    <section aria-labelledby="drill-formats-title">
                        <div className="mb-1 flex items-center justify-between gap-2 px-1">
                            <h2 id="drill-formats-title" className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                                {t('practice.exercise_formats', 'À toi de choisir')}
                            </h2>
                            <a
                                href="/telechargements"
                                className="text-primary-texte focus-visible:ring-ring inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-bold focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <Download className="h-4 w-4" aria-hidden="true" />
                                {t('practice.my_downloads', 'Mes téléchargements')}
                            </a>
                        </div>
                        {downloadError && (
                            <p
                                role="alert"
                                className="mb-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
                            >
                                {downloadError}
                            </p>
                        )}
                        <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {exerciseTypes.map((type) => {
                                const presentation = exercisePresentation(type.component_key);
                                const busy = launching === type.id;
                                return (
                                    <li key={type.id} className={`flex items-stretch ${launching !== null && !busy ? 'opacity-60' : ''}`}>
                                        <Link
                                            href={route('practice.drill.type', [exam.id, type.id])}
                                            onBefore={() => {
                                                if (launchPending.current) return false;
                                                launchPending.current = true;
                                                setLaunching(type.id);
                                            }}
                                            onFinish={() => {
                                                launchPending.current = false;
                                                setLaunching(null);
                                            }}
                                            aria-disabled={launching !== null}
                                            aria-busy={busy}
                                            className={`group focus-visible:ring-ring flex min-h-16 min-w-0 flex-1 items-center gap-3 px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset ${busy ? 'bg-primary/5' : 'hover:bg-muted/50'}`}
                                        >
                                            <ArtIcon name={presentation.icon} size={36} tone={skill.tone} />
                                            <div className="min-w-0 flex-1">
                                                <h3 className="text-foreground text-[15px] leading-tight font-bold">
                                                    {type.exam_part_name ?? type.name}
                                                </h3>
                                                <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs leading-snug">
                                                    {type.exam_part_task ?? t(`practice.format_hint_${presentation.key}`, presentation.hint)}
                                                </p>
                                                <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs font-semibold">
                                                    {type.exam_part_name ? (
                                                        <span className="text-sky-800 dark:text-sky-200">
                                                            {type.exam_part_source === 'officiel'
                                                                ? tr("Partie de l'épreuve")
                                                                : type.exam_part_source === 'architecture'
                                                                  ? tr("Partie de l'épreuve · reconstituée")
                                                                  : tr("Partie de l'épreuve · tâche reconstituée")}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">{tr("Exercice d'entraînement")}</span>
                                                    )}
                                                    {type.starter_available && (
                                                        <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-200">
                                                            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                            {t('practice.starter_badge', 'Prêt sans IA')}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                            {busy ? (
                                                <LoaderCircle
                                                    className="text-primary-texte h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
                                            )}
                                            <span className="sr-only">
                                                {busy
                                                    ? t('practice.preparing_drill', 'Préparation en cours…')
                                                    : t('practice.launch_drill', 'M’entraîner')}
                                            </span>
                                        </Link>
                                        {type.starter_available && (
                                            <button
                                                type="button"
                                                onClick={() => void downloadPack(type.id)}
                                                disabled={downloading !== null || downloaded[type.id] === true}
                                                aria-label={
                                                    downloaded[type.id]
                                                        ? t('practice.offline_ready', 'Disponible hors ligne')
                                                        : downloading === type.id
                                                          ? t('practice.offline_downloading', 'Téléchargement…')
                                                          : t('practice.offline_download', 'Télécharger hors ligne')
                                                }
                                                title={t('practice.offline_download', 'Télécharger hors ligne')}
                                                className="border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 focus-visible:ring-ring flex w-12 shrink-0 items-center justify-center border-l transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:opacity-70"
                                            >
                                                {downloaded[type.id] ? (
                                                    <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                                                ) : downloading === type.id ? (
                                                    <LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                                                ) : (
                                                    <Download className="h-5 w-5" aria-hidden="true" />
                                                )}
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                        {exerciseTypes.some((type) => type.starter_available) && (
                            <p className="text-muted-foreground mt-2 px-1 text-xs leading-snug">
                                {t(
                                    'practice.starter_hint',
                                    `Les formats « Prêt sans IA » proposent un entraînement général à ton niveau, avec correction. Une connexion à ${nomDuSiteCourant()} reste nécessaire ; ce ne sont pas des sujets officiels d’examen.`,
                                )}
                            </p>
                        )}
                    </section>
                )}
                <p role="status" aria-live="polite" className="text-muted-foreground min-h-5 text-center text-xs leading-relaxed">
                    {launching !== null
                        ? t('practice.preparing_drill_hint', 'Ton exercice arrive. La préparation peut prendre quelques instants.')
                        : t('practice.practice_tip', 'Le bon rythme, c’est celui que tu peux garder. Un exercice aujourd’hui, un autre demain.')}
                </p>
            </div>
        </AppLayout>
    );
}
