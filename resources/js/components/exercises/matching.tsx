import { ChoiceOption, lettreDuChoix, verdictDuChoix } from './choice-option';
import { ExerciseImage, QuestionImage } from './exercise-image';
import { imageOptionList, normalizeOptions } from './normalize-options';
import { useT } from '@/lib/i18n/traduire';

interface MatchingProps {
    question: {
        id: string;
        text: string;
        options: unknown;
        image_url?: string;
        image_options_urls?: unknown;
        /** Le credit a afficher sous chaque photo, quand sa licence l'exige. */
        image_credits?: unknown;
        items?: string[];
        correct_answer?: unknown;
        correct?: unknown;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
    /** Correction montree ; par defaut `disabled`, comme avant (voir mcq.tsx). */
    revealed?: boolean;
}

export function Matching({ question, onAnswer, selectedAnswer, disabled, revealed = disabled }: MatchingProps) {
    const { t } = useT();
    const options = normalizeOptions(question.options);
    const images = imageOptionList(question.image_options_urls);
    const credits = imageOptionList(question.image_credits);
    // Le serveur mélange les images et les options ensemble. Si la série est
    // incomplète, garder toutes les lignes de texte dans leur ordre d'origine.
    const illustrated = images.length > 0 && images.length === options.length && images.every(Boolean);
    // correct_answer peut être string/tableau/objet selon le générateur IA :
    // coerce défensivement pour éviter un crash (.trim is not a function).
    const rawCorrect = question.correct_answer ?? question.correct ?? '';
    const correctAnswer = (Array.isArray(rawCorrect) ? String(rawCorrect[0] ?? '') : typeof rawCorrect === 'object' ? '' : String(rawCorrect)).trim().toUpperCase();

    return (
        <div className="space-y-4">
            {/* Ce qu'il faut associer : souvent une situation, pas un « terme ».
                Le libelle disait « Associez ce terme », au vouvoiement, quand tout
                le reste de l'interface tutoie. */}
            <div className="rounded-2xl border-[1.5px] border-primary/25 bg-primary/5 px-5 py-4">
                <p className="mb-1 text-[0.8125rem] font-semibold text-primary">{t('Choisis ce qui correspond')}</p>
                <p data-enonce className="lecteur-enonce whitespace-pre-line">{question.text}</p>
            </div>
            {!illustrated && <QuestionImage src={question.image_url} />}
            <div className="grid gap-2.5">
                {options.map((option, i) => {
                    const letter = lettreDuChoix(i);
                    const isSelected = selectedAnswer === letter;

                    const choice = (
                        <ChoiceOption
                            key={i}
                            index={i}
                            letter={letter}
                            selected={isSelected}
                            verdict={verdictDuChoix(!!revealed, correctAnswer, letter, isSelected)}
                            disabled={disabled}
                            onSelect={() => onAnswer(question.id, letter)}
                            className={illustrated ? 'min-w-0 flex-1 gap-2 px-3 [overflow-wrap:anywhere]' : undefined}
                        >
                            {option}
                        </ChoiceOption>
                    );

                    if (!illustrated) return choice;
                    return (
                        <div key={`${question.id}-${i}`} className="flex min-w-0 items-stretch gap-2">
                            {choice}
                            <div className="my-auto w-20 shrink-0 sm:w-24">
                                <ExerciseImage
                                    src={images[i]}
                                    alt={t('Option {lettre}', { lettre: letter })}
                                    compact
                                    className="aspect-[4/3] w-full rounded-lg bg-muted object-contain"
                                />
                                {credits[i] && <span className="text-muted-foreground block pt-0.5 text-[0.6875rem] leading-tight break-words">{credits[i]}</span>}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
