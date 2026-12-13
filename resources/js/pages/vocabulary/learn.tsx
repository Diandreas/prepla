import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

function Icon({ name, size = 20, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain', ...style }} />;
}

interface Props {
    language: string;
}

interface WordData {
    word: string;
    definition: string;
    ipa: string | null;
    translation: string | null;
    examples: string[];
}

export default function VocabularyLearn({ language }: Props) {
    const { t } = useTranslation();
    const [word, setWord] = useState<WordData | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchNewWord = async () => {
        setLoading(true);
        try {
            const response = await fetch(route('vocabulary.random', { languageSlug: language }));
            if (response.ok) {
                const data = await response.json();
                setWord(data);
            }
        } catch (error) {
            console.error('Failed to fetch word:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNewWord();
    }, []);

    const handleSave = () => {
        if (!word || saving) return;
        setSaving(true);
        router.post(
            route('vocabulary.store'),
            {
                word: word.word,
                language_slug: language,
                source: 'dictionary',
            },
            {
                onSuccess: () => {
                    setSaving(false);
                    fetchNewWord();
                },
                onFinish: () => setSaving(false),
            },
        );
    };

    return (
        <AppLayout>
            <Head title={t('vocabulary.learn_title', 'Découvrir du vocabulaire')} />

            <div className="mx-auto max-w-2xl space-y-8 px-4 py-10 text-center">
                <div className="space-y-2">
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white">{t('vocabulary.discover_words', 'Nouveaux mots')}</h1>
                    <p className="font-medium text-slate-500 italic dark:text-slate-400">
                        {t('vocabulary.discover_subtitle', 'Enrichis ton lexique chaque jour')}
                    </p>
                </div>

                <Card className="flex min-h-[400px] flex-col justify-center overflow-hidden rounded-[40px] border-none bg-white shadow-2xl shadow-indigo-100 transition-all duration-500 dark:bg-slate-900">
                    <CardContent className="space-y-8 p-10">
                        {loading ? (
                            <div className="flex animate-pulse flex-col items-center justify-center space-y-4">
                                <div className="h-12 w-48 rounded-full bg-slate-100 dark:bg-slate-800" />
                                <div className="h-4 w-32 rounded-full bg-slate-100 opacity-50 dark:bg-slate-800" />
                                <div className="mt-8 h-20 w-full rounded-3xl bg-slate-50 dark:bg-slate-800/50" />
                            </div>
                        ) : word ? (
                            <div className="animate-in fade-in zoom-in space-y-8 duration-500">
                                <div className="space-y-2">
                                    <Badge className="rounded-full border-none bg-indigo-100 px-4 py-1 font-black tracking-widest text-indigo-700 uppercase hover:bg-indigo-100">
                                        {language}
                                    </Badge>
                                    <h2 className="text-6xl font-black tracking-tight text-slate-900 dark:text-white">{word.word}</h2>
                                    {word.ipa && <p className="font-mono text-xl font-medium text-indigo-500 italic">/{word.ipa}/</p>}
                                </div>

                                <div className="space-y-4">
                                    <div className="group relative rounded-[32px] bg-slate-50 p-6 dark:bg-slate-800/50">
                                        <div className="absolute -top-3 left-6 rounded-full border border-slate-100 bg-white px-3 py-1 text-xs font-black tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-900">
                                            {t('vocabulary.definition', 'Définition')}
                                        </div>
                                        <p className="text-lg leading-relaxed font-medium text-slate-700 italic dark:text-slate-300">
                                            "{word.definition}"
                                        </p>
                                    </div>

                                    {word.examples && word.examples.length > 0 && (
                                        <div className="space-y-2 px-4 text-left">
                                            <p className="ml-2 text-xs font-black tracking-wider text-slate-400 uppercase">
                                                {t('vocabulary.example', 'Exemple')}
                                            </p>
                                            <p className="leading-relaxed font-medium text-slate-500 dark:text-slate-400">• {word.examples[0]}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <p className="text-slate-400">Impossible de charger un mot.</p>
                                <Button onClick={fetchNewWord} variant="outline" className="rounded-2xl font-bold">
                                    Réessayer
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="flex items-center justify-center gap-4 pt-4">
                    <Button
                        size="lg"
                        variant="outline"
                        onClick={fetchNewWord}
                        disabled={loading || saving}
                        className="h-16 rounded-3xl border-2 border-slate-100 px-8 font-black tracking-widest uppercase transition-all hover:border-slate-200 hover:bg-slate-50 active:scale-95 disabled:opacity-50"
                    >
                        {t('vocabulary.skip', 'Passer')}
                    </Button>
                    <Button
                        size="lg"
                        onClick={handleSave}
                        disabled={loading || saving || !word}
                        className="h-16 rounded-3xl bg-indigo-600 px-10 font-black tracking-widest text-white uppercase shadow-xl shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 active:scale-95 disabled:bg-slate-400 disabled:shadow-none"
                    >
                        {saving ? (
                            t('vocabulary.saving', 'Enregistrement...')
                        ) : (
                            <div className="flex items-center gap-3">
                                <Icon name="check" size={20} style={{ filter: 'brightness(0) invert(1)' }} />
                                {t('vocabulary.add_word', 'Ajouter au lexique')}
                            </div>
                        )}
                    </Button>
                </div>

                <Link
                    href={route('vocabulary.index')}
                    className="inline-block text-sm font-bold text-slate-400 transition-colors hover:text-indigo-600"
                >
                    {t('vocabulary.back_to_list', 'Retour à ma liste')}
                </Link>
            </div>
        </AppLayout>
    );
}
