import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useT } from '@/lib/i18n/traduire';

function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
    return <img src={`/icons/${name}.png`} alt="" width={size} height={size} className={className} style={{ objectFit: 'contain' }} />;
}

interface Word {
    id: number;
    dictionary_word_id: number;
    dictionary_word: {
        word: string;
        language: string;
        definition: string;
        example: string;
        translation: string;
        skill_level: string;
    };
    status: string;
    last_reviewed_at: string;
}

interface Props {
    language: string;
    words: Word[];
    reviewableCount: number;
}

export default function Dictionary({ words, reviewableCount, language }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    const [searchTerm, setSearchTerm] = useState('');
    const [isDiscovering, setIsDiscovering] = useState(false);
    const [lookupTerm, setLookupTerm] = useState('');
    const [lookupWord, setLookupWord] = useState<(Word['dictionary_word'] & { id: number }) | null>(null);
    const [lookupBusy, setLookupBusy] = useState(false);
    const [lookupMessage, setLookupMessage] = useState('');

    const filteredWords = words.filter(
        (w) =>
            w.dictionary_word.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
            w.dictionary_word.translation.toLowerCase().includes(searchTerm.toLowerCase()),
    );
    // Split: words still being learned vs. mastered (shown in a separate section).
    const learningWords = filteredWords.filter((w) => w.status !== 'mastered');
    const masteredWords = filteredWords.filter((w) => w.status === 'mastered');

    const playAudio = async (wordId: number) => {
        try {
            const res = await fetch(route('dictionary.audio', { word: wordId }));
            const data = await res.json();
            if (data.url) {
                const audio = new Audio(data.url);
                audio.play();
            }
        } catch {
            console.error('Erreur audio');
        }
    };

    return (
        <AppLayout>
            <Head title={tr('Mes mots')} />

            <div className="mx-auto max-w-5xl px-3 py-3 sm:px-4 sm:py-5">
                {/* Telephone : le titre est deja dans la barre du haut ; l'en-tete a mascotte ne reste que sur grand ecran. */}
                <header className="border-primary/15 bg-primary/5 mb-5 hidden items-center gap-4 rounded-2xl border p-4 sm:flex">
                    <img src="/illustrations/prepla-guide/welcome.png" alt="" width="80" height="80" className="h-20 w-20 shrink-0 object-contain" />
                    <div>
                        <h1 className="text-2xl font-extrabold">{tr('Mes mots')}</h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {tr('Des mots rencontrés dans tes séances, des exemples pour les réutiliser et de courtes révisions au bon moment.')}
                        </p>
                    </div>
                </header>
                <form
                    className="mb-3 flex gap-2 sm:mb-4"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (!lookupTerm.trim() || lookupBusy) return;
                        setLookupBusy(true);
                        setLookupWord(null);
                        setLookupMessage('');
                        try {
                            const { data } = await axios.get(
                                `/dictionary/lookup/${encodeURIComponent(language)}/${encodeURIComponent(lookupTerm.trim())}`,
                            );
                            setLookupWord(data);
                        } catch {
                            setLookupMessage(tr('La recherche est indisponible. Réessaie dans un instant.'));
                        } finally {
                            setLookupBusy(false);
                        }
                    }}
                >
                    <input
                        aria-label={tr('Chercher un nouveau mot')}
                        maxLength={100}
                        value={lookupTerm}
                        onChange={(e) => setLookupTerm(e.target.value)}
                        placeholder={tr('Que veut dire ce mot ?')}
                        className="border-border bg-card h-11 min-w-0 flex-1 rounded-xl border px-4 text-base"
                    />
                    <button
                        disabled={lookupBusy || !lookupTerm.trim()}
                        className="border-border bg-card text-foreground h-11 rounded-xl border px-4 text-sm font-bold disabled:opacity-50"
                    >
                        {lookupBusy ? '…' : tr('Chercher')}
                    </button>
                </form>
                {lookupMessage && (
                    <p role="status" className="text-muted-foreground mb-4 text-sm">
                        {lookupMessage}
                    </p>
                )}
                {lookupWord && (
                    <div className="border-primary/20 bg-card mb-5 rounded-2xl border p-4">
                        <h2 className="font-bold">
                            {lookupWord.word} · {lookupWord.translation}
                        </h2>
                        <p className="text-muted-foreground mt-2 text-sm">{lookupWord.definition}</p>
                        <p className="mt-2 text-sm italic">{lookupWord.example}</p>
                        <button
                            disabled={lookupBusy}
                            className="text-primary-texte mt-2 min-h-11 text-sm font-bold"
                            onClick={async () => {
                                setLookupBusy(true);
                                try {
                                    await axios.post(route('dictionary.save'), { dictionary_word_id: lookupWord.id });
                                    setLookupMessage(tr('Mot gardé dans Mes mots.'));
                                    setLookupWord(null);
                                    router.reload({ only: ['words', 'reviewableCount'] });
                                } catch {
                                    setLookupMessage(tr('Le mot n’a pas été enregistré. Réessaie.'));
                                } finally {
                                    setLookupBusy(false);
                                }
                            }}
                        >
                            {tr('+ Garder ce mot')}
                        </button>
                    </div>
                )}
                {/* Title moved to the global header → only the actions remain here,
                    freeing the vertical space for the word list. */}
                <div className="mb-3 flex gap-2 sm:mb-4 sm:gap-3">
                    <button
                        onClick={() => router.visit(route('dictionary.review_page'))}
                        disabled={reviewableCount === 0}
                        data-action-principale
                        className="bg-primary text-primary-foreground flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {t('dictionary.review_btn_dynamic', { count: reviewableCount })}
                    </button>
                    <button
                        onClick={() => {
                            setIsDiscovering(true);
                            router.post(
                                route('dictionary.discover'),
                                {},
                                {
                                    onFinish: () => setIsDiscovering(false),
                                },
                            );
                        }}
                        disabled={isDiscovering}
                        className="border-border bg-card text-foreground hover:bg-muted flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-[15px] font-bold transition-colors disabled:opacity-50"
                    >
                        <Icon name="sparkles" size={18} />
                        {isDiscovering ? t('dictionary.loading') : t('dictionary.discover_btn')}
                    </button>
                </div>

                {/* Filtrer n'a de sens qu'a partir de quelques mots gardes. */}
                {words.length > 5 && (
                    <div className="relative mb-3 sm:mb-4">
                        <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center opacity-40">
                            <Icon name="search" size={16} />
                        </div>
                        <input
                            type="text"
                            placeholder={t('dictionary.search_placeholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="border-border bg-card focus:border-primary h-11 w-full rounded-xl border pr-4 pl-10 text-base transition-all focus:ring-0"
                        />
                    </div>
                )}

                {/* En cours d'apprentissage */}
                {learningWords.length > 0 && (
                    <div className="border-border divide-border grid grid-cols-1 divide-y overflow-hidden rounded-2xl border">
                        {learningWords.map(renderCard)}
                    </div>
                )}

                {/* Mots maîtrisés — section séparée, repliée visuellement */}
                {masteredWords.length > 0 && (
                    <div className="mt-5 sm:mt-6">
                        <div className="mb-2.5 flex items-center gap-2">
                            <Icon name="check-circle" size={16} />
                            <h2 className="text-xs font-bold tracking-wider text-green-700 uppercase dark:text-green-300">
                                {tr('Retenus après révision ({n})', { n: masteredWords.length })}
                            </h2>
                        </div>
                        <div className="border-border divide-border grid grid-cols-1 divide-y overflow-hidden rounded-2xl border">
                            {masteredWords.map(renderCard)}
                        </div>
                    </div>
                )}

                {learningWords.length === 0 &&
                    masteredWords.length === 0 &&
                    (words.length === 0 ? (
                        // Ecran vide : la mascotte invite a commencer, au lieu d'une phrase grise seule.
                        <div className="flex flex-col items-center px-4 py-8 text-center">
                            <Renard pose="reflechit" size={112} decoratif className="h-24 w-24" />
                            <p className="text-foreground mt-3 font-bold">{tr('Ton carnet de mots est vide')}</p>
                            <p className="text-muted-foreground mt-1 max-w-xs text-sm">
                                {tr('Touche « Découvrir » : tu reçois quelques mots utiles pour ton niveau, avec un exemple. Les mots de tes séances s’ajoutent aussi ici.')}
                            </p>
                        </div>
                    ) : (
                        <p className="text-muted-foreground py-10 text-center text-sm">{tr('Aucun mot ne correspond à ta recherche.')}</p>
                    ))}
            </div>
        </AppLayout>
    );

    function renderCard(item: Word) {
        // Une ligne par mot : le mot, sa traduction, l'écoute ; le sens et l'exemple sur demande.
        return (
            <details key={item.id} className="group/mot">
                <summary className="hover:bg-muted/50 flex min-h-14 cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0 flex-1">
                        <p className="text-foreground truncate text-[15px] font-bold">
                            {item.dictionary_word.word}
                            <span className="text-primary-texte ml-2 text-sm font-semibold">{item.dictionary_word.translation}</span>
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                            {item.dictionary_word.skill_level} ·{' '}
                            {item.status === 'mastered' ? tr('Retenu · à revoir plus tard') : item.status === 'learning' ? tr('À consolider') : tr('Découvert')}
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label={tr('Écouter {mot}', { mot: item.dictionary_word.word })}
                        onClick={(e) => {
                            e.preventDefault();
                            playAudio(item.dictionary_word_id);
                        }}
                        className="hover:bg-muted grid size-11 shrink-0 place-items-center rounded-lg transition-colors"
                    >
                        <Icon name="headphones" size={18} />
                    </button>
                </summary>
                <div className="px-3 pb-3 text-sm">
                    <p className="text-muted-foreground">{item.dictionary_word.definition}</p>
                    <p className="text-foreground mt-1.5 leading-relaxed italic">
                        {item.dictionary_word.example || tr('Pas encore d’exemple disponible.')}
                    </p>
                </div>
            </details>
        );
    }
}
