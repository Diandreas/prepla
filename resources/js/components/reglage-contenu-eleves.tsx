import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { BarreActionBas } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/traduire';

export type ContenuEleves = 'libre' | 'centre';

const CHOIX: { valeur: ContenuEleves; titre: string; resume: string; detail: string }[] = [
    {
        valeur: 'libre',
        titre: 'Parcours PrePla par défaut',
        resume: 'Rien à préparer : PrePla prend le relais après vos devoirs.',
        detail: "Vos élèves font d'abord vos devoirs. Quand ils n'en ont plus, ils suivent l'entraînement PrePla, réglé sur l'examen et le niveau de leur classe : rien à préparer de votre côté.",
    },
    {
        valeur: 'centre',
        titre: 'Parcours créé par le centre',
        resume: 'Vous construisez le parcours de chaque classe.',
        detail: "Vous construisez le parcours de chaque classe (fiche de la classe, « Parcours »), avec vos exercices ou ceux de la banque PrePla. Vos élèves suivent vos devoirs puis ce parcours, étape par étape. La pratique libre, le parcours personnel et les outils IA PrePla leur sont masqués.",
    },
];

/**
 * Le réglage « Parcours des élèves », pour le responsable du centre.
 * Valeurs stockées inchangées : 'libre' (parcours PrePla) et 'centre'.
 * Envoyé à part du formulaire de personnalisation.
 */
export default function ReglageContenuEleves({ valeur }: { valeur: ContenuEleves }) {
    const { t } = useT();
    const form = useForm<{ contenu_eleves: ContenuEleves }>({ contenu_eleves: valeur });
    const [details, setDetails] = useState<ContenuEleves | null>(null);

    function enregistrer(e: React.FormEvent) {
        e.preventDefault();
        form.patch(route('center.personnalisation.contenu-eleves'), { preserveScroll: true });
    }

    return (
        <form id="contenu-eleves" onSubmit={enregistrer} className="scroll-mt-20 space-y-3">
            <p className="text-[15px] text-muted-foreground">
                {t("Vos élèves voient d'abord leur devoir. Ensuite, que suivent-ils ?")}
            </p>
            <fieldset className="-mx-4 divide-y divide-border border-y border-border bg-card sm:mx-0 sm:rounded-xl sm:border">
                <legend className="sr-only">{t('Parcours des élèves')}</legend>
                {CHOIX.map((c) => {
                    const choisi = form.data.contenu_eleves === c.valeur;
                    return (
                        <div key={c.valeur} className="px-4 py-3">
                            <label className="flex min-h-11 cursor-pointer items-start gap-3">
                                <input
                                    type="radio"
                                    name="contenu_eleves"
                                    value={c.valeur}
                                    checked={choisi}
                                    onChange={() => form.setData('contenu_eleves', c.valeur)}
                                    className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
                                />
                                <span className="min-w-0">
                                    <span className="block text-[15px] font-medium">
                                        {t(c.titre)}
                                        {c.valeur === 'libre' && <span className="ml-1.5 text-[13px] font-normal text-muted-foreground">{t('(par défaut)')}</span>}
                                    </span>
                                    <span className="block text-[13px] text-muted-foreground">{t(c.resume)}</span>
                                </span>
                            </label>
                            {details === c.valeur ? (
                                <p className="mt-1 pl-8 text-[13px] text-muted-foreground">{t(c.detail)}</p>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setDetails(c.valeur)}
                                    className="ml-5 inline-flex min-h-11 items-center px-3 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
                                >
                                    {t('En savoir plus')}
                                </button>
                            )}
                        </div>
                    );
                })}
            </fieldset>
            <InputError message={form.errors.contenu_eleves ? t(form.errors.contenu_eleves) : form.errors.contenu_eleves} />
            <BarreActionBas>
                {form.recentlySuccessful && <span className="text-sm text-emerald-600 dark:text-emerald-400">{t('Enregistré.')}</span>}
                <Button type="submit" size="xl" className="flex-1 md:flex-none" disabled={form.processing || form.data.contenu_eleves === valeur}>
                    {form.processing ? t('Enregistrement…') : t('Enregistrer ce choix')}
                </Button>
            </BarreActionBas>
        </form>
    );
}
