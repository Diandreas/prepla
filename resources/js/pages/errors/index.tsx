import { Illustration } from '@/components/illustration';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function Icon({ name, size = 20, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain', ...style }} />;
}

interface UserError {
    id: number;
    skill_type: string;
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
}

const skillColors: Record<string, string> = {
    reading: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200',
    listening: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-200',
    writing: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-200',
    grammar: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-200',
    speaking: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-200',
};

const skillIcons: Record<string, string> = {
    reading: 'book',
    listening: 'headphones',
    writing: 'writing',
    grammar: 'target',
    speaking: 'speaking',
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

export default function ErrorsIndex({ errors, errorsBySkill, comprehensionBySkill = {}, dueForReviewCount }: Props) {
    const { t } = useTranslation();
    const totalErrors = errors.total;
    const titreSection = 'text-muted-foreground mb-2 px-1 text-xs font-bold tracking-wider uppercase';
    const pastille = (skill: string, count: number, lien: boolean) => {
        const contenu = (
            <>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${skillColors[skill] ?? 'bg-muted text-muted-foreground'}`}>
                    <Icon name={skillIcons[skill] ?? 'book'} size={16} />
                </span>
                <span className="text-foreground min-w-0 flex-1 truncate text-sm font-bold">{libelle(skill)}</span>
                <span className="text-lg font-black text-red-600 tabular-nums dark:text-red-400">{count}</span>
            </>
        );
        const classe = 'border-border bg-card flex min-h-14 items-center gap-2.5 rounded-2xl border px-3 py-2';
        return lien ? (
            <Link
                key={skill}
                href={`/errors/practice?skill=${skill}`}
                className={`${classe} hover:border-primary/50 focus-visible:ring-ring transition-colors focus-visible:ring-2 focus-visible:outline-none`}
                aria-label={`${libelle(skill)} : ${count} erreur${count !== 1 ? 's' : ''}, réviser`}
            >
                {contenu}
            </Link>
        ) : (
            <div key={skill} className={classe}>
                {contenu}
            </div>
        );
    };

    return (
        <AppLayout>
            <Head title="Centre de Récupération" />

            <div className="mx-auto max-w-3xl space-y-5 px-4 pt-3 pb-6 md:py-8">
                {/* En-tête : le compte, puis l'action principale, visible tout de suite */}
                <div className="space-y-3">
                    <div>
                        <h1 className="text-foreground text-lg leading-tight font-extrabold md:text-2xl">Centre de Récupération</h1>
                        <p className="text-muted-foreground text-sm">
                            {totalErrors} erreur{totalErrors !== 1 ? 's' : ''} non maîtrisée{totalErrors !== 1 ? 's' : ''}
                        </p>
                    </div>
                    {totalErrors > 0 && (
                        <Link
                            href="/errors/practice"
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none md:w-auto"
                        >
                            {dueForReviewCount > 0 ? `Réviser (${dueForReviewCount} dû${dueForReviewCount > 1 ? 's' : ''})` : 'Pratiquer les erreurs'}
                            <ArrowRight className="size-5" aria-hidden="true" />
                        </Link>
                    )}
                </div>

                {/* Empty state */}
                {totalErrors === 0 && (
                    <div className="space-y-3 py-8 text-center">
                        <Illustration src="/illustrations/etats/zero-erreur.webp" alt="Un carnet d’erreurs vide, le renard est content" size={140} />
                        <h2 className="text-foreground text-xl font-black">Aucune erreur !</h2>
                        <p className="text-muted-foreground text-sm">Continue à pratiquer pour repérer tes points à améliorer.</p>
                        <Link
                            href="/practice"
                            className="bg-primary text-primary-foreground mt-2 inline-flex h-12 items-center rounded-xl px-6 text-base font-bold"
                        >
                            Aller pratiquer
                        </Link>
                    </div>
                )}

                {/* Stats by skill */}
                {Object.keys(errorsBySkill).length > 0 && (
                    <section>
                        <h2 className={titreSection}>À réviser, par compétence</h2>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {Object.entries(errorsBySkill).map(([skill, count]) => pastille(skill, count, true))}
                        </div>
                    </section>
                )}

                {/* Erreurs de comprehension : un bilan, pas une porte. Une question de
                    lecture ou d'ecoute ne se rejoue pas sans son texte d'origine. */}
                {Object.keys(comprehensionBySkill).length > 0 && (
                    <section>
                        <h2 className={titreSection}>Compréhension</h2>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {Object.entries(comprehensionBySkill).map(([skill, count]) => pastille(skill, count, false))}
                        </div>
                        <p className="text-muted-foreground mt-2 px-1 text-xs leading-snug">
                            Ces erreurs portent sur un texte ou un enregistrement précis : elles ne se rejouent pas telles quelles. Refais plutôt une
                            séance de la compétence.
                        </p>
                    </section>
                )}

                {/* Error list */}
                {errors.data.length > 0 && (
                    <section>
                        <h2 className={titreSection}>Erreurs récentes</h2>
                        <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                            {errors.data.map((error) => (
                                <li key={error.id} className="px-3 py-2.5">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`rounded-md px-2 py-0.5 text-xs font-bold ${skillColors[error.skill_type] ?? 'bg-muted text-muted-foreground'}`}
                                        >
                                            {libelle(error.skill_type)}
                                        </span>
                                        <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                                            {error.next_review_at && (
                                                <>Prochaine révision : {new Date(error.next_review_at).toLocaleDateString('fr-FR')}</>
                                            )}
                                        </span>
                                        <span
                                            className={`shrink-0 text-xs font-bold ${error.mastered ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}
                                        >
                                            {error.mastered ? 'Maîtrisé' : `${error.review_count}× revu`}
                                        </span>
                                    </div>
                                    <p className="mt-1.5 line-clamp-2 text-sm text-red-700 dark:text-red-300">
                                        <span className="text-muted-foreground font-semibold">Ta réponse : </span>
                                        {error.user_answer}
                                    </p>
                                    {/* La solution n'est plus envoyee avant la revision : la lire ici
                                        gacherait le rappel. Elle s'affiche apres la reponse. */}
                                    <p className="mt-0.5 line-clamp-2 text-sm text-green-700 dark:text-green-300">
                                        <span className="text-muted-foreground font-semibold">{t('errors.correct_answer', 'Bonne réponse')} : </span>
                                        {error.mastered && error.correct_answer
                                            ? error.correct_answer
                                            : t('errors.to_recall', 'À retrouver pendant la révision')}
                                    </p>
                                </li>
                            ))}
                        </ul>

                        {/* Les erreurs passe les vingt premieres doivent rester atteignables. */}
                        {errors.last_page > 1 && (
                            <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-2">
                                {errors.current_page > 1 ? (
                                    <Link
                                        href={`/errors?page=${errors.current_page - 1}`}
                                        className="border-border hover:bg-muted inline-flex h-11 items-center rounded-xl border px-4 text-sm font-bold"
                                    >
                                        Précédent
                                    </Link>
                                ) : (
                                    <span />
                                )}
                                <p className="text-muted-foreground text-center text-xs">
                                    Page {errors.current_page} sur {errors.last_page}
                                </p>
                                {errors.current_page < errors.last_page ? (
                                    <Link
                                        href={`/errors?page=${errors.current_page + 1}`}
                                        className="border-border hover:bg-muted inline-flex h-11 items-center rounded-xl border px-4 text-sm font-bold"
                                    >
                                        Suivant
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
