import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

/**
 * Réglage rare (micro, audio) : replié sous une ligne, il ne prend pas la
 * place des actions de l'accueil. Les liens de pratique orale et d'écoute
 * sont dans la liste « À ton rythme ».
 */
export function LearningModePicker() {
    const { t } = useT();
    const preferences = usePage().props.learningPreferences as { speaking_enabled: boolean; audio_enabled: boolean } | undefined;
    const [saving, setSaving] = useState(false);
    const actifs = [preferences?.speaking_enabled !== false && 'micro', preferences?.audio_enabled !== false && 'audio'].filter(Boolean);
    return <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-muted-foreground hover:bg-accent [&::-webkit-details-marker]:hidden">
            <span>{t('Micro et audio dans mon parcours')}</span>
            <span className="text-[13px] font-medium text-muted-foreground">{actifs.length === 2 ? t('Activés') : actifs.length === 0 ? t('Coupés') : actifs.includes('micro') ? t('Micro seul') : t('Audio seul')} <span aria-hidden="true" className="inline-block transition group-open:rotate-90">›</span></span>
        </summary>
        <fieldset disabled={saving} className="flex flex-wrap gap-2 px-3 pb-3 text-sm">
            <legend className="sr-only">{t('Dans mon parcours, autoriser :')}</legend>
            {([{ key: 'speaking_enabled', label: 'Parler au micro' }, { key: 'audio_enabled', label: 'Écouter de l’audio' }] as const).map(({ key, label }) => <button
                key={key} type="button" aria-pressed={preferences?.[key] !== false}
                className={`min-h-11 rounded-full border px-3.5 font-semibold ${preferences?.[key] !== false ? 'border-primary/30 bg-primary/10 text-primary-texte' : 'border-border text-muted-foreground'}`}
                onClick={() => router.patch(route('learning.preferences'), { [key]: preferences?.[key] === false }, { preserveScroll: true, onStart: () => setSaving(true), onFinish: () => setSaving(false) })}
            >{preferences?.[key] !== false ? '✓ ' : ''}{t(label)}</button>)}
        </fieldset>
    </details>;
}
