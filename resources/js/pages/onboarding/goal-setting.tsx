import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import OnboardingLayout, { choiceClass, OnboardingCta, OnboardingTitle } from '@/layouts/onboarding-layout';
import type { ExamWithLanguage, FicheCecrl, UserProfile } from '@/types';
import { router, usePage } from '@inertiajs/react';
import * as Flags from 'country-flag-icons/react/3x2';
import { useMemo, useState } from 'react';

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map((c) => c.codePointAt(0)! - 0x1f1e6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImg({ flag, size = 24 }: { flag: string; size?: number }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) return <FlagComponent style={{ width: size, borderRadius: 2 }} />;
    return <span style={{ fontSize: '1.5rem' }}>{flag}</span>;
}

interface Props {
    exam: ExamWithLanguage | null;
    profile: UserProfile | null;
    /** Les niveaux que cet examen propose vraiment. */
    niveauxProposes?: string[];
    /** La fiche CECRL de reference (config/cecrl.php). */
    cecrl?: FicheCecrl;
}

/**
 * Ce que chaque niveau veut dire, sans jargon.
 *
 * « A2 » ne dit rien a quelqu'un qui decouvre les examens de langue, et
 * « je peux communiquer simplement » ne dit rien a quelqu'un qui sait deja
 * qu'il est B2. Les deux sont donc affiches ensemble.
 */
const SENS_DES_NIVEAUX: Record<string, string> = {
    A1: 'Je comprends et j’utilise des expressions simples du quotidien.',
    A2: 'Je me débrouille dans les situations courantes : courses, trajets, travail.',
    B1: 'Je peux tenir une conversation et raconter un événement.',
    B2: 'Je discute avec aisance et je défends un point de vue.',
    C1: 'Je m’exprime couramment sur des sujets complexes.',
    C2: 'Je comprends tout sans effort et je nuance ce que je dis.',
};

