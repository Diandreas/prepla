import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';

/**
 * Réglage rare (micro, audio) : replié sous une ligne, il ne prend pas la
 * place des actions de l'accueil. Les liens de pratique orale et d'écoute
 * sont dans la liste « À ton rythme ».
 */
export function LearningModePicker() {
    const preferences = usePage().props.learningPreferences as { speaking_enabled: boolean; audio_enabled: boolean } | undefined;
    const [saving, setSaving] = useState(false);
    const actifs = [preferences?.speaking_enabled !== false && 'micro', preferences?.audio_enabled !== false && 'audio'].filter(Boolean);
    return (
        <details className="group">
            <summary className="text-muted-foreground hover:bg-accent flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                <span>Micro et audio dans mon parcours</span>
                <span className="text-muted-foreground text-[13px] font-medium">
                    {actifs.length === 2 ? 'Activés' : actifs.length === 0 ? 'Coupés' : actifs.includes('micro') ? 'Micro seul' : 'Audio seul'}{' '}
                    <span aria-hidden="true" className="inline-block transition group-open:rotate-90">
                        ›
                    </span>
                </span>
            </summary>
            <fieldset disabled={saving} className="flex flex-wrap gap-2 px-3 pb-3 text-sm">
                <legend className="sr-only">Dans mon parcours, autoriser :</legend>
                {(
                    [
                        { key: 'speaking_enabled', label: 'Parler au micro' },
                        { key: 'audio_enabled', label: 'Écouter de l’audio' },
                    ] as const
                ).map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={preferences?.[key] !== false}
                        className={`min-h-11 rounded-full border px-3.5 font-semibold ${preferences?.[key] !== false ? 'border-primary/30 bg-primary/10 text-primary-texte' : 'border-border text-muted-foreground'}`}
                        onClick={() =>
                            router.patch(
                                route('learning.preferences'),
                                { [key]: preferences?.[key] === false },
                                { preserveScroll: true, onStart: () => setSaving(true), onFinish: () => setSaving(false) },
                            )
                        }
                    >
                        {preferences?.[key] !== false ? '✓ ' : ''}
                        {label}
                    </button>
                ))}
            </fieldset>
        </details>
    );
}
