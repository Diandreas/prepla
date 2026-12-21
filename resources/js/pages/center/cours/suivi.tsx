import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, router, useForm } from '@inertiajs/react';
import { CheckCircle2, ChevronDown } from '@/components/prepla-icons';
import { useState } from 'react';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { champ, FeuilleBas, libelle, LienRetour, Liste, Ligne, LigneInterrupteur, LigneVide, Repli, Section, zoneTexte } from '@/components/center/mobile-ui';

interface Cellule { finie: boolean; blocs_faits: number; score: number | null }
interface Eleve { id: number; name: string; finies: number; seances: Record<number, Cellule> }
interface Production {
    id: number; eleve: string | null; type: 'ecrit' | 'oral'; seance: string | null; consigne: string; texte: string | null; audio_url: string | null;
    statut: 'a_corriger' | 'corrige' | null; correction_ia: { score?: number; feedback?: string } | null; commentaire: string | null; note: number | null; rendu_le: string | null;
}
interface Props {
    parcours: { id: number; titre: string; classe: string | null };
    seances: { id: number; titre: string; nb_blocs: number; faite_le: string | null; en_retard: boolean }[];
    eleves: Eleve[];
    productions: Production[];
}

/** Suivi enseignant : qui a fini quelle séance, scores des quiz, productions à corriger. */
export default function Suivi({ parcours, seances, eleves, productions }: Props) {
    const { t } = useT();
    const aCorriger = productions.filter((p) => p.statut === 'a_corriger');
    const corrigees = productions.filter((p) => p.statut !== 'a_corriger');
    const [ouverte, setOuverte] = useState<Production | null>(null);

    const etatCellule = (c: Cellule | undefined, s: Props['seances'][number]) =>
        c?.finie
            ? c.score !== null
                ? `${c.score} %`
                : t('Fini')
            : `${c ? `${c.blocs_faits}/${s.nb_blocs}` : '–'}${c?.score !== null && c?.score !== undefined ? ` · ${c.score} %` : ''}`;

    const ligneProduction = (p: Production) => (
        <Ligne
            key={p.id}
            onClick={() => setOuverte(p)}
            debut={<AvatarInitiales nom={p.eleve ?? '?'} />}
            titre={p.eleve ?? t('Élève')}
            meta={[p.type === 'ecrit' ? t('Production écrite') : t('Production orale'), p.seance, p.note !== null ? t('{n}/20', { n: p.note }) : null].filter(Boolean).join(' · ')}
            fin={p.statut === 'corrige' ? <Badge variant="secondary">{t('Corrigé')}</Badge> : undefined}
        />
    );

    return (
        <AppLayout>
            <Head title={t('Suivi du parcours')} />
            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={`/center/cours/${parcours.id}`}>{parcours.titre}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Suivi du parcours')}</h1>
                    {parcours.classe && <p className="mt-0.5 text-sm text-muted-foreground">{parcours.classe}</p>}
                </div>

                {/* Les copies d'abord : c'est la seule chose a faire sur cette page. */}
                <Section titre={aCorriger.length > 0 ? t('{n} à corriger', { n: aCorriger.length }) : t('À corriger')}>
                    {productions.length === 0 ? (
                        <LigneVide>{t('Aucune production rendue pour le moment.')}</LigneVide>
                    ) : aCorriger.length === 0 ? (
                        <LigneVide>{t('Tout est corrigé.')}</LigneVide>
                    ) : (
                        <Liste label={t('À corriger')}>{aCorriger.map(ligneProduction)}</Liste>
                    )}
                    {corrigees.length > 0 && (
                        <Repli titre={t('Déjà corrigées ({n})', { n: corrigees.length })}>
                            <Liste>{corrigees.map(ligneProduction)}</Liste>
                        </Repli>
                    )}
                </Section>

                {/* L'enseignant coche les séances faites en classe : le responsable les suit. */}
                {seances.length > 0 && (
                    <Section titre={t('Séances faites en classe')}>
                        <Liste>
                            {seances.map((s) => (
                                <li key={s.id} className="px-4 sm:px-3">
                                    <LigneInterrupteur
                                        titre={s.titre}
                                        aide={s.en_retard && !s.faite_le ? <span className="text-red-600 dark:text-red-400">{t('en retard')}</span> : undefined}
                                        actif={s.faite_le !== null}
                                        onChange={(faite) => router.post(`/center/cours/seances/${s.id}/faite`, { faite }, { preserveScroll: true })}
                                    />
                                </li>
                            ))}
                        </Liste>
                    </Section>
                )}

                <Section titre={t('Avancement des élèves')}>
                    {eleves.length === 0 ? (
                        <LigneVide>{t('Aucun élève dans cette classe.')}</LigneVide>
                    ) : (
                        <>
                            {/* Telephone : une ligne par eleve ; le detail par seance se deplie. */}
                            <Liste className="md:hidden">
                                {eleves.map((e) => {
                                    const part = seances.length ? Math.round((100 * e.finies) / seances.length) : 0;
                                    return (
                                        <li key={e.id} className="px-4">
                                            <details className="group">
                                                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
                                                    <AvatarInitiales nom={e.name} />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-[15px] font-semibold">{e.name}</span>
                                                        <span className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground">
                                                            <span className="tabular-nums">{t('{f}/{n} séances', { f: e.finies, n: seances.length })}</span>
                                                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                                                                <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${part}%` }} />
                                                            </span>
                                                        </span>
                                                    </span>
                                                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                                                </summary>
                                                <ul className="space-y-1 pb-3 pl-12 text-[13px]">
                                                    {seances.map((s) => {
                                                        const c = e.seances[s.id];
                                                        return (
                                                            <li key={s.id} className="flex items-center justify-between gap-2">
                                                                <span className="min-w-0 truncate">{s.titre}</span>
                                                                <span className={`shrink-0 tabular-nums ${c?.finie ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                                                                    {etatCellule(c, s)}
                                                                </span>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            </details>
                                        </li>
                                    );
                                })}
                            </Liste>
                            <div className="hidden overflow-x-auto rounded-xl border md:block">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50">
                                        <tr>
                                            <th className="sticky left-0 bg-muted/50 p-2 text-left">{t('Élève')}</th>
                                            <th className="p-2 text-left">{t('Séances finies')}</th>
                                            {seances.map((s) => (
                                                <th key={s.id} className="min-w-28 p-2 text-left font-medium">
                                                    {s.titre}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {eleves.map((e) => (
                                            <tr key={e.id} className="border-t">
                                                <td className="sticky left-0 bg-background p-2 font-medium">{e.name}</td>
                                                <td className="p-2">
                                                    {e.finies} / {seances.length}
                                                </td>
                                                {seances.map((s) => {
                                                    const c = e.seances[s.id];
                                                    return (
                                                        <td key={s.id} className="p-2">
                                                            {c?.finie ? (
                                                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                                                    <CheckCircle2 className="size-4" /> {etatCellule(c, s)}
                                                                </span>
                                                            ) : (
                                                                <span className="text-muted-foreground">{etatCellule(c, s)}</span>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </Section>
            </div>

            <FeuilleBas
                ouverte={ouverte !== null}
                onOpenChange={(o) => !o && setOuverte(null)}
                titre={ouverte ? `${ouverte.eleve ?? t('Élève')} · ${ouverte.type === 'ecrit' ? t('Production écrite') : t('Production orale')}` : ''}
            >
                {ouverte && <FicheProduction key={ouverte.id} p={ouverte} onFini={() => setOuverte(null)} />}
            </FeuilleBas>
        </AppLayout>
    );
}

function FicheProduction({ p, onFini }: { p: Production; onFini: () => void }) {
    const { t, locale } = useT();
    const form = useForm<{ commentaire: string; note: string }>({ commentaire: p.commentaire ?? '', note: p.note !== null ? String(p.note) : '' });
    return (
        <div className="space-y-3">
            <p className="text-[13px] text-muted-foreground">
                {[p.seance, p.rendu_le ? t('Rendu le {date}', { date: new Date(p.rendu_le).toLocaleString(locale) }) : null].filter(Boolean).join(' · ')}
            </p>
            {p.consigne && <p className="text-sm text-muted-foreground">{p.consigne}</p>}
            {p.texte && <p className="rounded-lg bg-muted/40 p-3 text-[15px] leading-relaxed whitespace-pre-line">{p.texte}</p>}
            {p.audio_url && <audio controls src={p.audio_url} className="w-full" />}
            {p.correction_ia?.feedback && (
                <p className="text-sm text-muted-foreground">
                    <span className="font-medium">{t('Avis IA')} :</span> {p.correction_ia.feedback}
                </p>
            )}
            <form
                className="space-y-3"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.transform((d) => ({ commentaire: d.commentaire || null, note: d.note === '' ? null : Number(d.note) }));
                    form.patch(`/center/cours/productions/${p.id}`, { preserveScroll: true, onSuccess: onFini });
                }}
            >
                <label className="block">
                    <span className={libelle}>{t('Commentaire')}</span>
                    <textarea rows={3} className={zoneTexte} value={form.data.commentaire} onChange={(e) => form.setData('commentaire', e.target.value)} />
                </label>
                <label className="block">
                    <span className={libelle}>{t('Note /20')}</span>
                    <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={20}
                        className={`${champ} max-w-32`}
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                    />
                </label>
                <Button type="submit" size="xl" className="w-full" disabled={form.processing}>
                    {t('Enregistrer')}
                </Button>
            </form>
        </div>
    );
}
