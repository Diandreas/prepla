import { SpeakButton } from '@/components/exercises/speak-button';
import { Renard } from '@/components/renard';
import { useT } from '@/lib/i18n/traduire';
import { useRef, useState } from 'react';

type Scene = [image: string, description: string, phrase: string, sound: string];
type SetOfScenes = { lang: 'de' | 'zh'; items: Scene[] };

export function scenesFor(concept: string | null, markdown: string): SetOfScenes | null {
    if (concept === 'vocabulary.theme.greetings' && ['Guten Morgen', 'Guten Tag', 'Guten Abend'].every((s) => markdown.includes(s))) {
        return {
            lang: 'de',
            items: [
                ['matin', '7 h · le matin', 'Guten Morgen', ''],
                ['jour', '14 h · l’après-midi', 'Guten Tag', ''],
                ['soir', '20 h · le soir', 'Guten Abend', ''],
            ],
        };
    }
    if (concept === 'grammar.measure_word.basic') {
        return {
            lang: 'zh',
            items: [
                ['pomme', 'Une pomme', '一个苹果', 'yí ge píngguǒ'],
                ['livre', 'Un livre', '一本书', 'yì běn shū'],
                ['the', 'Une tasse de thé', '一杯茶', 'yì bēi chá'],
            ],
        };
    }
    if (concept === 'vocabulary.theme.food' && /[\u4e00-\u9fff]/u.test(markdown)) {
        return {
            lang: 'zh',
            items: [
                ['the', 'Le thé', '茶', 'chá'],
                ['pomme', 'La pomme', '苹果', 'píngguǒ'],
                ['banane', 'La banane', '香蕉', 'xiāngjiāo'],
            ],
        };
    }
    return null;
}

export function LessonScenes({ scenes }: { scenes: SetOfScenes }) {
    const { t } = useT();
    const prompt = useRef<HTMLDivElement>(null);
    const [step, setStep] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const { lang, items } = scenes;
    const target = [2, 0, 1][step];
    const [, description, phrase, sound] = items[target];
    const correct = picked === target;
    return (
        <section aria-label={t('En images')} className="bg-card my-4 rounded-2xl border p-3 shadow-sm">
            <div className="text-muted-foreground flex items-center justify-between text-sm font-semibold">
                {t('Choisis la bonne image.')} <span>{step + 1} / 3</span>
            </div>
            <div className="my-2 flex min-h-12 items-center gap-3" aria-live="polite" ref={prompt} tabIndex={-1}>
                <SpeakButton key={phrase} text={phrase} lang={lang} compact />
                <div lang={lang}>
                    <strong className="text-xl">{phrase}</strong>
                    {sound && <div className="text-muted-foreground text-sm">{sound}</div>}
                </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
                {items.map(([image, label], i) => (
                    <button
                        key={image}
                        type="button"
                        aria-pressed={i === picked}
                        aria-disabled={correct}
                        onClick={() => {
                            if (!correct) setPicked(i);
                        }}
                        className={`focus-visible:outline-primary overflow-hidden rounded-xl border-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${picked !== i ? 'border-border hover:border-primary' : correct ? 'border-emerald-600' : 'border-amber-500'}`}
                    >
                        <img
                            alt=""
                            src={`/illustrations/lexique/${image}.webp`}
                            className={`aspect-[4/3] w-full bg-white ${lang === 'zh' ? 'object-contain' : 'object-cover'}`}
                        />
                        <span className="block px-1 py-1.5">{t(label)}</span>
                    </button>
                ))}
            </div>
            <div className="mt-2 flex min-h-12 items-center gap-2 text-sm">
                <div role="status" className="flex flex-1 items-center gap-2">
                    {picked !== null && (
                        <>
                            <Renard
                                pose={!correct ? 'reflechit' : step === 2 ? 'serie' : 'bravo'}
                                size={44}
                                decoratif
                                className="mx-0 shrink-0 drop-shadow-none"
                            />
                            <span>
                                {correct ? t('Bravo !') : t('Essaie encore.')} <b lang={lang}>{items[picked][2]}</b> ·{' '}
                                {t(correct ? description : items[picked][1])}
                            </span>
                        </>
                    )}
                </div>
                {correct && (
                    <button
                        type="button"
                        className="bg-primary text-primary-foreground min-h-11 rounded-xl px-3 font-bold"
                        onClick={() => {
                            setStep((step + 1) % 3);
                            setPicked(null);
                            prompt.current?.focus({ preventScroll: true });
                        }}
                    >
                        {step === 2 ? t('Rejouer') : t('Autre image')}
                    </button>
                )}
            </div>
        </section>
    );
}
