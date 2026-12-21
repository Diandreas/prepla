import { AiChatFeedback } from '@/components/exercises/ai-chat-feedback';
import type { composantDuLecteur } from '@/components/exercises/exercise-player';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Code2, MessageCircle, RotateCcw, XCircle } from '@/components/prepla-icons';
import { useState } from 'react';

// --- Import all exercise components ---
import { AcademicDiscussion } from '@/components/exercises/academic-discussion';
import { DiagramLabeling } from '@/components/exercises/diagram-labeling';
import { Dictation } from '@/components/exercises/dictation';
import { EssayEditor } from '@/components/exercises/essay-editor';
import { FlowChartCompletion } from '@/components/exercises/flow-chart-completion';
import { FormCompletion } from '@/components/exercises/form-completion';
import { GapFill } from '@/components/exercises/gap-fill';
import { GappedText } from '@/components/exercises/gapped-text';
import { GraphDescription } from '@/components/exercises/graph-description';
import { IntegratedTask } from '@/components/exercises/integrated-task';
import { KeyWordTransformation } from '@/components/exercises/key-word-transformation';
import { Matching } from '@/components/exercises/matching';
import { Mcq } from '@/components/exercises/mcq';
import { MultipleMatching } from '@/components/exercises/multiple-matching';
import { NoteCompletion } from '@/components/exercises/note-completion';
import { OpenCloze } from '@/components/exercises/open-cloze';
import { Ordering } from '@/components/exercises/ordering';
import { RolePlay } from '@/components/exercises/role-play';
import { SentenceCompletion } from '@/components/exercises/sentence-completion';
import { ShortAnswer } from '@/components/exercises/short-answer';
import { ShortWriting } from '@/components/exercises/short-writing';
import { SpeakingRecorder } from '@/components/exercises/speaking-recorder';
import { SummaryCompletion } from '@/components/exercises/summary-completion';
import { Synthesis } from '@/components/exercises/synthesis';
import { TableCompletion } from '@/components/exercises/table-completion';
import { TrueFalseNg } from '@/components/exercises/true-false-ng';
import { WordFormation } from '@/components/exercises/word-formation';

