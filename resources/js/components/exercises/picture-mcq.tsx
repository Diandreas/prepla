import { Check, X } from '@/components/prepla-icons';
import { ChoiceOption, lettreDuChoix, verdictDuChoix } from './choice-option';
import { ExerciseImage } from './exercise-image';
import { imageOptionList, normalizeOptions } from './normalize-options';
import { illustrationUrl } from '@/lib/illustration';
import { useT } from '@/lib/i18n/traduire';
import { useState } from 'react';

type ImageList = (string | null)[] | Record<string, string | null>;

interface PictureMcqProps {
    question: {
        id: string;
        text?: string;
        // Either ready image URLs, or short prompts we turn into images.
        image_options?: ImageList;     // direct URLs
        image_prompts?: ImageList;     // descriptions → Pollinations
        // Les images deja fabriquees et rangees chez nous par
        // `prepla:fabriquer-medias`. Ce sont elles qu'il faut servir.
        image_options_urls?: ImageList;
        image_prompts_urls?: ImageList;
        /** Le credit a afficher sous chaque image, quand sa licence l'exige. */
        image_credits?: unknown;
        options?: unknown;            // fallback text labels under each image
        correct_answer?: unknown;
    };
    onAnswer: (questionId: string, answer: string) => void;
    selectedAnswer?: string;
    disabled?: boolean;
    /** Correction montree ; par defaut `disabled`, comme avant (voir mcq.tsx). */
    revealed?: boolean;
}

export function PictureMcq({ question, onAnswer, selectedAnswer, disabled, revealed = disabled }: PictureMcqProps) {
    const { t } = useT();
    const labels = normalizeOptions(question.options);
    // Écrits sous les images, les mots donnaient la réponse d'une épreuve d'écoute.
    // Ils viennent à la correction, ou tout de suite si une image ne charge pas.
    const [enPanne, setEnPanne] = useState<string | null>(null);
    const montrerMots = !!revealed || enPanne === question.id;

    // UNE source, pas un melange. `prepla:fabriquer-medias` range les images sur
    // notre disque et inscrit leurs adresses dans `*_urls` — ce composant ne les
    // lisait pas du tout : il retombait sur les descriptions et rappelait le
    // service tiers A CHAQUE AFFICHAGE, qui rendait « Free limit reached » en
    // pleine epreuve.
    //
    // On prend la premiere source qui porte exactement une image par choix. Les
    // additionner laissait les restes d'une ancienne tentative s'ajouter aux
    // nouvelles adresses : le compte ne tombait plus juste, et l'exercice
    // repassait aux mots alors que ses images etaient la.
    const sources: string[][] = [
        imageOptionList(question.image_options_urls),
        imageOptionList(question.image_prompts_urls),
        imageOptionList(question.image_options),
        imageOptionList(question.image_prompts).map((p) => p ? illustrationUrl(p, { largeur: 400, hauteur: 300 }) : ''),
    ];
    const urls = sources.find((s) => s.length >= 2 && (!labels.length || s.length === labels.length) && s.every(Boolean)) ?? [];
    const credits = imageOptionList(question.image_credits);
    const correct = String(question.correct_answer ?? '').trim().toUpperCase();

    if (urls.length === 0) {
        // Pas d'images : la liste de mots, avec le MEME choix que le QCM. Avant, ces
        // questions changeaient de style en cours d'exercice (« A. » en gras, sans
        // pastille, sans etat annonce ni correction).
        return (
            <div className="space-y-4">
                {question.text && <p data-enonce className="lecteur-enonce whitespace-pre-line">{question.text}</p>}
                <div className="grid gap-2">
                    {labels.map((opt, i) => {
                        const letter = lettreDuChoix(i);
                        const sel = (selectedAnswer ?? '').toUpperCase() === letter;
                        return (
                            <ChoiceOption
                                key={i}
                                index={i}
                                letter={letter}
                                selected={sel}
                                verdict={verdictDuChoix(!!revealed, correct, letter, sel)}
                                disabled={disabled}
                                onSelect={() => onAnswer(question.id, letter)}
                            >
                                {opt}
                            </ChoiceOption>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {question.text && <p data-enonce className="lecteur-enonce whitespace-pre-line">{question.text}</p>}
            {/* Trois colonnes des le petit ecran et une hauteur bornee : en deux
                colonnes, chaque image faisait 418 px de large sur ordinateur, la
                troisieme passait seule a la ligne et « Suivant » tombait tres bas. */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {urls.map((url, i) => {
                    const letter = lettreDuChoix(i);
                    const sel = (selectedAnswer ?? '').toUpperCase() === letter;
                    const verdict = verdictDuChoix(!!revealed, correct, letter, sel);
                    const isCorrect = verdict === 'juste';
                    const isWrong = verdict === 'faux';
                    return (
                        <div
                            key={`${question.id}-${i}`}
                            className={`relative isolate overflow-hidden rounded-2xl border-[3px] bg-card text-left transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background ${
                                isCorrect ? 'border-emerald-600 dark:border-emerald-400'
                                : isWrong ? 'border-red-600 dark:border-red-400'
                                : sel ? 'border-primary' : disabled ? 'border-border' : 'border-border hover:border-primary/60'}`}
                        >
                            <ExerciseImage
                                src={url}
                                alt={t('Option {lettre}', { lettre: letter })}
                                compact
                                onFailure={() => setEnPanne(question.id)}
                                className="aspect-[4/3] max-h-48 w-full bg-muted object-cover"
                            />
                            {/* Deux boutons frères : une relance ne doit jamais choisir la carte. */}
                            <button
                                type="button"
                                data-choix={i}
                                aria-pressed={sel}
                                onClick={() => !disabled && onAnswer(question.id, letter)}
                                disabled={disabled}
                                className="absolute inset-0 z-[1] rounded-xl focus-visible:outline-none"
                            >
                                <span className="sr-only">
                                    {montrerMots && labels[i] ? t('Option {lettre} : {libelle}', { lettre: letter, libelle: labels[i] }) : t('Option {lettre}', { lettre: letter })}
                                </span>
                                {isCorrect && <span className="sr-only">{t('Bonne réponse')}</span>}
                                {isWrong && <span className="sr-only">{t('Réponse incorrecte')}</span>}
                            </button>
                            {/* Pastille lisible dans les deux themes : fond et texte fixes.
                                « bg-white/90 text-foreground » donnait blanc sur blanc en sombre. */}
                            <span
                                aria-hidden="true"
                                className={`absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-sm font-black shadow ${
                                    isCorrect ? 'bg-emerald-700 text-white' : isWrong ? 'bg-red-700 text-white' : sel ? 'bg-primary text-primary-foreground' : 'bg-white text-slate-900'
                                }`}
                            >
                                {letter}
                            </span>
                            {isCorrect && (
                                <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white shadow">
                                    <Check aria-hidden="true" className="h-4 w-4" />
                                </span>
                            )}
                            {isWrong && (
                                <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-700 text-white shadow">
                                    <X aria-hidden="true" className="h-4 w-4" />
                                </span>
                            )}
                            {montrerMots && labels[i] && <span className="block px-2 py-1.5 text-center text-[0.8125rem] font-medium">{labels[i]}</span>}
                            {/* Les photographies de Wikimedia Commons sont souvent sous CC BY ou
                                CC BY-SA : citer l'auteur et la licence n'est pas une politesse,
                                c'est la condition pour s'en servir. Vide quand rien n'est du. */}
                            {credits[i] && (
                                <span className="block px-2 pb-1.5 text-center text-xs leading-tight text-muted-foreground">
                                    {credits[i]}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
