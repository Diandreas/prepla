import OnboardingLayout, { choiceClass, OnboardingCta, OnboardingTitle } from '@/layouts/onboarding-layout';
import type { ExamRecord, LanguageWithExams } from '@/types';
import { router } from '@inertiajs/react';
import { useState } from 'react';

import * as Flags from 'country-flag-icons/react/3x2';

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map((c) => c.codePointAt(0)! - 0x1f1e6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImage({ flag }: { flag: string }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) {
        return <FlagComponent style={{ width: 36, borderRadius: 4, boxShadow: '0 0 0 1px rgba(0,0,0,0.06)' }} />;
    }
    return <span style={{ fontSize: '1.6rem' }}>{flag}</span>;
}

interface Props {
    languages: LanguageWithExams[];
}

/** « de » ou « d’ » selon l'initiale : « examen d’allemand », pas « de Allemand ». */
function article(langue: string): string {
    return /^[aeiouyàâéèêëîïôöûü]/i.test(langue.trim()) ? 'd’' : 'de ';
}

/** Le nom de la langue en francais, quelle que soit la graphie en base (« English »). */
const NOMS_FR: Record<string, string> = {
    english: 'anglais',
    french: 'français',
    german: 'allemand',
    spanish: 'espagnol',
    italian: 'italien',
    chinese: 'chinois',
};
function nomFr(langue: LanguageWithExams): string {
    return NOMS_FR[langue.slug] ?? langue.name.toLocaleLowerCase('fr');
}
function nomFrMajuscule(langue: LanguageWithExams): string {
    const n = nomFr(langue);
    return n.charAt(0).toLocaleUpperCase('fr') + n.slice(1);
}
/** « l’anglais », « le chinois ». */
function avecArticle(langue: LanguageWithExams): string {
    const n = nomFr(langue);
    return /^[aeiouyàâéèêëîïôöûüh]/i.test(n) ? `l’${n}` : `le ${n}`;
}

/*
 * « JE NE SAIS PAS QUEL EXAMEN PASSER »
 *
 * Beaucoup d'inscrits savent POURQUOI ils apprennent (etudes, travail, vivre
 * dans le pays) mais pas quel examen le prouve. On leur demande la raison, on
 * conseille l'examen qui y repond, et le parcours se construit sur lui comme
 * pour les autres. L'eleve peut toujours en changer ensuite.
 *
 * Pour chaque langue et chaque raison : les examens a proposer, par ordre de
 * preference. Le premier que l'instance (ou le centre) propose gagne ; a defaut,
 * le premier examen de la langue.
 */
type Raison = 'etudes' | 'travail' | 'pays' | 'progresser';

const RAISONS: { cle: Raison; titre: string; detail: string }[] = [
    { cle: 'etudes', titre: 'Faire des études', detail: 'Université, école, bourse' },
    { cle: 'travail', titre: 'Travailler', detail: 'Emploi, CV, entreprise' },
    { cle: 'pays', titre: 'Vivre dans le pays', detail: 'Visa, résidence, nationalité' },
    { cle: 'progresser', titre: 'Juste progresser', detail: 'Un diplôme reconnu, à mon rythme' },
];

const CONSEILS: Record<string, Record<Raison, string[]>> = {
    english: { etudes: ['ielts', 'toefl'], travail: ['ielts', 'cambridge'], pays: ['ielts'], progresser: ['cambridge', 'ielts'] },
    french: { etudes: ['delf-dalf', 'tcf'], travail: ['delf-dalf', 'tef'], pays: ['tcf', 'tef'], progresser: ['delf-dalf'] },
    german: { etudes: ['testdaf', 'goethe'], travail: ['goethe', 'telc'], pays: ['telc', 'goethe'], progresser: ['goethe'] },
    spanish: { etudes: ['dele', 'siele'], travail: ['siele', 'dele'], pays: ['dele'], progresser: ['dele'] },
    italian: { etudes: ['cils', 'celi'], travail: ['celi', 'cils'], pays: ['cils', 'celi'], progresser: ['cils', 'celi'] },
    chinese: { etudes: ['hsk'], travail: ['hsk'], pays: ['hsk'], progresser: ['hsk'] },
};

