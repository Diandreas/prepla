import { Illustration } from '@/components/illustration';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

function Icon({ name, size = 20, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain', ...style }} />;
}

interface VocabWord {
    id: number;
    word: string;
    language_slug: string;
    definition: string | null;
    ipa: string | null;
    examples: string[];
    source: string;
    next_review_at: string | null;
    created_at: string;
}

interface Props {
    words: {
        data: VocabWord[];
        total: number;
        per_page: number;
        current_page: number;
        last_page: number;
    };
    dueCount: number;
}

const sourceBadge: Record<string, string> = {
    exercise: 'bg-indigo-100 text-indigo-700',
    dictionary: 'bg-blue-100 text-blue-700',
    manual: 'bg-slate-100 text-slate-600',
};

export default function VocabularyIndex({ words, dueCount }: Props) {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');

    const filtered = words.data.filter(
        (w) => w.word.toLowerCase().includes(search.toLowerCase()) || (w.definition ?? '').toLowerCase().includes(search.toLowerCase()),
    );

    const isDue = (word: VocabWord) => {
        if (!word.next_review_at) return false;
        return new Date(word.next_review_at) <= new Date();
    };

    return (
        <AppLayout>
            <Head title={t('vocabulary.title', 'Mon Vocabulaire')} />

            <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
                {/* Header */}
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                    <div>
                        <h1 className="flex items-center gap-3 text-3xl font-black text-slate-900 dark:text-white">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-200">
                                <Icon name="vocabulary" size={28} style={{ filter: 'brightness(0) invert(1)' }} />
                            </div>
                            {t('vocabulary.title', 'Mon Vocabulaire')}
                        </h1>
                        <p className="mt-2 font-medium text-slate-500 dark:text-slate-400">
                            {words.total} {t('vocabulary.words_saved', 'mots sauvegardés')}
                        </p>
                    </div>
                    <div className="flex gap-3">
                        {dueCount > 0 && (
                            <Link
                                href={route('vocabulary.review')}
                                className="flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 font-black text-amber-950 shadow-lg shadow-amber-200 transition-all hover:scale-105 active:scale-95"
                            >
                                <Icon name="review" size={18} style={{ filter: 'brightness(0) invert(1)' }} />
                                {t('vocabulary.review_due', 'Réviser')} ({dueCount})
                            </Link>
                        )}
                        <Link
                            href={route('vocabulary.learn')}
                            className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 font-black text-white shadow-lg shadow-indigo-200 transition-all hover:scale-105 active:scale-95"
                        >
                            <Icon name="sparkles" size={18} style={{ filter: 'brightness(0) invert(1)' }} />
                            {t('vocabulary.discover', 'Découvrir')}
                        </Link>
                    </div>
                </div>

                {/* Search */}
                <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center opacity-40">
                        <Icon name="search" size={18} />
                    </div>
                    <input
                        type="text"
                        placeholder={t('vocabulary.search_placeholder', 'Rechercher un mot...')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-2xl border-2 border-slate-100 bg-white py-4 pr-6 pl-12 font-medium shadow-sm transition-all focus:border-indigo-500 focus:ring-0 dark:border-slate-800 dark:bg-slate-900"
                    />
                </div>

                {/* Words grid */}
                {filtered.length === 0 ? (
                    <div className="space-y-4 py-20 text-center">
                        {search ? (
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                                <Icon name="vocabulary" size={32} className="opacity-30" />
                            </div>
                        ) : (
                            // Carnet vraiment vide (pas une recherche sans resultat) : l'illustration.
                            <Illustration src="/illustrations/etats/carnet-vide.webp" alt="Un carnet de mots encore vide" size={160} />
                        )}
                        <p className="font-medium text-slate-400">
                            {search
                                ? t('vocabulary.no_results', 'Aucun mot trouvé.')
                                : t('vocabulary.empty', 'Aucun mot sauvegardé. Commence à pratiquer !')}
                        </p>
                        {!search && (
                            <Link
                                href={route('practice.index')}
                                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
                            >
                                <Icon name="arrow-right" size={14} style={{ filter: 'brightness(0) invert(1)' }} />
                                {t('vocabulary.start_practice', 'Commencer à pratiquer')}
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {filtered.map((word) => (
                            <div
                                key={word.id}
                                className={`group rounded-2xl border-2 bg-white p-5 transition-all hover:shadow-lg dark:bg-slate-900 ${isDue(word) ? 'border-amber-300 dark:border-amber-700' : 'border-slate-100 hover:border-indigo-200 dark:border-slate-800'}`}
                            >
                                <div className="mb-3 flex items-start justify-between gap-3">
                                    <div>
                                        <h3 className="text-lg font-black text-slate-900 transition-colors group-hover:text-indigo-600 dark:text-white">
                                            {word.word}
                                        </h3>
                                        {word.ipa && <span className="font-mono text-xs text-slate-400">{word.ipa}</span>}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        {isDue(word) && (
                                            <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-700 uppercase">
                                                À réviser
                                            </span>
                                        )}
                                        <span
                                            className={`rounded-lg px-2 py-0.5 text-xs font-black uppercase ${sourceBadge[word.source] ?? 'bg-slate-100 text-slate-500'}`}
                                        >
                                            {word.source}
                                        </span>
                                    </div>
                                </div>
                                {word.definition && (
                                    <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 italic dark:text-slate-400">
                                        "{word.definition}"
                                    </p>
                                )}
                                {word.examples?.[0] && (
                                    <p className="mt-2 line-clamp-1 text-xs text-slate-400 dark:text-slate-500">ex. {word.examples[0]}</p>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {words.last_page > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-4">
                        {words.current_page > 1 && (
                            <Link
                                href={`${route('vocabulary.index')}?page=${words.current_page - 1}`}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
                            >
                                ←
                            </Link>
                        )}
                        <span className="px-2 text-sm text-slate-500">
                            {words.current_page} / {words.last_page}
                        </span>
                        {words.current_page < words.last_page && (
                            <Link
                                href={`${route('vocabulary.index')}?page=${words.current_page + 1}`}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
                            >
                                →
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
