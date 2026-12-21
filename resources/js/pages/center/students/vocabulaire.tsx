import { Head } from '@inertiajs/react';
import { Search } from '@/components/prepla-icons';
import { useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { champ, LienRetour, Liste, Ligne, LigneVide, Section, Tuile, Tuiles } from '@/components/center/mobile-ui';
import { Badge } from '@/components/ui/badge';
import { useT } from '@/lib/i18n/traduire';
import { dateHeure, ilYA } from '@/lib/suivi';
import { BilanVocabulaire, ETAPE_COULEUR, Etape, Etapes, RepartitionEtapes } from '@/lib/vocabulaire';

interface Student { id: number; name: string; level: string | null }

interface Mot {
    id: number;
    mot: string | null;
    langue: string | null;
    traduction: string | null;
    definition: string | null;
    niveau: string | null;
    etape: Etape;
    ajoute: string | null;
    derniere_revision: string | null;
    prochaine_revision: string | null;
    reconnaissances: number;
    rappels: number;
    a_reviser: boolean;
    laisse_de_cote: boolean;
}

interface Exemple { contexte: string | null; reponse: string | null; correction: string | null; explication: string | null }
interface Faute { libelle: string; nombre: number; derniere: string | null; exemples: Exemple[] }

type Filtre = 'tous' | 'a_reviser' | Etape;

/**
 * Le vocabulaire d'un eleve, cote centre : ou en est chacun de ses mots, ce
 * qu'il laisse de cote, et les fautes de vocabulaire de ses exercices.
 */
export default function VocabulaireEleve({
    student,
    etapes,
    bilan,
    mots,
    fautes,
}: {
    student: Student;
    etapes: Etapes;
    bilan: BilanVocabulaire;
    mots: Mot[];
    fautes: Faute[];
}) {
    const { t } = useT();
    // « Vocabulaire · faux amis » : chaque morceau est un libelle fixe du serveur.
    const libelleFaute = (libelle: string) => libelle.split(' · ').map((morceau) => t(morceau)).join(' · ');
    const [filtre, setFiltre] = useState<Filtre>('tous');
    const [recherche, setRecherche] = useState('');

    const visibles = useMemo(() => {
        const q = recherche.trim().toLowerCase();
        return mots.filter((m) => {
            if (filtre === 'a_reviser' && !m.a_reviser) return false;
            if (filtre !== 'tous' && filtre !== 'a_reviser' && m.etape !== filtre) return false;
            if (q && !`${m.mot ?? ''} ${m.traduction ?? ''}`.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [mots, filtre, recherche]);

    const filtres: { cle: Filtre; libelle: string; nombre: number }[] = [
        { cle: 'tous', libelle: t('Tous'), nombre: bilan.total },
        { cle: 'a_reviser', libelle: t('À réviser'), nombre: bilan.a_reviser },
        ...(Object.keys(etapes) as Etape[]).map((e) => ({ cle: e, libelle: t(etapes[e]), nombre: bilan.par_etape[e] ?? 0 })),
    ];

    return (
        <AppLayout>
            <Head title={t('Vocabulaire — {nom}', { nom: student.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.students.show', student.id)}>{student.name}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('Vocabulaire')}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {student.name} · {t('Niveau {niveau}', { niveau: student.level ?? '—' })}
                    </p>
                </div>

                <Tuiles colonnes={4}>
                    <Tuile valeur={bilan.total} libelle={t('Mots')} />
                    <Tuile valeur={bilan.par_etape.mastered ?? 0} libelle={t('Maîtrisés')} ton="succes" />
                    <Tuile valeur={bilan.a_reviser} libelle={t('À réviser')} ton={bilan.laisses_de_cote > 0 ? 'danger' : undefined} />
                    <Tuile valeur={<span className="text-base">{ilYA(bilan.derniere_revision)}</span>} libelle={t('Révision')} />
                </Tuiles>
                <p className="text-[13px] text-muted-foreground" title={dateHeure(bilan.derniere_revision)}>
                    {[
                        bilan.ajoutes_7_jours > 0 ? t('+{n} cette semaine', { n: bilan.ajoutes_7_jours }) : null,
                        bilan.revises_7_jours > 1
                            ? t('{n} mots révisés en 7 jours', { n: bilan.revises_7_jours })
                            : t('{n} mot révisé en 7 jours', { n: bilan.revises_7_jours }),
                        bilan.laisses_de_cote > 0 ? t("dont {n} en retard de plus d'une semaine", { n: bilan.laisses_de_cote }) : null,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </p>

                {bilan.total > 0 && (
                    <Section titre={t('Où en sont ses mots')}>
                        <RepartitionEtapes etapes={etapes} parEtape={bilan.par_etape} total={bilan.total} />
                        {Object.keys(bilan.par_niveau).length > 0 && (
                            <p className="text-[13px] text-muted-foreground">
                                {t('Par niveau :')}{' '}
                                {Object.entries(bilan.par_niveau)
                                    .map(([niveau, n]) => `${niveau} ${n}`)
                                    .join(' · ')}
                            </p>
                        )}
                    </Section>
                )}

                {fautes.length > 0 && (
                    <Section titre={t('Fautes de vocabulaire dans les exercices')}>
                        <div className="divide-y divide-border">
                            {fautes.map((f) => (
                                <div key={f.libelle} className="py-2.5 text-sm">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="text-[15px] font-medium">{libelleFaute(f.libelle)}</p>
                                        <span className="text-[13px] text-muted-foreground">
                                            {f.nombre > 1 ? t('{n} fautes', { n: f.nombre }) : t('{n} faute', { n: f.nombre })} · {ilYA(f.derniere)}
                                        </span>
                                    </div>
                                    {f.exemples.map((ex, i) => (
                                        <div key={i} className="mt-2 border-l-2 border-muted pl-3 text-[13px]">
                                            {ex.contexte && <p className="text-muted-foreground">{ex.contexte}</p>}
                                            <p>
                                                {ex.reponse && <span className="text-rose-600 line-through dark:text-rose-400">{ex.reponse}</span>}
                                                {ex.reponse && ex.correction && ' → '}
                                                {ex.correction && <span className="font-medium text-emerald-700 dark:text-emerald-400">{ex.correction}</span>}
                                            </p>
                                            {ex.explication && <p className="mt-0.5 text-muted-foreground">{ex.explication}</p>}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                <Section titre={t('Ses mots')}>
                    <label className="relative block">
                        <span className="sr-only">{t('Chercher un mot')}</span>
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                        <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder={t('Chercher un mot')} className={`${champ} pl-9`} />
                    </label>
                    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                        {filtres.map((f) => (
                            <button
                                key={f.cle}
                                type="button"
                                onClick={() => setFiltre(f.cle)}
                                aria-pressed={filtre === f.cle}
                                className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition ${
                                    filtre === f.cle ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'
                                }`}
                            >
                                {f.libelle} <span className="opacity-70 tabular-nums">{f.nombre}</span>
                            </button>
                        ))}
                    </div>
                    {mots.length === 0 && <LigneVide>{t("Aucun mot pour le moment : l'élève n'a encore rien ajouté à « Mes mots ».")}</LigneVide>}
                    {mots.length > 0 && visibles.length === 0 && <LigneVide>{t('Aucun mot dans ce filtre.')}</LigneVide>}
                    {visibles.length > 0 && (
                        <Liste>
                            {visibles.map((m) => (
                                <Ligne
                                    key={m.id}
                                    titre={
                                        <>
                                            {m.mot}
                                            {m.niveau && <span className="ml-2 text-[13px] font-normal text-muted-foreground">{m.niveau}</span>}
                                        </>
                                    }
                                    meta={
                                        <span title={t('Reconnaissances réussies · rappels réussis (le mot est maîtrisé après 1 reconnaissance et 2 rappels)')}>
                                            {[
                                                m.traduction || m.definition,
                                                m.derniere_revision ? t('révisé {quand}', { quand: ilYA(m.derniere_revision) }) : t('jamais révisé'),
                                                `${t('{n} reconn.', { n: m.reconnaissances })} · ${m.rappels > 1 ? t('{n} rappels', { n: m.rappels }) : t('{n} rappel', { n: m.rappels })}`,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </span>
                                    }
                                    fin={
                                        <span className="flex flex-col items-end gap-1">
                                            <Badge variant="outline" className={ETAPE_COULEUR[m.etape]}>
                                                {t(etapes[m.etape])}
                                            </Badge>
                                            {m.a_reviser && (
                                                <span className={`text-xs font-semibold ${m.laisse_de_cote ? 'text-rose-700 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                                    {m.laisse_de_cote ? t('En retard') : t('À réviser')}
                                                </span>
                                            )}
                                        </span>
                                    }
                                />
                            ))}
                        </Liste>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
