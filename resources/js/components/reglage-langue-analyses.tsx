import { useForm } from '@inertiajs/react';
import { BarreActionBas } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/traduire';

type Langue = 'fr' | 'en';

/**
 * La langue dans laquelle l'IA redige les analyses des eleves, des classes et
 * du centre. Envoye a part du formulaire de personnalisation.
 */
export default function ReglageLangueAnalyses({ valeur }: { valeur: Langue }) {
    const { t } = useT();
    const form = useForm<{ langue_analyses: Langue }>({ langue_analyses: valeur });

    function enregistrer(e: React.FormEvent) {
        e.preventDefault();
        form.patch(route('center.personnalisation.langue-analyses'), { preserveScroll: true });
    }

    return (
        <form id="langue-analyses" onSubmit={enregistrer} className="scroll-mt-20 space-y-3">
            <p className="text-[15px] text-muted-foreground">
                {t("La langue dans laquelle l'IA rédige les conseils de chaque élève, de chaque classe et du centre. Mise à jour à la prochaine ouverture de chaque fiche.")}
            </p>
            <fieldset className="-mx-4 divide-y divide-border border-y border-border bg-card sm:mx-0 sm:rounded-xl sm:border">
                <legend className="sr-only">{t('Langue des analyses IA')}</legend>
                {([['fr', 'Français'], ['en', 'English']] as const).map(([cle, nom]) => (
                    <label key={cle} className="flex min-h-14 cursor-pointer items-center gap-3 px-4 text-[15px] font-medium">
                        <input
                            type="radio"
                            name="langue_analyses"
                            value={cle}
                            checked={form.data.langue_analyses === cle}
                            onChange={() => form.setData('langue_analyses', cle)}
                            className="size-5 accent-[var(--primary)]"
                        />
                        {nom}
                    </label>
                ))}
            </fieldset>
            <BarreActionBas>
                {form.recentlySuccessful && <span className="text-sm text-emerald-600 dark:text-emerald-400">{t('Enregistré.')}</span>}
                <Button type="submit" size="xl" className="flex-1 md:flex-none" disabled={form.processing || form.data.langue_analyses === valeur}>
                    {form.processing ? t('Enregistrement…') : t('Enregistrer')}
                </Button>
            </BarreActionBas>
        </form>
    );
}
