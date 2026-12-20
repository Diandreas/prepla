import { MontrealBanner } from '@/components/montreal-banner';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { ChevronDown, Headphones, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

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
    const [isDiscovering, setIsDiscovering] = useState(false);
    const [lookupTerm, setLookupTerm] = useState('');
    const [lookupWord, setLookupWord] = useState<(Word['dictionary_word'] & { id: number }) | null>(null);
    const [lookupBusy, setLookupBusy] = useState(false);
    const [lookupMessage, setLookupMessage] = useState('');

    // La saisie filtre le carnet. Le bouton lance la recherche d'une définition.
    const searchTerm = lookupTerm.trim().toLowerCase();
    const filteredWords = words.filter(
        (w) => w.dictionary_word.word.toLowerCase().includes(searchTerm) || w.dictionary_word.translation.toLowerCase().includes(searchTerm),
    );
    // Split: words still being learned vs. mastered (shown in a separate section).
    const learningWords = filteredWords.filter((w) => w.status !== 'mastered');
    const masteredWords = filteredWords.filter((w) => w.status === 'mastered');

    const [audioError, setAudioError] = useState<number | null>(null);
    const playAudio = async (wordId: number) => {
        try {
            setAudioError(null);
            const res = await fetch(route('dictionary.audio', { word: wordId }));
            const data = await res.json();
            if (data.url) {
                const audio = new Audio(data.url);
                await audio.play();
            } else setAudioError(wordId);
        } catch {
            setAudioError(wordId);
        }
    };

    return (
        <AppLayout>
            <Head title={tr('Mes mots')} />

            <div className="mx-auto w-full max-w-3xl px-4 pt-3 pb-4 sm:py-5">
                <div className="ring-border bg-card mb-3 rounded-[20px] ring-1">
                    <MontrealBanner page="words">
                        <h1 className="text-xl font-extrabold">{tr('Mes mots')}</h1>
                        <p>
                            {words.length === 0 ? (
                                tr('Tes mots et exemples')
                            ) : (
                                <>
                                    {tr(words.length > 1 ? '{n} mots' : '{n} mot', { n: words.length })} ·{' '}
                                    {tr('{n} à revoir', { n: reviewableCount })}
                                </>
                            )}
                        </p>
                    </MontrealBanner>
                    <div className="flex gap-2 p-3">
                        {reviewableCount > 0 && (
                            <button
                                onClick={() => router.visit(route('dictionary.review_page'))}
                                data-action-principale
                                className="bg-primary text-primary-foreground flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-2 py-2 text-[15px] font-bold transition-opacity hover:opacity-90 sm:px-4"
                            >
                                {t('dictionary.review_btn_dynamic', { count: reviewableCount })}
                            </button>
                        )}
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
                            data-action-principale={reviewableCount ? undefined : true}
                            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-2 py-2 text-[15px] font-bold transition-colors disabled:opacity-50 sm:px-4 ${reviewableCount ? 'border-border bg-card text-foreground hover:bg-muted border' : 'bg-primary text-primary-foreground hover:brightness-95'}`}
                        >
                            <Sparkles size={17} aria-hidden />
                            {isDiscovering ? t('dictionary.loading') : t('dictionary.discover_btn')}
                        </button>
                    </div>
                </div>
                <form
                    className="border-border bg-card focus-within:ring-primary/25 mb-3 flex items-center gap-1 rounded-xl border pl-3 focus-within:ring-2"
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
                    <Search size={18} className="text-muted-foreground shrink-0" aria-hidden />
                    <input
                        type="search"
                        aria-label={tr('Chercher un nouveau mot')}
                        maxLength={100}
                        value={lookupTerm}
                        readOnly={lookupBusy}
                        onChange={(e) => {
                            setLookupTerm(e.target.value);
                            setLookupWord(null);
                            setLookupMessage('');
                        }}
                        placeholder={tr('Chercher un mot')}
                        className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base outline-none"
                    />
                    <button
                        disabled={lookupBusy || !lookupTerm.trim()}
                        className="text-primary-texte hover:bg-primary/5 disabled:text-muted-foreground min-h-11 rounded-r-xl px-3 text-sm font-bold transition-colors"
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
                                    setLookupTerm('');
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
                {/* En cours d'apprentissage */}
                {learningWords.length > 0 && (
                    <div className="border-border divide-border grid grid-cols-1 divide-y overflow-hidden rounded-2xl border">
                        {learningWords.map(renderCard)}
                    </div>
                )}

                {/* Mots maîtrisés — section séparée, repliée visuellement */}
                {masteredWords.length > 0 && (
                    <details open={!!searchTerm || learningWords.length === 0} className="group mt-2">
                        <summary className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-2 focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
                            <Icon name="check-circle" size={16} />
                            <h2 className="text-xs font-bold tracking-wider text-green-700 uppercase dark:text-green-300">
                                {tr('Retenus après révision ({n})', { n: masteredWords.length })}
                            </h2>
                            <ChevronDown aria-hidden="true" className="text-muted-foreground ml-auto size-4 shrink-0 group-open:rotate-180" />
                        </summary>
                        <div className="border-border divide-border grid grid-cols-1 divide-y overflow-hidden rounded-2xl border">
                            {masteredWords.map(renderCard)}
                        </div>
                    </details>
                )}

                {learningWords.length === 0 &&
                    masteredWords.length === 0 &&
                    !lookupWord &&
                    !lookupMessage &&
                    !lookupBusy &&
                    (words.length === 0 && !searchTerm ? (
                        <div className="flex flex-col items-center px-4 py-8 text-center">
                            <p className="text-foreground mt-3 font-bold">{tr('Ton carnet de mots est vide')}</p>
                            <p className="text-muted-foreground mt-1 max-w-xs text-sm">
                                {tr(
                                    'Touche « Découvrir » : tu reçois quelques mots utiles pour ton niveau, avec un exemple. Les mots de tes séances s’ajoutent aussi ici.',
                                )}
                            </p>
                        </div>
                    ) : (
                        <p className="text-muted-foreground py-10 text-center text-sm">
                            {tr('Ce mot ne figure pas dans ton carnet. Touche « Chercher » pour voir sa définition.')}
                        </p>
                    ))}
            </div>
        </AppLayout>
    );

    function renderCard(item: Word) {
        // Une ligne par mot : le mot, sa traduction, l'écoute ; le sens et l'exemple sur demande.
        return (
            <div key={item.id}>
                <details className="group/mot">
                    <summary className="hover:bg-muted/50 flex min-h-14 cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                            <p className="text-foreground flex flex-wrap items-baseline gap-x-2 text-[15px] font-bold [overflow-wrap:anywhere]">
                                {item.dictionary_word.word}
                                <span className="text-primary-texte text-sm font-semibold">{item.dictionary_word.translation}</span>
                            </p>
                            <p className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-xs">
                                <span
                                    aria-hidden="true"
                                    className={`size-1.5 shrink-0 rounded-full ${item.status === 'mastered' ? 'bg-emerald-500' : item.status === 'learning' ? 'bg-amber-500' : 'bg-sky-500'}`}
                                />
                                {item.dictionary_word.skill_level} ·{' '}
                                {item.status === 'mastered'
                                    ? tr('Retenu · à revoir plus tard')
                                    : item.status === 'learning'
                                      ? tr('À consolider')
                                      : tr('Découvert')}
                            </p>
                        </div>
                        <button
                            type="button"
                            aria-label={tr('Écouter {mot}', { mot: item.dictionary_word.word })}
                            onClick={(e) => {
                                e.preventDefault();
                                playAudio(item.dictionary_word_id);
                            }}
                            className="text-primary-texte hover:bg-primary/10 grid size-11 shrink-0 place-items-center rounded-full transition-colors"
                        >
                            <Headphones size={18} aria-hidden />
                        </button>
                        <ChevronDown
                            size={16}
                            className="text-muted-foreground shrink-0 transition-transform group-open/mot:rotate-180"
                            aria-hidden
                        />
                    </summary>
                    <div className="px-3 pb-3 text-sm">
                        <p className="text-muted-foreground">{item.dictionary_word.definition}</p>
                        <p className="text-foreground mt-1.5 leading-relaxed italic">
                            {item.dictionary_word.example || tr('Pas encore d’exemple disponible.')}
                        </p>
                    </div>
                </details>
                {audioError === item.dictionary_word_id && (
                    <p role="status" className="text-destructive px-3 pb-2 text-sm">
                        {tr('Audio indisponible.')}
                    </p>
                )}
            </div>
        );
    }
}
