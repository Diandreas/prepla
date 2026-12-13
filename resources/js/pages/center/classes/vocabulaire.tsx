import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { LienRetour, Liste, Ligne, LigneVide, Section } from '@/components/center/mobile-ui';
import { ilYA } from '@/lib/suivi';
import { useT } from '@/lib/i18n/traduire';
import { BilanVocabulaire, Etape, Etapes, RepartitionEtapes } from '@/lib/vocabulaire';

interface Classroom { id: number; name: string; level: string | null }
interface Eleve extends BilanVocabulaire { id: number; nom: string }
interface MotDifficile { mot: string | null; traduction: string | null; niveau: string | null; eleves: number; a_reviser: number }

/** Comme ilYA (lib/suivi), mais dans la langue de l'interface : « 3 days ago ». */
function ilYAEn(iso: string, locale: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    const debut = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const relatif = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const jours = Math.round((debut(date) - debut(new Date())) / 86_400_000);
    if (jours > -31) return relatif.format(jours, 'day');
    const mois = Math.round(jours / 30);
    if (mois > -12) return relatif.format(mois, 'month');
    return relatif.format(Math.round(mois / 12), 'year');
}

/**
 * Le vocabulaire d'une classe : qui apprend ses mots, qui les laisse de cote,
 * et les mots que plusieurs eleves n'arrivent pas a fixer.
 */
export default function VocabulaireClasse({
    classroom,
    etapes,
    eleves,
    mots_difficiles,
}: {
    classroom: Classroom;
    etapes: Etapes;
    eleves: Eleve[];
    mots_difficiles: MotDifficile[];
}) {
    const { t, langue, locale } = useT();
    const etapesT = Object.fromEntries(Object.entries(etapes).map(([cle, libelle]) => [cle, t(libelle)])) as Record<Etape, string>;
    const sansMot = eleves.filter((e) => e.total === 0).length;
    const enRetard = eleves.filter((e) => e.laisses_de_cote > 0).length;

    const quand = (iso: string | null) => (iso ? (langue === 'en' ? ilYAEn(iso, locale) : ilYA(iso)) : null);
    // Ceux qui ont le plus a reviser en tete : c'est eux qu'on relance.
    const tries = [...eleves].sort((a, b) => b.a_reviser - a.a_reviser || a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));

    return (
        <AppLayout>
            <Head title={t('Vocabulaire — {classe}', { classe: classroom.name })} />
            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.classes.show', classroom.id)}>{classroom.name}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Vocabulaire de la classe')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {t(eleves.length > 1 ? '{n} élèves' : '{n} élève', { n: eleves.length })}
                        {sansMot > 0 && <> · {t('{n} sans aucun mot', { n: sansMot })}</>}
                        {enRetard > 0 && <> · {t('{n} en retard de plus d’une semaine', { n: enRetard })}</>}
                    </p>
                </div>

                <Section titre={t('Par élève')}>
                    {eleves.length === 0 ? (
                        <LigneVide>{t('Aucun élève dans cette classe.')}</LigneVide>
                    ) : (
                        <>
                            {/* Telephone : une ligne par eleve, triee par mots a reviser. */}
                            <Liste className="md:hidden">
                                {tries.map((e) => (
                                    <Ligne
                                        key={e.id}
                                        href={route('center.students.vocabulaire', e.id)}
                                        debut={<AvatarInitiales nom={e.nom} />}
                                        titre={e.nom}
                                        meta={[
                                            t(e.total > 1 ? '{n} mots' : '{n} mot', { n: e.total }),
                                            t('{n} à réviser', { n: e.a_reviser }),
                                            e.derniere_revision ? t('révisé {quand}', { quand: quand(e.derniere_revision) ?? '' }) : t('jamais révisé'),
                                        ].join(' · ')}
                                        fin={
                                            e.laisses_de_cote > 0 ? (
                                                <span className="text-[13px] font-semibold text-rose-600 dark:text-rose-400" title={t("{n} en retard de plus d'une semaine", { n: e.laisses_de_cote })}>
                                                    {t('{n} en retard', { n: e.laisses_de_cote })}
                                                </span>
                                            ) : undefined
                                        }
                                    />
                                ))}
                            </Liste>
                            <div className="hidden overflow-x-auto rounded-xl border border-border bg-card px-4 md:block">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border text-left text-xs text-muted-foreground">
                                            <th className="py-2 pr-3 font-medium">{t('Élève')}</th>
                                            <th className="py-2 pr-3 text-right font-medium">{t('Mots')}</th>
                                            <th className="w-56 py-2 pr-3 font-medium">{t('Étapes')}</th>
                                            <th className="py-2 pr-3 text-right font-medium">{t('À réviser')}</th>
                                            <th className="py-2 pr-3 text-right font-medium">{t('Révisés (7 j)')}</th>
                                            <th className="py-2 font-medium">{t('Dernière révision')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tries.map((e) => (
                                            <tr key={e.id} className="border-b border-border/60 last:border-0">
                                                <td className="py-2 pr-3">
                                                    <Link href={route('center.students.vocabulaire', e.id)} className="font-medium hover:underline">
                                                        {e.nom}
                                                    </Link>
                                                </td>
                                                <td className="py-2 pr-3 text-right tabular-nums">
                                                    {e.total}
                                                    {e.ajoutes_7_jours > 0 && <span className="ml-1 text-xs text-emerald-600 dark:text-emerald-400">+{e.ajoutes_7_jours}</span>}
                                                </td>
                                                <td className="py-2 pr-3">
                                                    <RepartitionEtapes etapes={etapesT} parEtape={e.par_etape} total={e.total} />
                                                </td>
                                                <td
                                                    className={`py-2 pr-3 text-right tabular-nums ${e.laisses_de_cote > 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}`}
                                                    title={e.laisses_de_cote > 0 ? t("{n} en retard de plus d'une semaine", { n: e.laisses_de_cote }) : undefined}
                                                >
                                                    {e.a_reviser}
                                                </td>
                                                <td className="py-2 pr-3 text-right tabular-nums">{e.revises_7_jours}</td>
                                                <td className="py-2 text-muted-foreground">{quand(e.derniere_revision) ?? t('Jamais')}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </Section>

                <Section titre={t('Mots qui résistent à plusieurs élèves')}>
                    {mots_difficiles.length === 0 ? (
                        <LigneVide>{t("Aucun mot n'est encore « en cours » chez au moins deux élèves.")}</LigneVide>
                    ) : (
                        <Liste>
                            {mots_difficiles.map((m, i) => (
                                <Ligne
                                    key={`${m.mot}-${i}`}
                                    titre={
                                        <>
                                            {m.mot}
                                            {m.niveau && <span className="ml-2 text-[13px] font-normal text-muted-foreground">{m.niveau}</span>}
                                        </>
                                    }
                                    meta={[m.traduction, t('en cours chez {n} élèves', { n: m.eleves }), m.a_reviser > 0 ? t('{n} à réviser', { n: m.a_reviser }) : null]
                                        .filter(Boolean)
                                        .join(' · ')}
                                />
                            ))}
                        </Liste>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
