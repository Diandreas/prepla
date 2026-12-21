import { AcademicDiscussion } from '@/components/exercises/academic-discussion';
import { DiagramLabeling } from '@/components/exercises/diagram-labeling';
import { EssayEditor } from '@/components/exercises/essay-editor';
import type { composantDuLecteur } from '@/components/exercises/exercise-player';
import { FlowChartCompletion } from '@/components/exercises/flow-chart-completion';
import { FormCompletion } from '@/components/exercises/form-completion';
import { GapFill } from '@/components/exercises/gap-fill';
import { IntegratedTask } from '@/components/exercises/integrated-task';
import { Matching } from '@/components/exercises/matching';
import { Mcq } from '@/components/exercises/mcq';
import { NoteCompletion } from '@/components/exercises/note-completion';
import { Ordering } from '@/components/exercises/ordering';
import { SentenceCompletion } from '@/components/exercises/sentence-completion';
import { ShortAnswer } from '@/components/exercises/short-answer';
import { SummaryCompletion } from '@/components/exercises/summary-completion';
import { Synthesis } from '@/components/exercises/synthesis';
import { TableCompletion } from '@/components/exercises/table-completion';
import { TrueFalseNg } from '@/components/exercises/true-false-ng';
import { WordFormation } from '@/components/exercises/word-formation';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { ChevronDown } from '@/components/prepla-icons';
import { useState } from 'react';

// Mock data generator for different exercise types
interface MockExercise {
    question: { id: string } & Record<string, unknown>;
}

const MOCK_DATA: Record<string, MockExercise> = {
    mcq: {
        question: {
            id: 'q1',
            text: "Quelle est la capitale de l'Allemagne ?",
            options: ['Berlin', 'Munich', 'Hambourg', 'Francfort'],
            correct_answer: 'Berlin',
        },
    },
    'true-false-ng': {
        question: {
            id: 'q1',
            text: 'Le Mur de Berlin est tombé en 1989.',
            correct_answer: 'True',
        },
    },
    'gap-fill': {
        question: {
            id: 'q1',
            text: "Le chancelier actuel de l'Allemagne est [blank].",
            correct_answer: 'Olaf Scholz',
        },
    },
    matching: {
        question: {
            id: 'q1',
            text: 'Associez les villes à leurs Länder :',
            pairs: [
                { left: 'Munich', right: 'Bavière' },
                { left: 'Stuttgart', right: 'Bade-Wurtemberg' },
                { left: 'Dresde', right: 'Saxe' },
            ],
        },
    },
    'essay-editor': {
        question: {
            id: 'q1',
            prompt: "Décrivez l'importance de l'Union Européenne pour l'économie allemande.",
            min_words: 150,
        },
    },
    'note-completion': {
        question: {
            id: 'q1',
            text: 'History of Berlin',
            notes: [
                { label: 'Founded in', value: '[blank]' },
                { label: 'Population', value: '[blank] million' },
            ],
            correct_answer: ['1237', '3.7'],
        },
    },
    'short-answer': {
        question: {
            id: 'q1',
            text: 'Who is the president of Germany?',
            correct_answer: 'Frank-Walter Steinmeier',
        },
    },
    'sentence-completion': {
        question: {
            id: 'q1',
            text: 'Berlin is the largest city in [blank].',
            correct_answer: 'Germany',
        },
    },
    ordering: {
        question: {
            id: 'q1',
            items: ['Morning', 'Afternoon', 'Evening', 'Night'],
            correct_answer: ['Morning', 'Afternoon', 'Evening', 'Night'],
        },
    },
};

// Chaque composant declare sa propre forme de question et de reponse : on reprend
// le type du registre du lecteur d'exercices plutot que d'en redefinir un.
type ExerciseRenderer = ReturnType<typeof composantDuLecteur>;

const COMPONENTS: Record<string, ExerciseRenderer> = {
    mcq: Mcq,
    'true-false-ng': TrueFalseNg,
    'gap-fill': GapFill,
    matching: Matching,
    'essay-editor': EssayEditor,
    'note-completion': NoteCompletion,
    'short-answer': ShortAnswer,
    'sentence-completion': SentenceCompletion,
    ordering: Ordering,
    'form-completion': FormCompletion,
    'table-completion': TableCompletion,
    'word-formation': WordFormation,
    'flow-chart-completion': FlowChartCompletion,
    'summary-completion': SummaryCompletion,
    'diagram-labeling': DiagramLabeling,
    'integrated-task': IntegratedTask,
    synthesis: Synthesis,
    'academic-discussion': AcademicDiscussion,
};

