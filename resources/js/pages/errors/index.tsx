import { Illustration } from '@/components/illustration';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function Icon({ name, size = 20, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain', ...style }} />;
}

interface UserError {
    id: number;
    skill_type: string;
    /** « ecrit » : faute de redaction ou d'oral ; « question » : question fermee. */
    kind?: 'ecrit' | 'question';
    category_label?: string | null;
    prompt: string;
    user_answer: string;
    explanation: string | null;
    correct_answer?: string | null;
    mastered: boolean;
    review_count: number;
    next_review_at: string | null;
    created_at: string;
}

interface PaginatedErrors {
    data: UserError[];
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
}

interface Props {
    errors: PaginatedErrors;
    /** Competences reellement rejouables (grammaire, vocabulaire, expression ecrite). */
    errorsBySkill: Record<string, number>;
    /** Comprehension : affiche comme bilan, pas comme revision — une question de
     *  lecture ou d'ecoute ne peut pas etre reposee sans son texte d'origine. */
    comprehensionBySkill?: Record<string, number>;
    errorsByCategory: Record<string, number>;
    dueForReviewCount: number;
    /** Les deux portes de la revision : corriger ses phrases, ou repondre de nouveau. */
    groups?: Record<'ecrit' | 'questions', { total: number; due: number }>;
}

const skillColors: Record<string, string> = {
    reading: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200',
    listening: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-200',
    writing: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-200',
    grammar: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-200',
    speaking: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-200',
};

// Les compétences en français : « WRITING » s'affichait tel quel.
const skillLabels: Record<string, string> = {
    reading: 'Lecture',
    listening: 'Écoute',
    writing: 'Écrit',
    grammar: 'Grammaire',
    speaking: 'Oral',
    vocabulary: 'Vocabulaire',
};
const libelle = (skill: string) => skillLabels[skill] ?? skill;

export default function ErrorsIndex({ errors, groups, comprehensionBySkill = {}, dueForReviewCount }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    const totalErrors = errors.total;
    const titreSection = 'text-muted-foreground mb-2 px-1 text-[13px] font-semibold';
    const ecrit = groups?.ecrit ?? { total: 0, due: 0 };
    const questions = groups?.questions ?? { total: 0, due: 0 };
    const portes = [
        {
            cle: 'ecrit',
            icone: 'writing',
            titre: tr('Écrit et oral'),
            texte: tr('Corrige tes phrases'),
            ...ecrit,
        },
        {
            cle: 'questions',
            icone: 'target',
            titre: tr('Questions'),
            texte: tr('Grammaire et vocabulaire'),
            ...questions,
        },
    ];

    return (
        <AppLayout>
            <Head title={tr('Mes erreurs')} />

            <div className="mx-auto max-w-3xl space-y-5 px-4 pt-3 pb-6 md:py-8">
                {/* En-tête : le compte, puis l'action principale, visible tout de suite */}
                <div className="space-y-3">
                    <div>
                        <h1 className="text-foreground text-xl leading-tight font-bold md:text-2xl">{tr('Mes erreurs')}</h1>
                        <p className="text-muted-foreground text-[15px]">
                            {totalErrors === 0
                                ? tr('Rien à revoir pour l’instant')
                                : dueForReviewCount > 0
                                  ? tr('{n} à revoir aujourd’hui', { n: dueForReviewCount })
                                  : totalErrors !== 1
                                    ? tr('{n} erreurs pas encore maîtrisées', { n: totalErrors })
                                    : tr('{n} erreur pas encore maîtrisée', { n: totalErrors })}
                        </p>
                    </div>
                    {totalErrors > 0 && (
                        <Link
                            href="/errors/practice"
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none md:w-auto"
                        >
                            {dueForReviewCount > 0 ? tr('Revoir mes erreurs ({n})', { n: dueForReviewCount }) : tr('Revoir mes erreurs')}
                            <ArrowRight className="size-5" aria-hidden="true" />
                        </Link>
                    )}
                </div>

                {/* Empty state */}
                {totalErrors === 0 && (
                    <div className="space-y-3 py-6 text-center">
                        <Illustration src="/illustrations/etats/zero-erreur.webp" alt={tr('Un carnet d’erreurs vide, le renard est content')} size={140} />
                        <h2 className="text-foreground text-xl font-bold">{tr('Aucune erreur !')}</h2>
                        <p className="text-muted-foreground text-[15px]">
                            {tr('Continue à t’entraîner : tes erreurs arriveront ici pour que tu les revoies au bon moment.')}
                        </p>
                        <Link
                            href="/practice"
                            className="bg-primary text-primary-foreground mt-2 inline-flex h-12 items-center rounded-xl px-6 text-base font-semibold"
                        >
                            {tr('Aller m’entraîner')}
                        </Link>
                    </div>
                )}

                {/* Les deux façons de revoir : corriger ses phrases, ou répondre de nouveau. */}
                {totalErrors > 0 && (
                    <section>
                        <h2 className={titreSection}>{tr('Que veux-tu revoir ?')}</h2>
                        <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {portes.map((porte) => {
                                const contenu = (
                                    <>
                                        <span
                                            className={`grid size-10 shrink-0 place-items-center rounded-xl ${porte.cle === 'ecrit' ? skillColors.writing : skillColors.grammar}`}
                                        >
                                            <Icon name={porte.icone} size={20} />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block text-base font-semibold">{porte.titre}</span>
                                            <span className="text-muted-foreground block truncate text-[13px]">{porte.texte}</span>
                                        </span>
                                        <span className="shrink-0 text-right">
                                            <span className="text-foreground block text-base font-bold tabular-nums">{porte.total}</span>
                                            {porte.due > 0 && (
                                                <span className="block text-[12px] font-medium text-amber-700 dark:text-amber-300">
                                                    {tr('{n} aujourd’hui', { n: porte.due })}
                                                </span>
                                            )}
                                        </span>
                                        {porte.total > 0 && <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />}
                                    </>
                                );
                                const classe = 'flex min-h-16 items-center gap-3 px-3 py-2.5';
                                return (
                                    <li key={porte.cle}>
                                        {porte.total > 0 ? (
                                            <Link
                                                href={`/errors/practice?type=${porte.cle}`}
                                                className={`${classe} hover:bg-muted/60 focus-visible:ring-ring transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset`}
                                                aria-label={
                                                    porte.total !== 1
                                                        ? tr('{titre} : {n} erreurs, revoir', { titre: porte.titre, n: porte.total })
                                                        : tr('{titre} : {n} erreur, revoir', { titre: porte.titre, n: porte.total })
                                                }
                                            >
                                                {contenu}
                                            </Link>
                                        ) : (
                                            <div className={`${classe} opacity-60`}>{contenu}</div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                {/* Erreurs de comprehension : un bilan, pas une porte. Une question de
                    lecture ou d'ecoute ne se rejoue pas sans son texte d'origine. */}
                {Object.keys(comprehensionBySkill).length > 0 && (
                    <section>
                        <h2 className={titreSection}>{tr('Compréhension (bilan)')}</h2>
                        <p className="text-muted-foreground px-1 text-[15px] leading-snug">
                            {Object.entries(comprehensionBySkill)
                                .map(([skill, count]) => `${tr(libelle(skill))} : ${count}`)
                                .join(' · ')}
                        </p>
                        <p className="text-muted-foreground mt-1 px-1 text-[13px] leading-snug">
                            {tr(
                                'Ces erreurs portent sur un texte ou un enregistrement précis : elles ne se rejouent pas. Refais plutôt une séance de la compétence.',
                            )}
                        </p>
                    </section>
                )}

                {/* Error list */}
                {errors.data.length > 0 && (
                    <section>
                        <h2 className={titreSection}>{tr('Erreurs récentes')}</h2>
                        <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {errors.data.map((error) => (
                                <li key={error.id} className="min-h-14 px-3 py-2.5">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`rounded-md px-2 py-0.5 text-[12px] font-semibold ${skillColors[error.skill_type] ?? 'bg-muted text-muted-foreground'}`}
                                        >
                                            {error.kind === 'ecrit'
                                                ? error.skill_type === 'speaking'
                                                    ? tr('Oral')
                                                    : tr('Écrit')
                                                : tr(libelle(error.skill_type))}
                                            {error.category_label ? ` · ${error.category_label}` : ''}
                                        </span>
                                        <span
                                            className={`ml-auto shrink-0 text-[12px] font-semibold ${error.mastered ? 'text-green-700 dark:text-green-300' : 'text-muted-foreground'}`}
                                        >
                                            {error.mastered ? tr('Maîtrisée') : error.review_count > 0 ? tr('Revue {n}×', { n: error.review_count }) : tr('Jamais revue')}
                                        </span>
                                    </div>
                                    {error.kind === 'ecrit' ? (
                                        <p className="text-foreground mt-1 line-clamp-2 text-[15px] leading-snug">
                                            <Reperee text={error.prompt} part={error.user_answer} />
                                        </p>
                                    ) : (
                                        <>
                                            <p className="text-foreground mt-1 line-clamp-1 text-[15px] leading-snug">{error.prompt}</p>
                                            <p className="text-muted-foreground line-clamp-1 text-[13px]">
                                                {tr('Ta réponse :')} <span className="text-red-700 dark:text-red-300">{error.user_answer}</span>
                                            </p>
                                        </>
                                    )}
                                    {/* La solution n'est montree qu'une fois l'erreur maitrisee : avant,
                                        la lire ici gacherait la revision. */}
                                    {error.mastered && error.correct_answer && (
                                        <p className="mt-0.5 line-clamp-2 text-[13px] text-green-700 dark:text-green-300">
                                            {t('errors.correct_answer', 'Bonne réponse')} : {error.correct_answer}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>

                        {/* Les erreurs passe les vingt premieres doivent rester atteignables. */}
                        {errors.last_page > 1 && (
                            <nav aria-label={tr('Pages')} className="mt-3 flex items-center justify-between gap-2">
                                {errors.current_page > 1 ? (
                                    <Link
                                        href={`/errors?page=${errors.current_page - 1}`}
                                        className="border-border hover:bg-muted inline-flex h-11 items-center rounded-xl border px-4 text-sm font-bold"
                                    >
                                        {tr('Précédent')}
                                    </Link>
                                ) : (
                                    <span />
                                )}
                                <p className="text-muted-foreground text-center text-[13px]">
                                    {tr('Page {n} sur {total}', { n: errors.current_page, total: errors.last_page })}
                                </p>
                                {errors.current_page < errors.last_page ? (
                                    <Link
                                        href={`/errors?page=${errors.current_page + 1}`}
                                        className="border-border hover:bg-muted inline-flex h-11 items-center rounded-xl border px-4 text-sm font-bold"
                                    >
                                        {tr('Suivant')}
                                    </Link>
                                ) : (
                                    <span />
                                )}
                            </nav>
                        )}
                    </section>
                )}
            </div>
        </AppLayout>
    );
}

/** La partie fautive d'une phrase, soulignée. */
function Reperee({ text: entier, part }: { text: string; part?: string | null }) {
    // Sur deux lignes, une faute en fin de longue phrase disparaissait : on commence l'extrait un peu avant elle.
    const j = part ? entier.toLowerCase().indexOf(part.toLowerCase()) : -1;
    const debut = j > 50 ? entier.lastIndexOf(' ', j - 30) : -1;
    const text = debut > 0 ? `…${entier.slice(debut + 1)}` : entier;
    const i = part ? text.toLowerCase().indexOf(part.toLowerCase()) : -1;
    if (!part || i < 0) return <>{text}</>;
    return (
        <>
            {text.slice(0, i)}
            <mark className="rounded bg-red-100 px-0.5 text-red-900 underline decoration-red-500 decoration-wavy underline-offset-4 dark:bg-red-950/70 dark:text-red-100">
                {text.slice(i, i + part.length)}
            </mark>
            {text.slice(i + part.length)}
        </>
    );
}
