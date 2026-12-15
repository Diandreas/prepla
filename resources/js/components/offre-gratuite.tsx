import { Link, usePage } from '@inertiajs/react';
import { useT } from '@/lib/i18n/traduire';
import type { SharedData } from '@/types';

/*
 * La formule gratuite, toujours en vue pour l'apprenant independant de PrePla
 * (donnee partagee « offre », null pour un membre de centre, un abonne ou une
 * marque blanche). Avant, la limite ne se voyait qu'au moment ou elle bloquait.
 */

/** Carte du tableau de bord : ce qu'il reste aujourd'hui, et le passage au Premium. */
export function CarteOffreGratuite() {
    const { offre } = usePage<SharedData>().props;
    const { t } = useT();
    if (!offre) return null;

    const faits = offre.exercicesParJour - offre.exercicesRestants;
    const fini = offre.exercicesRestants === 0;

    return (
        <section className="rounded-2xl border border-amber-300/70 bg-amber-50 p-4 dark:border-amber-700/50 dark:bg-amber-950/30" aria-label={t('Formule gratuite')}>
            <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-bold text-amber-800 dark:text-amber-200">{t('Formule gratuite')}</p>
                <p className="text-xs font-semibold text-amber-800/80 tabular-nums dark:text-amber-200/80">
                    {t('{faits}/{total} exercices aujourd’hui', { faits, total: offre.exercicesParJour })}
                </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-amber-200/70 dark:bg-amber-900/60" aria-hidden>
                <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.min(100, (faits / offre.exercicesParJour) * 100)}%` }} />
            </div>
            <p className="mt-2 text-sm text-amber-900 dark:text-amber-100">
                {fini
                    ? t('Tu as fait tes exercices gratuits du jour. Reviens demain, ou passe au Premium pour continuer maintenant.')
                    : offre.exercicesRestants > 1
                      ? t('Encore {n} exercices gratuits aujourd’hui. Premium : illimité, avec épreuves blanches et correction IA.', { n: offre.exercicesRestants })
                      : t('Encore 1 exercice gratuit aujourd’hui. Premium : illimité, avec épreuves blanches et correction IA.')}
            </p>
            <Link
                href={route('formule', { raison: 'tableau' })}
                className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
            >
                {t('Passer au Premium')}
            </Link>
        </section>
    );
}

/** Une ligne apres un exercice : combien il en reste aujourd'hui. */
export function LigneOffreGratuite() {
    const { offre } = usePage<SharedData>().props;
    const { t } = useT();
    if (!offre) return null;

    return (
        <p className="rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-100">
            {offre.exercicesRestants === 0
                ? t('C’était ton dernier exercice gratuit du jour.')
                : offre.exercicesRestants > 1
                  ? t('Il te reste {n} exercices gratuits aujourd’hui.', { n: offre.exercicesRestants })
                  : t('Il te reste 1 exercice gratuit aujourd’hui.')}{' '}
            <Link href={route('formule', { raison: 'tableau' })} className="font-bold text-primary underline-offset-2 hover:underline">
                {t('Passer au Premium')}
            </Link>
        </p>
    );
}