// --- Mock Data ---
const AUDIT_EXERCISES = [
    {
        type: 'mcq',
        name: 'Choix multiple (QCM)',
        question: {
            id: 'mcq-1',
            text: 'Welche Stadt ist die Hauptstadt von Deutschland?',
            options: ['München', 'Berlin', 'Hamburg', 'Frankfurt'],
            correct_answer: 'Berlin',
        },
    },
    {
        type: 'true-false-ng',
        name: 'Vrai / Faux / Non mentionné',
        question: {
            id: 'tf-1',
            text: 'Der Berliner Fernsehturm ist das höchste Bauwerk in Deutschland.',
            correct_answer: 'True',
        },
    },
    {
        type: 'gap-fill',
        name: 'Texte à trous',
        question: {
            id: 'gf-1',
            text: 'Ich gehe heute [blank] Kino.',
            correct_answer: 'ins',
        },
    },
    {
        type: 'matching',
        name: 'Association',
        question: {
            id: 'match-1',
            text: 'Associez les pays à leurs capitales :',
            pairs: [
                { left: 'Allemagne', right: 'Berlin' },
                { left: 'France', right: 'Paris' },
                { left: 'Italie', right: 'Rome' },
            ],
            correct_answer: { Allemagne: 'Berlin', France: 'Paris', Italie: 'Rome' },
        },
    },
    {
        type: 'essay-editor',
        name: 'Rédaction / essai',
        question: {
            id: 'essay-1',
            prompt: 'Schreiben Sie einen Aufsatz über die Vor- und Nachteile der Digitalisierung in der Schule.',
            min_words: 100,
        },
    },
    {
        type: 'form-completion',
        name: 'Compléter un formulaire',
        question: {
            id: 'form-1',
            title: 'Anmeldeformular',
            fields: [
                { label: 'Name', blank: false, answer: 'Schmidt' },
                { label: 'Vorname', blank: true, type: 'text' },
                { label: 'Geburtsdatum', blank: true, type: 'date' },
                { label: 'Kurs', blank: true, type: 'select', options: ['Deutsch A1', 'Deutsch B1', 'Deutsch C1'] },
            ],
        },
    },
    {
        type: 'integrated-task',
        name: 'Tâche intégrée (lecture et écriture)',
        question: {
            id: 'int-1',
            reading_passage: { title: 'Studieren in Deutschland', content: 'In Deutschland gibt es viele Universitäten...' },
            writing_prompt: 'Fassen Sie den Text zusammen.',
            response_type: 'writing',
            min_words: 50,
        },
    },
    {
        type: 'diagram-labeling',
        name: 'Annoter un schéma',
        question: {
            id: 'diag-1',
            text: 'Beschriften Sie das Diagramm.',
            image_url: 'https://placehold.co/600x400?text=Diagram+Map',
            labels: [
                { id: 'L1', x: 20, y: 30 },
                { id: 'L2', x: 70, y: 50 },
            ],
        },
    },
    {
        type: 'speaking-recorder',
        name: 'Expression orale',
        question: {
            id: 'speak-1',
            text: 'Erzählen Sie uns etwas über Ihre Heimatstadt.',
            prep_time: 15,
            speak_time: 45,
        },
    },
    {
        type: 'gapped-text',
        name: 'Replacer des paragraphes',
        question: {
            id: 'gt-1',
            passage_with_gaps: ['Berlin ist eine faszinierende Stadt.', null, 'Es gibt viele Museen und Parks.'],
            removed_paragraphs: ['Die Geschichte der Stadt ist überall spürbar.'],
            gap_count: 1,
        },
    },
    {
        type: 'graph-description',
        name: 'Décrire un graphique',
        question: {
            id: 'graph-1',
            text: 'Beschreiben Sie den Trend.',
            chart_data: {
                type: 'line',
                labels: ['Jan', 'Feb', 'Mar', 'Apr'],
                datasets: [{ label: 'Export', data: [10, 25, 15, 40] }],
            },
        },
    },
    {
        type: 'short-answer',
        name: 'Réponse courte',
        question: {
            id: 'short-1',
            text: 'Wie heißt der aktuelle Bundeskanzler?',
            correct_answer: 'Olaf Scholz',
        },
    },
    {
        type: 'sentence-completion',
        name: 'Compléter une phrase',
        question: {
            id: 'sent-1',
            text: 'Berlin ist die Hauptstadt [blank].',
            correct_answer: 'von Deutschland',
        },
    },
    {
        type: 'note-completion',
        name: 'Compléter des notes',
        question: {
            id: 'note-1',
            text: 'Berlin Info',
            notes: [
                { label: 'Bevölkerung', value: '[blank]' },
                { label: 'Fläche', value: '892 km²' },
            ],
            correct_answer: ['3.7 Millionen'],
        },
    },
    {
        type: 'ordering',
        name: 'Remettre dans l’ordre',
        question: {
            id: 'ord-1',
            items: ['Ich stehe auf.', 'Ich frühstücke.', 'Ich gehe zur Arbeit.'],
            correct_answer: ['Ich stehe auf.', 'Ich frühstücke.', 'Ich gehe zur Arbeit.'],
        },
    },
    {
        type: 'role-play',
        name: 'Jeu de rôle avec l’IA (bêta)',
        question: {
            id: 'role-1',
            scenario: 'Im Restaurant: Reservieren Sie einen Tisch für zwei Personen.',
            role: 'Gast, der einen Tisch reservieren möchte',
            dialogue_turns: [
                { speaker: 'examiner', text: 'Guten Abend! Willkommen in unserem Restaurant. Wie kann ich Ihnen helfen?' },
                { speaker: 'candidate', prompt: 'Sagen Sie, dass Sie einen Tisch reservieren möchten.' },
                { speaker: 'examiner', text: 'Sehr gerne. Für wie viele Personen und um wie viel Uhr?' },
                { speaker: 'candidate', prompt: 'Antworten Sie: zwei Personen, um 19 Uhr.' },
                { speaker: 'examiner', text: 'Perfekt, der Tisch ist reserviert. Bis später!' },
            ],
        },
    },
    {
        type: 'academic-discussion',
        name: 'Discussion académique',
        question: {
            id: 'acad-1',
            prompt: 'Discuss the impact of AI on Higher Education.',
            min_words: 100,
        },
    },
    {
        type: 'dictation',
        name: 'Dictée',
        question: {
            id: 'dict-1',
            audio_text: 'Das Wetter in Berlin ist heute sehr schön.',
            correct_answer: 'Das Wetter in Berlin ist heute sehr schön.',
        },
    },
    {
        type: 'word-formation',
        name: 'Formation de mots',
        question: {
            id: 'wf-1',
            text: 'Die [blank] (BEAUTY) der Stadt ist beeindruckend.',
            correct_answer: 'Schönheit',
        },
    },
    {
        type: 'open-cloze',
        name: 'Texte à trous sans choix',
        question: {
            id: 'oc-1',
            text: 'Berlin ist [blank] Hauptstadt von Deutschland.',
            correct_answer: 'die',
        },
    },
    {
        type: 'key-word-transformation',
        name: 'Transformation avec mot-clé',
        question: {
            id: 'kwt-1',
            original: "I haven't seen him for ages.",
            key: 'TIME',
            transformed: "It's been a [blank] saw him.",
            correct_answer: 'long time since I last',
        },
    },
    {
        type: 'multiple-matching',
        name: 'Association multiple',
        question: {
            id: 'mult-1',
            texts: [
                { id: 'A', title: 'Museum Island', content: 'A unique collection of museums.' },
                { id: 'B', title: 'Tiergarten', content: 'A huge park in the center.' },
            ],
            questions: [
                { id: 'q1', text: 'Where can you see art?', correct_answer: 'A' },
                { id: 'q2', text: 'Where can you walk?', correct_answer: 'B' },
            ],
        },
    },
    {
        type: 'synthesis',
        name: 'Synthèse / résumé',
        question: {
            id: 'synth-1',
            texts: ['Berlin is old.', 'Berlin is new.'],
            prompt: 'Summarize both points.',
            min_words: 30,
        },
    },
];

