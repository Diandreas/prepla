import { EnTetePage } from '@/components/center/liste-centre';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, PenLine, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';

interface Partie {
    cle: string;
    libelle: string | null;
    tache: string | null;
    items: number | null;
    exercise_type_id: number | null;
}
interface Section {
    slug: string;
    nom: string;
    duree: number | null;
    parties: Partie[];
}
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

    return (
        <AppLayout>
            <Head title={examen ? t('Modifier l’examen blanc') : t('Composer un examen blanc')} />
            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <Link href="/center/examens-blancs" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t('Examens blancs')}
                </Link>
                <EnTetePage titre={examen ? t('Modifier l’examen blanc') : t('Composer un examen blanc')} />

                <section className="border-border bg-card grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
                    <label className="space-y-1 text-sm font-medium">
                        <span>{t('Examen')}</span>
                        <select
                            className="border-input bg-background w-full rounded-md border px-3 py-2"
                            value={examId ?? ''}
                            onChange={(e) => recharger(e.target.value, niveau ?? '')}
                        >
                            <option value="">{t('Choisir un examen')}</option>
                            {exams.map((e) => (
                                <option key={e.id} value={e.id}>
                                    {e.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="space-y-1 text-sm font-medium">
                        <span>{t('Niveau')}</span>
                        <select
                            className="border-input bg-background w-full rounded-md border px-3 py-2"
                            value={niveau ?? ''}
                            onChange={(e) => recharger(String(examId ?? ''), e.target.value)}
                        >
                            <option value="">{t('Épreuve unique (sans niveau)')}</option>
                            {niveaux.map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="space-y-1 text-sm font-medium sm:col-span-2">
                        <span>{t('Titre')}</span>
                        <input
                            className="border-input bg-background w-full rounded-md border px-3 py-2"
                            value={titre}
                            onChange={(e) => setTitre(e.target.value)}
                            placeholder={t('Examen blanc n° 1')}
                        />
                        {erreurs.title && <span className="text-xs text-rose-600">{erreurs.title}</span>}
                    </label>
                    <label className="space-y-1 text-sm font-medium sm:col-span-2">
                        <span>{t('Consigne pour les élèves (facultatif)')}</span>
                        <textarea
                            className="border-input bg-background w-full rounded-md border px-3 py-2"
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </label>
                </section>

                {!examId ? (
                    <p className="text-muted-foreground text-sm">{t('Choisissez un examen pour voir sa structure officielle.')}</p>
                ) : sections.length === 0 ? (
                    <p className="text-muted-foreground text-sm">{t('Cet examen n’a pas encore de structure à ce niveau.')}</p>
                ) : (
                    sections.map((s) => (
                        <section key={s.slug} className="border-border bg-card space-y-3 rounded-xl border p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="font-semibold">{s.nom}</h2>
                                <label className="flex items-center gap-2 text-sm">
                                    <span>{t('Durée (minutes)')}</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={600}
                                        className="border-input bg-background w-20 rounded-md border px-2 py-1"
                                        value={durees[s.slug] ?? 0}
                                        onChange={(e) => setDurees((d) => ({ ...d, [s.slug]: Number(e.target.value) }))}
                                    />
                                </label>
                            </div>
                            {(s.parties.some((p) => p.cle === 'libre') ? s.parties : [...s.parties, PARTIE_LIBRE]).map((p) => {
                                const places = choix.map((c, i) => ({ c, i })).filter(({ c }) => c.section_slug === s.slug && c.partie === p.cle);
                                // Le type officiel de la partie d'abord, puis tous les autres : rien n'est interdit.
                                const officiels = p.exercise_type_id ? exercices.filter((e) => e.exercise_type_id === p.exercise_type_id) : exercices;
                                const autres = p.exercise_type_id ? exercices.filter((e) => e.exercise_type_id !== p.exercise_type_id) : [];
                                const libelle = (e: Exercice) =>
                                    (e.source === 'centre' ? t('Centre') : t('PrePla')) + ' · ' + (e.titre ?? e.type ?? `#${e.id}`);
                                return (
                                    <div key={p.cle} className="border-border rounded-lg border p-3">
                                        <p className="text-sm font-medium">
                                            {p.cle === 'libre'
                                                ? s.parties.some((x) => x.cle !== 'libre')
                                                    ? t('Partie libre (tous types)')
                                                    : t('Exercices de la section')
                                                : t('Partie {n}', { n: p.cle })}
                                            {p.libelle ? ` · ${p.libelle}` : ''}
                                            {p.items ? ` · ${t('{n} items', { n: p.items })}` : ''}
                                        </p>
                                        {p.tache && <p className="text-muted-foreground text-xs">{p.tache}</p>}
                                        <ul className="mt-2 space-y-1">
                                            {places.map(({ c, i }) => {
                                                const e = parId.get(c.exercise_id);
                                                return (
                                                    <li
                                                        key={i}
                                                        className="bg-muted flex items-center justify-between gap-2 rounded-md px-2 py-1 text-sm"
                                                    >
                                                        <span className="min-w-0 truncate">
                                                            {e?.titre ?? e?.type ?? `#${c.exercise_id}`}
                                                            <span className="text-muted-foreground ml-2 text-xs">
                                                                {e?.source === 'centre' ? t('Centre') : t('PrePla')}
                                                            </span>
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => retirer(i)}
                                                            aria-label={t('Retirer')}
                                                            className="text-muted-foreground hover:text-foreground"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                                            {exercices.length > 0 && (
                                                <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                                                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                    <select
                                                        className="border-input bg-background w-full min-w-0 rounded-md border px-2 py-1"
                                                        value=""
                                                        aria-label={t('Ajouter un exercice')}
                                                        onChange={(e) => ajouter(s.slug, p.cle, Number(e.target.value))}
                                                    >
                                                        <option value="">{t('Ajouter un exercice existant')}</option>
                                                        {autres.length === 0 ? (
                                                            officiels.map((e) => (
                                                                <option key={e.id} value={e.id}>
                                                                    {libelle(e)}
                                                                </option>
                                                            ))
                                                        ) : (
                                                            <>
                                                                {officiels.length > 0 && (
                                                                    <optgroup label={t('Type de l’épreuve officielle')}>
                                                                        {officiels.map((e) => (
                                                                            <option key={e.id} value={e.id}>
                                                                                {libelle(e)}
                                                                            </option>
                                                                        ))}
                                                                    </optgroup>
                                                                )}
                                                                <optgroup label={t('Autres types')}>
                                                                    {autres.map((e) => (
                                                                        <option key={e.id} value={e.id}>
                                                                            {libelle(e)}
                                                                        </option>
                                                                    ))}
                                                                </optgroup>
                                                            </>
                                                        )}
                                                    </select>
                                                </label>
                                            )}
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="shrink-0"
                                                disabled={envoi}
                                                onClick={() => creer(s.slug, p.cle, p.exercise_type_id)}
                                            >
                                                <PenLine className="h-4 w-4" aria-hidden="true" /> {t('Créer un exercice')}
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </section>
                    ))
                )}

                {erreurs.items && <p className="text-sm text-rose-600">{erreurs.items}</p>}
                {erreurs.exam_id && <p className="text-sm text-rose-600">{erreurs.exam_id}</p>}

                <div className="border-border flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-muted-foreground text-sm">
                        {t('{n} exercices', { n: choix.length })} · {t('Durée totale : {n} min', { n: total })}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" disabled={envoi || !examId} onClick={() => enregistrer(false)}>
                            {t('Enregistrer le brouillon')}
                        </Button>
                        <Button disabled={envoi || !examId || choix.length === 0} onClick={() => enregistrer(true)}>
                            {t('Publier')}
                        </Button>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
