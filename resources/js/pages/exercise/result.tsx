import { nomDuSiteCourant } from '@/lib/marque-courante';
import { ArtIcon } from '@/components/art-icon';
import { StudyHeading } from '@/components/study-heading';
import { studyCity } from '@/components/study-city';
import { LigneOffreGratuite } from '@/components/offre-gratuite';
import { Renard } from '@/components/renard';
import { XpEnvol } from '@/components/xp-envol';
import { envolerXpVersCompteur } from '@/lib/xp-vers-compteur';
import { normalizeOptions } from '@/components/exercises/normalize-options';
import { normalizeTtsLang } from '@/lib/tts-cache';
import type { ExerciseAttempt } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { libelleDuType } from '@/lib/createur-exercices';
import { useT } from '@/lib/i18n/traduire';
import { ArrowLeft, ArrowRight, CheckCircle2, X, XCircle } from '@/components/prepla-icons';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// The AI sometimes returns `explanation` as an object ({concept,evidence,hint})
// instead of a string. Rendering/`.replace()` on it crashed the page
// ("explanation.replace is not a function"). Coerce anything to a safe string.
function asText(v: unknown): string {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return v.map(asText).filter(Boolean).join(' ');
    if (typeof v === 'object') {
        const value = v as Record<string, unknown>;
        return asText(value.concept ?? value.text ?? value.message ?? value.hint ?? value.value ?? Object.values(value)[0]);
    }
    return '';
}

// correct_answer can also be a plain object map (multi-field/matching types,
// e.g. {s1:"B",s2:"A",...}) — JSON.stringify only kicked in for arrays, so an
// object fell through and got rendered raw as a React child (error #31).
function formatCorrectAnswer(v: unknown): string {
    if (v == null) return '';
    if (Array.isArray(v)) return v.map(String).join(', ');
    if (typeof v === 'object') {
        return Object.entries(v as Record<string, unknown>).map(([k, val]) => `${k}: ${val}`).join(', ');
    }
    return String(v);
}

function readableAnswer(value: unknown, options: unknown): string {
    const answer = formatCorrectAnswer(value);
    const normalized = normalizeOptions(options);
    if (/^[A-Z]$/.test(answer)) {
        const label = normalized[answer.charCodeAt(0) - 65];
        if (label) return `${answer} · ${label}`;
    }
    return answer;
}

interface NodeProgress {
    node_id: number;
    exercises_done: number;
    exercises_required: number;
    completed: boolean;
}

interface CorrectionEnseignant {
    note: number;
    grille: { affichage?: string; criteres?: Array<{ nom: string; valeur: string }> } | null;
    commentaire: string | null;
    enseignant: string | null;
}

interface Props {
    attempt: ExerciseAttempt;
    nodeProgress?: NodeProgress | null;
    correctionEnseignant?: CorrectionEnseignant | null;
    /**
     * Relecture depuis l'historique (results/attempt-detail) : flèche retour
     * vers les tentatives, pas d'envol d'XP, « Mes tentatives » + « S'entraîner ».
     */
    historique?: { retour: string } | null;
}

/** La note et le commentaire de l'enseignant du centre : ils priment sur l'IA. */
function NoteEnseignant({ correction }: { correction: CorrectionEnseignant }) {
    const { t } = useTranslation();
    return (
        <div className="duo-card space-y-2 border-emerald-300 p-4 dark:border-emerald-800" data-testid="note-enseignant">
            <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    {correction.enseignant
                        ? t('correction_enseignant.titre_nomme', { nom: correction.enseignant })
                        : t('correction_enseignant.titre')}
                </p>
                <p className="text-2xl font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                    {correction.grille?.affichage ?? `${Math.round((correction.note / 9) * 100)} / 100`}
                </p>
            </div>
            {(correction.grille?.criteres ?? []).length > 0 && (
                <ul className="grid gap-1 text-xs sm:grid-cols-2">
                    {(correction.grille?.criteres ?? []).map((c) => (
                        <li key={c.nom} className="flex justify-between gap-2">
                            <span className="text-muted-foreground">{c.nom}</span>
                            <span className="font-bold tabular-nums">{c.valeur}</span>
                        </li>
                    ))}
                </ul>
            )}
            {correction.commentaire && (
                <p className="whitespace-pre-line rounded-lg bg-emerald-50 p-3 text-sm dark:bg-emerald-950/30">{correction.commentaire}</p>
            )}
            <p className="text-xs text-muted-foreground">{t('correction_enseignant.prime')}</p>
        </div>
    );
}