// Chaque composant declare sa propre forme de question et de reponse : on reprend
// le type du registre du lecteur d'exercices plutot que d'en redefinir un.
type ExerciseRenderer = ReturnType<typeof composantDuLecteur>;

const COMPONENTS: Record<string, ExerciseRenderer> = {
    mcq: Mcq,
    'true-false-ng': TrueFalseNg,
    'gap-fill': GapFill,
    matching: Matching,
    'essay-editor': EssayEditor,
    'form-completion': FormCompletion,
    'integrated-task': IntegratedTask,
    'diagram-labeling': DiagramLabeling,
    'speaking-recorder': SpeakingRecorder,
    'gapped-text': GappedText,
    'graph-description': GraphDescription,
    'short-answer': ShortAnswer,
    'sentence-completion': SentenceCompletion,
    'note-completion': NoteCompletion,
    ordering: Ordering,
    'role-play': RolePlay,
    'academic-discussion': AcademicDiscussion,
    dictation: Dictation,
    'word-formation': WordFormation,
    'open-cloze': OpenCloze,
    'key-word-transformation': KeyWordTransformation,
    'multiple-matching': MultipleMatching,
    synthesis: Synthesis,
    'table-completion': TableCompletion,
    'flow-chart-completion': FlowChartCompletion,
    'summary-completion': SummaryCompletion,
    'short-writing': ShortWriting,
};