const POURQUOI: Record<string, string> = {
    ielts: 'le plus demandé par les universités, les employeurs et les services d’immigration',
    toefl: 'très demandé par les universités, surtout aux États-Unis',
    cambridge: 'un diplôme valable à vie, qui atteste ton niveau',
    'delf-dalf': 'un diplôme officiel valable à vie, accepté par les universités françaises',
    tcf: 'le test demandé pour la nationalité, la carte de résident et l’immigration au Canada',
    tef: 'accepté pour l’immigration au Canada et au Québec',
    testdaf: 'le test demandé par les universités allemandes',
    goethe: 'le diplôme d’allemand le plus connu, valable à vie',
    telc: 'accepté pour le visa, le séjour et la naturalisation en Allemagne',
    osd: 'reconnu en Autriche, en Allemagne et en Suisse',
    dele: 'le diplôme officiel d’espagnol, valable à vie (le DELE A2 est demandé pour la nationalité espagnole)',
    siele: 'un test en ligne rapide, résultats en quelques semaines',
    cils: 'reconnu par l’État italien, accepté pour la nationalité (niveau B1)',
    celi: 'reconnu par l’État italien, apprécié des employeurs',
    hsk: 'le test officiel de chinois, demandé par les universités chinoises',
};

function examenConseille(langue: LanguageWithExams, raison: Raison): ExamRecord | null {
    const ordre = CONSEILS[langue.slug]?.[raison] ?? [];
    for (const slug of ordre) {
        const trouve = langue.exams.find((e) => e.slug === slug);
        if (trouve) return trouve;
    }
    return langue.exams[0] ?? null;
}

type Ecran = 'langue' | 'examen' | 'raison';

