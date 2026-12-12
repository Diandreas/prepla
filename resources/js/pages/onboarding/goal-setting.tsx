import { Illustration } from '@/components/illustration';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import OnboardingLayout from '@/layouts/onboarding-layout';
import { useMemo, useState } from 'react';
import * as Flags from 'country-flag-icons/react/3x2';
import type { ExamWithLanguage, FicheCecrl, UserProfile } from '@/types';

function Icon({ name, size = 20, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain', ...style }} />;
}

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map(c => c.codePointAt(0)! - 0x1F1E6);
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
    const [targetScore, setTargetScore] = useState<string>(
        profile?.target_score?.toString() ?? ''
    );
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

    function handleSubmit() {
        router.post(route('onboarding.goal.store'), {
            target_score: targetScore ? parseInt(targetScore) : null,
            exam_date: examDate || null,
            current_level: currentLevel,
        });
    }

    return (
        <OnboardingLayout title="Définis ton objectif" step={3}>
            <div className="space-y-4 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Premium exam badge */}
                {exam && (
                    <div className="flex justify-center animate-in fade-in zoom-in-95 duration-700">
                        <div className="inline-flex items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-5 py-2.5 shadow-sm">
                            <FlagImg flag={exam.language.flag} size={32} />
                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-foreground">{exam.name}</span>
                                <span className="text-xs text-muted-foreground">{exam.language.name}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Header */}
                <div className="text-center animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100">
                    <Illustration src="/illustrations/onboarding/objectif.webp" alt="" size={104} className="mb-3 hidden sm:inline-block" />
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Définis ton objectif</h1>
                    <p className="mt-1 text-sm text-muted-foreground sm:mt-2 sm:text-base">
                        {exam
                            ? `Préparation pour ${exam.name} (${exam.language.name})`
                            : 'Parle-nous de tes objectifs'}
                    </p>
                </div>

                {/* Form card */}
                <div className="mx-auto max-w-md animate-in fade-in slide-in-from-bottom-3 duration-500 delay-200">
                    <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-lg shadow-black/5 space-y-5 sm:p-6 sm:space-y-6">
                        {exam?.max_score && (
                            <div className="space-y-2">
                                <Label htmlFor="target-score" className="flex items-center gap-2">
                                    <Icon name="target" size={16} className="text-primary" />
                                    Score visé (max {exam.max_score})
                                </Label>
                                <Input
                                    id="target-score"
                                    type="number"
                                    min={0}
                                    max={exam.max_score}
                                    placeholder={`ex. ${Math.round(exam.max_score * 0.7)}`}
                                    value={targetScore}
                                    onChange={(e) => setTargetScore(e.target.value)}
                                />
                                {/* Score progress indicator */}
                                {targetScore && (
                                    <div className="space-y-1 animate-in fade-in duration-300">
                                        <div className="flex justify-between text-xs text-muted-foreground">
                                            <span>0</span>
                                            <span className="font-medium text-foreground">
                                                {targetScore} / {exam.max_score}
                                            </span>
                                            <span>{exam.max_score}</span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500 ease-out"
                                                style={{ width: `${scorePercentage}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="space-y-3">
                            <Label className="flex items-center gap-2">
                                <Icon name="lightbulb" size={16} className="text-primary" />
                                Quel est ton niveau actuel ?
                            </Label>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
                                {[
                                    { id: 'A0', label: "Je n'ai jamais étudié cette langue", sens: 'On partira vraiment du début.', icon: 'sparkles' },
                                    ...(niveauxProposes.length > 0 ? niveauxProposes : ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).map((n) => ({
                                        id: n,
                                        label: `Niveau ${n}`,
                                        // Le nom officiel de la fiche CECRL (« Seuil », « Autonome »…).
                                        sens: niveauCecrl(n)?.nom ?? SENS_DES_NIVEAUX[n] ?? '',
                                        icon: 'writing',
                                    })),
                                    { id: 'TEST', label: "Je ne sais pas, faites-moi passer le test", sens: 'Une dizaine de minutes, et on situe ton niveau.', icon: 'file-edit' }
                                ].map((choice) => (
                                    <button
                                        key={choice.id}
                                        type="button"
                                        onClick={() => setCurrentLevel(choice.id)}
                                        className={`flex items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-all sm:p-3 ${choice.id === 'A0' || choice.id === 'TEST' ? 'col-span-2 sm:col-span-1' : ''} ${
                                            currentLevel === choice.id 
                                            ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                                            : 'border-border/50 hover:border-border hover:bg-muted/50'
                                        }`}
                                    >
                                        <div className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:flex ${
                                            currentLevel === choice.id ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                                        }`}>
                                            <Icon name={choice.icon} size={20} style={{ filter: currentLevel === choice.id ? 'brightness(0) invert(1)' : '' }} />
                                        </div>
                                        <span className="min-w-0 flex-1">
                                            <span className={`block text-sm font-bold ${currentLevel === choice.id ? 'text-primary' : 'text-foreground'}`}>
                                                {choice.label}
                                            </span>
                                            {choice.sens && (
                                                <span className="text-muted-foreground mt-0.5 block text-[11px] leading-snug sm:text-xs">{choice.sens}</span>
                                            )}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            {/* Verifier son choix : ce que sait faire un apprenant de ce
                                niveau, selon la fiche CECRL de reference. */}
                            {(() => {
                                const n = niveauCecrl(currentLevel ?? '');
                                if (!n) return null;
                                return (
                                    <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs leading-snug" role="status">
                                        <p className="font-bold text-foreground">
                                            {n.code} · {n.nom} — à ce niveau, on…
                                        </p>
                                        <ul className="mt-1.5 space-y-1 text-muted-foreground">
                                            <li><strong className="text-foreground">Comprend :</strong> {n.comprendre}</li>
                                            <li><strong className="text-foreground">Parle :</strong> {n.parler}</li>
                                            <li><strong className="text-foreground">Écrit :</strong> {n.ecrire}</li>
                                        </ul>
                                        {/* Nouvel onglet : l'onboarding en cours n'est pas perdu. */}
                                        <a href={`${route('niveaux')}#${n.code}`} target="_blank" rel="noopener" className="mt-1.5 inline-block font-semibold text-primary underline underline-offset-2">
                                            Comparer les six niveaux
                                        </a>
                                    </div>
                                );
                            })()}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="exam-date" className="flex items-center gap-2">
                                <Icon name="calendar-days" size={16} className="text-primary" />
                                Date d'examen (optionnel)
                            </Label>
                            <Input
                                id="exam-date"
                                type="date"
                                lang="fr-FR"
                                value={examDate}
                                onChange={(e) => setExamDate(e.target.value)}
                            />
                            {daysRemaining !== null ? (
                                <p className="text-xs font-medium text-primary animate-in fade-in duration-300">
                                    {daysRemaining === 0
                                        ? "C'est aujourd'hui !"
                                        : daysRemaining === 1
                                          ? '1 jour restant'
                                          : `${daysRemaining} jours restants`}
                                </p>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Nous créerons un programme d'étude adapté à ton calendrier
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Motivational tip box */}
                <div className="mx-auto hidden max-w-md animate-in fade-in slide-in-from-bottom-2 duration-500 delay-300 sm:block">
                    <div className="flex items-start gap-3 rounded-xl border border-amber-200/60 bg-amber-50/50 p-4 dark:border-amber-500/20 dark:bg-amber-950/20">
                        <Icon name="lightbulb" size={20} className="mt-0.5 shrink-0 text-amber-500" />
                        <p className="text-sm text-amber-900 dark:text-amber-200/90">
                            Une date d’examen nous sert à répartir ton travail jusqu’au jour J.
                        </p>
                    </div>
                </div>

                {/* Navigation */}
                <div className="sticky bottom-0 -mx-4 flex justify-between gap-3 bg-gradient-to-t from-background via-background to-transparent px-4 pt-4 pb-3 sm:static sm:mx-0 sm:bg-none sm:p-0">
                    <Button
                        variant="outline"
                        onClick={() => router.get(route('onboarding.exam'))}
                    >
                        &larr; Retour
                    </Button>
                    <Button
                        size="lg"
                        onClick={handleSubmit}
                        className="bg-gradient-to-r from-primary to-primary/85 font-semibold shadow-md"
                    >
                        Continuer &rarr;
                    </Button>
                </div>
            </div>
        </OnboardingLayout>
    );
}