export default function GoalSetting({ exam, profile, niveauxProposes = [], cecrl }: Props) {
    const niveauCecrl = (code: string) => cecrl?.niveaux.find((n) => n.code === code);
    const [targetScore, setTargetScore] = useState<string>(profile?.target_score?.toString() ?? '');
    const [examDate, setExamDate] = useState<string>(profile?.exam_date ?? '');
    const [currentLevel, setCurrentLevel] = useState<string | null>(null);

    const scorePercentage = useMemo(() => {
        if (!exam?.max_score || !targetScore) return 0;
        const score = parseInt(targetScore);
        if (isNaN(score)) return 0;
        return Math.min(100, Math.max(0, (score / exam.max_score) * 100));
    }, [targetScore, exam?.max_score]);

    const daysRemaining = useMemo(() => {
        if (!examDate) return null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const target = new Date(examDate);
        const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return diff >= 0 ? diff : null;
    }, [examDate]);

    const [ecran, setEcran] = useState<'niveau' | 'objectif'>('niveau');
    const errors = (usePage().props.errors ?? {}) as Record<string, string | undefined>;
    // La date doit etre posterieure a aujourd'hui (validation serveur « after:today »).
    const demain = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }, []);
    const [submitting, setSubmitting] = useState(false);

    function handleSubmit() {
        if (submitting) return;
        setSubmitting(true);
        router.post(
            route('onboarding.goal.store'),
            {
                target_score: targetScore ? parseInt(targetScore) : null,
                exam_date: examDate || null,
                current_level: currentLevel,
            },
            { preserveState: true, preserveScroll: true, onFinish: () => setSubmitting(false) },
        );
    }

    const niveaux = niveauxProposes.length > 0 ? niveauxProposes : ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const ligne = (id: string, label: string, sens: string) => (
        <button
            key={id}
            type="button"
            aria-pressed={currentLevel === id}
            onClick={() => setCurrentLevel(id)}
            className={choiceClass(currentLevel === id, 'col-span-2 flex min-h-14 items-center px-3.5 py-2')}
        >
            <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{label}</span>
                <span className="text-muted-foreground block text-[13px] leading-snug">{sens}</span>
            </span>
        </button>
    );

    return (
        <OnboardingLayout
            title="Définis ton objectif"
            step={3}
            backHref={ecran === 'niveau' ? route('onboarding.exam') : undefined}
            onBack={ecran === 'objectif' ? () => setEcran('niveau') : undefined}
            progress={ecran === 'niveau' ? 0.35 : 0.8}
            screenKey={ecran}
            footer={
                ecran === 'niveau' ? (
                    <OnboardingCta onClick={() => setEcran('objectif')} disabled={!currentLevel}>
                        Continuer
                    </OnboardingCta>
                ) : (
                    <OnboardingCta onClick={handleSubmit} disabled={submitting} loading={submitting}>
                        {targetScore || examDate ? 'Continuer' : 'Continuer sans objectif'}
                    </OnboardingCta>
                )
            }
        >
            {ecran === 'niveau' ? (
                <>
                    <OnboardingTitle
                        mascotte="/illustrations/prepla-guide/reflechit.webp"
                        title="Quel est ton niveau actuel ?"
                        hint={exam ? `Pour le ${exam.name}. Choisis ce qui te ressemble le plus.` : 'Choisis ce qui te ressemble le plus.'}
                    />
                    <div className="grid grid-cols-2 gap-2">
                        {ligne('TEST', 'Je ne sais pas, fais-moi passer le test', 'Une dizaine de minutes, et on situe ton niveau.')}
                        {ligne('A0', "Je n'ai jamais étudié cette langue", 'On partira vraiment du début.')}
                        {niveaux.map((n) => {
                            // Le nom officiel de la fiche CECRL (« Seuil », « Autonome »…).
                            const nom = niveauCecrl(n)?.nom;
                            return (
                                <button
                                    key={n}
                                    type="button"
                                    aria-pressed={currentLevel === n}
                                    onClick={() => setCurrentLevel(n)}
                                    title={SENS_DES_NIVEAUX[n] ?? ''}
                                    className={choiceClass(currentLevel === n, 'flex min-h-14 flex-col justify-center px-3 py-2')}
                                >
                                    <span className="block text-[15px] font-semibold">
                                        Niveau {n}
                                        {nom && <span className="text-muted-foreground font-medium"> · {nom}</span>}
                                    </span>
                                    {SENS_DES_NIVEAUX[n] && (
                                        <span className="text-muted-foreground line-clamp-2 block text-[12px] leading-snug">
                                            {SENS_DES_NIVEAUX[n]}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Verifier son choix : ce que sait faire un apprenant de ce
                        niveau, selon la fiche CECRL de reference. */}
                    {(() => {
                        const n = niveauCecrl(currentLevel ?? '');
                        if (!n) return null;
                        return (
                            <div className="border-primary/30 bg-primary/5 mt-3 rounded-xl border p-3 text-[13px] leading-snug" role="status">
                                <p className="text-foreground font-bold">
                                    {n.code} · {n.nom} — à ce niveau, on…
                                </p>
                                <ul className="text-muted-foreground mt-1.5 space-y-1">
                                    <li>
                                        <strong className="text-foreground">Comprend :</strong> {n.comprendre}
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Parle :</strong> {n.parler}
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Écrit :</strong> {n.ecrire}
                                    </li>
                                </ul>
                                {/* Nouvel onglet : l'onboarding en cours n'est pas perdu. */}
                                <a
                                    href={`${route('niveaux')}#${n.code}`}
                                    target="_blank"
                                    rel="noopener"
                                    className="text-primary mt-1.5 inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                                >
                                    Comparer les six niveaux
                                </a>
                            </div>
                        );
                    })()}
                </>
            ) : (
                <>
                    {exam && (
                        <div className="bg-muted mb-3 inline-flex items-center gap-2 self-start rounded-full px-3 py-1.5 text-[13px] font-semibold">
                            <FlagImg flag={exam.language.flag} size={20} />
                            {exam.name}
                        </div>
                    )}
                    <OnboardingTitle
                        mascotte="/illustrations/onboarding/objectif.webp"
                        title="Ton objectif"
                        hint="Facultatif : on répartit ton travail jusqu’au jour J."
                    />
                    <div className="space-y-5">
                        {exam?.max_score && (
                            <div className="space-y-2">
                                <Label htmlFor="target-score" className="text-[15px]">
                                    Score visé <span className="text-muted-foreground font-normal">(sur {exam.max_score})</span>
                                </Label>
                                <Input
                                    id="target-score"
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={exam.max_score}
                                    placeholder={`ex. ${Math.round(exam.max_score * 0.7)}`}
                                    value={targetScore}
                                    onChange={(e) => setTargetScore(e.target.value)}
                                    className="dark:bg-card h-12 rounded-xl bg-white text-base md:text-base"
                                    aria-invalid={!!errors.target_score}
                                />
                                {errors.target_score && <p className="text-destructive text-[13px] font-medium">{errors.target_score}</p>}
                                {targetScore && (
                                    <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                        <div
                                            className="bg-primary h-full rounded-full transition-[width] duration-300"
                                            style={{ width: `${scorePercentage}%` }}
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="exam-date" className="text-[15px]">
                                Date de l’examen
                            </Label>
                            <Input
                                id="exam-date"
                                type="date"
                                lang="fr-FR"
                                min={demain}
                                aria-invalid={!!errors.exam_date}
                                value={examDate}
                                onChange={(e) => setExamDate(e.target.value)}
                                className="dark:bg-card h-12 rounded-xl bg-white text-base md:text-base"
                            />
                            {errors.exam_date && <p className="text-destructive text-[13px] font-medium">{errors.exam_date}</p>}
                            <p className={`text-[13px] ${daysRemaining !== null ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                                {daysRemaining === null
                                    ? 'Pas encore de date ? Laisse vide.'
                                    : daysRemaining === 0
                                      ? "C'est aujourd'hui !"
                                      : daysRemaining === 1
                                        ? '1 jour restant'
                                        : `${daysRemaining} jours restants`}
                            </p>
                        </div>
                    </div>
                </>
            )}
        </OnboardingLayout>
    );
}