const CRITERES: Record<string, string> = {
    task_achievement: 'Réponse à la consigne',
    task_response: 'Réponse à la consigne',
    coherence_cohesion: 'Cohérence',
    lexical_resource: 'Vocabulaire',
    grammar_accuracy: 'Grammaire',
    grammatical_range_accuracy: 'Grammaire',
};

/**
 * La correction d'une redaction : note, criteres, fautes corrigees, tendances.
 * Le correcteur la produisait deja et elle etait enregistree avec la tentative,
 * mais cette page n'en montrait que le commentaire general.
 */
interface GrilleOfficielle {
    examen: string;
    affichage: string;
    commentaire?: string | null;
    mention: string;
    criteres?: Array<{ nom: string; valeur: string }>;
}

/**
 * La note dans l'echelle de l'examen vise (sur 25 au DELF, bande IELTS...).
 * Toujours presentee comme une estimation : ce n'est pas une note officielle.
 */
function NoteOfficielle({ grille }: { grille: GrilleOfficielle }) {
    const { t: tr } = useT();
    return (
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 dark:border-sky-900 dark:bg-sky-950/30">
            <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">{tr('Échelle {examen}', { examen: grille.examen })}</p>
                <p className="text-xl font-black tabular-nums text-foreground">{grille.affichage}</p>
            </div>
            {(grille.criteres ?? []).length > 0 && (
                <ul className="mt-2 space-y-1 text-xs">
                    {(grille.criteres ?? []).map((c) => (
                        <li key={c.nom} className="flex justify-between gap-2">
                            <span className="font-semibold text-foreground">{c.nom}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{c.valeur}</span>
                        </li>
                    ))}
                </ul>
            )}
            {grille.commentaire && <p className="mt-2 text-xs text-muted-foreground">{grille.commentaire}</p>}
            <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">{grille.mention}</p>
        </div>
    );
}

