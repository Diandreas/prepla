import { Head, router } from '@inertiajs/react';
import { Minus, PenLine, Plus, X } from '@/components/prepla-icons';
import { useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { BarreActionBas, FeuilleBas, LienRetour, Ligne, Liste, Section as Rubrique, TitrePage, champ, libelle as classeLibelle, zoneTexte } from '@/components/center/mobile-ui';
import { useT } from '@/lib/i18n/traduire';

interface Partie { cle: string; libelle: string | null; tache: string | null; items: number | null; exercise_type_id: number | null }
interface Section { slug: string; nom: string; duree: number | null; parties: Partie[] }
interface Exercice {
    id: number;
    titre: string | null;
    type: string | null;
    difficulty: string | null;
    questions_count: number;
    source: 'centre' | 'prepla';
    exercise_type_id: number;
}
type Choix = { exercise_id: number; section_slug: string; partie: string | null };
interface Props {
    examen: { id: number; title: string; description: string | null; published: boolean; durees: Record<string, number>; items: Choix[] } | null;
    exams: { id: number; name: string }[];
    niveaux: string[];
    examId: number | null;
    niveau: string | null;
    sections: Section[];
    exercices: Exercice[];
}

/** Chaque section recoit aussi une partie libre : n'importe quel exercice, de n'importe quel type. */
const PARTIE_LIBRE: Partie = { cle: 'libre', libelle: null, tache: null, items: null, exercise_type_id: null };

/**
 * Composer (ou modifier) un examen blanc : l'examen et le niveau d'abord, puis
 * pour chaque partie officielle un ou plusieurs exercices, et le minutage par
 * section. Changer d'examen ou de niveau recharge la structure.
 *
 * Le centre n'est pas enferme dans le catalogue : chaque partie propose de
 * creer un exercice (a la main ou avec l'IA, tous formats), et il peut y placer
 * un exercice d'un autre type que celui de l'epreuve officielle.
 */
export default function ComposerExamenBlanc({ examen, exams, niveaux, examId, niveau, sections, exercices }: Props) {
    const { t } = useT();
    const [titre, setTitre] = useState(examen?.title ?? '');
    const [description, setDescription] = useState(examen?.description ?? '');
    const [choix, setChoix] = useState<Choix[]>(examen?.items ?? []);
    const [durees, setDurees] = useState<Record<string, number>>(() => {
        const depart: Record<string, number> = {};
        sections.forEach((s) => (depart[s.slug] = examen?.durees?.[s.slug] ?? s.duree ?? 30));
        return depart;
    });
    const [erreurs, setErreurs] = useState<Record<string, string>>({});
    const [envoi, setEnvoi] = useState(false);
    const [ouverte, setOuverte] = useState<string | null>(null);

    const parId = useMemo(() => new Map(exercices.map((e) => [e.id, e])), [exercices]);
    const total = Object.values(durees).reduce((a, b) => a + (Number(b) || 0), 0);

    // Changer d'examen ou de niveau : on recharge la page avec la nouvelle structure.
    const recharger = (exam: string, level: string) => {
        const adresse = examen ? `/center/examens-blancs/${examen.id}/modifier` : '/center/examens-blancs/creer';
        router.get(adresse, { exam_id: exam || undefined, level: level || undefined }, { preserveScroll: true });
    };

    const ajouter = (section: string, partie: string, id: number) => {
        if (!id) return;
        setChoix((c) => [...c, { exercise_id: id, section_slug: section, partie }]);
    };
    const retirer = (index: number) => setChoix((c) => c.filter((_, i) => i !== index));

    /**
     * « Creer un exercice » : on enregistre l'examen blanc tel qu'il est (sans
     * changer sa publication), puis le createur s'ouvre regle sur cette partie.
     * L'exercice enregistre y revient tout seul.
     */
    const creer = (section: string, partie: string, typeId: number | null) => {
        if (!examId) return;
        setEnvoi(true);
        const donnees = {
            exam_id: examId,
            level: niveau,
            title: titre.trim() || t('Examen blanc du {date}', { date: new Date().toLocaleDateString() }),
            description,
            durees,
            items: choix,
            publier: examen?.published ?? false,
            creer: { section_slug: section, partie, exercise_type_id: typeId },
        };
        const options = {
            onError: (e: Record<string, string>) => setErreurs(e),
            onFinish: () => setEnvoi(false),
        };
        if (examen) router.put(`/center/examens-blancs/${examen.id}`, donnees, options);
        else router.post('/center/examens-blancs', donnees, options);
    };

    const enregistrer = (publier: boolean) => {
        if (!examId) return;
        setEnvoi(true);
        const donnees = { exam_id: examId, level: niveau, title: titre, description, durees, items: choix, publier };
        const options = {
            onError: (e: Record<string, string>) => setErreurs(e),
            onFinish: () => setEnvoi(false),
        };
        if (examen) router.put(`/center/examens-blancs/${examen.id}`, donnees, options);
        else router.post('/center/examens-blancs', donnees, options);
    };

    const nbExercices = (n: number) => (n > 1 ? t('{n} exercices', { n }) : t('{n} exercice', { n }));
    const partiesDe = (s: Section) => (s.parties.some((p) => p.cle === 'libre') ? s.parties : [...s.parties, PARTIE_LIBRE]);
    const sectionOuverte = sections.find((s) => s.slug === ouverte) ?? null;
    const changerDuree = (slug: string, v: number) => setDurees((d) => ({ ...d, [slug]: Math.max(0, Math.min(600, v)) }));
    const libelleExercice = (e: Exercice) => (e.source === 'centre' ? t('Centre') : t('PrePla')) + ' · ' + (e.titre ?? e.type ?? `#${e.id}`);

    return (
        <AppLayout>
            <Head title={examen ? t('Modifier l’examen blanc') : t('Composer un examen blanc')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 md:p-6">
                <div>
                    <LienRetour href="/center/examens-blancs">{t('Examens blancs')}</LienRetour>
                    <TitrePage titre={examen ? t('Modifier l’examen blanc') : t('Composer un examen blanc')} />
                </div>

                <Rubrique titre={t('Infos')}>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="examen" className={classeLibelle}>{t('Examen')}</label>
                            <select id="examen" className={champ} value={examId ?? ''} onChange={(e) => recharger(e.target.value, niveau ?? '')}>
                                <option value="">{t('Choisir un examen')}</option>
                                {exams.map((e) => (
                                    <option key={e.id} value={e.id}>{e.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="niveau" className={classeLibelle}>{t('Niveau')}</label>
                            <select id="niveau" className={champ} value={niveau ?? ''} onChange={(e) => recharger(String(examId ?? ''), e.target.value)}>
                                <option value="">{t('Épreuve unique (sans niveau)')}</option>
                                {niveaux.map((n) => (
                                    <option key={n} value={n}>{n}</option>
                                ))}
                            </select>
                        </div>
                        <div className="sm:col-span-2">
                            <label htmlFor="titre" className={classeLibelle}>{t('Titre')}</label>
                            <input id="titre" className={champ} value={titre} onChange={(e) => setTitre(e.target.value)} placeholder={t('Examen blanc n° 1')} />
                            {erreurs.title && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{erreurs.title}</p>}
                        </div>
                        <div className="sm:col-span-2">
                            <label htmlFor="consigne" className={classeLibelle}>{t('Consigne pour les élèves (facultatif)')}</label>
                            <textarea id="consigne" className={zoneTexte} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
                        </div>
                    </div>
                </Rubrique>

                {!examId ? (
                    <p className="text-[15px] text-muted-foreground">{t('Choisissez un examen pour voir sa structure officielle.')}</p>
                ) : sections.length === 0 ? (
                    <p className="text-[15px] text-muted-foreground">{t('Cet examen n’a pas encore de structure à ce niveau.')}</p>
                ) : (
                    <Rubrique titre={t('Sections')} action={<span className="text-[13px] text-muted-foreground">{nbExercices(choix.length)} · {t('{n} min', { n: total })}</span>}>
                        <Liste>
                            {sections.map((s) => {
                                const n = choix.filter((c) => c.section_slug === s.slug).length;
                                return (
                                    <Ligne
                                        key={s.slug}
                                        onClick={() => setOuverte(s.slug)}
                                        className="min-h-16"
                                        titre={s.nom}
                                        meta={`${n === 0 ? t('Aucun exercice') : nbExercices(n)} · ${durees[s.slug] ? t('{n} min', { n: durees[s.slug] }) : t('durée non définie')}`}
                                        fin={n === 0 ? <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[13px] font-medium text-amber-700 dark:text-amber-400">{t('À remplir')}</span> : undefined}
                                    />
                                );
                            })}
                        </Liste>
                    </Rubrique>
                )}

                {erreurs.items && <p className="text-sm text-rose-600 dark:text-rose-400">{erreurs.items}</p>}
                {erreurs.exam_id && <p className="text-sm text-rose-600 dark:text-rose-400">{erreurs.exam_id}</p>}

                <BarreActionBas className="md:border-t md:pt-4">
                    <Button variant="outline" size="xl" className="flex-1 md:flex-none" disabled={envoi || !examId} onClick={() => enregistrer(false)}>
                        {t('Brouillon')}
                    </Button>
                    <Button size="xl" className="flex-[2] md:flex-none" disabled={envoi || !examId || choix.length === 0} onClick={() => enregistrer(true)}>
                        {!examId ? t('Choisissez un examen') : choix.length === 0 ? t('Ajoutez un exercice') : t('Publier')}
                    </Button>
                </BarreActionBas>
            </div>

            <FeuilleBas
                ouverte={!!sectionOuverte}
                onOpenChange={(o) => !o && setOuverte(null)}
                titre={sectionOuverte?.nom ?? ''}
                pied={
                    <Button size="xl" className="w-full" onClick={() => setOuverte(null)}>
                        {t('Terminé')}
                    </Button>
                }
            >
                {sectionOuverte && (
                    <div className="space-y-5">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-[15px] font-medium">{t('Durée (minutes)')}</span>
                            <div className="flex items-center gap-1">
                                <Button type="button" variant="outline" size="touch" className="w-11 px-0" aria-label={t('5 minutes de moins')} onClick={() => changerDuree(sectionOuverte.slug, (durees[sectionOuverte.slug] ?? 0) - 5)}>
                                    <Minus className="h-4 w-4" aria-hidden />
                                </Button>
                                <input
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={600}
                                    aria-label={t('Durée (minutes)')}
                                    className={`${champ} w-20 text-center tabular-nums`}
                                    value={durees[sectionOuverte.slug] ?? 0}
                                    onChange={(e) => changerDuree(sectionOuverte.slug, Number(e.target.value))}
                                />
                                <Button type="button" variant="outline" size="touch" className="w-11 px-0" aria-label={t('5 minutes de plus')} onClick={() => changerDuree(sectionOuverte.slug, (durees[sectionOuverte.slug] ?? 0) + 5)}>
                                    <Plus className="h-4 w-4" aria-hidden />
                                </Button>
                            </div>
                        </div>

                        {partiesDe(sectionOuverte).map((p) => {
                            const s = sectionOuverte;
                            const places = choix.map((c, i) => ({ c, i })).filter(({ c }) => c.section_slug === s.slug && c.partie === p.cle);
                            // Le type officiel de la partie d'abord, puis tous les autres : rien n'est interdit.
                            const officiels = p.exercise_type_id ? exercices.filter((e) => e.exercise_type_id === p.exercise_type_id) : exercices;
                            const autres = p.exercise_type_id ? exercices.filter((e) => e.exercise_type_id !== p.exercise_type_id) : [];
                            return (
                                <div key={p.cle} className="space-y-2 border-t border-border pt-4">
                                    <div>
                                        <p className="text-[15px] font-semibold">
                                            {p.cle === 'libre' ? (s.parties.some((x) => x.cle !== 'libre') ? t('Partie libre (tous types)') : t('Exercices de la section')) : t('Partie {n}', { n: p.cle })}
                                            {p.libelle ? ` · ${p.libelle}` : ''}
                                        </p>
                                        {(p.tache || p.items) && (
                                            <p className="text-[13px] text-muted-foreground">
                                                {[p.tache, p.items ? t('{n} items', { n: p.items }) : null].filter(Boolean).join(' · ')}
                                            </p>
                                        )}
                                    </div>
                                    {places.length > 0 && (
                                        <ul className="divide-y divide-border rounded-lg border border-border">
                                            {places.map(({ c, i }) => {
                                                const e = parId.get(c.exercise_id);
                                                return (
                                                    <li key={i} className="flex min-h-12 items-center justify-between gap-2 pl-3">
                                                        <span className="min-w-0">
                                                            <span className="block truncate text-[15px]">{e?.titre ?? e?.type ?? `#${c.exercise_id}`}</span>
                                                            <span className="block text-[13px] text-muted-foreground">{e?.source === 'centre' ? t('Centre') : t('PrePla')}</span>
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => retirer(i)}
                                                            aria-label={t('Retirer')}
                                                            className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
                                                        >
                                                            <X className="h-5 w-5" aria-hidden />
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                    {exercices.length > 0 && (
                                        <select
                                            className={champ}
                                            value=""
                                            aria-label={t('Ajouter un exercice')}
                                            onChange={(e) => ajouter(s.slug, p.cle, Number(e.target.value))}
                                        >
                                            <option value="">{t('+ Ajouter un exercice existant')}</option>
                                            {autres.length === 0 ? (
                                                officiels.map((e) => <option key={e.id} value={e.id}>{libelleExercice(e)}</option>)
                                            ) : (
                                                <>
                                                    {officiels.length > 0 && (
                                                        <optgroup label={t('Type de l’épreuve officielle')}>
                                                            {officiels.map((e) => <option key={e.id} value={e.id}>{libelleExercice(e)}</option>)}
                                                        </optgroup>
                                                    )}
                                                    <optgroup label={t('Autres types')}>
                                                        {autres.map((e) => <option key={e.id} value={e.id}>{libelleExercice(e)}</option>)}
                                                    </optgroup>
                                                </>
                                            )}
                                        </select>
                                    )}
                                    <Button type="button" variant="ghost" size="touch" className="w-full justify-start" disabled={envoi} onClick={() => creer(s.slug, p.cle, p.exercise_type_id)}>
                                        <PenLine className="mr-1.5 h-4 w-4" aria-hidden /> {t('Créer un exercice')}
                                    </Button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </FeuilleBas>
        </AppLayout>
    );
}
