import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import OnboardingLayout from '@/layouts/onboarding-layout';
import { useState } from 'react';
import type { ExamRecord, LanguageWithExams } from '@/types';

import * as Flags from 'country-flag-icons/react/3x2';

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map(c => c.codePointAt(0)! - 0x1F1E6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImage({ flag }: { flag: string }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) {
        return <FlagComponent style={{ width: 36, borderRadius: 3 }} />;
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
        const trouve = langue.exams.find(e => e.slug === slug);
        if (trouve) return trouve;
    }
    return langue.exams[0] ?? null;
}

export default function ExamSelect({ languages }: Props) {
    const [selectedLanguage, setSelectedLanguage] = useState<LanguageWithExams | null>(null);
    const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
    const [indecis, setIndecis] = useState(false);
    const [raison, setRaison] = useState<Raison | null>(null);

    const conseil = selectedLanguage && raison ? examenConseille(selectedLanguage, raison) : null;
    const examId = indecis ? conseil?.id ?? null : selectedExamId;

    function choisirLangue(lang: LanguageWithExams) {
        setSelectedLanguage(lang);
        setSelectedExamId(null);
        setIndecis(false);
        setRaison(null);
    }

    function handleSubmit() {
        if (!examId) return;
        router.post(route('onboarding.exam.store'), {
            exam_id: examId,
            ...(indecis && raison ? { raison } : {}),
        });
    }

    return (
        <OnboardingLayout title="Choisis ton examen" step={2}>
            <div className="space-y-5 sm:space-y-8">
                <div className="text-center">
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Choisis ta langue</h1>
                    <p className="mt-1 text-sm text-muted-foreground sm:mt-2 sm:text-base">
                        La langue que tu veux préparer
                    </p>
                </div>

                {/* Langues : trois par ligne sur telephone, pour tout voir sans defiler. */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 md:grid-cols-6">
                    {languages.map(lang => {
                        const isSelected = selectedLanguage?.id === lang.id;
                        return (
                            <button
                                key={lang.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => choisirLangue(lang)}
                                className={`relative flex flex-col items-center rounded-xl border px-1 py-2.5 text-center transition-colors hover:border-primary/50 sm:p-4 ${
                                    isSelected ? 'border-primary bg-primary/5 ring-2 ring-primary' : 'border-border'
                                }`}
                            >
                                <FlagImage flag={lang.flag} />
                                <p className="mt-1.5 text-xs font-medium sm:text-sm">{lang.name}</p>
                            </button>
                        );
                    })}
                </div>

                {selectedLanguage && (
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold sm:text-xl">
                            Ton examen {article(selectedLanguage.name)}{selectedLanguage.name.toLocaleLowerCase('fr')}
                        </h2>

                        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
                            {selectedLanguage.exams.map(exam => {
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
                                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors hover:border-primary/50 sm:p-4 ${
                                            isSelected ? 'border-primary bg-primary/5 ring-2 ring-primary' : 'border-border'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="font-semibold">{exam.name}</p>
                                            {exam.levels && exam.levels.length > 0 && (
                                                <Badge variant="outline" className="shrink-0 text-[10px] tabular-nums">
                                                    {exam.levels[0]}
                                                    {exam.levels.length > 1 ? ` → ${exam.levels[exam.levels.length - 1]}` : ''}
                                                </Badge>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                aria-pressed={indecis}
                                onClick={() => {
                                    setIndecis(true);
                                    setSelectedExamId(null);
                                }}
                                className={`rounded-xl border border-dashed px-3 py-2.5 text-left transition-colors hover:border-primary/50 sm:p-4 ${
                                    indecis ? 'border-primary bg-primary/5 ring-2 ring-primary' : 'border-border'
                                }`}
                            >
                                <p className="font-semibold">Je ne sais pas quel examen passer</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">On te conseille selon ton projet</p>
                            </button>
                        </div>

                        {indecis && (
                            <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3 sm:p-4">
                                <p className="text-sm font-semibold">Pourquoi apprends-tu {selectedLanguage.name.toLocaleLowerCase('fr')} ?</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {RAISONS.map(r => (
                                        <button
                                            key={r.cle}
                                            type="button"
                                            aria-pressed={raison === r.cle}
                                            onClick={() => setRaison(r.cle)}
                                            className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                                                raison === r.cle ? 'border-primary bg-primary/10' : 'border-border bg-background'
                                            }`}
                                        >
                                            <p className="text-sm font-medium">{r.titre}</p>
                                            <p className="text-[11px] leading-tight text-muted-foreground">{r.detail}</p>
                                        </button>
                                    ))}
                                </div>

                                {conseil && (
                                    <p className="rounded-lg bg-primary/10 px-3 py-2 text-sm" role="status">
                                        Notre conseil : le <strong>{conseil.name}</strong>
                                        {POURQUOI[conseil.slug] ? ` — ${POURQUOI[conseil.slug]}.` : '.'} Ton parcours
                                        commence par un court test de niveau, et tu pourras changer d’examen à tout moment.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className="sticky bottom-0 -mx-4 flex justify-end bg-gradient-to-t from-background via-background to-transparent px-4 pt-4 pb-3 sm:static sm:mx-0 sm:bg-none sm:p-0">
                    <Button
                        size="lg"
                        disabled={!examId}
                        onClick={handleSubmit}
                        className="w-full font-semibold shadow-md disabled:opacity-50 sm:w-auto"
                    >
                        {indecis && conseil ? `Continuer avec le ${conseil.name} →` : 'Continuer →'}
                    </Button>
                </div>
            </div>
        </OnboardingLayout>
    );
}
