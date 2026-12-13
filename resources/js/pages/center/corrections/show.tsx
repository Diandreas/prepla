import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { BarreActionBas, libelle, LienRetour, Section, TitrePage, zoneTexte } from '@/components/center/mobile-ui';
import { useT } from '@/lib/i18n/traduire';

interface Grille {
    examen?: string;
    affichage?: string;
    commentaire?: string | null;
    criteres?: Array<{ nom: string; valeur: string }>;
}

interface Item {
    question_id: string;
    consigne: string | null;
    texte: string | null;
    transcription: string | null;
    audio: string | null;
    ia: { pourcentage: number | null; sous_notes: Record<string, number> | null; grille: Grille | null; explication: string | null };
}

interface Production {
    id: number;
    eleve: string | null;
    competence: 'writing' | 'speaking';
    examen: string | null;
    date: string | null;
    note_ia: number;
    items: Item[];
    correction: { sous_notes: Record<string, number>; grille: Grille | null; commentaire: string | null; enseignant: string | null } | null;
}

const LIBELLES: Record<string, string> = {
    task_achievement: 'Réponse à la consigne',
    coherence_cohesion: 'Cohérence et cohésion',
    lexical_resource: 'Vocabulaire',
    grammar_accuracy: 'Grammaire',
};

/** Relire une production, comparer a la note de l'IA, donner sa note et un commentaire. */
export default function CorrigerProduction({ production, dimensions }: { production: Production; dimensions: string[] }) {
    const { t, locale } = useT();

    // Point de depart : la note deja donnee, sinon celle de l'IA (dimension par dimension).
    const iaSous = production.items[0]?.ia.sous_notes ?? {};
    const depart = Object.fromEntries(
        dimensions.map((d) => [d, String(production.correction?.sous_notes?.[d] ?? (typeof iaSous[d] === 'number' ? iaSous[d] : 5))]),
    );
    const form = useForm({ sous_notes: depart as Record<string, string>, commentaire: production.correction?.commentaire ?? '' });

    const envoyer = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/center/corrections/${production.id}`);
    };

    return (
        <AppLayout>
            <Head title={t('Corriger une production')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href="/center/corrections">{t('À corriger')}</LienRetour>
                    <TitrePage
                        titre={production.eleve ?? t('Élève')}
                        sousTitre={[
                            production.competence === 'speaking' ? t('Oral') : t('Écrit'),
                            production.examen,
                            production.date ? new Date(production.date).toLocaleDateString(locale) : null,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    />
                </div>

                {production.items.map((item) => (
                    <Section key={item.question_id}>
                        {item.consigne && <Consigne texte={item.consigne} />}
                        {item.audio && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">{t('Enregistrement de l’élève')}</p>
                                <audio controls preload="none" src={item.audio} className="mt-1 w-full" />
                            </div>
                        )}
                        {(item.texte || item.transcription) && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    {item.transcription && !item.texte ? t('Transcription') : t('Texte de l’élève')}
                                </p>
                                <p className="mt-1 rounded-lg bg-muted/40 p-3 text-[15px] leading-relaxed whitespace-pre-line">{item.texte ?? item.transcription}</p>
                            </div>
                        )}
                        <div className="border-l-4 border-sky-400 py-0.5 pl-3 text-sm dark:border-sky-600">
                            <p className="font-semibold">
                                {t('Note de l’IA')} : {item.ia.grille?.affichage ?? (item.ia.pourcentage !== null ? `${item.ia.pourcentage} %` : '—')}
                            </p>
                            {item.ia.explication && <p className="mt-1 text-muted-foreground">{item.ia.explication}</p>}
                        </div>
                    </Section>
                ))}

                <form onSubmit={envoyer} className="space-y-3 border-t border-border pt-4">
                    <h2 className="text-lg font-semibold">{t('Votre note')}</h2>
                    <p className="text-sm text-muted-foreground">{t('Chaque critère de 0 à 9 : la note remplace celle de l’IA pour l’élève.')}</p>
                    <div className="divide-y divide-border">
                        {dimensions.map((d) => (
                            <label key={d} className="flex min-h-14 items-center justify-between gap-3 py-1.5">
                                <span className="text-[15px]">{t(LIBELLES[d] ?? d)}</span>
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    max={9}
                                    step={0.5}
                                    required
                                    className="h-11 w-20 shrink-0 rounded-lg border border-border bg-background px-2 text-right text-base tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                    value={form.data.sous_notes[d]}
                                    onChange={(e) => form.setData('sous_notes', { ...form.data.sous_notes, [d]: e.target.value })}
                                />
                            </label>
                        ))}
                    </div>
                    <label className="block">
                        <span className={libelle}>{t('Commentaire pour l’élève')}</span>
                        <textarea
                            rows={4}
                            maxLength={5000}
                            className={zoneTexte}
                            value={form.data.commentaire}
                            onChange={(e) => form.setData('commentaire', e.target.value)}
                        />
                    </label>
                    {Object.keys(form.errors).length > 0 && <p className="text-sm text-destructive">{t('Vérifiez les notes : chacune va de 0 à 9.')}</p>}
                    {production.correction?.grille?.affichage && (
                        <p className="text-sm text-muted-foreground">
                            {t('Note actuelle')} : <strong>{production.correction.grille.affichage}</strong>
                        </p>
                    )}
                    <BarreActionBas>
                        <Button type="submit" size="xl" className="w-full md:w-auto" disabled={form.processing}>
                            {production.correction ? t('Mettre à jour la correction') : t('Enregistrer la correction')}
                        </Button>
                    </BarreActionBas>
                </form>
            </div>
        </AppLayout>
    );
}

/** La consigne, repliee a 2 lignes : le texte de l'eleve et la grille remontent. */
function Consigne({ texte }: { texte: string }) {
    const { t } = useT();
    const [ouverte, setOuverte] = useState(false);
    const longue = texte.length > 140;
    return (
        <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase">{t('Consigne')}</p>
            <p className={`mt-1 text-sm ${longue && !ouverte ? 'line-clamp-2' : ''}`}>{texte}</p>
            {longue && (
                <button type="button" onClick={() => setOuverte((o) => !o)} className="min-h-11 text-sm font-medium text-primary" aria-expanded={ouverte}>
                    {ouverte ? t('Voir moins') : t('Voir plus')}
                </button>
            )}
        </div>
    );
}