export default function AuditPage() {
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, unknown>>({});
    const [isChecked, setIsChecked] = useState(false);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    const [showInspector, setShowInspector] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [results, setResults] = useState<Record<number, boolean>>({});

    const audit = AUDIT_EXERCISES[index];
    const Component = COMPONENTS[audit?.type] || Mcq;

    const handleAnswer = (qid: string, val: unknown) => {
        if (isChecked) return;
        setAnswers((prev) => ({ ...prev, [qid]: val }));
    };

    const checkAnswer = () => {
        if (!audit || isChecked) return;

        const userValue = answers[audit.question.id];
        const correctValue = audit.question.correct_answer;

        let correct = false;
        if (typeof correctValue === 'object') {
            correct = JSON.stringify(userValue) === JSON.stringify(correctValue);
        } else {
            correct =
                String(userValue || '')
                    .trim()
                    .toLowerCase() ===
                String(correctValue || '')
                    .trim()
                    .toLowerCase();
        }

        setIsCorrect(correct);
        setIsChecked(true);
        setResults((prev) => ({ ...prev, [index]: correct }));
    };

    const next = () => {
        if (index < AUDIT_EXERCISES.length - 1) {
            setIndex(index + 1);
            setIsChecked(false);
            setIsCorrect(null);
        } else {
            setIsFinished(true);
        }
    };

    const prev = () => {
        if (index > 0) {
            setIndex(index - 1);
            setIsChecked(false);
            setIsCorrect(null);
        }
    };

    // Boutons communs : 48px de haut, texte lisible, focus visible.
    const principal =
        'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none';
    const secondaire =
        'border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl border px-4 text-base font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none';

    if (isFinished) {
        const correctCount = Object.values(results).filter(Boolean).length;
        return (
            <AppLayout>
                <Head title="Audit terminé" />
                <main className="mx-auto w-full max-w-2xl px-4 pt-5 pb-6">
                    <header className="mb-4">
                        <h1 className="text-foreground text-xl font-bold">Audit terminé</h1>
                        <p className="text-muted-foreground mt-1 text-[15px]">
                            Score : {correctCount} / {AUDIT_EXERCISES.length} composants validés.
                        </p>
                    </header>

                    <ul className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border">
                        {AUDIT_EXERCISES.map((ex, i) => (
                            <li key={i} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
                                <span className="text-foreground min-w-0 text-[15px] font-medium">{ex.name}</span>
                                <span
                                    className={`inline-flex shrink-0 items-center gap-1 text-sm font-semibold ${results[i] ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}
                                >
                                    {results[i] ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}
                                    {results[i] ? 'Correct' : 'À revoir'}
                                </span>
                            </li>
                        ))}
                    </ul>

                    <button type="button" onClick={() => window.location.reload()} className={`${principal} mt-5 w-full`}>
                        <RotateCcw className="size-5" aria-hidden />
                        Recommencer l’audit
                    </button>
                </main>
            </AppLayout>
        );
    }

    const etat = isChecked ? (isCorrect ? 'border-emerald-500/60' : 'border-red-500/60') : 'border-border';

    return (
        <AppLayout>
            <Head title={`Audit : ${audit?.name}`} />

            <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-24 md:pb-6">
                {/* En-tete : titre, position, precedent / suivant (44px) */}
                <header className="mb-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="text-foreground text-xl font-bold">Audit des exercices</h1>
                        <p className="text-muted-foreground mt-0.5 text-[15px]">
                            Exercice {index + 1} sur {AUDIT_EXERCISES.length}
                        </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                        <button
                            type="button"
                            onClick={prev}
                            disabled={index === 0}
                            aria-label="Exercice précédent"
                            className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex size-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40"
                        >
                            <ArrowLeft className="size-5" aria-hidden />
                        </button>
                        <button
                            type="button"
                            onClick={next}
                            aria-label={index === AUDIT_EXERCISES.length - 1 ? 'Terminer l’audit' : 'Exercice suivant'}
                            className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex size-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <ArrowRight className="size-5" aria-hidden />
                        </button>
                    </div>
                </header>

                <div
                    className="bg-muted mb-4 h-1.5 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-valuemin={1}
                    aria-valuemax={AUDIT_EXERCISES.length}
                    aria-valuenow={index + 1}
                    aria-label="Progression de l’audit"
                >
                    <div
                        className="bg-primary h-full rounded-full transition-[width]"
                        style={{ width: `${((index + 1) / AUDIT_EXERCISES.length) * 100}%` }}
                    />
                </div>

                {/* Carte unique : l'exercice */}
                <section className={`bg-card rounded-2xl border-2 p-4 transition-colors sm:p-6 ${etat}`}>
                    <div className="border-border mb-4 flex items-center justify-between gap-3 border-b pb-3">
                        <h2 className="text-foreground min-w-0 text-lg font-bold">{audit?.name}</h2>
                        <button
                            type="button"
                            onClick={() => setShowInspector(!showInspector)}
                            aria-pressed={showInspector}
                            className={`focus-visible:ring-ring inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${showInspector ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-muted/70'}`}
                        >
                            <Code2 className="size-4" aria-hidden />
                            Inspecteur
                        </button>
                    </div>

                    <div className="min-h-[240px]">
                        <Component
                            key={audit?.type}
                            question={audit?.question}
                            onAnswer={handleAnswer}
                            selectedAnswer={answers[audit?.question?.id]}
                            disabled={isChecked}
                            isChecked={isChecked}
                            isCorrect={isCorrect}
                            lang="de"
                        />
                    </div>
                </section>

                {/* Retour pedagogique simule, sous la carte (pas de carte dans la carte) */}
                {isChecked && (
                    <section
                        className={`mt-4 rounded-2xl border p-4 ${isCorrect ? 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40' : 'border-red-500/30 bg-red-50 dark:bg-red-950/40'}`}
                        aria-live="polite"
                    >
                        <p
                            className={`flex items-center gap-2 text-base font-bold ${isCorrect ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300'}`}
                        >
                            {isCorrect ? <CheckCircle2 className="size-5" aria-hidden /> : <XCircle className="size-5" aria-hidden />}
                            {isCorrect ? 'Bonne réponse' : 'Explication'}
                        </p>
                        <p
                            className={`mt-2 text-[15px] leading-relaxed ${isCorrect ? 'text-emerald-900 dark:text-emerald-100' : 'text-red-900 dark:text-red-100'}`}
                        >
                            {(() => {
                                const ca = audit.question.correct_answer;
                                // Exercices notés par l'IA (rédaction, oral) : pas de réponse "correcte".
                                const hasCorrect = ca !== undefined && ca !== null && ca !== '';
                                if (!hasCorrect) {
                                    return "Cet exercice est évalué par l'IA selon la qualité de votre production (pas de réponse unique).";
                                }
                                const display = typeof ca === 'object' ? JSON.stringify(ca) : String(ca);
                                return isCorrect
                                    ? `Vous avez parfaitement identifié la réponse : ${display}.`
                                    : `Attention ! La réponse correcte était "${display}". Voulez-vous approfondir pour ne plus refaire cette erreur ?`;
                            })()}
                        </p>
                        {!isCorrect && (
                            <button
                                type="button"
                                onClick={() => setIsChatOpen(true)}
                                className="focus-visible:ring-ring bg-background mt-3 inline-flex h-11 items-center gap-2 rounded-xl border border-red-600/40 px-4 text-[15px] font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:ring-2 focus-visible:outline-none dark:text-red-300 dark:hover:bg-red-950/60"
                            >
                                <MessageCircle className="size-5" aria-hidden />
                                Discuter avec l’IA
                            </button>
                        )}
                    </section>
                )}

                {/* Inspecteur : donnees de l'exercice et reponse saisie */}
                {showInspector && (
                    <section className="border-border bg-muted/50 mt-4 rounded-2xl border p-4" aria-label="Inspecteur">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="min-w-0">
                                <h3 className="text-foreground mb-2 text-sm font-semibold">Données de l’exercice</h3>
                                <pre className="border-border bg-background text-foreground max-h-72 overflow-auto rounded-xl border p-3 font-mono text-xs leading-relaxed">
                                    {JSON.stringify(audit?.question, null, 2)}
                                </pre>
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-foreground mb-2 text-sm font-semibold">Réponse saisie</h3>
                                <pre className="border-border bg-background text-foreground max-h-72 overflow-auto rounded-xl border p-3 font-mono text-xs leading-relaxed">
                                    {JSON.stringify(answers[audit?.question?.id] ?? 'Aucune réponse pour l’instant', null, 2)}
                                </pre>
                            </div>
                        </div>
                    </section>
                )}

                <AiChatFeedback
                    isOpen={isChatOpen}
                    onClose={() => setIsChatOpen(false)}
                    context={{
                        prompt: audit.question.text || audit.question.prompt || '',
                        user_answer: String(answers[audit.question.id] || ''),
                        correct_answer: String(audit.question.correct_answer || ''),
                        language: 'German', // Default for audit
                    }}
                />
            </main>

            {/* Barre d'action collee au-dessus des onglets (statique sur ordinateur) */}
            <div className="border-border/70 bg-background/95 fixed inset-x-0 bottom-[var(--app-tabbar-total)] z-30 border-t px-4 py-2 backdrop-blur md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
                <div className="mx-auto flex w-full max-w-3xl gap-2 md:px-4 md:pb-6">
                    <button
                        type="button"
                        onClick={isChecked ? () => setIsChecked(false) : checkAnswer}
                        className={isChecked ? `${secondaire} flex-1` : principal}
                    >
                        {isChecked ? 'Réinitialiser' : 'Vérifier la réponse'}
                    </button>
                    <button type="button" onClick={next} className={isChecked ? principal : `${secondaire} shrink-0`}>
                        {index === AUDIT_EXERCISES.length - 1 ? 'Terminer' : 'Suivant'}
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
