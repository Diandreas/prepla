import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Minus } from '@/components/prepla-icons';
import { LienRetour, Liste, Ligne, LigneVide, Section } from '@/components/center/mobile-ui';

interface Seance { id: number; parcours: string; titre: string; prevue: string | null; faite_le: string | null; faite_par: string | null; en_retard: boolean }
interface Classe { classe: string; enseignants: string[]; total: number; faites: number; en_retard: number; derniere: string | null; seances: Seance[] }

/**
 * Suivi des enseignants, pour le responsable du centre : classe par classe, les
 * séances du parcours faites en classe, celles qui restent, et celles en retard
 * (date prévue passée, pas encore cochées par l'enseignant).
 */
export default function SuiviEnseignants({ classes }: { classes: Classe[] }) {
    const { t, locale } = useT();
    const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '–');

    return (
        <AppLayout>
            <Head title={t('Suivi des enseignants')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href="/center/cours">{t('Parcours')}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Suivi des enseignants')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {t('Une séance est en retard quand sa date prévue est passée sans être cochée « Faite en classe ».')}
                    </p>
                </div>

                {classes.length === 0 && <LigneVide>{t('Aucune classe pour le moment.')}</LigneVide>}

                {classes.map((c) => {
                    // Le nom du parcours, une seule fois dans l'en-tete, au lieu de chaque ligne.
                    const parcoursDeLaClasse = [...new Set(c.seances.map((s) => s.parcours))];
                    return (
                        <Section
                            key={c.classe}
                            titre={c.classe}
                            action={
                                <span className="flex items-center gap-1.5 text-[13px]">
                                    <span className="font-semibold tabular-nums">{t('{f} / {n} faites', { f: c.faites, n: c.total })}</span>
                                    {c.en_retard > 0 && <Badge variant="destructive">{t('{n} en retard', { n: c.en_retard })}</Badge>}
                                </span>
                            }
                        >
                            <p className="text-[13px] text-muted-foreground">
                                {[
                                    c.enseignants.length > 0 ? c.enseignants.join(', ') : t('Aucun enseignant'),
                                    parcoursDeLaClasse.length > 0 ? parcoursDeLaClasse.join(', ') : null,
                                    c.derniere ? t('Dernière : {d}', { d: date(c.derniere) }) : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                            {c.total === 0 ? (
                                <LigneVide>{t('Aucun parcours rattaché à cette classe.')}</LigneVide>
                            ) : (
                                <Liste>
                                    {c.seances.map((s) => (
                                        <Ligne
                                            key={s.id}
                                            debut={
                                                // Une icone d'etat, pas une case : on ne coche pas ici.
                                                s.faite_le ? (
                                                    <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" aria-label={t('Faite')} role="img" />
                                                ) : s.en_retard ? (
                                                    <AlertTriangle className="size-5 text-red-600 dark:text-red-400" aria-label={t('En retard')} role="img" />
                                                ) : (
                                                    <Minus className="size-5 text-muted-foreground/60" aria-label={t('À faire')} role="img" />
                                                )
                                            }
                                            titre={<span className="font-medium">{s.titre}</span>}
                                            meta={
                                                s.faite_le
                                                    ? t('Faite le {d}{par}', { d: date(s.faite_le), par: s.faite_par ? ` (${s.faite_par})` : '' })
                                                    : s.prevue
                                                      ? t('Prévue le {d}', { d: date(s.prevue) })
                                                      : undefined
                                            }
                                            fin={s.en_retard && !s.faite_le ? <Badge variant="destructive">{t('En retard')}</Badge> : undefined}
                                        />
                                    ))}
                                </Liste>
                            )}
                        </Section>
                    );
                })}
            </div>
        </AppLayout>
    );
}