// Noms lisibles pour l'ecran (la cle technique reste affichee en petit).
const LABELS: Record<string, string> = {
    mcq: 'Choix multiple (QCM)',
    'true-false-ng': 'Vrai / Faux / Non mentionné',
    'gap-fill': 'Texte à trous',
    matching: 'Association',
    'essay-editor': 'Rédaction / essai',
    'note-completion': 'Compléter des notes',
    'short-answer': 'Réponse courte',
    'sentence-completion': 'Compléter une phrase',
    ordering: 'Remettre dans l’ordre',
    'form-completion': 'Compléter un formulaire',
    'table-completion': 'Compléter un tableau',
    'word-formation': 'Formation de mots',
    'flow-chart-completion': 'Diagramme de flux',
    'summary-completion': 'Compléter un résumé',
    'diagram-labeling': 'Annoter un schéma',
    'integrated-task': 'Tâche intégrée',
    synthesis: 'Synthèse',
    'academic-discussion': 'Discussion académique',
};

const labelDe = (type: string) => LABELS[type] ?? type.replace(/-/g, ' ');

export default function TestExercises() {
    const [selectedType, setSelectedType] = useState('mcq');
    const [answers, setAnswers] = useState<Record<string, unknown>>({});
    const [isChecked, setIsChecked] = useState(false);

    const Component = COMPONENTS[selectedType] || Mcq;
    const mock = MOCK_DATA[selectedType] || MOCK_DATA['mcq'];
    const types = Object.keys(COMPONENTS);

    const choisir = (type: string) => {
        setSelectedType(type);
        setAnswers({});
        setIsChecked(false);
    };

    return (
        <AppLayout>
            <Head title="Audit de Composants" />

            <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-6 sm:px-6 md:pt-6">
                <header className="mb-4">
                    <h1 className="text-foreground text-xl font-bold sm:text-2xl">Audit des composants</h1>
                    <p className="text-muted-foreground mt-1 text-[15px]">Test de rendu et d’interaction, avec des données fictives.</p>
                </header>

                {/* Telephone : selecteur pleine largeur a la place de la barre laterale */}
                <div className="mb-4 md:hidden">
                    <label htmlFor="composant-teste" className="text-foreground mb-1.5 block text-sm font-semibold">
                        Composant
                    </label>
                    <select
                        id="composant-teste"
                        value={selectedType}
                        onChange={(event) => choisir(event.target.value)}
                        className="border-border bg-background text-foreground h-12 w-full rounded-xl border px-3 text-base font-medium"
                    >
                        {types.map((type) => (
                            <option key={type} value={type}>
                                {labelDe(type)}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="grid gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
                    <nav
                        aria-label="Composants"
                        className="border-border bg-card hidden max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border p-2 md:sticky md:top-4 md:block"
                    >
                        <div className="space-y-0.5">
                            {types.map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => choisir(type)}
                                    aria-current={selectedType === type ? 'true' : undefined}
                                    className={`min-h-11 w-full rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${
                                        selectedType === type ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'
                                    }`}
                                >
                                    {labelDe(type)}
                                </button>
                            ))}
                        </div>
                    </nav>

                    <div className="min-w-0 space-y-4">
                        <section className="border-border bg-card overflow-hidden rounded-2xl border">
                            <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
                                <div className="min-w-0">
                                    <h2 className="text-foreground text-base font-bold">{labelDe(selectedType)}</h2>
                                    <p className="text-muted-foreground font-mono text-xs">{selectedType}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsChecked(!isChecked)}
                                    aria-pressed={isChecked}
                                    className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-11 shrink-0 items-center rounded-xl border px-4 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    {isChecked ? 'Réinitialiser' : 'Vérifier'}
                                </button>
                            </div>
                            <div className="p-4 sm:p-6">
                                <Component
                                    question={mock.question}
                                    onAnswer={(id: string, val: unknown) => setAnswers((prev) => ({ ...prev, [id]: val }))}
                                    selectedAnswer={answers[mock.question.id]}
                                    disabled={isChecked}
                                    answers={answers}
                                    isChecked={isChecked}
                                    isCorrect={isChecked ? true : null}
                                />
                            </div>
                        </section>

                        {/* Etat du composant, repliable */}
                        <details className="group border-border bg-card rounded-2xl border">
                            <summary className="text-foreground flex h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                                État du composant
                                <ChevronDown className="text-muted-foreground size-5 transition-transform group-open:rotate-180" aria-hidden />
                            </summary>
                            <pre className="border-border bg-muted/50 text-foreground max-h-80 overflow-auto rounded-b-2xl border-t p-4 font-mono text-xs leading-relaxed">
                                {JSON.stringify(
                                    {
                                        type: selectedType,
                                        answers,
                                        isChecked,
                                    },
                                    null,
                                    2,
                                )}
                            </pre>
                        </details>
                    </div>
                </div>
            </main>
        </AppLayout>
    );
}
