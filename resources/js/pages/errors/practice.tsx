import { BlankSentence } from '@/components/blank-sentence';
import { Renard } from '@/components/renard';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { instanceCourante } from '@/lib/instance';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Lightbulb, Shuffle, X } from '@/components/prepla-icons';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Revoir ses erreurs, une à la fois, comme une séance.
 *
 * Deux façons de revoir, selon la faute :
 *  - une faute d'ÉCRIT (rédaction, oral transcrit) : on remontre la phrase, la
 *    partie fautive repérée et la difficulté en clair ; l'apprenant CORRIGE la
 *    phrase dans un champ déjà rempli, puis voit la correction, l'explication
 *    et la règle. Le serveur juge avec tolérance (ou l'IA, ou l'apprenant
 *    lui-même quand personne ne peut trancher) ;
 *  - une QUESTION fermée (choix, phrase à trou) : on la repose, choix mélangés.
 *
 * Ni la correction ni la réponse attendue ne sont dans la page avant la réponse.
 */

interface Item {
    id: number;
    kind: 'ecrit' | 'question';
    skill_type: string;
    category_label: string | null;
    user_answer: string;
    prompt: string;
    // Question fermée : les choix mélangés par le serveur, vides pour une réponse à taper.
    options: string[];
    variant: boolean;
    // Faute d'écrit seulement.
    source?: 'ecrit' | 'oral';
    sentence?: string;
    fault?: string;
    has_correction?: boolean;
    // Réponse entière sans phrase d'origine : la consigne de l'exercice.
    instruction?: string | null;
}

interface Props {
    errors: Item[];
    type?: 'ecrit' | 'questions' | null;
}

// Ce que le serveur renvoie APRÈS la réponse.
interface Correction {
    verdict: 'juste' | 'faux' | 'a_juger';
    why?: string | null;
    // « ia » : l'IA a jugé une autre formulation que la correction attendue.
    source?: string;
    correct_answer: string;
    correct_fragment?: string;
    explanation: string | null;
    rule: string | null;
    needs_self_assessment: boolean;
    given: string;
    abandon: boolean;
}

interface FreshQuestion {
    type?: string;
    prompt: string;
    options: string[];
}

interface FreshResult {
    correct: boolean;
    answer: string;
    explanation: string | null;
}

type Phase = 'answer' | 'feedback' | 'similar';

const SKILLS: Record<string, string> = {
    writing: 'Écrit',
    speaking: 'Oral',
    grammar: 'Grammaire',
    vocabulary: 'Vocabulaire',
    'use-of-english': 'Grammaire',
};

function jeton(): string {
    const xsrf = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
    return xsrf ? decodeURIComponent(xsrf.split('=')[1]) : '';
}

async function poster<T>(url: string, body?: object): Promise<T> {
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': jeton(), 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data?.message === 'string' ? data.message : '');
    return data as T;
}

/**
 * Position de `part` dans `text`, comme mot entier (« a » n'est pas le « a » de
 * « have »), sans tenir compte des majuscules. -1 si absente ou présente
 * plusieurs fois : souligner au hasard montrerait le mauvais endroit.
 */
function positionDuMot(text: string, part: string): number {
    const bout = part.trim();
    if (!bout) return -1;
    const echappe = bout.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const avant = /^[\p{L}\p{N}]/u.test(bout) ? '(?<![\\p{L}\\p{N}])' : '';
    const apres = /[\p{L}\p{N}]$/u.test(bout) ? '(?![\\p{L}\\p{N}])' : '';
    const trouves = [...text.matchAll(new RegExp(avant + echappe + apres, 'giu'))];
    return trouves.length === 1 ? (trouves[0].index ?? -1) : -1;
}

/** Souligne `part` dans `text` quand on sait où il est (une seule fois, mot entier). */
function Reperee({ text, part, tone }: { text: string; part?: string | null; tone: 'faute' | 'juste' }) {
    const i = part ? positionDuMot(text, part) : -1;
    if (!part || i < 0) return <>{text}</>;
    const longueur = part.trim().length;
    const classe =
        tone === 'faute'
            ? 'rounded bg-red-100 px-0.5 text-red-900 underline decoration-red-500 decoration-wavy decoration-2 underline-offset-4 dark:bg-red-950/70 dark:text-red-100 dark:decoration-red-400'
            : 'rounded bg-emerald-100 px-0.5 font-semibold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-100';
    return (
        <>
            {text.slice(0, i)}
            <mark className={classe}>{text.slice(i, i + longueur)}</mark>
            {text.slice(i + longueur)}
        </>
    );
}

