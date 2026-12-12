import { nomDuSiteCourant } from '@/lib/marque-courante';
import { ArtIcon } from '@/components/art-icon';
import AppLayout from '@/layouts/app-layout';
import { rememberOwner, savePack } from '@/lib/offline/db';
import type { ExamRecord, ExamSection, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Download, Info, LoaderCircle } from 'lucide-react';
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
            setDownloadError("Le téléchargement n'a pas abouti. Vérifie ta connexion, puis réessaie.");
        } finally {
            setDownloading(null);
        }
    };

    return (
        <AppLayout>
            <Head title={`${section.name} - ${exam.name}`} />
            <div className="studio-page mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
                <Link
                    href={route('practice.exam', exam.id)}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    {t('practice.back_to_skills', 'Toutes les compétences')}
                </Link>

                <section className="studio-hero border-border rounded-3xl border p-5 sm:p-7">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <ArtIcon name={skill.icon} size={72} tone={skill.tone} />
                        <div className="min-w-0">
                            <p className="studio-kicker text-muted-foreground mb-2 text-xs font-bold tracking-widest uppercase">{exam.name}</p>
                            <h1 className="text-foreground text-2xl font-black tracking-tight sm:text-3xl">{section.name}</h1>
                        </div>
                    </div>
                    <p className="hero-detail text-muted-foreground mt-4 max-w-xl text-sm leading-relaxed">
                        {t(
                            'practice.drills_intro',
                            'Choisis un format pour t’entraîner. Un exercice sera sélectionné pour toi, ou préparé s’il n’est pas encore disponible.',
                        )}
                    </p>
                    <div className="text-muted-foreground mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('practice.section_exercise_types', { count: exerciseTypes.length })}
                        </span>
                        {!['A0', 'A1', 'A2'].includes(learnerLevel) && section.time_limit != null && section.time_limit > 0 && (
                            <span className="inline-flex items-center gap-1.5">
                                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('practice.section_exam_duration', { minutes: section.time_limit, defaultValue: '{{minutes}} min à l’examen' })}
                            </span>
                        )}
                    </div>
                </section>

                {flash?.error && (
                    <div
                        role="alert"
                        className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                    >
                        <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <p>{flash.error}</p>
                    </div>
                )}

                {exerciseTypes.some((type) => type.starter_available) && (
                    <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-sm font-bold">{t('practice.starter_title', 'Des exercices prêts à lancer')}</p>
                            <p className="mt-1 text-xs leading-relaxed">
                                {t(
                                    'practice.starter_hint',
                                    `Les formats « Prêt sans IA » proposent un entraînement général à ton niveau, avec correction. Une connexion à ${nomDuSiteCourant()} reste nécessaire ; ce ne sont pas des sujets officiels d’examen.`,
                                )}
                            </p>
                        </div>
                    </div>
                )}

                {exerciseTypes.length === 0 ? (
                    <div className="studio-card border-border bg-card flex flex-col items-center rounded-3xl border px-6 py-10 text-center">
                        <ArtIcon name="courses" size={76} tone="blue" />
                        <h2 className="text-foreground mt-5 text-lg font-extrabold">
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
                            className="bg-primary text-primary-foreground mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
                        >
                            {t('practice.other_skill', 'Choisir une autre compétence')}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                ) : (
                    <section aria-labelledby="drill-formats-title">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 id="drill-formats-title" className="text-foreground text-lg font-extrabold">
                                {t('practice.exercise_formats', 'À toi de choisir')}
                            </h2>
                            <a
                                href="/telechargements"
                                className="text-primary focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-lg text-xs font-bold focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('practice.my_downloads', 'Mes téléchargements')}
                            </a>
                        </div>
                        {downloadError && (
                            <p
                                role="alert"
                                className="mb-3 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
                            >
                                {downloadError}
                            </p>
                        )}
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                            {exerciseTypes.map((type) => {
                                const presentation = exercisePresentation(type.component_key);
                                const busy = launching === type.id;
                                return (
                                    <div key={type.id} className="flex h-full min-w-0 flex-col gap-2">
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
                                            className={`studio-card group bg-card focus-visible:ring-ring flex h-full min-w-0 flex-col rounded-2xl border p-3 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:p-5 ${busy ? 'border-primary ring-primary/20 ring-1' : 'border-border hover:border-primary/50'} ${launching !== null && !busy ? 'opacity-60' : ''}`}
                                        >
                                            <div className="mb-4 flex items-center justify-between gap-3">
                                                <ArtIcon name={presentation.icon} size={52} tone={skill.tone} />
                                                {busy ? (
                                                    <LoaderCircle
                                                        className="text-primary h-5 w-5 animate-spin motion-reduce:animate-none"
                                                        aria-hidden="true"
                                                    />
                                                ) : (
                                                    <ArrowRight
                                                        className="text-muted-foreground h-4 w-4 transition-transform motion-safe:group-hover:translate-x-1"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </div>
                                            <h3 className="text-foreground text-sm leading-snug font-extrabold">
                                                {type.exam_part_name ?? type.name}
                                            </h3>
                                            {type.exam_part_name ? (
                                                <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-sky-100 px-2 py-1 text-[10px] font-bold text-sky-900 dark:bg-sky-900/50 dark:text-sky-100">
                                                    {type.exam_part_source === 'officiel'
                                                        ? "Partie de l'épreuve"
                                                        : type.exam_part_source === 'architecture'
                                                          ? "Partie de l'épreuve · reconstituée"
                                                          : "Partie de l'épreuve · tâche reconstituée"}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground mt-2 inline-flex w-fit items-center rounded-full border px-2 py-1 text-[10px] font-bold">
                                                    Exercice d'entraînement
                                                </span>
                                            )}
                                            {type.starter_available && (
                                                <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100">
                                                    <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                    {t('practice.starter_badge', 'Prêt sans IA')}
                                                </span>
                                            )}
                                            <p className="text-muted-foreground mt-2 flex-1 text-xs leading-relaxed">
                                                {type.exam_part_task ?? t(`practice.format_hint_${presentation.key}`, presentation.hint)}
                                            </p>
                                            <span className="text-primary mt-4 text-xs font-bold">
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
                                                className="border-border text-muted-foreground hover:border-primary/50 focus-visible:ring-ring inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-70"
                                            >
                                                {downloaded[type.id] ? (
                                                    <>
                                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        {t('practice.offline_ready', 'Disponible hors ligne')}
                                                    </>
                                                ) : downloading === type.id ? (
                                                    <>
                                                        <LoaderCircle
                                                            className="h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none"
                                                            aria-hidden="true"
                                                        />
                                                        {t('practice.offline_downloading', 'Téléchargement…')}
                                                    </>
                                                ) : (
                                                    <>
                                                        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        {t('practice.offline_download', 'Télécharger hors ligne')}
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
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
