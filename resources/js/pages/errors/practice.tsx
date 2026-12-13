import { BlankSentence } from '@/components/blank-sentence';
import AppLayout from '@/layouts/app-layout';
import { Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

function Icon({ name, size = 20, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain', ...style }} />;
}

interface UserError {
    id: number;
    skill_type: string;
    prompt: string;
    // Le choix melange par le serveur, vide pour une reponse a taper.
    options: string[];
    // Une autre question du meme type, prise dans le vivier.
    variant: boolean;
    // false : redaction sans reponse attendue, montree en lecture.
    recall: boolean;
    user_answer: string;
    explanation: string | null;
    mastered: boolean;
    review_count: number;
    created_at: string;
}

interface Props {
    errors: UserError[];
}

const skillColors: Record<string, string> = {
    reading: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    listening: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    writing: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    speaking: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
};

const skillIcons: Record<string, string> = {
    reading: 'book',
    listening: 'headphones',
    writing: 'writing',
    speaking: 'speaking',
};

interface FreshQuestion {
    type?: string;
    prompt: string;
    options: string[];
}

// La solution n'arrive qu'apres la reponse, corrigee par le serveur.
interface FreshCorrection {
    answer: string;
    explanation: string | null;
}

export default function ErrorsPractice({ errors }: Props) {
    const { t } = useTranslation();
    // Le centre qui crée le parcours de ses classes ferme les exercices écrits
    // par l'IA hors devoir (ContenuProposeAuxEleves) : le bouton répondait par
    // un message sur les devoirs, sans rapport avec l'erreur.
    const centreSeul = (usePage().props as { eleveDeCentre?: { contenu: string } }).eleveDeCentre?.contenu === 'centre';
    const [reviewed, setReviewed] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState<number | null>(null);
    // Active recall: the learner must re-answer BEFORE seeing the solution.
    const [typed, setTyped] = useState<Record<number, string>>({});
    const [revealed, setRevealed] = useState<Record<number, boolean>>({});
    const [wasCorrect, setWasCorrect] = useState<Record<number, boolean>>({});
    // La correction n'arrive qu'APRES la reponse, envoyee par le serveur.
    const [correction, setCorrection] = useState<Record<number, { answer: string; explanation: string | null }>>({});
    const [recallError, setRecallError] = useState<Record<number, boolean>>({});
    // Un exercice neuf sur le meme concept : reposer la phrase apprend la phrase,
    // pas la regle. Etat par erreur, car chaque carte a le sien.
    const [fresh, setFresh] = useState<Record<number, FreshQuestion | null>>({});
    const [freshAnswer, setFreshAnswer] = useState<Record<number, string>>({});
    const [freshVerdict, setFreshVerdict] = useState<Record<number, boolean | null>>({});
    const [freshLoading, setFreshLoading] = useState<number | null>(null);
    const [freshError, setFreshError] = useState<Record<number, string>>({});
    const [freshCorrection, setFreshCorrection] = useState<Record<number, FreshCorrection | null>>({});
    const [freshChecking, setFreshChecking] = useState<number | null>(null);

    const askSimilar = async (errorId: number) => {
        if (freshLoading === errorId) return;
        setFreshLoading(errorId);
        setFreshError((prev) => ({ ...prev, [errorId]: '' }));
        try {
            const res = await fetch(route('errors.similar', errorId), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(document.cookie.split('XSRF-TOKEN=')[1]?.split(';')[0] ?? ''),
                    Accept: 'application/json',
                },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.message ?? 'Generation impossible');
            setFresh((prev) => ({ ...prev, [errorId]: data.question }));
            setFreshAnswer((prev) => ({ ...prev, [errorId]: '' }));
            setFreshVerdict((prev) => ({ ...prev, [errorId]: null }));
            setFreshCorrection((prev) => ({ ...prev, [errorId]: null }));
        } catch (e) {
            setFreshError((prev) => ({ ...prev, [errorId]: e instanceof Error ? e.message : "L'exercice n'a pas pu être écrit." }));
        } finally {
            setFreshLoading(null);
        }
    };

    // Le serveur corrige : la bonne reponse n'est plus dans la page avant la reponse.
    const checkFresh = async (errorId: number, answer: string) => {
        const ans = answer.trim();
        if (!ans || freshChecking === errorId) return;
        setFreshAnswer((prev) => ({ ...prev, [errorId]: ans }));
        setFreshChecking(errorId);
        setFreshError((prev) => ({ ...prev, [errorId]: '' }));
        try {
            const xsrf = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
            const token = xsrf ? decodeURIComponent(xsrf.split('=')[1]) : '';
            const res = await fetch(route('errors.similar.check', errorId), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': token,
                    'X-Requested-With': 'XMLHttpRequest',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ answer: ans }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.message ?? 'check');
            setFreshVerdict((prev) => ({ ...prev, [errorId]: !!data.correct }));
            setFreshCorrection((prev) => ({
                ...prev,
                [errorId]: { answer: String(data.correct_answer ?? ''), explanation: data.explanation ?? null },
            }));
        } catch (e) {
            setFreshError((prev) => ({
                ...prev,
                [errorId]:
                    e instanceof Error && e.message !== 'check'
                        ? e.message
                        : t('errors.check_failed', "La correction n'a pas pu être faite. Réessaie."),
            }));
        } finally {
            setFreshChecking(null);
        }
    };

    // La page envoie la reponse ; le serveur corrige et renvoie alors la solution.
    // Avant, la solution etait deja dans la page et le serveur croyait le verdict.
    const attemptRecall = async (error: UserError, given?: string) => {
        const ans = (given ?? typed[error.id] ?? '').trim();
        if (!ans || loading === error.id) return;
        setTyped((prev) => ({ ...prev, [error.id]: ans }));
        setLoading(error.id);
        setRecallError((prev) => ({ ...prev, [error.id]: false }));
        try {
            const xsrf = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
            const token = xsrf ? decodeURIComponent(xsrf.split('=')[1]) : '';
            const res = await fetch(route('errors.submit-review', error.id), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': token,
                    'X-Requested-With': 'XMLHttpRequest',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ answer: ans }),
            });
            if (!res.ok) throw new Error('review');
            const data = await res.json();
            setWasCorrect((prev) => ({ ...prev, [error.id]: !!data.correct }));
            setCorrection((prev) => ({ ...prev, [error.id]: { answer: String(data.correct_answer ?? ''), explanation: data.explanation ?? null } }));
            setRevealed((prev) => ({ ...prev, [error.id]: true }));
        } catch {
            setRecallError((prev) => ({ ...prev, [error.id]: true }));
        } finally {
            setLoading(null);
        }
    };

    // Step 2: after seeing the solution, move the card out of the pending list.
    const dismiss = (error: UserError) => {
        setReviewed((prev) => new Set([...prev, error.id]));
    };

    const pending = errors.filter((e) => !reviewed.has(e.id));
    const done = errors.filter((e) => reviewed.has(e.id));

    return (
        <AppLayout>
            <Head title={t('errors.practice_title', 'Révision des erreurs')} />

            <div className="mx-auto max-w-3xl space-y-4 px-4 pt-3 pb-6 md:space-y-6 md:py-8">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/30">
                        <Icon name="x-circle" size={22} style={{}} />
                    </div>
                    <div>
                        <h1 className="text-lg leading-tight font-extrabold text-slate-900 md:text-2xl dark:text-white">
                            {t('errors.practice_title', 'Révision des erreurs')}
                        </h1>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                            {pending.length} {t('errors.errors_remaining', 'erreur(s) à revoir')}
                        </p>
                    </div>
                </div>

                {/* Empty state */}
                {errors.length === 0 && (
                    <div className="space-y-4 py-10 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-900/30">
                            <Icon name="check-circle" size={32} style={{}} />
                        </div>
                        <p className="font-medium text-slate-500">{t('errors.no_errors', 'Aucune erreur à réviser. Excellent travail !')}</p>
                    </div>
                )}

                {/* Pending errors */}
                {pending.map((error) => (
                    <div
                        key={error.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                        {/* Skill badge + header */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                            <span
                                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${skillColors[error.skill_type] ?? 'bg-slate-100 text-slate-600'}`}
                            >
                                <Icon name={skillIcons[error.skill_type] ?? 'book'} size={12} />
                                {(
                                    {
                                        reading: 'Lecture',
                                        listening: 'Écoute',
                                        writing: 'Écrit',
                                        grammar: 'Grammaire',
                                        speaking: 'Oral',
                                        vocabulary: 'Vocabulaire',
                                    } as Record<string, string>
                                )[error.skill_type] ?? error.skill_type}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(error.created_at).toLocaleDateString()}</span>
                        </div>

                        <div className="space-y-3 p-4">
                            {/* L'enonce n'est affiche seul qu'une fois la solution vue :
                                pendant le rappel, c'est la phrase a trou qui le porte.
                                Sauf pour une redaction sans reponse attendue : il n'y a
                                aucun rappel, donc la consigne doit etre la des le depart,
                                sinon la carte ne montre qu'une reponse sans sa question. */}
                            {error.prompt && (revealed[error.id] || !error.recall || error.options.length > 0) && (
                                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                                    <p className="mb-1 text-xs font-bold tracking-wide text-slate-400 uppercase">
                                        {t('errors.question', 'Question')}
                                    </p>
                                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{error.prompt}</p>
                                </div>
                            )}

                            {!error.recall ? (
                                /* Une redaction corrigee par l'IA n'a pas de reponse
                                   attendue : demander de la retaper la comptait fausse a
                                   chaque revision, pour toujours. On montre ce qui a
                                   vraiment une valeur pedagogique : sa reponse et
                                   l'explication. */
                                <>
                                    <div className="rounded-xl border border-red-100 bg-red-50 p-3 dark:border-red-800/30 dark:bg-red-900/20">
                                        <p className="mb-1 text-xs font-bold tracking-wide text-red-400 uppercase">
                                            {t('errors.your_answer', 'Ta réponse')}
                                        </p>
                                        <p className="text-sm font-medium whitespace-pre-line text-red-700 dark:text-red-300">{error.user_answer}</p>
                                    </div>
                                    {error.explanation && (
                                        <div className="bg-primary/5 border-primary/15 rounded-xl border p-3">
                                            <p className="text-primary-texte mb-1 flex items-center gap-1 text-xs font-bold tracking-wide uppercase">
                                                <Icon name="sparkles" size={11} />
                                                {t('errors.explanation', 'Explication')}
                                            </p>
                                            <p className="text-foreground text-[15px] leading-relaxed">{error.explanation}</p>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => dismiss(error)}
                                        className="duo-press w-full rounded-xl bg-slate-200 py-2.5 text-sm font-bold dark:bg-slate-700"
                                    >
                                        {t('errors.got_it', "C'est noté")}
                                    </button>
                                </>
                            ) : !revealed[error.id] ? (
                                <>
                                    {/* Active recall: re-answer BEFORE seeing the solution */}
                                    <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                        {t('errors.try_again', 'Réessaie de répondre')}
                                    </p>
                                    {error.options.length > 0 ? (
                                        /* Les choix arrivent melanges : on ne retient pas
                                           la position du bon choix. On envoie le TEXTE du
                                           choix, la lettre ne voudrait plus rien dire. */
                                        <div className="grid gap-2">
                                            {error.options.map((option, index) => (
                                                <button
                                                    key={`${index}-${option}`}
                                                    onClick={() => attemptRecall(error, option)}
                                                    disabled={loading === error.id}
                                                    className="border-border bg-background hover:border-primary/50 min-h-12 rounded-xl border-2 px-4 py-2.5 text-left text-[15px] font-semibold disabled:opacity-60"
                                                >
                                                    {option}
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <>
                                            <BlankSentence
                                                text={error.prompt ?? ''}
                                                value={typed[error.id] ?? ''}
                                                onChange={(value) => setTyped((prev) => ({ ...prev, [error.id]: value }))}
                                                onSubmit={() => attemptRecall(error)}
                                                placeholder={t('errors.your_recall', 'Ta réponse…')}
                                            />
                                            <button
                                                onClick={() => attemptRecall(error)}
                                                disabled={loading === error.id || !(typed[error.id] ?? '').trim()}
                                                className="duo-press bg-primary text-primary-foreground h-12 w-full rounded-xl text-base font-bold disabled:opacity-40"
                                                style={{ boxShadow: '0 4px 0 0 #1e4fa0' }}
                                            >
                                                {loading === error.id ? '...' : t('errors.check', 'Vérifier')}
                                            </button>
                                        </>
                                    )}
                                    {recallError[error.id] && (
                                        <p role="alert" className="text-sm font-medium text-amber-700 dark:text-amber-300">
                                            {t('errors.check_failed', "La correction n'a pas pu être faite. Réessaie.")}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <>
                                    {/* Result of the recall attempt */}
                                    <div
                                        className={`rounded-xl p-3 text-center font-black ${wasCorrect[error.id] ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200'}`}
                                    >
                                        {wasCorrect[error.id]
                                            ? t('errors.recall_ok', '✓ Bravo, tu as retenu !')
                                            : t('errors.recall_ko', '✗ Pas encore — revois ci-dessous')}
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="rounded-xl border border-red-100 bg-red-50 p-3 dark:border-red-800/30 dark:bg-red-900/20">
                                            <p className="mb-1 text-xs font-bold tracking-wide text-red-400 uppercase">
                                                {t('errors.your_answer', 'Ta réponse')}
                                            </p>
                                            <p className="text-sm font-medium text-red-700 dark:text-red-300">
                                                {typed[error.id] || error.user_answer}
                                            </p>
                                        </div>
                                        <div className="rounded-xl border border-green-100 bg-green-50 p-3 dark:border-green-800/30 dark:bg-green-900/20">
                                            <p className="mb-1 text-xs font-bold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                                                {t('errors.correct_answer', 'Bonne réponse')}
                                            </p>
                                            <p className="text-sm font-medium text-green-700 dark:text-green-300">{correction[error.id]?.answer}</p>
                                        </div>
                                    </div>

                                    {correction[error.id]?.explanation && (
                                        <div className="bg-primary/5 border-primary/15 rounded-xl border p-3">
                                            <p className="text-primary-texte mb-1 flex items-center gap-1 text-xs font-bold tracking-wide uppercase">
                                                <Icon name="sparkles" size={11} />
                                                {t('errors.explanation', 'Explication')}
                                            </p>
                                            <p className="text-foreground text-[15px] leading-relaxed">{correction[error.id]?.explanation}</p>
                                        </div>
                                    )}

                                    {/* Le concept, pas la phrase : un exercice neuf sur la meme
                                        difficulte, sinon on memorise un enonce sans comprendre. */}
                                    {fresh[error.id] ? (
                                        <div className="border-border space-y-3 border-t pt-3">
                                            <p className="text-primary-texte text-xs font-bold tracking-wide uppercase">
                                                {t('errors.similar_title', 'Même difficulté, autre phrase')}
                                            </p>
                                            {fresh[error.id]!.options.length > 0 ? (
                                                <p className="text-sm leading-relaxed font-semibold text-slate-800 dark:text-slate-200">
                                                    {fresh[error.id]!.prompt}
                                                </p>
                                            ) : (
                                                <BlankSentence
                                                    text={fresh[error.id]!.prompt}
                                                    value={freshAnswer[error.id] ?? ''}
                                                    onChange={(value) => setFreshAnswer((prev) => ({ ...prev, [error.id]: value }))}
                                                    onSubmit={() => checkFresh(error.id, freshAnswer[error.id] ?? '')}
                                                    disabled={freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined}
                                                    placeholder={t('errors.your_recall', 'Ta réponse…')}
                                                />
                                            )}

                                            {fresh[error.id]!.options.length > 0 ? (
                                                <div className="grid gap-2">
                                                    {fresh[error.id]!.options.map((option, index) => {
                                                        const letter = String.fromCharCode(65 + index);
                                                        return (
                                                            <button
                                                                key={`${index}-${option}`}
                                                                onClick={() => checkFresh(error.id, option)}
                                                                disabled={
                                                                    freshChecking === error.id ||
                                                                    (freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined)
                                                                }
                                                                className="border-border bg-background hover:border-primary/50 min-h-12 rounded-xl border-2 px-4 py-2.5 text-left text-[15px] font-semibold disabled:opacity-60"
                                                            >
                                                                <span className="text-primary-texte mr-2 font-black">{letter}</span>
                                                                {option}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => checkFresh(error.id, freshAnswer[error.id] ?? '')}
                                                    disabled={
                                                        freshChecking === error.id ||
                                                        !(freshAnswer[error.id] ?? '').trim() ||
                                                        (freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined)
                                                    }
                                                    className="duo-press bg-primary text-primary-foreground h-12 w-full rounded-xl text-base font-bold disabled:opacity-40"
                                                >
                                                    {t('errors.check', 'Vérifier')}
                                                </button>
                                            )}

                                            {freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined && (
                                                <div className="space-y-2">
                                                    <p
                                                        className={`rounded-xl p-2.5 text-center text-sm font-black ${freshVerdict[error.id] ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200'}`}
                                                    >
                                                        {freshVerdict[error.id]
                                                            ? t('errors.recall_ok', '✓ Bravo, tu as retenu !')
                                                            : `${t('errors.correct_answer', 'Bonne réponse')} : ${freshCorrection[error.id]?.answer ?? ''}`}
                                                    </p>
                                                    {freshCorrection[error.id]?.explanation && (
                                                        <p className="text-foreground text-[15px] leading-relaxed">
                                                            {freshCorrection[error.id]?.explanation}
                                                        </p>
                                                    )}
                                                    <button
                                                        onClick={() => askSimilar(error.id)}
                                                        disabled={freshLoading === error.id}
                                                        className="border-primary/30 text-primary-texte min-h-11 w-full rounded-xl border-2 text-[15px] font-bold disabled:opacity-40"
                                                    >
                                                        {freshLoading === error.id
                                                            ? t('errors.similar_loading', 'Écriture en cours…')
                                                            : t('errors.similar_again', 'Encore un autre')}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : centreSeul ? null : (
                                        <button
                                            onClick={() => askSimilar(error.id)}
                                            disabled={freshLoading === error.id}
                                            className="duo-press border-primary/40 text-primary-texte h-12 w-full rounded-xl border-2 text-base font-bold disabled:opacity-40"
                                        >
                                            {freshLoading === error.id
                                                ? t('errors.similar_loading', 'Écriture en cours…')
                                                : t('errors.similar_ask', "M'entraîner sur la même difficulté")}
                                        </button>
                                    )}

                                    {freshError[error.id] && (
                                        <p role="alert" className="text-sm font-medium text-amber-700 dark:text-amber-300">
                                            {freshError[error.id]}
                                        </p>
                                    )}

                                    <button
                                        onClick={() => dismiss(error)}
                                        className="duo-press bg-primary text-primary-foreground h-12 w-full rounded-xl text-base font-bold"
                                        style={{ boxShadow: '0 4px 0 0 #2d7d52' }}
                                    >
                                        {t('errors.continue', 'Continuer')}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}

                {/* Done section */}
                {done.length > 0 && (
                    <div className="space-y-3">
                        <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">{t('errors.reviewed', 'Révisé')}</p>
                        {done.map((error) => (
                            <div
                                key={error.id}
                                className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 opacity-60 dark:border-slate-700 dark:bg-slate-800/50"
                            >
                                <Icon name="check-circle" size={18} style={{}} />
                                <p className="truncate text-sm font-medium text-slate-600 dark:text-slate-400">
                                    {correction[error.id]?.answer || error.prompt}
                                </p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Completion message */}
                {errors.length > 0 && pending.length === 0 && (
                    <div className="space-y-3 py-10 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-900/30">
                            <Icon name="trophy" size={32} style={{}} />
                        </div>
                        <p className="text-lg font-black text-slate-900 dark:text-white">{t('errors.all_done', 'Session terminée !')}</p>
                        <p className="text-sm text-slate-500">{t('errors.keep_practicing', 'Continue à pratiquer pour consolider tes acquis.')}</p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