export default function ExamSelect({ languages }: Props) {
    const [selectedLanguage, setSelectedLanguage] = useState<LanguageWithExams | null>(null);
    const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
    const [indecis, setIndecis] = useState(false);
    const [raison, setRaison] = useState<Raison | null>(null);
    const [ecran, setEcran] = useState<Ecran>('langue');
    const [submitting, setSubmitting] = useState(false);

    const conseil = selectedLanguage && raison ? examenConseille(selectedLanguage, raison) : null;
    const examId = indecis ? (conseil?.id ?? null) : selectedExamId;

    function choisirLangue(lang: LanguageWithExams) {
        if (selectedLanguage?.id !== lang.id) {
            setSelectedExamId(null);
            setIndecis(false);
            setRaison(null);
        }
        setSelectedLanguage(lang);
        // Un seul choix possible : on passe directement a la question suivante.
        window.setTimeout(() => setEcran('examen'), 120);
    }

    function handleSubmit() {
        if (!examId || submitting) return;
        setSubmitting(true);
        router.post(
            route('onboarding.exam.store'),
            {
                exam_id: examId,
                ...(indecis && raison ? { raison } : {}),
            },
            { onFinish: () => setSubmitting(false) },
        );
    }

    const retour =
        ecran === 'raison'
            ? () => {
                  setIndecis(false);
                  setRaison(null);
                  setEcran('examen');
              }
            : ecran === 'examen'
              ? () => setEcran('langue')
              : undefined;

    const langueMin = selectedLanguage ? nomFr(selectedLanguage) : '';

    const footer =
        ecran === 'langue' ? (
            <OnboardingCta onClick={() => setEcran('examen')} disabled={!selectedLanguage}>
                Continuer
            </OnboardingCta>
        ) : ecran === 'examen' ? (
            <OnboardingCta onClick={handleSubmit} disabled={!selectedExamId || submitting} loading={submitting}>
                Continuer
            </OnboardingCta>
        ) : (
            <OnboardingCta onClick={handleSubmit} disabled={!conseil || submitting} loading={submitting}>
                {conseil ? `Continuer avec le ${conseil.name}` : 'Continuer'}
            </OnboardingCta>
        );

    return (
        <OnboardingLayout
            title="Choisis ton examen"
            step={2}
            backHref={ecran === 'langue' ? route('onboarding.native-language') : undefined}
            onBack={retour}
            progress={ecran === 'langue' ? 0.2 : ecran === 'examen' ? 0.55 : 0.8}
            footer={footer}
            screenKey={ecran}
        >
            {ecran === 'langue' && (
                <>
                    <OnboardingTitle
                        mascotte="/illustrations/onboarding/bonjour.webp"
                        title="Quelle langue veux-tu préparer ?"
                        hint="Tu pourras en ajouter une autre plus tard."
                    />
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-3">
                        {languages.map((lang) => {
                            const isSelected = selectedLanguage?.id === lang.id;
                            return (
                                <button
                                    key={lang.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => choisirLangue(lang)}
                                    className={choiceClass(
                                        isSelected,
                                        'flex min-h-[84px] flex-col items-center justify-center gap-2 px-1 py-3 text-center',
                                    )}
                                >
                                    <FlagImage flag={lang.flag} />
                                    <span className="text-[14px] leading-tight font-semibold">{nomFrMajuscule(lang)}</span>
                                </button>
                            );
                        })}
                    </div>
                </>
            )}

            {ecran === 'examen' && selectedLanguage && (
                <>
                    <OnboardingTitle
                        mascotte="/illustrations/onboarding/objectif.webp"
                        title={`Quel examen ${article(langueMin)}${langueMin} ?`}
                        hint="Ton parcours se construit sur ses épreuves."
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                        {selectedLanguage.exams.map((exam) => {
                            const isSelected = !indecis && selectedExamId === exam.id;
                            return (
                                <button
                                    key={exam.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        setIndecis(false);
                                        setSelectedExamId(exam.id);
                                    }}
                                    className={choiceClass(isSelected, 'flex min-h-16 flex-col justify-center px-3 py-2.5')}
                                >
                                    <span className="block text-[15px] leading-tight font-semibold">{exam.name}</span>
                                    {exam.levels && exam.levels.length > 0 && (
                                        <span className="text-muted-foreground mt-1 block text-[12px] leading-snug tabular-nums">
                                            {exam.levels[0]}
                                            {exam.levels.length > 1 ? ` → ${exam.levels[exam.levels.length - 1]}` : ''}
                                        </span>
                                    )}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            aria-pressed={indecis}
                            onClick={() => {
                                setIndecis(true);
                                setSelectedExamId(null);
                                setEcran('raison');
                            }}
                            className={choiceClass(indecis, 'col-span-2 flex min-h-14 items-center gap-3 border-dashed px-3.5 py-2.5')}
                        >
                            <span className="bg-muted text-muted-foreground flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg font-bold">
                                ?
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-semibold">Je ne sais pas quel examen passer</span>
                                <span className="text-muted-foreground block text-[13px]">On te conseille selon ton projet</span>
                            </span>
                        </button>
                    </div>
                </>
            )}

            {ecran === 'raison' && selectedLanguage && (
                <>
                    <OnboardingTitle
                        mascotte="/illustrations/prepla-guide/reflechit.webp"
                        title={`Pourquoi apprends-tu ${avecArticle(selectedLanguage)} ?`}
                        hint="On te conseille l’examen qui y répond."
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                        {RAISONS.map((r) => (
                            <button
                                key={r.cle}
                                type="button"
                                aria-pressed={raison === r.cle}
                                onClick={() => setRaison(r.cle)}
                                className={choiceClass(raison === r.cle, 'min-h-[72px] px-3 py-2.5')}
                            >
                                <span className="block text-[15px] font-semibold">{r.titre}</span>
                                <span className="text-muted-foreground mt-0.5 block text-[13px] leading-snug">{r.detail}</span>
                            </button>
                        ))}
                    </div>

                    {conseil && (
                        <p className="bg-primary/8 mt-4 rounded-xl px-3.5 py-3 text-[15px] leading-snug" role="status">
                            Notre conseil : le <strong>{conseil.name}</strong>
                            {POURQUOI[conseil.slug] ? ` — ${POURQUOI[conseil.slug]}.` : '.'} Tu pourras changer d’examen à tout moment.
                        </p>
                    )}
                </>
            )}
        </OnboardingLayout>
    );
}
