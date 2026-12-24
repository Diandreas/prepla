import { router, usePage } from '@inertiajs/react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import OnboardingLayout, { choiceClass, OnboardingCta, OnboardingTitle } from '@/layouts/onboarding-layout';
import { useMemo, useState } from 'react';
import * as Flags from 'country-flag-icons/react/3x2';
import type { ExamWithLanguage, FicheCecrl, UserProfile } from '@/types';
import { useT } from '@/lib/i18n/traduire';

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
    A1: 'J’utilise des expressions simples.',
    A2: 'Je me débrouille au quotidien.',
    B1: 'Je tiens une conversation simple.',
    B2: 'Je discute et je défends un avis.',
    C1: 'Je parle couramment de sujets complexes.',
    C2: 'Je comprends tout et je nuance.',
};

/** Une couleur par palier (A, B, C), le texte reste lisible en clair et en sombre. */
const TEINTES: Record<string, string> = {
    A: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100',
    B: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100',
    C: 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-100',
};

export default function GoalSetting({ exam, profile, niveauxProposes = [], cecrl }: Props) {
    const niveauCecrl = (code: string) => cecrl?.niveaux.find((n) => n.code === code);
    const { t, locale } = useT();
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
    // Une ligne par choix : pastille, nom, une phrase. Une seule colonne pour que
    // rien ne soit coupe et que toutes les lignes aient la meme hauteur.
    const ligne = (id: string, pastille: string, teinte: string, label: string, sens: string) => (
        <button
            key={id}
            type="button"
            aria-pressed={currentLevel === id}
            onClick={() => setCurrentLevel(id)}
            className={choiceClass(currentLevel === id, 'flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left [@media(max-height:760px)]:min-h-14 [@media(max-height:760px)]:py-1.5')}
        >
            <span aria-hidden="true" className={`grid h-10 w-11 shrink-0 place-items-center rounded-lg text-[15px] font-black ${teinte}`}>
                {pastille}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-semibold">{label}</span>
                <span className="text-muted-foreground block text-[14px] leading-snug">{sens}</span>
            </span>
        </button>
    );

    return (
        <OnboardingLayout
            title={t('Définis ton objectif')}
            step={3}
            backHref={ecran === 'niveau' ? route('onboarding.exam') : undefined}
            onBack={ecran === 'objectif' ? () => setEcran('niveau') : undefined}
            progress={ecran === 'niveau' ? 0.35 : 0.8}
            screenKey={ecran}
            footer={
                ecran === 'niveau' ? (
                    <OnboardingCta onClick={() => setEcran('objectif')} disabled={!currentLevel}>
                        {t('Continuer')}
                    </OnboardingCta>
                ) : (
                    <OnboardingCta onClick={handleSubmit} disabled={submitting} loading={submitting}>
                        {targetScore || examDate ? t('Continuer') : t('Continuer sans objectif')}
                    </OnboardingCta>
                )
            }
        >
            {ecran === 'niveau' ? (
                <>
                    <OnboardingTitle
                        page="tools"
                        mascotte="/illustrations/prepla-guide/reflechit.webp"
                        title={t('Quel est ton niveau actuel ?')}
                        hint={exam ? t('Pour le {examen}. Choisis ce qui te ressemble le plus.', { examen: exam.name }) : t('Choisis ce qui te ressemble le plus.')}
                    />
                    <div className="flex flex-col gap-2 [@media(max-height:760px)]:gap-1.5">
                        {ligne('TEST', '?', 'bg-muted text-foreground', t('Je ne sais pas : fais-moi le test'), t('Dix minutes pour situer ton niveau.'))}
                        {ligne('A0', '0', 'bg-muted text-foreground', t("Je n'ai jamais étudié cette langue"), t('On partira vraiment du début.'))}
                        {niveaux.map((n) => {
                            // Le nom officiel de la fiche CECRL (« Seuil », « Autonome »…).
                            const nom = niveauCecrl(n)?.nom;
                            return ligne(n, n, TEINTES[n.charAt(0)] ?? 'bg-muted text-foreground', nom ? `${n} · ${nom}` : t('Niveau {niveau}', { niveau: n }), SENS_DES_NIVEAUX[n] ? t(SENS_DES_NIVEAUX[n]) : '');
                        })}
                    </div>

                    {/* Verifier son choix : ce que sait faire un apprenant de ce
                        niveau, selon la fiche CECRL de reference. */}
                    {(() => {
                        const n = niveauCecrl(currentLevel ?? '');
                        if (!n) return null;
                        return (
                            <div className="mt-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-[14px] leading-snug" role="status">
                                <p className="font-bold text-foreground">
                                    {n.code} · {n.nom} — {t('à ce niveau, on…')}
                                </p>
                                <ul className="mt-1.5 space-y-1 text-muted-foreground">
                                    <li><strong className="text-foreground">{t('Comprend :')}</strong> {n.comprendre}</li>
                                    <li><strong className="text-foreground">{t('Parle :')}</strong> {n.parler}</li>
                                    <li><strong className="text-foreground">{t('Écrit :')}</strong> {n.ecrire}</li>
                                </ul>
                                {/* Nouvel onglet : l'onboarding en cours n'est pas perdu. */}
                                <a href={`${route('niveaux')}#${n.code}`} target="_blank" rel="noopener" className="mt-1.5 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-2">
                                    {t('Comparer les six niveaux')}
                                </a>
                            </div>
                        );
                    })()}
                </>
            ) : (
                <>
                    {exam && (
                        <div className="mb-3 inline-flex items-center gap-2 self-start rounded-full bg-muted px-3 py-1.5 text-[13px] font-semibold">
                            <FlagImg flag={exam.language.flag} size={20} />
                            {exam.name}
                        </div>
                    )}
                    <OnboardingTitle page="tools" mascotte="/illustrations/onboarding/objectif.webp" title={t('Ton objectif')} hint={t('Facultatif : on répartit ton travail jusqu’au jour J.')} />
                    <div className="space-y-5">
                        {exam?.max_score && (
                            <div className="space-y-2">
                                <Label htmlFor="target-score" className="text-[15px]">
                                    {t('Score visé')} <span className="font-normal text-muted-foreground">{t('(sur {max})', { max: exam.max_score })}</span>
                                </Label>
                                <Input
                                    id="target-score"
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={exam.max_score}
                                    placeholder={t('ex. {n}', { n: Math.round(exam.max_score * 0.7) })}
                                    value={targetScore}
                                    onChange={(e) => setTargetScore(e.target.value)}
                                    className="h-12 rounded-xl bg-white text-base md:text-base dark:bg-card"
                                    aria-invalid={!!errors.target_score}
                                />
                                {errors.target_score && <p className="text-[13px] font-medium text-destructive">{errors.target_score}</p>}
                                {targetScore && (
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                        <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${scorePercentage}%` }} />
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="exam-date" className="text-[15px]">
                                {t('Date de l’examen')}
                            </Label>
                            <Input
                                id="exam-date"
                                type="date"
                                lang={locale}
                                min={demain}
                                aria-invalid={!!errors.exam_date}
                                value={examDate}
                                onChange={(e) => setExamDate(e.target.value)}
                                className="h-12 rounded-xl bg-white text-base md:text-base dark:bg-card"
                            />
                            {errors.exam_date && <p className="text-[13px] font-medium text-destructive">{errors.exam_date}</p>}
                            <p className={`text-[13px] ${daysRemaining !== null ? 'font-medium text-primary' : 'text-muted-foreground'}`}>
                                {daysRemaining === null
                                    ? t('Pas encore de date ? Laisse vide.')
                                    : daysRemaining === 0
                                      ? t("C'est aujourd'hui !")
                                      : daysRemaining === 1
                                        ? t('1 jour restant')
                                        : t('{n} jours restants', { n: daysRemaining })}
                            </p>
                        </div>
                    </div>
                </>
            )}
        </OnboardingLayout>
    );
}
