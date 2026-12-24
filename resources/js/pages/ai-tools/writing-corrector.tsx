import { ArtIcon } from '@/components/art-icon';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Camera,
    CheckCircle2,
    FilePenLine,
    Lightbulb,
    LoaderCircle,
    Sparkles,
    Upload,
    X,
    type IconComponent as IconComponentType,
} from '@/components/prepla-icons';
import { Renard } from '@/components/renard';
import { useStudyCity } from '@/components/study-city';
import { ToolsSheet } from '@/components/tools-sheet';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { instanceCourante } from '@/lib/instance';
import { nomDuSiteCourant } from '@/lib/marque-courante';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useRef, useState } from 'react';

const actionIcons: Record<string, IconComponentType> = {
    'alert-circle': AlertCircle,
    'arrow-right': ArrowRight,
    'check-circle': CheckCircle2,
    'file-edit': FilePenLine,
    download: Upload,
    lightbulb: Lightbulb,
    loader: LoaderCircle,
    sparkles: Sparkles,
};

function Icon({ name, size = 16, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
    const Glyph = actionIcons[name] ?? Sparkles;
    return <Glyph size={size} style={style} className={className} aria-hidden="true" />;
}

interface Correction {
    original: string;
    corrected: string;
    explanation: string;
}

interface CorrectionResult {
    score?: number;
    band_scores: Record<string, number>;
    corrections?: Correction[];
    feedback: string;
    word_count?: number;
    submitted_text?: string;
}

/** Les critères, en mots simples (le correcteur renvoie des clés techniques). */
const CRITERES: Record<string, string> = {
    task_achievement: 'Réponse à la consigne',
    task_response: 'Réponse à la consigne',
    task_fulfilment: 'Réponse à la consigne',
    coherence_cohesion: 'Organisation des idées',
    coherence: 'Organisation des idées',
    lexical_resource: 'Vocabulaire',
    grammar_accuracy: 'Grammaire',
    grammatical_range_accuracy: 'Grammaire',
};

function nomCritere(cle: string): string {
    if (CRITERES[cle]) return CRITERES[cle];
    const lisible = cle.replace(/_/g, ' ');
    return lisible.charAt(0).toUpperCase() + lisible.slice(1);
}

function note(value: number, locale = 'fr-FR'): string {
    return (Math.round(Number(value) * 10) / 10).toLocaleString(locale);
}

function barColor(value: number): string {
    if (value >= 7) return 'bg-emerald-500';
    if (value >= 5.5) return 'bg-amber-500';
    return 'bg-rose-500';
}

function scoreColor(value: number): string {
    if (value >= 7) return 'text-emerald-700 dark:text-emerald-300';
    if (value >= 5.5) return 'text-amber-700 dark:text-amber-300';
    return 'text-rose-700 dark:text-rose-300';
}

/**
 * Renders the learner's text with each corrected span highlighted in place.
 * We locate every `original` substring and wrap it; each link leads to its full correction, including on touchscreens.
 */
function HighlightedText({ text, corrections }: { text: string; corrections: Correction[] }) {
    // Build a list of {start, end, correction} matches, longest first so nested
    // spans don't get clobbered, then sort by position and render sequentially.
    const matches: { start: number; end: number; correction: Correction }[] = [];
    const used: boolean[] = new Array(text.length).fill(false);

    [...corrections]
        .filter((c) => c.original && c.original.trim())
        .sort((a, b) => b.original.length - a.original.length)
        .forEach((c) => {
            let from = 0;
            // place the first not-yet-used occurrence of this span
            while (from <= text.length) {
                const idx = text.indexOf(c.original, from);
                if (idx === -1) break;
                const free = !used.slice(idx, idx + c.original.length).some(Boolean);
                if (free) {
                    for (let i = idx; i < idx + c.original.length; i++) used[i] = true;
                    matches.push({ start: idx, end: idx + c.original.length, correction: c });
                    break;
                }
                from = idx + 1;
            }
        });

    matches.sort((a, b) => a.start - b.start);

    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    matches.forEach((m, i) => {
        if (m.start > cursor) nodes.push(<span key={`t${i}`}>{text.slice(cursor, m.start)}</span>);
        nodes.push(
            <a
                href={`#wc-correction-${corrections.indexOf(m.correction)}`}
                key={`h${i}`}
                title={`${m.correction.corrected}${m.correction.explanation ? ` — ${m.correction.explanation}` : ''}`}
                className="focus-visible:ring-ring rounded bg-rose-100 px-0.5 text-rose-700 underline decoration-rose-400 decoration-wavy underline-offset-2 focus-visible:ring-2 dark:bg-rose-950/40 dark:text-rose-300"
            >
                {text.slice(m.start, m.end)}
            </a>,
        );
        cursor = m.end;
    });
    if (cursor < text.length) nodes.push(<span key="tail">{text.slice(cursor)}</span>);

    return <p className="text-[15px] leading-loose break-words whitespace-pre-wrap">{nodes}</p>;
}

export default function WritingCorrector() {
    const { t, locale } = useT();
    const city = useStudyCity();
    const { flash } = usePage().props as { flash?: { correction?: CorrectionResult } };
    const correction = flash?.correction as CorrectionResult | undefined;

    const [text, setText] = useState('');
    const [task, setTask] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    // La correction reçue s'affiche sur son propre écran ; « Modifier » revient au formulaire.
    const [correctionFermee, setCorrectionFermee] = useState<CorrectionResult | null>(null);
    const voirResultat = Boolean(correction) && correction !== correctionFermee;

    // Image → OCR state
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [extracting, setExtracting] = useState(false);
    const [ocrError, setOcrError] = useState<string | null>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

    useEffect(
        () => () => {
            if (imagePreview) URL.revokeObjectURL(imagePreview);
        },
        [imagePreview],
    );

    useEffect(() => {
        if (voirResultat) window.scrollTo({ top: 0 });
    }, [voirResultat]);

    function handleSubmit() {
        if (!text.trim() || submitting || extracting) return;
        if (text.trim().length < 10) {
            setSubmitError(t('Ajoute un peu de contexte : ton texte doit contenir au moins 10 caractères.'));
            return;
        }
        setSubmitError(null);
        setSubmitting(true);
        router.post(
            route('ai-tools.writing-corrector.store'),
            { text, task_description: task },
            {
                preserveScroll: true,
                // Le texte reste dans le champ : « Modifier » le retrouve après la correction.
                preserveState: true,
                onError: (errors) =>
                    setSubmitError(
                        errors.text ||
                            errors.task_description ||
                            t('La correction n’a pas pu être lancée. Ton texte est conservé, réessaie dans quelques instants.'),
                    ),
                onFinish: () => setSubmitting(false),
            },
        );
    }

    async function handleImage(file: File) {
        setOcrError(null);
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setOcrError(t('Choisis une image JPG, PNG ou WebP.'));
            return;
        }
        if (file.size > 8 * 1024 * 1024) {
            setOcrError(t('Cette image dépasse 8 Mo. Choisis une photo plus légère.'));
            return;
        }
        setImagePreview(URL.createObjectURL(file));
        setExtracting(true);

        const formData = new FormData();
        formData.append('image', file);

        try {
            const res = await axios.post(route('ai-tools.writing-corrector.extract'), formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const extracted = (res.data?.text ?? '').trim();
            if (!extracted) {
                setOcrError(t("Aucun texte n'a pu être lu sur l'image. Réessaie avec une photo plus nette."));
            } else {
                // Append to any existing text so multiple pages can be captured.
                setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${extracted}` : extracted));
            }
        } catch (err) {
            setOcrError(
                (axios.isAxiosError<{ error?: string }>(err) ? err.response?.data?.error : undefined) ??
                    t("Impossible de lire l'image. Vérifie ta connexion et réessaie."),
            );
        } finally {
            setExtracting(false);
        }
    }

    function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (file) handleImage(file);
        e.target.value = ''; // allow re-selecting the same file
    }

    const barreHaute = (titre: string, fermer: React.ReactNode) => (
        <header className="study-bar study-bar-tools border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
            <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                {fermer}
                <h1 className="min-w-0 flex-1 truncate text-[17px] font-semibold">{titre}</h1>
                <span className="size-11 shrink-0" aria-hidden="true" />
            </div>
        </header>
    );
    const rond =
        'text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none';
    const secondaire =
        'border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50';
    const importer = `${secondaire} appui [.prepla-original_&]:border-violet-500/20 [.prepla-original_&]:bg-violet-500/10 [.prepla-original_&]:hover:bg-violet-500/15`;
    const principal =
        'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

    // ── Écran de résultat ──
    if (voirResultat && correction) {
        const criteres = Object.entries(correction.band_scores ?? {}).filter(([, v]) => typeof v === 'number');
        const corrections = (correction.corrections ?? []).filter((c) => c.original || c.corrected);
        const score = typeof correction.score === 'number' ? correction.score : null;
        const titreSection = 'text-foreground mb-2 px-1 text-[15px] font-extrabold';
        return (
            <AppLayout focusMode>
                <Head title={t('Ta correction')} />
                {barreHaute(
                    t('Ta correction'),
                    <button type="button" onClick={() => setCorrectionFermee(correction)} aria-label={t('Fermer la correction')} className={rond}>
                        <X className="size-5" aria-hidden="true" />
                    </button>,
                )}

                <main className="text-foreground mx-auto max-w-2xl space-y-4 px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
                    <ToolsSheet
                        city={city}
                        guide={
                            instanceCourante().mascotte ? (
                                <Renard
                                    pose={score !== null && score >= 6 ? 'bravo' : 'encourage'}
                                    size={68}
                                    decoratif
                                    className="mx-0 size-[68px] shrink-0"
                                />
                            ) : (
                                <ArtIcon name="writing" size={44} tone="blue" className="shrink-0" />
                            )
                        }
                        heading={
                            <>
                                {score !== null ? (
                                    <div className="text-3xl leading-none font-black tabular-nums">
                                        {note(score, locale)}
                                        <span className="text-lg font-bold opacity-90"> / 9</span>
                                    </div>
                                ) : (
                                    <div className="text-lg font-bold">{t('Ton texte est corrigé')}</div>
                                )}
                                {typeof correction.word_count === 'number' && (
                                    <p>
                                        {correction.word_count > 1
                                            ? t('{n} mots', { n: correction.word_count })
                                            : t('{n} mot', { n: correction.word_count })}
                                    </p>
                                )}
                            </>
                        }
                    >
                        <p className="text-muted-foreground px-3 pt-2.5 pb-2 text-[13px] leading-snug">
                            {t('Note indicative {site}, pas une note officielle', { site: nomDuSiteCourant() })}
                        </p>
                        {criteres.length > 0 && (
                            <section aria-labelledby="wc-criteres">
                                <h2 id="wc-criteres" className="sr-only">
                                    {t('Critères')}
                                </h2>
                                <ul className="grid gap-x-5 gap-y-3 px-3 pt-1 pb-3 sm:grid-cols-2">
                                    {criteres.map(([cle, valeur]) => (
                                        <li key={cle}>
                                            <div className="flex items-baseline justify-between gap-2">
                                                <span className="text-[15px] font-semibold">{t(nomCritere(cle))}</span>
                                                <span className={`shrink-0 text-[15px] font-bold tabular-nums ${scoreColor(valeur)}`}>
                                                    {note(valeur, locale)} / 9
                                                </span>
                                            </div>
                                            <div className="bg-muted mt-1.5 h-2 overflow-hidden rounded-full" aria-hidden="true">
                                                <div
                                                    className={`h-full rounded-full ${barColor(valeur)}`}
                                                    style={{ width: `${Math.max(0, Math.min(100, (valeur / 9) * 100))}%` }}
                                                />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </ToolsSheet>

                    {correction.feedback && (
                        <section aria-labelledby="wc-commentaire" className="bg-primary/5 rounded-2xl p-3 [.prepla-original_&]:bg-violet-500/10">
                            <h2 id="wc-commentaire" className="mb-1.5 flex items-center gap-2 px-1 text-[15px] font-extrabold">
                                <ArtIcon name="lightbulb" size={28} tone="amber" />
                                {t('Commentaire')}
                            </h2>
                            <p className="px-1 text-[15px] leading-relaxed">{correction.feedback}</p>
                        </section>
                    )}

                    {correction.submitted_text && corrections.length > 0 && (
                        <section aria-labelledby="wc-annote">
                            <h2 id="wc-annote" className={titreSection}>
                                {t('Ton texte annoté')}
                            </h2>
                            <div className="border-border bg-card rounded-2xl border px-3 py-2.5">
                                <HighlightedText text={correction.submitted_text} corrections={corrections} />
                            </div>
                        </section>
                    )}

                    {corrections.length > 0 && (
                        <section aria-labelledby="wc-corrections">
                            <h2 id="wc-corrections" className={titreSection}>
                                {corrections.length > 1
                                    ? t('{n} corrections', { n: corrections.length })
                                    : t('{n} correction', { n: corrections.length })}
                            </h2>
                            <ul className="border-border divide-border bg-card divide-y overflow-hidden rounded-2xl border">
                                {corrections.map((c, i) => (
                                    <li
                                        key={i}
                                        id={`wc-correction-${i}`}
                                        tabIndex={-1}
                                        className="target:bg-primary/10 target:ring-primary/40 scroll-mt-[calc(4rem+env(safe-area-inset-top))] px-3 py-3 target:ring-2 target:ring-inset"
                                    >
                                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] leading-snug">
                                            <span className="[overflow-wrap:anywhere] text-rose-700 line-through decoration-rose-400/70 dark:text-rose-300">
                                                {c.original}
                                            </span>
                                            <Icon name="arrow-right" size={16} className="text-muted-foreground shrink-0" />
                                            <span className="font-semibold [overflow-wrap:anywhere] text-emerald-700 dark:text-emerald-300">
                                                {c.corrected}
                                            </span>
                                        </p>
                                        {c.explanation && (
                                            <p className="text-muted-foreground mt-1 text-sm leading-snug break-words">{c.explanation}</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <p className="text-muted-foreground px-1 text-[13px] leading-relaxed">
                        {t('L’IA peut se tromper : relis chaque correction avant de la garder.')}
                    </p>
                </main>

                <nav
                    className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
                    aria-label={t('Et maintenant ?')}
                >
                    <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                        <button type="button" onClick={() => setCorrectionFermee(correction)} className={`${secondaire} h-12 shrink-0 px-4`}>
                            {t('Modifier')}
                        </button>
                        <button
                            type="button"
                            data-action-principale
                            onClick={() => {
                                setText('');
                                setTask('');
                                setImagePreview(null);
                                setOcrError(null);
                                setCorrectionFermee(correction);
                            }}
                            className={principal}
                        >
                            {t('Corriger un autre texte')}
                        </button>
                    </div>
                </nav>
            </AppLayout>
        );
    }

    // ── Écran de saisie : tout tient sur un écran, le bouton reste en bas ──
    return (
        <AppLayout focusMode>
            <Head title={t('Corriger ma rédaction')} />
            {barreHaute(
                t('Corriger ma rédaction'),
                <Link href="/ai-tools" aria-label={t('Retour aux outils IA')} className={rond}>
                    <ArrowLeft className="size-5" aria-hidden="true" />
                </Link>,
            )}

            <main className="text-foreground mx-auto flex min-h-[100dvh] max-w-2xl flex-col gap-3 px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.25rem+env(safe-area-inset-bottom))]">
                <ToolsSheet
                    city={city}
                    className="flex min-h-72 flex-1 flex-col"
                    guide={<ArtIcon name="writing" size={40} tone="blue" />}
                    heading={
                        <>
                            <label htmlFor="writing-text" className="block text-lg leading-tight font-extrabold">
                                {t('Ton texte')}
                            </label>
                            <p id="writing-word-count" className="text-sm tabular-nums">
                                {wordCount > 1 ? t('{n} mots', { n: wordCount }) : t('{n} mot', { n: wordCount })}
                            </p>
                        </>
                    }
                >
                    <div className="border-border flex shrink-0 items-center border-b px-1">
                        <label htmlFor="writing-task" className="sr-only">
                            {t('Sujet (facultatif)')}
                        </label>
                        <input
                            id="writing-task"
                            disabled={submitting}
                            className="text-foreground placeholder:text-muted-foreground focus-visible:ring-ring h-12 min-w-0 flex-1 rounded-lg px-3 text-base font-semibold focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                            placeholder={t('Sujet (facultatif)')}
                            value={task}
                            onChange={(e) => setTask(e.target.value)}
                        />
                        {text.trim() && (
                            <button
                                type="button"
                                disabled={submitting || extracting}
                                onClick={() => setText('')}
                                className="text-muted-foreground hover:text-foreground min-h-11 px-3 text-[13px] font-semibold"
                            >
                                {t('Effacer')}
                            </button>
                        )}
                    </div>
                    <textarea
                        id="writing-text"
                        disabled={submitting}
                        aria-describedby="writing-word-count"
                        className="text-foreground placeholder:text-muted-foreground focus-visible:ring-ring min-h-40 w-full flex-1 resize-none bg-local bg-origin-content px-4 py-2 text-base leading-8 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                        style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 calc(2rem - 1px), var(--border) calc(2rem - 1px) 2rem)' }}
                        placeholder={t('Écris ou colle ton texte ici…')}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                </ToolsSheet>

                {/* La photo du cahier : deux boutons secondaires, sans encadré. */}
                <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => cameraInputRef.current?.click()} disabled={extracting || submitting} className={importer}>
                        <Camera className="size-5 shrink-0" aria-hidden="true" />
                        <span className="truncate min-[400px]:hidden">{t('Photo')}</span>
                        <span className="hidden truncate min-[400px]:inline">{t('Prendre en photo')}</span>
                    </button>
                    <button type="button" onClick={() => fileInputRef.current?.click()} disabled={extracting || submitting} className={importer}>
                        <Icon name="download" size={20} className="shrink-0" />
                        <span className="truncate">{t('Importer')}</span>
                    </button>
                </div>
                {/* Hidden inputs: one opens the camera, the other the gallery/files */}
                <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    capture="environment"
                    className="hidden"
                    onChange={onInputChange}
                />
                <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onInputChange} />

                {(imagePreview || extracting || ocrError) && (
                    <div className="flex items-center gap-3 px-1 text-sm">
                        {imagePreview && (
                            <img
                                src={imagePreview}
                                alt={t('Aperçu de la rédaction photographiée')}
                                className="size-11 shrink-0 rounded-lg object-cover"
                            />
                        )}
                        {extracting && (
                            <p className="text-muted-foreground flex items-center gap-2">
                                <Icon name="loader" size={16} className="animate-spin" />
                                {t('Lecture du texte en cours…')}
                            </p>
                        )}
                        {!extracting && ocrError && (
                            <p role="alert" className="flex items-start gap-2 text-rose-700 dark:text-rose-300">
                                <Icon name="alert-circle" size={16} className="mt-0.5 shrink-0" />
                                <span>{ocrError}</span>
                            </p>
                        )}
                        {!extracting && !ocrError && imagePreview && (
                            <p role="status" className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                                <Icon name="check-circle" size={16} />
                                {t('Texte ajouté : relis-le avant l’analyse.')}
                            </p>
                        )}
                    </div>
                )}

                <p className="text-muted-foreground px-1 text-[13px] leading-snug">
                    {t('Note indicative sur 9, adaptée à ton examen ; ce n’est pas une note officielle. L’IA peut se tromper.')}
                </p>
            </main>

            <nav className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl" aria-label={t('Analyser')}>
                <div className="mx-auto max-w-2xl px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    {submitError && (
                        <p
                            role="alert"
                            className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-[13px] leading-snug text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                        >
                            {submitError}
                        </p>
                    )}
                    <div className="flex">
                        <button
                            type="button"
                            data-action-principale
                            onClick={handleSubmit}
                            disabled={!text.trim() || submitting || extracting}
                            className={principal}
                        >
                            {submitting ? (
                                <>
                                    <Icon name="loader" size={20} className="animate-spin" />
                                    {t('Analyse en cours…')}
                                </>
                            ) : (
                                <>
                                    <Icon name="sparkles" size={20} />
                                    {t('Analyser')}
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </nav>
        </AppLayout>
    );
}
