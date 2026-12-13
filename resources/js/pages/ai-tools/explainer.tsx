import { ArtIcon } from '@/components/art-icon';
import { Markdown } from '@/components/markdown';
import { TutorInputTools } from '@/components/tutor-input-tools';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import { ArrowLeft, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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

function Tutor({ tutorContext }: { tutorContext: TutorContext }) {
    const STORAGE_KEY = `prepla-tutor-v2:${tutorContext.userId}:${tutorContext.examId ?? 'none'}:${tutorContext.explanationLanguage}`;
    const GREETING: Message = {
        role: 'assistant',
        content: tutorContext.practiceLanguage
            ? `Je t’aide à pratiquer : **${tutorContext.practiceLanguage}**${tutorContext.level ? ` · niveau **${tutorContext.level}**` : ''}. Mes explications suivent ta langue de profil : **${tutorContext.explanationLanguage}**. Quelle notion veux-tu travailler ?`
            : 'Quelle langue souhaites-tu pratiquer ? Choisis ton objectif dans ton profil pour que je puisse adapter mes réponses.',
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

    // Auto-scroll to the latest message.
    useEffect(() => {
        if (messages.length > 1 || sending) {
            endRef.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                block: 'nearest',
            });
        }
    }, [messages, sending]);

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
                    ? 'Le tuteur est très sollicité pour le moment. Ta question est conservée : réessaie dans quelques instants.'
                    : 'La réponse n’a pas pu être chargée. Ta question est conservée : vérifie ta connexion et réessaie.',
            );
        } finally {
            setSending(false);
        }
    }

    return (
        <AppLayout>
            <Head title="Explicateur IA" />
            {/* Height tuned for mobile: leave room for the bottom tab bar + safe area
                so the chat is fully scrollable and the input stays reachable. */}
            <div className="studio-page mx-auto flex h-[calc(100dvh-9rem)] min-h-[480px] w-full max-w-4xl flex-col p-3 md:h-[calc(100dvh-8rem)] md:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link
                            href="/ai-tools"
                            aria-label="Retour aux outils IA"
                            className="border-border bg-card text-foreground hover:bg-muted focus-visible:ring-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2"
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <div>
                            <h1 className="text-foreground text-base font-bold sm:text-lg">Ton coach, à ton rythme</h1>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                {tutorContext.practiceLanguage ?? 'Langue à choisir'}
                                {tutorContext.level ? ` · ${tutorContext.level}` : ''} · Explications : {tutorContext.explanationLanguage}
                            </p>
                        </div>
                    </div>
                    {messages.length > 1 && (
                        <button
                            onClick={clearChat}
                            disabled={sending}
                            aria-label="Effacer la conversation"
                            className="border-border text-muted-foreground hover:bg-muted focus-visible:ring-ring flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-bold focus-visible:ring-2 disabled:opacity-50"
                        >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Effacer</span>
                        </button>
                    )}
                </div>

                <Card className="studio-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl">
                    <CardContent className="flex min-h-0 flex-1 flex-col p-0">
                        {/* Messages */}
                        <div
                            className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
                            role="log"
                            aria-label="Conversation avec le tuteur"
                            aria-live="polite"
                            aria-relevant="additions text"
                        >
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                                    {msg.role === 'assistant' && <ArtIcon name="lightbulb" size={34} tone="amber" className="shrink-0" />}
                                    <div
                                        className={`max-w-[85%] min-w-0 overflow-x-hidden rounded-2xl p-4 text-sm leading-relaxed break-words ${
                                            msg.role === 'user'
                                                ? 'rounded-tr-sm bg-[#1a2b48] text-white dark:bg-blue-900'
                                                : 'bg-muted/70 text-foreground rounded-tl-sm'
                                        }`}
                                    >
                                        {msg.role === 'assistant' ? <Markdown content={msg.content} /> : msg.content}
                                    </div>
                                </div>
                            ))}
                            {sending && (
                                <div className="flex gap-3">
                                    <ArtIcon name="lightbulb" size={34} tone="amber" className="shrink-0" />
                                    <div className="bg-muted text-muted-foreground rounded-2xl p-4 text-sm" role="status">
                                        <span className="sr-only">Le tuteur prépare sa réponse…</span>
                                        <span className="inline-flex gap-1" aria-hidden="true">
                                            <span
                                                className="h-2 w-2 rounded-full bg-current motion-safe:animate-bounce"
                                                style={{ animationDelay: '0ms' }}
                                            />
                                            <span
                                                className="h-2 w-2 rounded-full bg-current motion-safe:animate-bounce"
                                                style={{ animationDelay: '150ms' }}
                                            />
                                            <span
                                                className="h-2 w-2 rounded-full bg-current motion-safe:animate-bounce"
                                                style={{ animationDelay: '300ms' }}
                                            />
                                        </span>
                                    </div>
                                </div>
                            )}
                            {messages.length === 1 && !sending && (
                                <div className="space-y-2 pl-0 sm:pl-[46px]">
                                    <p className="text-muted-foreground mb-3 text-xs font-semibold">Besoin d’une idée pour commencer ?</p>
                                    {STARTERS.map((question) => (
                                        <button
                                            key={question}
                                            type="button"
                                            onClick={() => {
                                                setInput(question);
                                                inputRef.current?.focus();
                                            }}
                                            className="border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-ring block w-full rounded-xl border px-4 py-3 text-left text-xs leading-relaxed transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                        >
                                            {question}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div ref={endRef} />
                        </div>

                        {/* Input */}
                        <div className="border-border bg-card shrink-0 border-t p-3 sm:p-4">
                            <TutorInputTools
                                disabled={sending}
                                onBusy={setMediaBusy}
                                onText={(text) => {
                                    setInput((previous) => (previous.trim() ? `${previous}\n\n${text}` : text));
                                    inputRef.current?.focus();
                                }}
                            />
                            {sendError && (
                                <p
                                    role="alert"
                                    className="mb-3 rounded-xl bg-rose-50 p-3 text-xs leading-relaxed text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                                >
                                    {sendError}
                                </p>
                            )}
                            <form
                                className="flex items-end gap-2"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    void handleSend();
                                }}
                            >
                                <textarea
                                    ref={inputRef}
                                    rows={2}
                                    aria-label="Ta question au tuteur"
                                    disabled={sending}
                                    className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-primary/20 min-w-0 flex-1 resize-none rounded-2xl border px-4 py-3 text-base focus:ring-2 focus:outline-none sm:text-sm"
                                    placeholder="Qu’aimerais-tu comprendre ?"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                            e.preventDefault();
                                            void handleSend();
                                        }
                                    }}
                                />
                                <Button
                                    type="submit"
                                    size="icon"
                                    aria-label="Envoyer ma question"
                                    className="mb-1 h-11 w-11 shrink-0 rounded-xl bg-[#1a2b48] text-white hover:bg-[#2a4165] dark:bg-blue-800 dark:hover:bg-blue-700"
                                    disabled={!input.trim() || sending || mediaBusy}
                                >
                                    <Send className="h-4 w-4" aria-hidden="true" />
                                </Button>
                            </form>
                            <p className="text-muted-foreground mt-2 px-1 text-xs leading-relaxed">
                                L’IA peut se tromper. Vérifie les points importants avec tes supports de cours.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
