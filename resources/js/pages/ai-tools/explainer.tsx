import { ArtIcon } from '@/components/art-icon';
import { Markdown } from '@/components/markdown';
import { Renard } from '@/components/renard';
import { useTutorInputTools } from '@/components/tutor-input-tools';
import AppLayout from '@/layouts/app-layout';
import { instanceCourante } from '@/lib/instance';
import { nomDeLangue } from '@/lib/types-exercice';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import { ArrowLeft, Send, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

interface TutorContext {
    userId: number;
    examId: number | null;
    practiceLanguage: string | null;
    explanationLanguage: string;
    level: string | null;
}

// Les deux premières questions sont celles auxquelles le tuteur ne savait pas
// répondre : il ignorait où en était l'apprenant. Elles passent devant, parce
// que c'est l'accompagnement qui manquait, pas les règles de grammaire.
const STARTERS = [
    'Où j’en suis ? Dis-moi franchement.',
    'Je fais quoi maintenant ?',
    'Fais-moi parler : donne-moi une phrase à dire à voix haute.',
    'Explique-moi une règle de grammaire avec des exemples.',
];

export default function Explainer({ tutorContext }: { tutorContext: TutorContext }) {
    return (
        <Tutor
            key={`${tutorContext.userId}:${tutorContext.examId}:${tutorContext.explanationLanguage}:${tutorContext.level}`}
            tutorContext={tutorContext}
        />
    );
}

/** L'avatar du coach : le renard, ou une ampoule si l'instance n'a pas de mascotte. */
function Avatar() {
    return instanceCourante().mascotte ? (
        <Renard pose="reflechit" size={36} decoratif className="mx-0 size-9 shrink-0 drop-shadow-none" />
    ) : (
        <ArtIcon name="lightbulb" size={36} tone="amber" className="shrink-0" />
    );
}

function Tutor({ tutorContext }: { tutorContext: TutorContext }) {
    const { t, langue } = useT();
    const langueExplications = t(nomDeLangue(tutorContext.explanationLanguage));
    const languePratiquee = tutorContext.practiceLanguage ? t(tutorContext.practiceLanguage) : null;
    const STORAGE_KEY = `prepla-tutor-v2:${tutorContext.userId}:${tutorContext.examId ?? 'none'}:${tutorContext.explanationLanguage}`;
    const GREETING: Message = {
        role: 'assistant',
        content: languePratiquee
            ? tutorContext.level
                ? t('Je t’aide à pratiquer : **{langue}** · niveau **{niveau}**. Mes explications suivent ta langue de profil : **{explications}**. Quelle notion veux-tu travailler ?', { langue: languePratiquee, niveau: tutorContext.level, explications: langueExplications })
                : t('Je t’aide à pratiquer : **{langue}**. Mes explications suivent ta langue de profil : **{explications}**. Quelle notion veux-tu travailler ?', { langue: languePratiquee, explications: langueExplications })
            : t('Quelle langue souhaites-tu pratiquer ? Choisis ton objectif dans ton profil pour que je puisse adapter mes réponses.'),
    };
    // Persist the conversation so it survives reloads/navigation.
    const [messages, setMessages] = useState<Message[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length)
                    return [
                        GREETING,
                        ...parsed
                            .slice(1)
                            .filter((message: Message) => ['user', 'assistant'].includes(message?.role) && typeof message?.content === 'string'),
                    ];
            }
        } catch {
            /* ignore */
        }
        return [GREETING];
    });
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [mediaBusy, setMediaBusy] = useState(false);
    const [sendError, setSendError] = useState<string | null>(null);
    const endRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Save on every change.
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
        } catch {
            /* ignore */
        }
    }, [messages, STORAGE_KEY]);

    // La barre de saisie est collée en bas et sa hauteur varie (le champ
    // grandit, une ligne d'état peut s'ajouter) : on réserve sa hauteur exacte
    // sous la conversation pour que le dernier message ne passe jamais dessous.
    const barreRef = useRef<HTMLDivElement>(null);
    const [hauteurBarre, setHauteurBarre] = useState(88);
    useLayoutEffect(() => {
        const barre = barreRef.current;
        if (!barre || typeof ResizeObserver === 'undefined') return;
        const obs = new ResizeObserver(() => setHauteurBarre(barre.offsetHeight));
        obs.observe(barre);
        return () => obs.disconnect();
    }, []);

    // Le champ grandit avec le texte, jusqu'à 5 lignes environ.
    useLayoutEffect(() => {
        const champ = inputRef.current;
        if (!champ) return;
        champ.style.height = 'auto';
        champ.style.height = `${Math.min(champ.scrollHeight, 136)}px`;
    }, [input]);

    // Auto-scroll to the latest message.
    useEffect(() => {
        if (messages.length > 1 || sending) {
            endRef.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                block: 'end',
            });
        }
    }, [messages, sending]);

    const outils = useTutorInputTools({
        disabled: sending,
        onBusy: setMediaBusy,
        onText: (text) => {
            setInput((previous) => (previous.trim() ? `${previous}\n\n${text}` : text));
            inputRef.current?.focus();
        },
    });

    function clearChat() {
        setMessages([GREETING]);
        setSendError(null);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            /* ignore */
        }
    }

    async function handleSend() {
        if (!input.trim() || sending || mediaBusy) return;
        const question = input.trim();
        const userMessage: Message = { role: 'user', content: question };
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        setSending(true);
        setSendError(null);

        try {
            const res = await axios.post(route('ai-tools.explainer.ask'), {
                messages: newMessages.slice(1), // exclude local greeting
            });
            setMessages((prev) => [...prev, { role: 'assistant', content: res.data.reply }]);
        } catch (error) {
            setMessages((prev) => prev.slice(0, -1));
            setInput(question);
            setSendError(
                axios.isAxiosError(error) && [429, 503].includes(error.response?.status ?? 0)
                    ? t('Le tuteur est très sollicité pour le moment. Ta question est conservée : réessaie dans quelques instants.')
                    : t('La réponse n’a pas pu être chargée. Ta question est conservée : vérifie ta connexion et réessaie.'),
            );
        } finally {
            setSending(false);
        }
    }

    const envoiImpossible = !input.trim() || sending || mediaBusy;

    return (
        <AppLayout focusMode>
            <Head title={t('Ton coach')} />

            {/* Barre fine : retour, titre, effacer. */}
            <header className="border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                    <Link
                        href="/ai-tools"
                        aria-label={t('Retour aux outils IA')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ArrowLeft className="size-5" aria-hidden="true" />
                    </Link>
                    <div className="min-w-0 flex-1 leading-tight">
                        <h1 className="truncate text-[15px] font-semibold">{t('Ton coach')}</h1>
                        <p className="text-muted-foreground truncate text-xs">
                            {[languePratiquee ?? t('Langue à choisir'), tutorContext.level].filter(Boolean).join(' · ')} ·{' '}
                            {t('explications en {langue}', { langue: ['fr', 'es', 'it'].includes(langue) ? langueExplications.toLowerCase() : langueExplications })}
                        </p>
                    </div>
                    {messages.length > 1 ? (
                        <button
                            type="button"
                            onClick={clearChat}
                            disabled={sending}
                            aria-label={t('Effacer la conversation')}
                            title={t('Effacer la conversation')}
                            className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40"
                        >
                            <Trash2 className="size-5" aria-hidden="true" />
                        </button>
                    ) : (
                        <span className="size-11 shrink-0" aria-hidden="true" />
                    )}
                </div>
            </header>

            {/* Les messages, directement sur le fond : pas de carte autour. */}
            <main
                className="text-foreground mx-auto max-w-2xl px-4 pt-[calc(3.75rem+env(safe-area-inset-top))]"
                style={{ paddingBottom: hauteurBarre + 12 }}
            >
                <div className="space-y-4" role="log" aria-label={t('Conversation avec le tuteur')} aria-live="polite" aria-relevant="additions text">
                    {messages.map((msg, i) => (
                        <div key={i}>
                            <div className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                                {msg.role === 'assistant' && <Avatar />}
                                <div
                                    className={`max-w-[85%] min-w-0 overflow-x-hidden rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed break-words ${
                                        msg.role === 'user'
                                            ? 'bg-primary text-primary-foreground rounded-br-md whitespace-pre-wrap'
                                            : 'bg-muted text-foreground rounded-bl-md'
                                    }`}
                                >
                                    {msg.role === 'assistant' ? <Markdown content={msg.content} /> : msg.content}
                                </div>
                            </div>
                            {/* Un seul rappel, sous le premier message. */}
                            {i === 0 && (
                                <p className="text-muted-foreground mt-2 pl-11 text-[13px] leading-snug">
                                    {t('L’IA peut se tromper : vérifie l’important dans tes cours. Audio et photos sont envoyés au service IA pour en lire le texte.')}
                                </p>
                            )}
                        </div>
                    ))}
                    {sending && (
                        <div className="flex items-end gap-2">
                            <Avatar />
                            <p className="bg-muted text-muted-foreground rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[15px]" role="status">
                                {t('Le coach réfléchit…')}
                            </p>
                        </div>
                    )}
                    {messages.length === 1 && !sending && (
                        <div className="pl-11">
                            <p className="text-muted-foreground mb-2 text-[13px] font-semibold">{t('Pour commencer :')}</p>
                            <div className="flex flex-wrap gap-2">
                                {STARTERS.map((question) => (
                                    <button
                                        key={question}
                                        type="button"
                                        onClick={() => {
                                            setInput(t(question));
                                            inputRef.current?.focus();
                                        }}
                                        className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring min-h-11 rounded-2xl border px-3.5 py-2 text-left text-[15px] leading-snug transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        {t(question)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div ref={endRef} style={{ scrollMarginBottom: hauteurBarre + 12 }} />
                </div>
            </main>

            {/* La saisie, collée en bas : dicter, photo, champ, envoyer. */}
            <div ref={barreRef} className="border-border/70 bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl">
                <div className="mx-auto max-w-2xl px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    {outils.statut}
                    {sendError && (
                        <p
                            role="alert"
                            className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-[13px] leading-snug text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                        >
                            {sendError}
                        </p>
                    )}
                    <form
                        className="flex items-end gap-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void handleSend();
                        }}
                    >
                        <div className="flex shrink-0 items-center pb-0.5">{outils.boutons}</div>
                        <textarea
                            ref={inputRef}
                            rows={1}
                            aria-label={t('Ta question au tuteur')}
                            disabled={sending}
                            className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-primary/20 max-h-[136px] min-h-12 min-w-0 flex-1 resize-none rounded-3xl border px-4 py-3 text-base leading-snug focus:ring-2 focus:outline-none"
                            placeholder={t('Ta question…')}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                    e.preventDefault();
                                    void handleSend();
                                }
                            }}
                        />
                        <button
                            type="submit"
                            aria-label={t('Envoyer ma question')}
                            disabled={envoiImpossible}
                            className="bg-primary text-primary-foreground focus-visible:ring-ring ml-1 grid size-12 shrink-0 place-items-center rounded-full transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Send className="size-5" aria-hidden="true" />
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