function CorrectionRedaction({ item }: { item: { band_score?: number; sub_scores?: Record<string, number>; grille_officielle?: GrilleOfficielle | null; corrections?: Array<{ original?: string; corrected?: string; explanation?: string }>; diagnostic?: Array<{ observation?: string }> } }) {
    const { t: tr } = useT();
    const criteres = Object.entries(item.sub_scores ?? {}).filter(([, v]) => typeof v === 'number');
    const corrections = (item.corrections ?? []).filter((c) => c.original && c.corrected);
    const tendances = (item.diagnostic ?? []).map((d) => d.observation).filter(Boolean) as string[];

    return (
        <div className="mt-3 space-y-3">
            {item.grille_officielle && <NoteOfficielle grille={item.grille_officielle} />}
            <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">{tr("Note d'entraînement")}</p>
                    <p className="text-xl font-black tabular-nums text-foreground">
                        {Number(item.band_score).toFixed(1).replace('.', ',')}
                        <span className="text-sm font-bold text-muted-foreground"> / 9</span>
                    </p>
                </div>
                {criteres.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                        {criteres.map(([cle, note]) => (
                            <div key={cle}>
                                <div className="flex justify-between text-xs">
                                    <span className="font-semibold text-foreground">{CRITERES[cle] ? tr(CRITERES[cle]) : cle.replace(/_/g, ' ')}</span>
                                    <span className="tabular-nums text-muted-foreground">{String(note).replace('.', ',')} / 9</span>
                                </div>
                                <div className="mt-0.5 h-1.5 rounded-full bg-muted">
                                    <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.max(0, Math.min(100, (note / 9) * 100))}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {corrections.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-3">
                    <p className="mb-2 text-xs font-black uppercase tracking-widest text-muted-foreground">
                        {corrections.length > 1
                            ? tr('{n} corrections', { n: corrections.length })
                            : tr('{n} correction', { n: corrections.length })}
                    </p>
                    <ul className="space-y-2.5">
                        {corrections.map((c, k) => (
                            <li key={k} className="text-[13px] leading-snug">
                                <p className="break-words text-red-700 line-through decoration-red-400/70 dark:text-red-300">{c.original}</p>
                                <p className="break-words font-semibold text-emerald-700 dark:text-emerald-300">{c.corrected}</p>
                                {c.explanation && <p className="mt-0.5 break-words text-xs text-muted-foreground">{c.explanation}</p>}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {tendances.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-3">
                    <p className="mb-1.5 text-xs font-black uppercase tracking-widest text-muted-foreground">{tr('À travailler')}</p>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                        {tendances.slice(0, 3).map((t, k) => <li key={k}>{t}</li>)}
                    </ul>
                </div>
            )}
        </div>
    );
}

/**
 * La correction d'une prise de parole : points abordes ou oublies, reponse
 * modele, tendances. Enregistree avec la tentative, elle n'etait pas montree.
 */
function CorrectionOrale({ item }: { item: { accuracy?: number; covered_points?: string[]; missing_points?: string[]; model_answer?: string; diagnostic?: Array<{ observation?: string }> } }) {
    const { t: tr } = useT();
    const tendances = (item.diagnostic ?? []).map((d) => d.observation).filter(Boolean) as string[];

    return (
        <div className="mt-3 space-y-3">
            <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">{tr('Ta prise de parole')}</p>
                    {typeof item.accuracy === 'number' && <p className="text-xl font-black tabular-nums text-foreground">{Math.round(item.accuracy)} %</p>}
                </div>
                <ul className="mt-2 space-y-1.5 text-[13px]">
                    {(item.covered_points ?? []).map((p, k) => (
                        <li key={`c${k}`} className="flex gap-2"><span className="font-black text-emerald-600">✓</span><span className="text-foreground">{p}</span></li>
                    ))}
                    {(item.missing_points ?? []).map((p, k) => (
                        <li key={`m${k}`} className="flex gap-2"><span className="font-black text-red-600">✗</span><span className="text-foreground">{p} <span className="text-xs text-red-600">— {tr('oublié')}</span></span></li>
                    ))}
                </ul>
            </div>

            {item.model_answer && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <p className="mb-1 text-xs font-black uppercase tracking-widest text-emerald-800 dark:text-emerald-300">{tr('Exemple de réponse')}</p>
                    <p className="break-words text-[13px] italic leading-snug text-foreground">{item.model_answer}</p>
                </div>
            )}

            {tendances.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-3">
                    <p className="mb-1.5 text-xs font-black uppercase tracking-widest text-muted-foreground">{tr("L'analyse de l'IA")}</p>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                        {tendances.slice(0, 3).map((t, k) => <li key={k}>{t}</li>)}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default function ExerciseResult({ attempt, nodeProgress, correctionEnseignant, historique = null }: Props) {
    const { t } = useTranslation();
    const { t: tr, locale } = useT();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    // A la fin de l'exercice, le gain monte de la carte « XP gagnes » vers le
    // compteur d'XP de l'en-tete, une seule fois.
    const carteXp = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        // En relecture depuis l'historique, l'XP est déjà compté : rien ne s'envole.
        if (historique) return;
        const id = window.setTimeout(() => envolerXpVersCompteur(carteXp.current, Number(attempt.xp_earned ?? 0)), 450);
        return () => window.clearTimeout(id);
    }, [attempt.id, attempt.xp_earned, historique]);

    const [playingTts, setPlayingTts] = useState<string | null>(null);
    const [ttsError, setTtsError] = useState<string | null>(null);
    const ttsBusy = useRef(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const exercise = attempt.exercise;
    const nodeCode = normalizeTtsLang(exercise?.exam?.language?.slug);
    const isStarter = exercise?.content?.source === 'starter-library';
    // Sans titre, le type en français (« Questions à choix multiples », pas « Multiple Choice »).
    const exerciseTitle =
        typeof exercise?.content?.title === 'string'
            ? exercise.content.title
            : exercise?.exercise_type
              ? libelleDuType({ slug: exercise.exercise_type.slug, component_key: exercise.exercise_type.component_key, name: exercise.exercise_type.name })
              : undefined;

    useEffect(() => () => {
        audioRef.current?.pause();
    }, []);

    const playTts = async (text: string, id: string, language = nodeCode) => {
        if (ttsBusy.current || !text.trim()) return;
        ttsBusy.current = true;
        setTtsError(null);
        setPlayingTts(id);
        const finish = () => {
            ttsBusy.current = false;
            setPlayingTts(null);
        };
        try {
            const response = await fetch(route('tts.speak'), {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json', 
                    'X-CSRF-TOKEN': document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? ''
                },
                body: JSON.stringify({ text, lang: language })
            });
            if (!response.ok) throw new Error('Audio unavailable');
            const data = await response.json();
            if (data.audio_url) {
                const audio = new Audio(data.audio_url);
                audioRef.current = audio;
                audio.onended = finish;
                audio.onerror = () => {
                    setTtsError(tr('La lecture audio est indisponible pour le moment. Tu peux continuer à lire les corrections.'));
                    finish();
                };
                await audio.play();
            } else {
                throw new Error('Audio unavailable');
            }
        } catch {
            setTtsError(tr('La lecture audio est indisponible pour le moment. Tu peux continuer à lire les corrections.'));
            finish();
        }
    };

    const feedback = (attempt.feedback ?? []) as Array<{
        question_id: string;
        correct: boolean;
        correct_answer: unknown;
        explanation?: string;
        accuracy?: number;
        band_score?: number;
        sub_scores?: Record<string, number>;
        corrections?: Array<{ original?: string; corrected?: string; explanation?: string; category?: string }>;
        diagnostic?: Array<{ dimension?: string; observation?: string; severity?: string }>;
        transcription?: string | null;
        covered_points?: string[];
        missing_points?: string[];
        model_answer?: string;
    }>;
    const questions = exercise?.questions ?? [];

    const mins = attempt.time_spent ? Math.floor(attempt.time_spent / 60) : 0;
    const secs = attempt.time_spent ? attempt.time_spent % 60 : 0;

    const nodeCompleted = nodeProgress?.completed ?? false;
    const exercisesDone = nodeProgress?.exercises_done ?? 0;
    const exercisesRequired = nodeProgress?.exercises_required ?? 3;
    const accuracy = Number(attempt.accuracy_percent ?? 0);
    const isSuccess = accuracy >= 60;

    const stagger = (i: number) => ({
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(12px)',
        transition: `opacity 0.4s ease ${i * 80}ms, transform 0.4s cubic-bezier(0.22, 1, 0.36, 1) ${i * 80}ms`,
    });

    // LA SUITE, toujours visible : une barre collée en bas comme dans la
    // séance — une action secondaire courte, l'action principale en pleine largeur.
    const secondaire = 'border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-4 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none';
    const principal = 'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none';
    let actionSecondaire: { label: string; href: string };
    let actionPrincipale: { label: string; href: string };
    if (historique) {
        actionSecondaire = { label: tr('Mes tentatives'), href: historique.retour };
        actionPrincipale = { label: tr('S’entraîner'), href: exercise?.exam_id ? `/practice/${exercise.exam_id}` : '/practice' };
    } else if (nodeProgress && !nodeCompleted) {
        actionSecondaire = { label: tr('Parcours'), href: '/dashboard' };
        actionPrincipale = { label: tr('Continuer ({fait}/{total})', { fait: exercisesDone, total: exercisesRequired }), href: `/node/${nodeProgress.node_id}/start` };
    } else if (nodeCompleted) {
        actionSecondaire = { label: tr('Pratiquer'), href: '/practice' };
        actionPrincipale = { label: tr('Voir le parcours'), href: '/dashboard' };
    } else if (isStarter && exercise) {
        actionSecondaire = { label: tr('Autre format'), href: `/practice/${exercise.exam_id}` };
        actionPrincipale = { label: tr('Revoir cet exercice'), href: route('exercise.show', exercise.id) };
    } else if (exercise?.exam_id && exercise?.exercise_type_id) {
        // « Autre exercice » du même type (bibliothèque d'abord, sinon généré).
        actionSecondaire = { label: tr('Pratiquer'), href: '/practice' };
        actionPrincipale = { label: tr('Autre exercice'), href: route('practice.drill.type', [exercise.exam_id, exercise.exercise_type_id]) };
    } else {
        actionSecondaire = { label: tr('Pratiquer'), href: '/practice' };
        actionPrincipale = { label: tr('Retour au parcours'), href: '/dashboard' };
    }
    const reussies = feedback.filter((item) => item.correct).length;
    const [filtreTentative, setFiltreTentative] = useState<number | null>(null);
    const mixte = reussies > 0 && reussies < feedback.length;
    const erreursSeules = mixte && filtreTentative === attempt.id;
    const fermer = nodeProgress ? '/dashboard' : exercise?.exam_id ? `/practice/${exercise.exam_id}` : '/practice';
    const contexte = [
        isStarter
            ? `${exercise?.exam?.language?.name ?? tr('Langue')} · ${tr('Niveau {niveau}', { niveau: exercise?.difficulty })}`
            : exercise?.exam?.name,
        historique && new Date(attempt.created_at).toLocaleDateString(locale, { day: 'numeric', month: 'long' }),
    ].filter(Boolean).join(' · ');

    return (
        <>
            <Head title={tr('Résultats')} />

            {/* ── Barre haute fine : fermer, titre, bilan ── */}
            <header className="study-bar study-bar-results border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-12 max-w-2xl items-center gap-1 px-1">
                    <Link
                        href={historique ? historique.retour : fermer}
                        aria-label={historique ? tr('Retour à mes tentatives') : tr('Fermer les résultats')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        {historique ? <ArrowLeft className="size-5" aria-hidden="true" /> : <X className="size-5" aria-hidden="true" />}
                    </Link>
                    <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{exerciseTitle ?? tr('Résultats')}</p>
                    {/* Le « x/y » sans libellé ne disait rien ici : il est dans la bande de chiffres. */}
                    <span className="size-11 shrink-0" aria-hidden="true" />
                </div>
            </header>

            <main className="text-foreground mx-auto max-w-2xl space-y-4 px-4 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
                <section className="bg-card ring-border rounded-2xl shadow-sm ring-1" style={stagger(0)}>
                    <StudyHeading
                        page="results"
                        city={studyCity(exercise?.exam?.language?.slug, exercise?.exam?.slug)}
                        className="rounded-b-none! p-3 [.prepla-original_&]:p-0!"
                        guide={<Renard pose={isSuccess ? 'bravo' : 'encourage'} size={80} decoratif className="mx-0 size-16 shrink-0 sm:size-20" />}
                        title={historique ? (isSuccess ? tr('Bien réussi') : tr('À retravailler')) : isSuccess ? tr('Excellent !') : tr('Exercice terminé !')}
                        subtitle={contexte}
                    />
                    {isStarter && (
                        <p className="bg-primary/5 text-primary-texte px-3 py-1.5 text-center text-xs font-bold">
                            {tr('Bibliothèque {site} · entraînement général', { site: nomDuSiteCourant() })}
                        </p>
                    )}
                    <div className="divide-border grid grid-cols-[1.25fr_1fr_1fr] divide-x text-center" style={stagger(1)}>
                        <div className="bg-primary/5 flex min-w-0 flex-col items-center justify-center rounded-bl-2xl px-2 py-2.5">
                            <p className="text-2xl leading-tight font-black text-sky-700 tabular-nums [overflow-wrap:anywhere] dark:text-sky-300">
                                {correctionEnseignant
                                    ? (correctionEnseignant.grille?.affichage ?? `${Math.round((correctionEnseignant.note / 9) * 100)} / 100`)
                                    : `${Number(attempt.accuracy_percent ?? 0).toFixed(0)}%`}
                            </p>
                            <p className="text-muted-foreground text-xs font-semibold">
                                {correctionEnseignant
                                    ? t('correction_enseignant.carte')
                                    : feedback.length > 0
                                      ? tr('{n}/{total} justes', { n: reussies, total: feedback.length })
                                      : tr('Précision')}
                            </p>
                        </div>
                        <div ref={carteXp} className="relative flex flex-col items-center justify-center px-2 py-2.5">
                            {!historique && <XpEnvol xp={Number(attempt.xp_earned ?? 0)} />}
                            <p className="text-xl font-black text-amber-700 tabular-nums dark:text-amber-300">+{attempt.xp_earned}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{tr('XP gagnés')}</p>
                        </div>
                        <div className="flex flex-col items-center justify-center px-2 py-2.5">
                            <p className="text-foreground text-xl font-black tabular-nums">
                                {mins}:{String(secs).padStart(2, '0')}
                            </p>
                            <p className="text-muted-foreground text-xs font-semibold">{tr('Temps')}</p>
                        </div>
                    </div>
                </section>

                {/* La progression de l'étape du parcours, en une ligne */}
                {nodeProgress && (
                    <div
                        className={`flex items-center gap-3 rounded-2xl border p-3 ${nodeCompleted ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30' : 'border-border'}`}
                        style={stagger(2)}
                    >
                        <ArtIcon name={nodeCompleted ? 'award' : 'star'} size={36} tone="amber" />
                        <div className="min-w-0 flex-1">
                            <p className="text-foreground text-[15px] font-bold">
                                {nodeCompleted
                                    ? tr('Étape complétée !')
                                    : tr('{fait}/{total} exercices complétés', { fait: exercisesDone, total: exercisesRequired })}
                            </p>
                            {nodeCompleted ? (
                                <p className="text-muted-foreground text-sm">{tr('La prochaine étape est débloquée')}</p>
                            ) : (
                                <div
                                    className="bg-muted mt-1.5 h-2 overflow-hidden rounded-full"
                                    role="progressbar"
                                    aria-label={tr('Progression de l’étape')}
                                    aria-valuemin={0}
                                    aria-valuemax={exercisesRequired}
                                    aria-valuenow={exercisesDone}
                                >
                                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${(exercisesDone / exercisesRequired) * 100}%` }} />
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {correctionEnseignant && <NoteEnseignant correction={correctionEnseignant} />}

                {/* Apprenant gratuit de PrePla : ce qu'il lui reste aujourd'hui. */}
                {!historique && <LigneOffreGratuite />}

                {/* Question review */}
                <section className="space-y-2" aria-labelledby="revoir-reponses" style={stagger(3)}>
                    <div className="flex flex-wrap items-center justify-between gap-1">
                        <h2 id="revoir-reponses" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                            {tr('Comprendre tes réponses')}
                        </h2>
                        {mixte && (
                            <button type="button" className="text-primary-texte hover:bg-primary/5 min-h-11 rounded-xl px-2 text-sm font-bold"
                                onClick={() => setFiltreTentative(erreursSeules ? null : attempt.id)}>
                                {erreursSeules ? tr('Tout voir') : tr('À revoir') + ' (' + (feedback.length - reussies) + ')'}
                            </button>
                        )}
                    </div>
                    {ttsError && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">{ttsError}</p>}
                    {feedback.map((item, i) => {
                        if (erreursSeules && item.correct) return null;
                        const question = questions.find((q) => q.id === item.question_id) ?? questions[i];
                        const expectedAnswer = readableAnswer(item.correct_answer, question?.options);
                        const givenAnswer = readableAnswer(attempt.answers?.[item.question_id], question?.options);
                        return (
                            <article
                                key={item.question_id}
                                className={`rounded-2xl border border-l-4 p-3 ${item.correct ? 'border-border border-l-emerald-500' : 'border-red-200 border-l-red-500 bg-red-50/50 dark:border-red-900 dark:bg-red-950/20'}`}
                            >
                                <div className="flex items-start gap-2.5">
                                    {item.correct ? (
                                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                    ) : (
                                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                                    )}
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <p className={`text-xs font-bold ${item.correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                                            {tr('Question {n}', { n: i + 1 })} · {item.correct ? tr('Bonne réponse') : tr('À revoir')}
                                        </p>
                                        <p className="text-foreground text-[15px] leading-snug font-bold break-words">
                                            {question?.text ?? question?.prompt ?? tr('Question {n}', { n: i + 1 })}
                                        </p>
                                        <p className="text-muted-foreground text-sm break-words">
                                            {item.transcription
                                                ? <>{tr("Ce que l'IA a entendu :")} <span className="text-foreground italic">« {item.transcription} »</span></>
                                                : <>{tr('Ta réponse :')} {givenAnswer || tr('Aucune réponse')}</>}
                                        </p>
                                        {(item.covered_points?.length || item.missing_points?.length) ? <CorrectionOrale item={item} /> : null}
                                        {!item.correct && expectedAnswer.length > 0 && (
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-foreground min-w-0 text-sm break-words">
                                                    {tr('Bonne réponse :')} <strong className="text-emerald-700 dark:text-emerald-300">{expectedAnswer}</strong>
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => playTts(expectedAnswer, `correct-${i}`)}
                                                    disabled={playingTts !== null}
                                                    aria-label={tr('Écouter la bonne réponse à la question {n}', { n: i + 1 })}
                                                    aria-busy={playingTts === `correct-${i}`}
                                                    className="hover:bg-muted focus-visible:ring-ring -my-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
                                                >
                                                    <ArtIcon name={playingTts === `correct-${i}` ? 'volume-2' : 'volume-1'} size={26} />
                                                </button>
                                            </div>
                                        )}
                                        {typeof item.band_score === 'number' && <CorrectionRedaction item={item} />}
                                        {item.explanation && (
                                            <div className="border-border/70 mt-1 flex items-start gap-2 border-t pt-2">
                                                <p className="text-muted-foreground min-w-0 flex-1 text-sm leading-relaxed break-words">
                                                    <span className="mr-1 font-bold text-indigo-700 dark:text-indigo-300">{tr('Explication :')}</span>
                                                    {asText(item.explanation).replace(/<\/?evidence>/g, '')}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => playTts(asText(item.explanation), `expl-${i}`, isStarter ? 'fr' : nodeCode)}
                                                    disabled={playingTts !== null}
                                                    aria-label={tr('Écouter l’explication de la question {n}', { n: i + 1 })}
                                                    aria-busy={playingTts === `expl-${i}`}
                                                    className="hover:bg-muted focus-visible:ring-ring -my-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
                                                >
                                                    <ArtIcon name={playingTts === `expl-${i}` ? 'volume-2' : 'volume-1'} size={26} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </section>

                {isStarter && exercise && !nodeProgress && (
                    <p className="text-muted-foreground px-1 text-center text-xs leading-relaxed">
                        {tr('La bibliothèque propose une série par format et niveau. Rejouer cette série permet de consolider tes acquis.')}
                    </p>
                )}
            </main>

            {/* ── Barre d'action basse, hors des sections animées (un parent transformé
                deviendrait le repère du position:fixed) ── */}
            <nav className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl" aria-label={tr('Et maintenant ?')}>
                <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                    <Link href={actionSecondaire.href} className={secondaire}>
                        {actionSecondaire.label}
                    </Link>
                    <button type="button" data-action-principale onClick={() => router.visit(actionPrincipale.href)} className={principal}>
                        {actionPrincipale.label}
                        <ArrowRight className="size-5" aria-hidden="true" />
                    </button>
                </div>
            </nav>
        </>
    );
}
