import { MontrealBanner } from '@/components/montreal-banner';
import AppLayout from '@/layouts/app-layout';
import { useT, type Vars } from '@/lib/i18n/traduire';
import { langueEnFrancais } from '@/lib/types-exercice';
import type { ExamRecord, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import * as Flags from 'country-flag-icons/react/3x2';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface Props {
    exams: ExamRecord[];
    targetExamId: number | null;
}

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map((c) => c.codePointAt(0)! - 0x1f1e6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

/** Le drapeau de la langue, en image (les émojis drapeaux ne s'affichent pas partout). */
function Drapeau({ flag }: { flag?: string | null }) {
    const code = flag ? flagEmojiToCode(flag) : '';
    const Composant = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties; 'aria-hidden'?: boolean }>>)[code] : null;
    if (Composant) return <Composant aria-hidden style={{ width: 24, borderRadius: 3, display: 'block' }} />;
    return <span aria-hidden="true" className="bg-muted block h-4 w-6 rounded-sm" />;
}

/** « A1 → C2 » : les niveaux couverts, en texte. */
function niveaux(exam: ExamRecord, t: (fr: string, vars?: Vars) => string): string | null {
    const liste = (exam.levels ?? []).filter(Boolean);
    if (liste.length === 0) return null;
    if (liste.length === 1) return t('Niveau {niveau}', { niveau: liste[0] });
    return `${liste[0]} → ${liste[liste.length - 1]}`;
}

const titreSection = 'text-foreground mb-2 px-1 text-[15px] leading-tight font-bold sm:text-base';
const groupe = 'border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border';
const ligne =
    'hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 items-center gap-3 px-4 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset';

/**
 * La liste des examens, groupée par langue : une carte par langue, une ligne
 * de 56 px par examen. Le personnel du centre (admin, enseignant) est vouvoyé
 * et ne voit que les examens ; l'apprenant garde le dictionnaire et le test.
 */
export default function PracticeIndex({ exams, targetExamId }: Props) {
    const { t } = useT();
    const { auth } = usePage<SharedData & { auth: { role?: string | null; center?: { role?: string } | null } }>().props;
    const personnel = auth.role === 'super_admin' || auth.center?.role === 'center_admin' || auth.center?.role === 'teacher';

    // Groupés par langue, en français (« Anglais », pas « English »).
    const parLangue = exams.reduce<{ langue: string; exams: ExamRecord[] }[]>((acc, exam) => {
        const langue = langueEnFrancais(exam.language?.name) || 'Autres';
        const groupeExistant = acc.find((g) => g.langue === langue);
        if (groupeExistant) groupeExistant.exams.push(exam);
        else acc.push({ langue, exams: [exam] });
        return acc;
    }, []);

    return (
        <AppLayout>
            <Head title={t('Pratiquer')} />
            <div className="mx-auto max-w-3xl space-y-3 px-4 pt-3 pb-4 sm:space-y-5 sm:px-6 sm:py-5">
                {personnel ? (
                    <div>
                        <h1 className="text-foreground text-xl font-black tracking-tight sm:text-2xl">{t('Examens')}</h1>
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            {t('Choisissez un examen à essayer, comme vos élèves le voient.')}
                        </p>
                    </div>
                ) : (
                    <MontrealBanner page="practice" pose="ecoute">
                        <h1>{t('Pratiquer')}</h1>
                        <p>{t('Choisis ton examen pour t’entraîner.')}</p>
                    </MontrealBanner>
                )}

                {/* Une ligne de 56 px par langue, qui s'ouvre sur ses examens. La langue de
                    l'examen visé (ou la première) est ouverte d'emblée. */}
                <section aria-labelledby="titre-langues">
                    <h2 id="titre-langues" className={titreSection}>
                        {personnel ? t('Examens par langue') : t('Tous les examens')}
                    </h2>
                    <div className={groupe}>
                        {parLangue.map(({ langue, exams: examsDeLaLangue }, index) => {
                            const ouvert = targetExamId ? examsDeLaLangue.some((e) => e.id === targetExamId) : index === 0;
                            return (
                                <details key={langue} className="group" open={ouvert}>
                                    <summary className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                                        <span className="shrink-0">
                                            <Drapeau flag={examsDeLaLangue[0]?.language?.flag} />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-[15px] font-bold">{t(langue)}</span>
                                            <span className="text-muted-foreground block truncate text-[13px] group-open:hidden">{examsDeLaLangue.map((e) => e.name).join(', ')}</span>
                                        </span>
                                        <ChevronDown className="text-muted-foreground size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                                    </summary>
                                    <ul className="divide-border border-border divide-y border-t">
                                        {examsDeLaLangue.map((exam) => {
                                            const estCible = exam.id === targetExamId;
                                            const n = niveaux(exam, t);
                                            return (
                                                <li key={exam.id}>
                                                    <Link href={route('practice.exam', exam.id)} className={`${ligne} pl-[3.25rem] ${estCible ? 'bg-primary/5' : ''}`}>
                                                        <span className="min-w-0 flex-1">
                                                            <span className="text-foreground block truncate text-[15px] font-semibold">{exam.name}</span>
                                                            {(n || estCible) && (
                                                                <span className="text-muted-foreground block truncate text-[13px]">
                                                                    {[estCible ? (personnel ? t('Votre examen') : t('Ton examen')) : null, n].filter(Boolean).join(' · ')}
                                                                </span>
                                                            )}
                                                        </span>
                                                        <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </details>
                            );
                        })}
                    </div>
                </section>

                {!personnel && (
                    <section aria-label={t('Outils')}>
                        <div className={groupe}>
                            <Link href={route('dictionary.index')} className={ligne}>
                                <img src="/icons/book.png" alt="" width={24} height={24} className="h-6 w-6 shrink-0 object-contain" />
                                <span className="min-w-0 flex-1">
                                    <span className="text-foreground block text-[15px] font-semibold">{t('Dictionnaire')}</span>
                                    <span className="text-muted-foreground block truncate text-[13px]">{t('Réviser ton vocabulaire')}</span>
                                </span>
                                <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                            </Link>
                            <Link href={route('practice.simulate', targetExamId || exams[0]?.id || 1)} className={ligne}>
                                <img src="/icons/sparkles.png" alt="" width={24} height={24} className="h-6 w-6 shrink-0 object-contain" />
                                <span className="min-w-0 flex-1">
                                    <span className="text-foreground block text-[15px] font-semibold">{t('Test de niveau')}</span>
                                    <span className="text-muted-foreground block truncate text-[13px]">{t('Une évaluation complète, corrigée par l’IA')}</span>
                                </span>
                                <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                            </Link>
                        </div>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
