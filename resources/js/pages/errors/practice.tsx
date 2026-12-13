import AppLayout from '@/layouts/app-layout';
import { Head, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { BlankSentence } from '@/components/blank-sentence';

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
        setFreshError(prev => ({ ...prev, [errorId]: '' }));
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
            setFresh(prev => ({ ...prev, [errorId]: data.question }));
            setFreshAnswer(prev => ({ ...prev, [errorId]: '' }));
            setFreshVerdict(prev => ({ ...prev, [errorId]: null }));
            setFreshCorrection(prev => ({ ...prev, [errorId]: null }));
        } catch (e) {
            setFreshError(prev => ({ ...prev, [errorId]: e instanceof Error ? e.message : "L'exercice n'a pas pu être écrit." }));
        } finally {
            setFreshLoading(null);
        }
    };

    // Le serveur corrige : la bonne reponse n'est plus dans la page avant la reponse.
    const checkFresh = async (errorId: number, answer: string) => {
        const ans = answer.trim();
        if (!ans || freshChecking === errorId) return;
        setFreshAnswer(prev => ({ ...prev, [errorId]: ans }));
        setFreshChecking(errorId);
        setFreshError(prev => ({ ...prev, [errorId]: '' }));
        try {
            const xsrf = document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN='));
            const token = xsrf ? decodeURIComponent(xsrf.split('=')[1]) : '';
            const res = await fetch(route('errors.similar.check', errorId), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token, 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
                body: JSON.stringify({ answer: ans }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.message ?? 'check');
            setFreshVerdict(prev => ({ ...prev, [errorId]: !!data.correct }));
            setFreshCorrection(prev => ({ ...prev, [errorId]: { answer: String(data.correct_answer ?? ''), explanation: data.explanation ?? null } }));
        } catch (e) {
            setFreshError(prev => ({ ...prev, [errorId]: e instanceof Error && e.message !== 'check' ? e.message : t('errors.check_failed', "La correction n'a pas pu être faite. Réessaie.") }));
        } finally {
            setFreshChecking(null);
        }
    };

    // La page envoie la reponse ; le serveur corrige et renvoie alors la solution.
    // Avant, la solution etait deja dans la page et le serveur croyait le verdict.
    const attemptRecall = async (error: UserError, given?: string) => {
        const ans = (given ?? typed[error.id] ?? '').trim();
        if (!ans || loading === error.id) return;
        setTyped(prev => ({ ...prev, [error.id]: ans }));
        setLoading(error.id);
        setRecallError(prev => ({ ...prev, [error.id]: false }));
        try {
            const xsrf = document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN='));
            const token = xsrf ? decodeURIComponent(xsrf.split('=')[1]) : '';
            const res = await fetch(route('errors.submit-review', error.id), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token, 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
                body: JSON.stringify({ answer: ans }),
            });
            if (!res.ok) throw new Error('review');
            const data = await res.json();
            setWasCorrect(prev => ({ ...prev, [error.id]: !!data.correct }));
            setCorrection(prev => ({ ...prev, [error.id]: { answer: String(data.correct_answer ?? ''), explanation: data.explanation ?? null } }));
            setRevealed(prev => ({ ...prev, [error.id]: true }));
        } catch {
            setRecallError(prev => ({ ...prev, [error.id]: true }));
        } finally {
            setLoading(null);
        }
    };

    // Step 2: after seeing the solution, move the card out of the pending list.
    const dismiss = (error: UserError) => {
        setReviewed(prev => new Set([...prev, error.id]));
    };

    const pending = errors.filter(e => !reviewed.has(e.id));
    const done = errors.filter(e => reviewed.has(e.id));

    return (
        <AppLayout>
            <Head title={t('errors.practice_title', 'Révision des erreurs')} />

            <div className="mx-auto max-w-3xl space-y-4 px-4 pt-3 pb-6 md:space-y-6 md:py-8">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/30">
                        <Icon name="x-circle" size={22} style={{ }} />
                    </div>
                    <div>
                        <h1 className="text-lg leading-tight font-extrabold text-slate-900 md:text-2xl dark:text-white">
                            {t('errors.practice_title', 'Révision des erreurs')}
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                            {pending.length} {t('errors.errors_remaining', 'erreur(s) à revoir')}
                        </p>
                    </div>
                </div>

                {/* Empty state */}
                {errors.length === 0 && (
                    <div className="space-y-4 py-10 text-center">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-2xl flex items-center justify-center mx-auto">
                            <Icon name="check-circle" size={32} style={{ }} />
                        </div>
                        <p className="text-slate-500 font-medium">{t('errors.no_errors', 'Aucune erreur à réviser. Excellent travail !')}</p>
                    </div>
                )}

                {/* Pending errors */}
                {pending.map((error) => (
                    <div key={error.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                        {/* Skill badge + header */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                            <span className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${skillColors[error.skill_type] ?? 'bg-slate-100 text-slate-600'}`}>
                                <Icon name={skillIcons[error.skill_type] ?? 'book'} size={12} />
                                {({ reading: 'Lecture', listening: 'Écoute', writing: 'Écrit', grammar: 'Grammaire', speaking: 'Oral', vocabulary: 'Vocabulaire' } as Record<string, string>)[error.skill_type] ?? error.skill_type}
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
                                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">{t('errors.question', 'Question')}</p>
                                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{error.prompt}</p>
                                </div>
                            )}

                            {!error.recall ? (
                                /* Une redaction corrigee par l'IA n'a pas de reponse
                                   attendue : demander de la retaper la comptait fausse a
                                   chaque revision, pour toujours. On montre ce qui a
                                   vraiment une valeur pedagogique : sa reponse et
                                   l'explication. */
                                <>
                                    <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-800/30">
                                        <p className="text-xs font-bold text-red-400 uppercase tracking-wide mb-1">{t('errors.your_answer', 'Ta réponse')}</p>
                                        <p className="text-sm text-red-700 dark:text-red-300 font-medium whitespace-pre-line">{error.user_answer}</p>
                                    </div>
                                    {error.explanation && (
                                        <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800/30">
                                            <p className="text-xs font-bold text-indigo-400 uppercase tracking-wide mb-1 flex items-center gap-1">
                                                <Icon name="sparkles" size={11} />
                                                {t('errors.explanation', 'Explication')}
                                            </p>
                                            <p className="text-sm text-indigo-700 dark:text-indigo-300 leading-relaxed">{error.explanation}</p>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => dismiss(error)}
                                        className="duo-press w-full py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 font-bold text-sm"
                                    >
                                        {t('errors.got_it', "C'est noté")}
                                    </button>
                                </>
                            ) : !revealed[error.id] ? (
                                <>
                                    {/* Active recall: re-answer BEFORE seeing the solution */}
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">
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
                                                    className="text-left rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:border-blue-300 disabled:opacity-60 dark:bg-slate-900"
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
                                                onChange={(value) => setTyped(prev => ({ ...prev, [error.id]: value }))}
                                                onSubmit={() => attemptRecall(error)}
                                                placeholder={t('errors.your_recall', 'Ta réponse…')}
                                            />
                                            <button
                                                onClick={() => attemptRecall(error)}
                                                disabled={loading === error.id || !(typed[error.id] ?? '').trim()}
                                                className="duo-press w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm disabled:opacity-40"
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
                                    <div className={`rounded-xl p-3 text-center font-black ${wasCorrect[error.id] ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                        {wasCorrect[error.id]
                                            ? t('errors.recall_ok', '✓ Bravo, tu as retenu !')
                                            : t('errors.recall_ko', '✗ Pas encore — revois ci-dessous')}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-800/30">
                                            <p className="text-xs font-bold text-red-400 uppercase tracking-wide mb-1">{t('errors.your_answer', 'Ta réponse')}</p>
                                            <p className="text-sm text-red-700 dark:text-red-300 font-medium">{typed[error.id] || error.user_answer}</p>
                                        </div>
                                        <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-800/30">
                                            <p className="text-xs font-bold text-green-400 uppercase tracking-wide mb-1">{t('errors.correct_answer', 'Bonne réponse')}</p>
                                            <p className="text-sm text-green-700 dark:text-green-300 font-medium">{correction[error.id]?.answer}</p>
                                        </div>
                                    </div>

                                    {correction[error.id]?.explanation && (
                                        <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800/30">
                                            <p className="text-xs font-bold text-indigo-400 uppercase tracking-wide mb-1 flex items-center gap-1">
                                                <Icon name="sparkles" size={11} />
                                                {t('errors.explanation', 'Explication')}
                                            </p>
                                            <p className="text-sm text-indigo-700 dark:text-indigo-300 leading-relaxed">{correction[error.id]?.explanation}</p>
                                        </div>
                                    )}

                                    {/* Le concept, pas la phrase : un exercice neuf sur la meme
                                        difficulte, sinon on memorise un enonce sans comprendre. */}
                                    {fresh[error.id] ? (
                                        <div className="p-4 rounded-xl border-2 border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/40 dark:bg-indigo-900/10 space-y-3">
                                            <p className="text-xs font-bold text-indigo-400 uppercase tracking-wide">
                                                {t('errors.similar_title', 'Même difficulté, autre phrase')}
                                            </p>
                                            {fresh[error.id]!.options.length > 0 ? (
                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                                                    {fresh[error.id]!.prompt}
                                                </p>
                                            ) : (
                                                <BlankSentence
                                                    text={fresh[error.id]!.prompt}
                                                    value={freshAnswer[error.id] ?? ''}
                                                    onChange={(value) => setFreshAnswer(prev => ({ ...prev, [error.id]: value }))}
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
                                                                disabled={freshChecking === error.id || (freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined)}
                                                                className="text-left rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:border-indigo-300 disabled:opacity-60 dark:bg-slate-900"
                                                            >
                                                                <span className="text-indigo-400 font-black mr-2">{letter}</span>{option}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => checkFresh(error.id, freshAnswer[error.id] ?? '')}
                                                    disabled={freshChecking === error.id || !(freshAnswer[error.id] ?? '').trim() || (freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined)}
                                                    className="duo-press w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm disabled:opacity-40"
                                                >
                                                    {t('errors.check', 'Vérifier')}
                                                </button>
                                            )}

                                            {freshVerdict[error.id] !== null && freshVerdict[error.id] !== undefined && (
                                                <div className="space-y-2">
                                                    <p className={`rounded-xl p-2.5 text-center font-black text-sm ${freshVerdict[error.id] ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                                        {freshVerdict[error.id]
                                                            ? t('errors.recall_ok', '✓ Bravo, tu as retenu !')
                                                            : `${t('errors.correct_answer', 'Bonne réponse')} : ${freshCorrection[error.id]?.answer ?? ''}`}
                                                    </p>
                                                    {freshCorrection[error.id]?.explanation && (
                                                        <p className="text-sm text-indigo-700 dark:text-indigo-300 leading-relaxed">{freshCorrection[error.id]?.explanation}</p>
                                                    )}
                                                    <button
                                                        onClick={() => askSimilar(error.id)}
                                                        disabled={freshLoading === error.id}
                                                        className="w-full py-2 rounded-xl border-2 border-indigo-200 text-indigo-700 font-bold text-sm disabled:opacity-40"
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
                                            className="duo-press w-full py-2.5 rounded-xl border-2 border-indigo-300 text-indigo-700 dark:text-indigo-300 font-bold text-sm disabled:opacity-40"
                                        >
                                            {freshLoading === error.id
                                                ? t('errors.similar_loading', 'Écriture en cours…')
                                                : t('errors.similar_ask', "M'entraîner sur la même difficulté")}
                                        </button>
                                    )}

                                    {freshError[error.id] && (
                                        <p role="alert" className="text-sm font-medium text-amber-700 dark:text-amber-300">{freshError[error.id]}</p>
                                    )}

                                    <button
                                        onClick={() => dismiss(error)}
                                        className="duo-press w-full py-2.5 rounded-xl bg-green-700 text-white font-bold text-sm"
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
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{t('errors.reviewed', 'Révisé')}</p>
                        {done.map((error) => (
                            <div key={error.id} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 opacity-60 flex items-center gap-3">
                                <Icon name="check-circle" size={18} style={{ }} />
                                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">{correction[error.id]?.answer || error.prompt}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Completion message */}
                {errors.length > 0 && pending.length === 0 && (
                    <div className="text-center py-10 space-y-3">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-2xl flex items-center justify-center mx-auto animate-bounce">
                            <Icon name="trophy" size={32} style={{ }} />
                        </div>
                        <p className="font-black text-slate-900 dark:text-white text-lg">{t('errors.all_done', 'Session terminée !')}</p>
                        <p className="text-slate-500 text-sm">{t('errors.keep_practicing', 'Continuez à pratiquer pour consolider vos acquis.')}</p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
