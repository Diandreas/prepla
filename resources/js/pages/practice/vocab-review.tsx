import { ConfettiBurst } from '@/components/confetti-burst';
import { Renard } from '@/components/renard';
import { VocabReviewSession, type ReviewResult } from '@/components/vocab-review-session';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link, usePage } from '@inertiajs/react';
import { X } from '@/components/prepla-icons';
import { useEffect, useState, type ComponentProps } from 'react';

type SessionProps = ComponentProps<typeof VocabReviewSession>;

export default function VocabReviewPage() {
    const { t } = useT();
    const preferences = usePage().props.learningPreferences as { audio_enabled?: boolean } | undefined;
    const [saveError, setSaveError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [earnedXp, setEarnedXp] = useState(0);
    const [words, setWords] = useState<SessionProps['words'] | null>(null);
    const [distractors, setDistractors] = useState<SessionProps['distractors']>([]);
    const [loading, setLoading] = useState(true);
    const [empty, setEmpty] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [finished, setFinished] = useState(false);
    const [results, setResults] = useState<ReviewResult[]>([]);

    useEffect(() => {
        (async () => {
            try {
                const res = await fetch(`/dictionary/review-session?limit=5`);
                if (res.status === 404) {
                    setEmpty(true);
                    return;
                }
                if (!res.ok) throw new Error('load failed');
                const data = await res.json();
                const w = data.words ?? data;
                if (!w || w.length === 0) {
                    setEmpty(true);
                    return;
                }
                setWords(w);
                setDistractors(data.distractors ?? []);
            } catch {
                setLoadError(true);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const playAudio = async (wordId: number) => {
        try {
            const res = await fetch(`/dictionary/audio/${wordId}`);
            const d = await res.json();
            if (!res.ok || !d.url) return false;
            await new Audio(d.url).play();
            return true;
        } catch {
            return false;
        }
    };

    const onFinish = async (finalResults: ReviewResult[]) => {
        setResults(finalResults);
        setSaving(true);
        setSaveError(false);
        try {
            const xsrf = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
            const token = xsrf ? decodeURIComponent(xsrf.split('=')[1]) : '';
            const response = await fetch('/dictionary/review-batch/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': token,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({ results: finalResults }),
            });
            if (!response.ok) throw new Error('save failed');
            const data = await response.json();
            setEarnedXp(data.xp_earned);
            setFinished(true);
        } catch {
            setSaveError(true);
        } finally {
            setSaving(false);
        }
    };

    return (
        <AppLayout focusMode>
            <Head title={t('Révision du vocabulaire')} />
            <div className="flex min-h-[100dvh] flex-col">
                {/* Barre fine de tâche, comme la séance : fermer + titre */}
                <header className="study-bar study-bar-words mx-auto flex h-12 w-full max-w-2xl items-center gap-1 px-1 pt-[env(safe-area-inset-top)]">
                    <Link
                        href="/dictionary"
                        aria-label={t('Quitter la révision')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </Link>
                    <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t('Révision du vocabulaire')}</h1>
                </header>

                <div className="flex flex-1 items-center justify-center">
                    {loading && (
                        <div className="mx-auto w-full max-w-lg space-y-4 px-4 py-8">
                            <div className="skeleton-shimmer h-2 w-1/3 rounded-full" />
                            <div className="skeleton-shimmer h-24 w-full rounded-2xl" />
                            <div className="grid gap-2.5">
                                <div className="skeleton-shimmer h-12 w-full rounded-xl" />
                                <div className="skeleton-shimmer h-12 w-full rounded-xl" />
                                <div className="skeleton-shimmer h-12 w-full rounded-xl" />
                            </div>
                        </div>
                    )}

                    {empty && (
                        <div className="space-y-3 px-6 py-10 text-center">
                            <Renard pose="reflechit" size={112} decoratif className="h-28 w-28" />
                            <h2 className="text-foreground text-2xl font-black">{t('Rien à réviser')}</h2>
                            <p className="text-muted-foreground text-[15px]">
                                {t('Découvre de nouveaux mots dans le dictionnaire pour les réviser ensuite.')}
                            </p>
                            <Link
                                href="/dictionary"
                                className="bg-primary text-primary-foreground inline-flex h-12 items-center rounded-xl px-6 text-base font-bold"
                            >
                                {t('Retour au dictionnaire')}
                            </Link>
                        </div>
                    )}
                    {loadError && (
                        <div role="alert" className="p-6 text-center">
                            <p>{t('La révision ne peut pas être chargée pour le moment. Tes mots sont conservés.')}</p>
                            <Link href="/dictionary" className="text-primary-texte mt-3 inline-flex min-h-11 items-center font-bold">
                                {t('Retour à Mes mots')}
                            </Link>
                        </div>
                    )}

                    {finished && <ConfettiBurst />}
                    {finished && (
                        <div className="space-y-4 px-6 py-10 text-center">
                            <Renard pose="bravo" size={128} className="h-32 w-32" />
                            <h2 className="text-foreground text-2xl font-black">{t('Session terminée !')}</h2>
                            <p className="text-lg font-bold text-amber-700 dark:text-amber-300">+{earnedXp} XP</p>
                            <div className="flex flex-wrap justify-center gap-2">
                                {results.map((r, i) => (
                                    <div key={i} className={`h-3 w-3 rounded-full ${r.is_correct ? 'bg-green-500' : 'bg-red-500'}`} />
                                ))}
                            </div>
                            <Link
                                href="/dictionary"
                                className="bg-primary text-primary-foreground inline-flex h-12 items-center rounded-xl px-6 text-base font-bold"
                            >
                                {t('Retour au dictionnaire')}
                            </Link>
                        </div>
                    )}

                    {saving && (
                        <p role="status" className="p-6">
                            {t('Enregistrement de ta révision…')}
                        </p>
                    )}
                    {saveError && (
                        <div role="alert" className="p-6 text-center">
                            <p>{t('La révision n’a pas pu être enregistrée. Tes réponses sont conservées ici.')}</p>
                            <button onClick={() => onFinish(results)} className="bg-primary text-primary-foreground mt-3 rounded-xl px-5 py-3">
                                {t('Réessayer')}
                            </button>
                        </div>
                    )}
                    {!loading && !empty && !finished && !saving && !saveError && words && (
                        <div className="w-full">
                            <VocabReviewSession
                                words={words}
                                distractors={distractors}
                                onPlayAudio={playAudio}
                                onFinish={onFinish}
                                audioEnabled={preferences?.audio_enabled !== false}
                            />
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
