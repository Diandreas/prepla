import { ArrowLeft, Check, ChevronDown, LoaderCircle } from '@/components/prepla-icons';
import { studyCity } from '@/components/study-city';
import { ToolSkillIcon, ToolsSheet } from '@/components/tools-sheet';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { competence } from '@/lib/suivi';
import { nomDuType } from '@/lib/types-exercice';
import type { ExamRecord, ExamSection, ExerciseTypeRecord } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';

interface Props {
    exams: (ExamRecord & { sections: (ExamSection & { exercise_types: ExerciseTypeRecord[] })[] })[];
    targetExamId?: number | null;
    userLevel?: string | null;
}

const NIVEAUX = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const ORDRE_COMPETENCES = ['reading', 'listening', 'writing', 'speaking', 'grammar'];

type TypeAffiche = ExerciseTypeRecord & { section: string };

export default function Generator({ exams, targetExamId, userLevel }: Props) {
    const { t } = useT();
    const [examId, setExamId] = useState<number | null>(exams.some((e) => e.id === targetExamId) ? (targetExamId ?? null) : (exams[0]?.id ?? null));
    const [selectedTypeIds, setSelectedTypeIds] = useState<number[]>([]);
    const [difficulty, setDifficulty] = useState(userLevel && NIVEAUX.includes(userLevel) ? userLevel : 'B1');
    const [generating, setGenerating] = useState(false);

    const exam = exams.find((e) => e.id === examId);

    // Les types de l'examen, rangés par compétence.
    const parCompetence = useMemo(() => {
        const groupes = new Map<string, { types: TypeAffiche[]; sections: Set<string> }>();
        for (const section of exam?.sections ?? []) {
            for (const type of section.exercise_types ?? []) {
                const skill = String(type.skill_type || section.skill_type);
                const g = groupes.get(skill) ?? { types: [], sections: new Set<string>() };
                g.types.push({ ...type, section: section.name });
                g.sections.add(section.name);
                groupes.set(skill, g);
            }
        }
        return [...groupes.entries()].sort((a, b) => {
            const ia = ORDRE_COMPETENCES.indexOf(a[0]);
            const ib = ORDRE_COMPETENCES.indexOf(b[0]);
            return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
    }, [exam]);

    const [skill, setSkill] = useState<string | null>(null);
    const skillActive = parCompetence.some(([s]) => s === skill) ? skill : (parCompetence[0]?.[0] ?? null);
    const groupe = parCompetence.find(([s]) => s === skillActive)?.[1];

    function changerExamen(id: number) {
        setExamId(id);
        setSelectedTypeIds([]);
        setSkill(null);
    }

    function toggleType(id: number) {
        setSelectedTypeIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
    }

    function handleGenerate() {
        if (!examId || selectedTypeIds.length === 0 || generating) return;
        setGenerating(true);
        router.post(
            route('ai-tools.generator.store'),
            { exam_id: examId, exercise_type_ids: selectedTypeIds, difficulty },
            { onFinish: () => setGenerating(false) },
        );
    }

    const n = selectedTypeIds.length;
    const titreSection = 'text-foreground mb-2 px-1 text-[15px] leading-tight font-extrabold';
    const city = studyCity(exam?.language?.slug, exam?.slug);

    return (
        <AppLayout focusMode>
            <Head title={t('Créer des exercices')} />

            <header className="study-bar study-bar-tools border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                    <Link
                        href="/ai-tools"
                        aria-label={t('Retour aux outils IA')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ArrowLeft className="size-5" aria-hidden="true" />
                    </Link>
                    <h1 className="min-w-0 flex-1 truncate text-[17px] font-semibold">{t('Créer des exercices')}</h1>
                    <span className="size-11 shrink-0" aria-hidden="true" />
                </div>
            </header>

            <main
                className={`text-foreground mx-auto max-w-2xl space-y-4 px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] ${generating ? 'pointer-events-none opacity-60' : ''}`}
                aria-busy={generating}
            >
                {exams.length === 0 ? (
                    <p className="text-muted-foreground px-1 text-[15px]">{t('Aucun examen n’est disponible pour le moment.')}</p>
                ) : (
                    <>
                        <ToolsSheet
                            city={city}
                            heading={
                                <>
                                    <label htmlFor={exams.length > 1 ? 'gen-examen' : undefined} className="block text-xs font-semibold opacity-90">
                                        {t('Examen')}
                                    </label>
                                    {exams.length > 1 ? (
                                        <div className="relative -ms-1">
                                            <select
                                                id="gen-examen"
                                                value={examId ?? ''}
                                                onChange={(e) => changerExamen(Number(e.target.value))}
                                                disabled={generating}
                                                className="h-11 w-full cursor-pointer appearance-none truncate rounded-lg bg-transparent ps-1 pe-7 text-lg font-extrabold focus-visible:ring-2 focus-visible:outline-none sm:text-xl"
                                            >
                                                {exams.map((e) => (
                                                    <option key={e.id} value={e.id} className="bg-background text-foreground">
                                                        {e.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <ChevronDown
                                                className="pointer-events-none absolute end-1 top-1/2 size-5 -translate-y-1/2"
                                                aria-hidden="true"
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-lg! font-extrabold">{exam?.name}</p>
                                    )}
                                </>
                            }
                        >
                            <div className="p-2.5">
                                <p id="gen-niveau" className={titreSection}>
                                    {t('Niveau')}
                                </p>
                                <div role="radiogroup" aria-labelledby="gen-niveau" className="grid grid-cols-6 gap-1">
                                    {NIVEAUX.map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            role="radio"
                                            aria-checked={difficulty === d}
                                            onClick={() => setDifficulty(d)}
                                            disabled={generating}
                                            className={`appui focus-visible:ring-ring h-11 rounded-xl border-b-2 text-[15px] font-extrabold transition-colors focus-visible:ring-2 focus-visible:outline-none ${
                                                difficulty === d
                                                    ? 'bg-primary text-primary-foreground border-black/20 [.prepla-original_&]:bg-violet-700 [.prepla-original_&]:text-white'
                                                    : 'bg-muted text-foreground border-border hover:bg-primary/10'
                                            }`}
                                        >
                                            {d}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </ToolsSheet>

                        {/* 2. Compétence */}
                        <section>
                            <p id="gen-competence" className={titreSection}>
                                {t('Compétence')}
                            </p>
                            <div role="tablist" aria-labelledby="gen-competence" className="flex flex-wrap gap-1.5">
                                {parCompetence.map(([s, g]) => {
                                    const actif = s === skillActive;
                                    const choisis = g.types.filter((t) => selectedTypeIds.includes(t.id)).length;
                                    return (
                                        <button
                                            key={s}
                                            type="button"
                                            role="tab"
                                            aria-selected={actif}
                                            aria-controls="gen-types"
                                            onClick={() => setSkill(s)}
                                            disabled={generating}
                                            className={`focus-visible:ring-ring inline-flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none ${
                                                actif
                                                    ? 'border-primary bg-primary/10 ring-primary ring-1 [.prepla-original_&]:border-violet-500 [.prepla-original_&]:bg-violet-500/10 [.prepla-original_&]:ring-violet-500'
                                                    : 'border-border bg-background text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <ToolSkillIcon skill={s} size={28} />
                                            {t(competence(s) ?? s)}
                                            {choisis > 0 && (
                                                <span className="bg-primary text-primary-foreground grid size-5 place-items-center rounded-full text-xs font-bold tabular-nums">
                                                    {choisis}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* 3. Types de la compétence choisie */}
                        {groupe && (
                            <section
                                id="gen-types"
                                role="tabpanel"
                                aria-label={t('Types d’exercice : {competence}', { competence: t(competence(skillActive) ?? '') })}
                            >
                                <p className={titreSection}>{t('Types d’exercice')}</p>
                                <ul className="border-border divide-border bg-card divide-y overflow-hidden rounded-2xl border">
                                    {groupe.types.map((type) => {
                                        const coche = selectedTypeIds.includes(type.id);
                                        return (
                                            <li key={type.id}>
                                                <button
                                                    type="button"
                                                    role="checkbox"
                                                    aria-checked={coche}
                                                    onClick={() => toggleType(type.id)}
                                                    disabled={generating}
                                                    className="hover:bg-muted/50 aria-checked:bg-primary/10 focus-visible:ring-ring flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset [.prepla-original_&]:aria-checked:bg-violet-500/10"
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className={`grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors ${coche ? 'border-primary bg-primary text-primary-foreground [.prepla-original_&]:border-violet-700 [.prepla-original_&]:bg-violet-700 [.prepla-original_&]:text-white' : 'border-muted-foreground/40'}`}
                                                    >
                                                        {coche && <Check className="coche-pop size-4" strokeWidth={3} />}
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-[15px] leading-snug font-semibold">{t(nomDuType(type))}</span>
                                                        {groupe.sections.size > 1 && (
                                                            <span className="text-muted-foreground block truncate text-[13px]">{type.section}</span>
                                                        )}
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        )}
                    </>
                )}
            </main>

            {/* Le bouton principal, collé en bas, toujours visible. */}
            <nav className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl" aria-label={t('Créer')}>
                <div className="mx-auto max-w-2xl px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    <button
                        type="button"
                        data-action-principale
                        onClick={handleGenerate}
                        disabled={n === 0 || generating || !examId}
                        className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {generating ? (
                            <>
                                <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                                {t('Création en cours…')}
                            </>
                        ) : n === 0 ? (
                            t('Choisis au moins un type')
                        ) : n > 1 ? (
                            t('Générer {n} exercices', { n })
                        ) : (
                            t('Générer {n} exercice', { n })
                        )}
                    </button>
                </div>
            </nav>
        </AppLayout>
    );
}
