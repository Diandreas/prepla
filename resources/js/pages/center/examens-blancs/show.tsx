import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { LienRetour, Ligne, Liste, MenuActions, Section, TitrePage, champ, libelle as classeLibelle, pourcent } from '@/components/center/mobile-ui';
import { useT } from '@/lib/i18n/traduire';

interface Props {
    examen: {
        id: number;
        title: string;
        description: string | null;
        exam: string | null;
        level: string | null;
        published: boolean;
        duree: number;
        items_count: number;
    };
    sections: { slug: string; nom: string; duree: number; exercices: number }[];
    passages: { eleve: string | null; score: number; sections: Record<string, number>; temps: number; date: string | null }[];
    classes: { id: number; name: string }[];
}

/** La fiche d'un examen blanc : sa composition, le donner a une classe, et les resultats. */
export default function ExamenBlanc({ examen, sections, passages, classes }: Props) {
    const { t, locale } = useT();
    const [classe, setClasse] = useState('');
    const [echeance, setEcheance] = useState('');
    const [erreur, setErreur] = useState<string | null>(null);
    const [envoi, setEnvoi] = useState(false);

    const minutes = (n: number) => (n > 0 ? t('{n} min', { n }) : t('durée non définie'));
    const nbExercices = (n: number) => (n > 1 ? t('{n} exercices', { n }) : t('{n} exercice', { n }));
    const dateCourte = (d: string) => new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

    const donner = () => {
        router.post(
            `/center/examens-blancs/${examen.id}/donner`,
            { classroom_id: Number(classe), due_at: echeance || null },
            {
                preserveScroll: true,
                onStart: () => setEnvoi(true),
                onFinish: () => setEnvoi(false),
                onError: (e) => setErreur(Object.values(e)[0] ?? null),
                onSuccess: () => setErreur(null),
            },
        );
    };
    const supprimer = () => {
        if (window.confirm(t('Supprimer cet examen blanc ? Les devoirs qui le portent le perdront.'))) {
            router.delete(`/center/examens-blancs/${examen.id}`);
        }
    };

    return (
        <AppLayout>
            <Head title={examen.title} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 md:p-6">
                <div>
                    <LienRetour href="/center/examens-blancs">{t('Examens blancs')}</LienRetour>
                    <TitrePage
                        titre={examen.title}
                        sousTitre={[examen.exam, examen.level, examen.published ? t('Publié') : t('Brouillon')].filter(Boolean).join(' · ')}
                        actions={
                            <MenuActions
                                libelle={t('Actions de l’examen blanc')}
                                actions={[
                                    { libelle: t('Modifier'), href: `/center/examens-blancs/${examen.id}/modifier` },
                                    { libelle: t('Supprimer'), onSelect: supprimer, danger: true },
                                ]}
                            />
                        }
                    />
                    {examen.description && <p className="mt-2 text-[15px]">{examen.description}</p>}
                </div>

                <Section
                    titre={t('Composition')}
                    action={<span className="text-[13px] text-muted-foreground">{nbExercices(examen.items_count)} · {minutes(examen.duree)}</span>}
                >
                    <Liste>
                        {sections.map((s) => (
                            <Ligne key={s.slug} titre={s.nom} meta={`${nbExercices(s.exercices)} · ${minutes(s.duree)}`} />
                        ))}
                    </Liste>
                </Section>

                <Section titre={t('Donner en devoir')}>
                    {!examen.published ? (
                        <p className="text-[15px] text-muted-foreground">{t('Publiez l’examen blanc avant de le donner à une classe.')}</p>
                    ) : classes.length === 0 ? (
                        <p className="text-[15px] text-muted-foreground">{t('Aucune classe disponible.')}</p>
                    ) : (
                        <div className="space-y-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="classe" className={classeLibelle}>{t('Classe')}</label>
                                    <select id="classe" className={champ} value={classe} onChange={(e) => setClasse(e.target.value)}>
                                        <option value="">{t('Choisir une classe')}</option>
                                        {classes.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="echeance" className={classeLibelle}>{t('À rendre pour (facultatif)')}</label>
                                    <input id="echeance" type="date" lang={locale} className={champ} value={echeance} onChange={(e) => setEcheance(e.target.value)} />
                                    {echeance && <p className="mt-1 text-[13px] text-muted-foreground">{dateCourte(echeance + 'T12:00:00')}</p>}
                                </div>
                            </div>
                            <Button size="xl" className="w-full sm:w-auto" disabled={!classe || envoi} onClick={donner}>
                                {classe ? t('Donner à la classe') : t('Choisissez une classe')}
                            </Button>
                        </div>
                    )}
                    {erreur && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{erreur}</p>}
                </Section>

                <Section titre={t('Résultats')} action={passages.length > 0 ? <span className="text-[13px] text-muted-foreground">{passages.length > 1 ? t('{n} copies', { n: passages.length }) : t('{n} copie', { n: passages.length })}</span> : undefined}>
                    {passages.length === 0 ? (
                        <p className="text-[15px] text-muted-foreground">{t('Aucune copie rendue pour le moment.')}</p>
                    ) : (
                        <>
                            <div className="sm:hidden">
                                <Liste>
                                    {passages.map((p, i) => (
                                        <Ligne
                                            key={i}
                                            titre={p.eleve ?? '—'}
                                            meta={[
                                                ...sections.filter((s) => p.sections[s.slug] !== undefined).map((s) => `${s.nom} ${pourcent(p.sections[s.slug], locale, 0)}`),
                                                t('{n} min', { n: p.temps }),
                                                p.date ? dateCourte(p.date) : null,
                                            ].filter(Boolean).join(' · ')}
                                            fin={<span className="text-[15px] font-semibold tabular-nums">{pourcent(p.score, locale, 0)}</span>}
                                        />
                                    ))}
                                </Liste>
                            </div>
                            <div className="hidden overflow-x-auto sm:block">
                                <table className="w-full min-w-max text-sm">
                                    <thead>
                                        <tr className="border-b border-border text-left text-muted-foreground">
                                            <th className="py-2 pr-3 font-medium">{t('Élève')}</th>
                                            <th className="py-2 pr-3 font-medium">{t('Score global')}</th>
                                            {sections.map((s) => (
                                                <th key={s.slug} className="py-2 pr-3 font-medium">{s.nom}</th>
                                            ))}
                                            <th className="py-2 pr-3 font-medium">{t('Temps')}</th>
                                            <th className="py-2 font-medium">{t('Rendu le')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {passages.map((p, i) => (
                                            <tr key={i} className="border-b border-border last:border-0">
                                                <td className="py-2 pr-3">{p.eleve}</td>
                                                <td className="py-2 pr-3 font-semibold">{pourcent(p.score, locale, 0)}</td>
                                                {sections.map((s) => (
                                                    <td key={s.slug} className="py-2 pr-3">{p.sections[s.slug] !== undefined ? pourcent(p.sections[s.slug], locale, 0) : '—'}</td>
                                                ))}
                                                <td className="py-2 pr-3">{t('{n} min', { n: p.temps })}</td>
                                                <td className="py-2">{p.date ? dateCourte(p.date) : '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
