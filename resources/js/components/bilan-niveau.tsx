import { useTranslation } from 'react-i18next';
import { Link } from '@inertiajs/react';
import { ChevronRight, CircleCheck, CircleDashed } from '@/components/prepla-icons';
import { instanceCourante } from '@/lib/instance';

interface Competence { seances: number; moyenne: number | null; exige: boolean }
interface Partie { seances: number; moyenne: number | null; minimum: number; seuil: number; ok: boolean }

export interface BilanNiveau {
    pret: boolean;
    /** examen : seul l'examen de niveau fait monter ; comprehension : cas A0. */
    regle: 'examen' | 'comprehension';
    examen_seuil: number;
    niveau: string;
    niveau_suivant: string | null;
    competences: Record<'lecture' | 'ecoute' | 'ecrit' | 'oral', Competence>;
    reception: Partie;
    ecrit: Partie;
    oral: Partie;
    manques: string[];
}

const ORDRE = ['lecture', 'ecoute', 'ecrit', 'oral'] as const;

/**
 * Ce que l'apprenant a montre a son niveau, competence par competence, et ce
 * qui lui manque pour passer au suivant.
 *
 * Hors A0, seul l'examen de niveau (au moins 70 %) fait monter : les
 * competences sont des reperes de preparation, et la carte le dit. Le A0, lui,
 * passe A1 des que sa comprehension (lecture et ecoute ensemble) tient.
 */
export function BilanNiveauCarte({ bilan }: { bilan: BilanNiveau }) {
    const { t } = useTranslation();
    if (!bilan.niveau_suivant) return null;
    const grandDebutant = bilan.regle === 'comprehension';

    const phrase = (cle: (typeof ORDRE)[number]): { texte: string; ok: boolean } => {
        const c = bilan.competences[cle];
        if (!c.exige) return { texte: t('bilan.pas_exige'), ok: true };
        const partie = cle === 'ecrit' ? bilan.ecrit : cle === 'oral' ? bilan.oral : bilan.reception;
        const moyenne = c.moyenne === null ? null : Math.round(c.moyenne);
        if (c.seances === 0) {
            return { texte: t('bilan.rien_encore'), ok: false };
        }
        if (partie.ok) {
            return { texte: t('bilan.acquis', { count: c.seances, moyenne }), ok: true };
        }
        if (partie.seances < partie.minimum) {
            const reste = partie.minimum - partie.seances;
            const cleReste = cle === 'lecture' || cle === 'ecoute' ? 'bilan.reste_comprehension' : 'bilan.reste';
            return { texte: t(cleReste, { count: reste, moyenne }), ok: false };
        }
        return { texte: t('bilan.sous_seuil', { moyenne, seuil: partie.seuil }), ok: false };
    };

    const lignes = ORDRE.map((cle) => ({ cle, ...phrase(cle) }));
    const pretes = lignes.filter((l) => l.ok).length;

    // Condense : une ligne (titre, compte, barre, lien vers la fiche du niveau),
    // les quatre competences en 2x2 sur une ligne chacune, et le detail replie.
    return (
        <section aria-label={t('bilan.titre', { niveau: bilan.niveau_suivant })} className="rounded-2xl border border-border/70 bg-card">
            <details className="group peer">
                {/* La ligne de titre ouvre le detail : pas de rangee « voir plus » en plus. */}
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-3 pt-2.5 pb-2 [&::-webkit-details-marker]:hidden" aria-label={`${t('bilan.titre', { niveau: bilan.niveau_suivant })} : ${t('bilan.pretes', { count: pretes })}. ${t('bilan.detail')}`}>
                    <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-[15px] font-bold text-foreground">{t('bilan.titre', { niveau: bilan.niveau_suivant })}</span>
                            <span className="shrink-0 text-[13px] font-semibold text-muted-foreground">{t('bilan.pretes', { count: pretes })}</span>
                        </span>
                        <span className="mt-1.5 block h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${(pretes / 4) * 100}%` }} />
                        </span>
                    </span>
                    <span className="flex size-8 shrink-0 items-center justify-center text-muted-foreground" aria-hidden="true">
                        <ChevronRight size={20} className="transition group-open:rotate-90" />
                    </span>
                </summary>
                <div className="px-3 pb-3">
                    <p className="text-sm text-muted-foreground">
                        {grandDebutant
                            ? bilan.pret
                                ? t('bilan.pret_a0')
                                : t('bilan.intro_a0', { minimum: bilan.reception.minimum, seuil: bilan.reception.seuil })
                            : t(bilan.pret ? 'bilan.pret' : 'bilan.intro', { niveau: bilan.niveau, suivant: bilan.niveau_suivant, seuil: bilan.examen_seuil })}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                        {lignes.map(({ cle, texte }) => (
                            <li key={cle} className="flex items-start gap-2 text-sm">
                                {instanceCourante().mascotte && (
                                    <img src={`/illustrations/competences/${cle}.webp`} alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-md object-cover" />
                                )}
                                <p className="min-w-0"><span className="font-semibold text-foreground">{t(`bilan.competence.${cle}`)}</span> <span className="text-muted-foreground">: {texte}</span></p>
                            </li>
                        ))}
                    </ul>
                    {!grandDebutant && <p className="mt-2 text-xs text-muted-foreground">{t('bilan.repere')}</p>}
                    <Link href={`${route('niveaux')}#${bilan.niveau_suivant}`} className="mt-1 -mb-2 inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-primary-texte hover:underline">
                        {t('bilan.voir_niveau', { niveau: bilan.niveau_suivant })} <ChevronRight size={14} aria-hidden="true" />
                    </Link>
                </div>
            </details>
            <ul className="hidden grid-cols-1 min-[445px]:grid-cols-2 gap-1.5 px-3 pb-3 peer-open:grid [@media(min-height:810px)_and_(min-width:375px)]:grid lg:grid lg:grid-cols-1">
                {lignes.map(({ cle, ok }) => (
                    <li key={cle} className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg bg-muted/60 px-2.5 py-1 text-sm">
                        {ok
                            ? <CircleCheck size={16} aria-hidden="true" className="shrink-0 text-emerald-700 dark:text-emerald-300" />
                            : <CircleDashed size={16} aria-hidden="true" className="shrink-0 text-amber-700 dark:text-amber-300" />}
                        <span className="min-w-0 font-semibold text-foreground">{t(`bilan.competence.${cle}`)}</span>
                        <span className={`ml-auto shrink-0 text-xs font-semibold ${ok ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}`}>{ok ? t('bilan.ok') : t('bilan.a_faire')}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