export default function ErrorsPractice({ errors, type = null }: Props) {
    const { t } = useTranslation();
    const { t: tr } = useT();
    // Le centre qui crée le parcours de ses classes ferme les exercices écrits
    // par l'IA hors devoir : l'exercice similaire n'y est pas proposé.
    const centreSeul = (usePage().props as { eleveDeCentre?: { contenu: string } }).eleveDeCentre?.contenu === 'centre';

    const [index, setIndex] = useState(0);
    const [phase, setPhase] = useState<Phase>('answer');
    const [saisie, setSaisie] = useState<Record<number, string>>({});
    const [choix, setChoix] = useState<string | null>(null);
    const [correction, setCorrection] = useState<Correction | null>(null);
    const [bilan, setBilan] = useState<Record<number, boolean>>({});
    const [envoi, setEnvoi] = useState(false);
    const [erreur, setErreur] = useState('');
    // L'exercice similaire : une autre phrase sur la même règle.
    const [fresh, setFresh] = useState<FreshQuestion | null>(null);
    const [freshAnswer, setFreshAnswer] = useState('');
    const [freshResult, setFreshResult] = useState<FreshResult | null>(null);

    const total = errors.length;
    const termine = total > 0 && index >= total;
    const item = termine ? null : errors[index];
    const valeur = item ? (saisie[item.id] ?? (item.kind === 'ecrit' ? (item.sentence ?? '') : '')) : '';

    const repondre = async (abandon = false) => {
        if (!item || envoi) return;
        const reponse = item.kind === 'question' && item.options.length > 0 ? (choix ?? '') : valeur.trim();
        if (!abandon && !reponse) return;
        setEnvoi(true);
        setErreur('');
        try {
            const data = await poster<Omit<Correction, 'given' | 'abandon'>>(
                route('errors.submit-review', item.id),
                abandon ? { abandon: true } : { answer: reponse },
            );
            setCorrection({ ...data, given: abandon ? '' : reponse, abandon });
            if (!data.needs_self_assessment) setBilan((b) => ({ ...b, [item.id]: data.verdict === 'juste' }));
            setPhase('feedback');
        } catch (e) {
            setErreur((e instanceof Error && e.message) || t('errors.check_failed', 'La correction n’a pas pu être faite. Réessaie.'));
        } finally {
            setEnvoi(false);
        }
    };

    const sAutoEvaluer = async (knew: boolean) => {
        if (!item || envoi) return;
        setEnvoi(true);
        setErreur('');
        try {
            await poster(route('errors.self-assessment', item.id), { knew });
            setBilan((b) => ({ ...b, [item.id]: knew }));
            setCorrection((c) => (c ? { ...c, needs_self_assessment: false, verdict: knew ? 'juste' : 'faux' } : c));
        } catch (e) {
            setErreur((e instanceof Error && e.message) || t('errors.check_failed', 'La correction n’a pas pu être faite. Réessaie.'));
        } finally {
            setEnvoi(false);
        }
    };

    const demanderSimilaire = async () => {
        if (!item || envoi) return;
        setEnvoi(true);
        setErreur('');
        setPhase('similar');
        setFresh(null);
        setFreshAnswer('');
        setFreshResult(null);
        try {
            const data = await poster<{ question: FreshQuestion }>(route('errors.similar', item.id));
            setFresh(data.question);
        } catch (e) {
            setErreur((e instanceof Error && e.message) || tr('L’exercice n’a pas pu être écrit. Réessaie.'));
        } finally {
            setEnvoi(false);
        }
    };

    const verifierSimilaire = async (reponse: string) => {
        if (!item || envoi || !reponse.trim()) return;
        setEnvoi(true);
        setErreur('');
        setFreshAnswer(reponse);
        try {
            const data = await poster<{ correct: boolean; correct_answer: string; explanation: string | null }>(
                route('errors.similar.check', item.id),
                { answer: reponse.trim() },
            );
            setFreshResult({ correct: !!data.correct, answer: String(data.correct_answer ?? ''), explanation: data.explanation ?? null });
        } catch (e) {
            setErreur((e instanceof Error && e.message) || t('errors.check_failed', 'La correction n’a pas pu être faite. Réessaie.'));
        } finally {
            setEnvoi(false);
        }
    };

    const suivant = () => {
        setIndex((i) => i + 1);
        setPhase('answer');
        setChoix(null);
        setCorrection(null);
        setErreur('');
        setFresh(null);
        setFreshResult(null);
        window.scrollTo({ top: 0 });
    };

    const titre = type === 'ecrit' ? t('errors.title_writing', 'Corriger mes phrases') : t('errors.practice_title', 'Revoir mes erreurs');
    const justes = Object.values(bilan).filter(Boolean).length;

    return (
        <AppLayout focusMode>
            <Head title={titre} />

            {/* ── Barre fine : fermer, titre, « 2/5 », progression ── */}
            <header className="border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                <div className="mx-auto flex h-11 max-w-[720px] items-center gap-1 px-1 md:px-0">
                    <Link
                        href="/errors"
                        aria-label={t('errors.close', 'Fermer la révision')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </Link>
                    <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{titre}</h1>
                    {total > 0 && (
                        <span className="text-muted-foreground shrink-0 px-3 text-[13px] font-medium tabular-nums">
                            {Math.min(index + 1, total)}/{total}
                        </span>
                    )}
                </div>
                {total > 0 && (
                    <div className="mx-auto flex h-3 max-w-[720px] items-start gap-1 px-3 md:px-0" aria-hidden="true">
                        {errors.map((e, i) => (
                            <span
                                key={e.id}
                                className={`block h-1 flex-1 rounded-full transition-colors ${
                                    i < index || termine || (i === index && bilan[e.id] !== undefined)
                                        ? bilan[e.id] === false
                                            ? 'bg-amber-500'
                                            : 'bg-emerald-500'
                                        : i === index
                                          ? 'bg-primary'
                                          : 'bg-muted-foreground/20'
                                }`}
                            />
                        ))}
                    </div>
                )}
            </header>

            <div
                data-contenu
                className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 pt-[calc(4.25rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pt-24"
            >
                {total === 0 ? (
                    <EcranFin
                        pose="bravo"
                        titre={t('errors.nothing_title', 'Rien à revoir')}
                        texte={t(
                            'errors.nothing_text',
                            'Tu n’as aucune erreur à revoir pour l’instant. Continue à t’entraîner : tes erreurs reviendront ici au bon moment.',
                        )}
                    />
                ) : termine ? (
                    <EcranFin
                        pose="lecon-finie"
                        titre={t('errors.all_done', 'Révision terminée !')}
                        texte={
                            justes === total
                                ? t('errors.all_right', 'Tout est juste. Ces erreurs reviendront plus tard, pour bien les ancrer.')
                                : t('errors.some_left', 'Celles que tu n’avais pas reviendront demain. C’est en les revoyant qu’on les retient.')
                        }
                        stats={{ justes, total }}
                    />
                ) : item && phase === 'answer' ? (
                    <section
                        key={item.id}
                        className="animate-in fade-in slide-in-from-right-2 duration-200 motion-reduce:animate-none"
                        aria-labelledby="consigne"
                    >
                        <Etiquettes item={item} />
                        {item.kind === 'ecrit' ? (
                            <ExerciceEcrit item={item} valeur={valeur} onChange={(v) => setSaisie((s) => ({ ...s, [item.id]: v }))} />
                        ) : (
                            <ExerciceQuestion
                                item={item}
                                valeur={valeur}
                                choix={choix}
                                onChoix={setChoix}
                                onChange={(v) => setSaisie((s) => ({ ...s, [item.id]: v }))}
                                onSubmit={() => repondre()}
                            />
                        )}
                    </section>
                ) : item && phase === 'feedback' && correction ? (
                    <section key={`r-${item.id}`} className="animate-in fade-in duration-200 motion-reduce:animate-none" aria-live="polite">
                        <Retour item={item} correction={correction} />
                    </section>
                ) : item && phase === 'similar' ? (
                    <section key={`s-${item.id}`} className="animate-in fade-in duration-200 motion-reduce:animate-none" aria-live="polite">
                        <Similaire
                            fresh={fresh}
                            chargement={envoi && !fresh}
                            answer={freshAnswer}
                            result={freshResult}
                            onChange={setFreshAnswer}
                            onSubmit={verifierSimilaire}
                            envoi={envoi}
                        />
                    </section>
                ) : null}
            </div>

            {/* ── Barre d'action, collée en bas ── */}
            <BarreBas erreur={erreur}>
                {total === 0 || termine ? (
                    <div className="flex flex-col items-stretch">
                        <Button asChild className="h-12 w-full rounded-xl text-base font-semibold [&_svg]:size-5">
                            <Link href={total === 0 ? '/practice' : '/errors'}>
                                {total === 0 ? t('errors.go_practice', 'Aller m’entraîner') : t('errors.back_list', 'Retour à mes erreurs')}
                                <ArrowRight aria-hidden="true" />
                            </Link>
                        </Button>
                        <Link
                            href={total === 0 ? '/errors' : '/practice'}
                            className="text-primary-texte focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {total === 0 ? t('errors.back_list', 'Retour à mes erreurs') : t('errors.go_practice', 'Aller m’entraîner')}
                        </Link>
                    </div>
                ) : phase === 'answer' && item ? (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            className="h-12 shrink-0 rounded-xl px-4 text-[15px] font-semibold"
                            disabled={envoi}
                            onClick={() => repondre(true)}
                        >
                            {t('errors.dont_know', 'Je ne sais pas')}
                        </Button>
                        <Button
                            className="h-12 min-w-0 flex-1 rounded-xl text-base font-semibold"
                            disabled={envoi || (item.kind === 'question' && item.options.length > 0 ? !choix : !valeur.trim())}
                            onClick={() => repondre()}
                        >
                            {envoi ? t('errors.checking', 'Vérification…') : t('errors.check', 'Vérifier')}
                        </Button>
                    </div>
                ) : phase === 'feedback' && correction?.needs_self_assessment ? (
                    <div>
                        <p className="pb-2 text-center text-[15px] font-semibold" id="auto-eval">
                            {t('errors.self_question', 'Avais-tu trouvé cette correction ?')}
                        </p>
                        <div className="flex gap-2" role="group" aria-labelledby="auto-eval">
                            <Button
                                variant="outline"
                                className="h-12 flex-1 rounded-xl text-base font-semibold"
                                disabled={envoi}
                                onClick={() => sAutoEvaluer(false)}
                            >
                                {t('errors.self_no', 'Je ne l’avais pas')}
                            </Button>
                            <Button className="h-12 flex-1 rounded-xl text-base font-semibold" disabled={envoi} onClick={() => sAutoEvaluer(true)}>
                                {t('errors.self_yes', 'Je l’avais')}
                            </Button>
                        </div>
                    </div>
                ) : phase === 'similar' && !freshResult && fresh ? (
                    <div className="flex items-center gap-2">
                        <Button variant="outline" className="h-12 shrink-0 rounded-xl px-4 text-[15px] font-semibold" onClick={suivant}>
                            {t('errors.skip', 'Passer')}
                        </Button>
                        {fresh.options.length === 0 && (
                            <Button
                                className="h-12 min-w-0 flex-1 rounded-xl text-base font-semibold"
                                disabled={envoi || !freshAnswer.trim()}
                                onClick={() => verifierSimilaire(freshAnswer)}
                            >
                                {envoi ? t('errors.checking', 'Vérification…') : t('errors.check', 'Vérifier')}
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        {!centreSeul && !(phase === 'similar' && envoi && !fresh) && (
                            <Button
                                variant="outline"
                                className="h-12 shrink-0 rounded-xl px-4 text-[15px] font-semibold [&_svg]:size-5"
                                disabled={envoi}
                                onClick={demanderSimilaire}
                            >
                                <Shuffle aria-hidden="true" />
                                {phase === 'similar' ? t('errors.similar_again', 'Un autre') : t('errors.similar_short', 'Exercice similaire')}
                            </Button>
                        )}
                        <Button className="h-12 min-w-0 flex-1 rounded-xl text-base font-semibold [&_svg]:size-5" onClick={suivant}>
                            {index + 1 >= total ? t('errors.finish', 'Terminer') : t('errors.continue', 'Continuer')}
                            <ArrowRight aria-hidden="true" />
                        </Button>
                    </div>
                )}
            </BarreBas>
        </AppLayout>
    );
}

function BarreBas({ children, erreur }: { children: ReactNode; erreur: string }) {
    const { t } = useTranslation();
    return (
        <nav
            className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
            aria-label={t('errors.actions', 'Actions de la révision')}
        >
            {erreur && (
                <p className="text-destructive mx-auto max-w-[720px] px-4 pt-2 text-sm" role="alert">
                    {erreur}
                </p>
            )}
            <div className="mx-auto max-w-[720px] px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">{children}</div>
        </nav>
    );
}

/** D'où vient la faute et quelle difficulté elle touche, en clair. */
function Etiquettes({ item }: { item: Item }) {
    const { t } = useT();
    const origine = t(item.kind === 'ecrit' ? (item.source === 'oral' ? 'Ta réponse orale' : 'Ta rédaction') : (SKILLS[item.skill_type] ?? 'Question'));
    return (
        <p className="mb-2 flex flex-wrap items-center gap-1.5 text-[13px] font-medium">
            <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5">{origine}</span>
            {item.category_label && <span className="bg-primary/10 text-primary-texte rounded-full px-2.5 py-0.5">{item.category_label}</span>}
        </p>
    );
}

function ExerciceEcrit({ item, valeur, onChange }: { item: Item; valeur: string; onChange: (v: string) => void }) {
    const { t } = useTranslation();
    const phrase = item.sentence ?? item.prompt;
    // Pas de partie précise repérée (absente, ou présente plusieurs fois : rien
    // n'est souligné) : c'est la réponse entière qui est à corriger.
    const toute = !item.fault || item.fault.trim() === phrase.trim() || positionDuMot(phrase, item.fault) < 0;
    return (
        <>
            <h2 id="consigne" className="text-lg leading-snug font-bold">
                {t('errors.fix_title', 'Corrige ta phrase')}
            </h2>
            <p className="text-muted-foreground mt-0.5 text-[15px]">
                {toute
                    ? t('errors.fix_hint_all', 'Ta réponse contient au moins une erreur. Corrige-la, puis vérifie.')
                    : t('errors.fix_hint', 'La partie soulignée contient une erreur. Modifie-la, puis vérifie.')}
            </p>
            {item.instruction && (
                <p className="mt-2 text-[15px]">
                    <span className="font-semibold">{t('errors.instruction', 'Consigne')} : </span>
                    {item.instruction}
                </p>
            )}

            <blockquote className="bg-muted/60 mt-3 rounded-2xl px-4 py-3 text-base leading-relaxed">
                <Reperee text={phrase} part={item.fault} tone="faute" />
            </blockquote>

            <label htmlFor={`phrase-${item.id}`} className="mt-4 block text-[15px] font-semibold">
                {t('errors.your_version', 'Ta version corrigée')}
            </label>
            <textarea
                id={`phrase-${item.id}`}
                value={valeur}
                onChange={(e) => onChange(e.target.value)}
                rows={3}
                spellCheck={false}
                autoCapitalize="sentences"
                className="border-input bg-background focus:border-primary mt-1.5 block [field-sizing:content] max-h-48 min-h-24 w-full resize-none rounded-xl border-2 px-3.5 py-3 text-base leading-relaxed focus:outline-none"
            />
        </>
    );
}

function ExerciceQuestion({
    item,
    valeur,
    choix,
    onChoix,
    onChange,
    onSubmit,
}: {
    item: Item;
    valeur: string;
    choix: string | null;
    onChoix: (v: string) => void;
    onChange: (v: string) => void;
    onSubmit: () => void;
}) {
    const { t } = useTranslation();
    return (
        <>
            <h2 id="consigne" className="text-lg leading-snug font-bold">
                {item.variant ? t('errors.variant_title', 'Même difficulté, autre question') : t('errors.retry_title', 'Trouve la bonne réponse')}
            </h2>
            {item.options.length > 0 ? (
                <>
                    <p className="mt-3 text-base leading-relaxed">{item.prompt}</p>
                    {/* Les choix arrivent mélangés : on ne retient pas la position du bon choix. */}
                    <div className="mt-3 grid gap-2" role="radiogroup" aria-labelledby="consigne">
                        {item.options.map((option, i) => (
                            <button
                                key={`${i}-${option}`}
                                type="button"
                                role="radio"
                                aria-checked={choix === option}
                                onClick={() => onChoix(option)}
                                className={`focus-visible:ring-ring min-h-12 rounded-xl border-2 px-4 py-2.5 text-left text-base font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none ${
                                    choix === option ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/50'
                                }`}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                </>
            ) : (
                <div className="bg-muted/60 mt-3 rounded-2xl px-4 py-3">
                    <BlankSentence
                        text={item.prompt}
                        value={valeur}
                        onChange={onChange}
                        onSubmit={onSubmit}
                        placeholder={t('errors.your_recall', 'Ta réponse…')}
                    />
                </div>
            )}
        </>
    );
}

function Retour({ item, correction }: { item: Item; correction: Correction }) {
    const { t } = useTranslation();
    const { verdict, needs_self_assessment: aJuger } = correction;
    const ecrit = item.kind === 'ecrit';
    const memeQueAttendu = correction.given.trim().toLowerCase() === correction.correct_answer.trim().toLowerCase();
    // Une autre formulation, jugée juste par l'IA : la correction devient « une autre façon de dire ».
    const autreFormulation = verdict === 'juste' && ecrit && correction.source === 'ia';

    const titre = aJuger
        ? correction.correct_answer
            ? t('errors.compare_title', 'Compare avec la correction')
            : t('errors.compare_expl', 'Compare avec l’explication')
        : verdict === 'juste'
          ? autreFormulation
              ? t('errors.ok_other', 'Ta phrase est correcte !')
              : t('errors.ok', 'Bien corrigé !')
          : correction.abandon
            ? t('errors.ko_dont_know', 'Voici la correction')
            : t('errors.ko', 'Pas encore tout à fait');

    const pose = aJuger ? 'reflechit' : verdict === 'juste' ? 'bravo' : 'encourage';

    return (
        <>
            <div className="flex items-center gap-3">
                {instanceCourante().mascotte ? (
                    <Renard pose={pose} size={56} decoratif className="mx-0 shrink-0 drop-shadow-none" />
                ) : (
                    <CheckCircle2 className="text-muted-foreground size-8 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                    <h2
                        className={`text-lg leading-snug font-bold ${
                            aJuger ? '' : verdict === 'juste' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'
                        }`}
                    >
                        {titre}
                    </h2>
                    {correction.why && <p className="text-muted-foreground text-[15px] leading-snug">{correction.why}</p>}
                </div>
            </div>

            <dl className="divide-border border-border mt-3 divide-y overflow-hidden rounded-2xl border">
                {correction.given && !(verdict === 'juste' && memeQueAttendu) && (
                    <div className="px-4 py-2.5">
                        <dt className="text-muted-foreground text-[13px] font-medium">
                            {ecrit ? t('errors.your_sentence', 'Ta phrase') : t('errors.your_answer', 'Ta réponse')}
                        </dt>
                        <dd className="text-base leading-relaxed">{correction.given}</dd>
                    </div>
                )}
                {correction.correct_answer && (
                    <div className="px-4 py-2.5">
                        <dt className="text-muted-foreground text-[13px] font-medium">
                            {autreFormulation
                                ? t('errors.other_way', 'On pouvait aussi écrire')
                                : ecrit
                                  ? t('errors.correction', 'Correction')
                                  : t('errors.correct_answer', 'Bonne réponse')}
                        </dt>
                        <dd className="text-base leading-relaxed">
                            {ecrit ? (
                                <Reperee text={correction.correct_answer} part={correction.correct_fragment} tone="juste" />
                            ) : (
                                correction.correct_answer
                            )}
                        </dd>
                    </div>
                )}
                {correction.explanation && (
                    <div className="px-4 py-2.5">
                        <dt className="text-muted-foreground text-[13px] font-medium">{t('errors.explanation', 'Pourquoi')}</dt>
                        <dd className="text-[15px] leading-relaxed">{correction.explanation}</dd>
                    </div>
                )}
            </dl>

            {correction.rule && (
                <p className="bg-primary/10 mt-3 flex gap-2 rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed">
                    <Lightbulb className="text-primary-texte mt-0.5 size-5 shrink-0" aria-hidden="true" />
                    <span>
                        <strong className="font-semibold">{t('errors.rule', 'À retenir')} : </strong>
                        {correction.rule}
                    </span>
                </p>
            )}
        </>
    );
}

function Similaire({
    fresh,
    chargement,
    answer,
    result,
    onChange,
    onSubmit,
    envoi,
}: {
    fresh: FreshQuestion | null;
    chargement: boolean;
    answer: string;
    result: FreshResult | null;
    onChange: (v: string) => void;
    onSubmit: (v: string) => void;
    envoi: boolean;
}) {
    const { t } = useTranslation();
    if (chargement) {
        return (
            <div className="flex flex-col items-center pt-10 text-center">
                <Renard pose="reflechit" size={96} decoratif />
                <p className="text-muted-foreground mt-3 text-[15px]">{t('errors.similar_loading', 'J’écris un exercice sur la même règle…')}</p>
            </div>
        );
    }
    if (!fresh) return null;
    return (
        <>
            <p className="mb-2 text-[13px] font-medium">
                <span className="bg-primary/10 text-primary-texte rounded-full px-2.5 py-0.5">{t('errors.similar_tag', 'Exercice similaire')}</span>
            </p>
            <h2 className="text-lg leading-snug font-bold">{t('errors.similar_title', 'Même règle, autre phrase')}</h2>
            {fresh.options.length > 0 ? (
                <>
                    <p className="mt-3 text-base leading-relaxed">{fresh.prompt}</p>
                    <div className="mt-3 grid gap-2">
                        {fresh.options.map((option, i) => {
                            const choisi = answer === option;
                            const etat = result
                                ? choisi
                                    ? result.correct
                                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50'
                                        : 'border-red-500 bg-red-50 dark:bg-red-950/50'
                                    : 'border-border opacity-70'
                                : 'border-border bg-background hover:border-primary/50';
                            return (
                                <button
                                    key={`${i}-${option}`}
                                    type="button"
                                    disabled={envoi || !!result}
                                    onClick={() => onSubmit(option)}
                                    className={`min-h-12 rounded-xl border-2 px-4 py-2.5 text-left text-base font-medium ${etat}`}
                                >
                                    {option}
                                </button>
                            );
                        })}
                    </div>
                </>
            ) : (
                <div className="bg-muted/60 mt-3 rounded-2xl px-4 py-3">
                    <BlankSentence
                        text={fresh.prompt}
                        value={answer}
                        onChange={onChange}
                        onSubmit={() => onSubmit(answer)}
                        disabled={!!result}
                        placeholder={t('errors.your_recall', 'Ta réponse…')}
                    />
                </div>
            )}
            {result && (
                <div className="border-border mt-3 rounded-2xl border px-4 py-2.5" aria-live="polite">
                    <p
                        className={`text-base font-bold ${result.correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}`}
                    >
                        {result.correct ? t('errors.ok', 'Bien corrigé !') : `${t('errors.correct_answer', 'Bonne réponse')} : ${result.answer}`}
                    </p>
                    {result.explanation && <p className="mt-1 text-[15px] leading-relaxed">{result.explanation}</p>}
                </div>
            )}
        </>
    );
}

/** Fin de révision ou rien à revoir : le renard, un mot, et la suite en bas. */
function EcranFin({
    pose,
    titre,
    texte,
    stats,
}: {
    pose: 'bravo' | 'lecon-finie';
    titre: string;
    texte: string;
    stats?: { justes: number; total: number };
}) {
    const { t } = useTranslation();
    return (
        <section
            className="animate-in fade-in zoom-in-95 flex flex-1 flex-col items-center justify-center text-center duration-300 motion-reduce:animate-none"
            aria-live="polite"
        >
            {instanceCourante().mascotte ? (
                <Renard pose={pose} size={140} decoratif />
            ) : (
                <CheckCircle2 className="size-16 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            )}
            <h2 className="mt-3 text-2xl font-bold tracking-tight">{titre}</h2>
            <p className="text-muted-foreground mt-1 max-w-sm text-[15px]">{texte}</p>
            {stats && (
                <dl className="mt-5 flex justify-center gap-3">
                    <div className="min-w-28 rounded-2xl bg-emerald-50 px-4 py-3 dark:bg-emerald-950/50">
                        <dt className="text-[13px] text-emerald-800 dark:text-emerald-300">{t('errors.stat_ok', 'Trouvées')}</dt>
                        <dd className="text-xl font-bold text-emerald-800 tabular-nums dark:text-emerald-300">{stats.justes}</dd>
                    </div>
                    <div className="bg-muted/60 min-w-28 rounded-2xl px-4 py-3">
                        <dt className="text-muted-foreground text-[13px]">{t('errors.stat_again', 'À revoir')}</dt>
                        <dd className="text-xl font-bold tabular-nums">{stats.total - stats.justes}</dd>
                    </div>
                </dl>
            )}
        </section>
    );
}
