import { FeuilleBas, champ, libelle, Liste, Ligne, MenuActions, TitrePage } from '@/components/center/mobile-ui';
import { EtatVide } from '@/components/center/liste-centre';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, useForm } from '@inertiajs/react';
import { Plus, Route } from '@/components/prepla-icons';
import { useState } from 'react';

interface Ligne { id: number; titre: string; statut: 'brouillon' | 'publie'; classe: string | null; classroom_id: number | null; seances: number; modifie_le: string | null }

/** Les parcours du centre : par classe, et les modèles réutilisables. */
export default function CoursIndex({ parcours, classes, classeChoisie }: { parcours: Ligne[]; classes: { id: number; name: string }[]; classeChoisie: number | null }) {
    const { t, locale } = useT();
    const form = useForm<{ titre: string; classroom_id: string }>({ titre: '', classroom_id: classeChoisie ? String(classeChoisie) : '' });
    // Le formulaire de creation s'ouvre dans une feuille : la liste passe en premier.
    const [creer, setCreer] = useState(false);
    // Deux parcours du meme nom : la date de modification les distingue.
    const doublons = new Set(parcours.map((p) => p.titre).filter((titre, i, tous) => tous.indexOf(titre) !== i));

    const envoyer = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({ ...d, classroom_id: d.classroom_id || null }));
        form.post('/center/cours', { onSuccess: () => setCreer(false) });
    };

    return (
        <AppLayout>
            <Head title={t('Parcours et cours')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <TitrePage
                    titre={t('Parcours et cours')}
                    sousTitre={t('Modules, séances et blocs (texte, vidéo, quiz, live…), à votre façon.')}
                />
                <Button type="button" size="touch" className="w-full sm:w-auto" onClick={() => setCreer(true)}>
                    <Plus className="size-4" /> {t('Nouveau parcours')}
                </Button>

                {parcours.length === 0 ? (
                    <EtatVide icone={Route} illustration="/illustrations/centre/parcours-vide.webp" titre={t('Aucun parcours pour le moment.')} />
                ) : (
                    <Liste label={t('Parcours')}>
                        {parcours.map((p) => (
                            <Ligne
                                key={p.id}
                                href={`/center/cours/${p.id}`}
                                debut={
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <Route className="h-5 w-5" aria-hidden />
                                    </span>
                                }
                                titre={p.titre}
                                meta={[
                                    p.classe ?? t('Modèle réutilisable'),
                                    p.seances > 1 ? t('{n} séances', { n: p.seances }) : t('{n} séance', { n: p.seances }),
                                    p.statut === 'publie' ? t('Publié') : t('Brouillon'),
                                    doublons.has(p.titre) && p.modifie_le ? t('modifié le {date}', { date: new Date(p.modifie_le).toLocaleDateString(locale) }) : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                fin={p.statut === 'publie' ? <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-500" /> : undefined}
                                apres={
                                    p.classroom_id ? (
                                        <MenuActions
                                            libelle={t('Actions pour {titre}', { titre: p.titre })}
                                            actions={[
                                                { libelle: t('Modifier'), href: `/center/cours/${p.id}` },
                                                { libelle: t('Suivi'), href: `/center/cours/${p.id}/suivi` },
                                            ]}
                                        />
                                    ) : undefined
                                }
                            />
                        ))}
                    </Liste>
                )}
            </div>

            <FeuilleBas ouverte={creer} onOpenChange={setCreer} titre={t('Nouveau parcours')}>
                <form id="nouveau-parcours" className="space-y-3" onSubmit={envoyer}>
                    <label className="block">
                        <span className={libelle}>{t('Titre')}</span>
                        <input className={champ} value={form.data.titre} onChange={(e) => form.setData('titre', e.target.value)} required maxLength={160} autoFocus />
                        <InputError message={form.errors.titre} />
                    </label>
                    <label className="block">
                        <span className={libelle}>{t('Pour la classe')}</span>
                        <select className={champ} value={form.data.classroom_id} onChange={(e) => form.setData('classroom_id', e.target.value)}>
                            <option value="">{t('Modèle réutilisable (sans classe)')}</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <Button type="submit" size="xl" className="w-full" disabled={form.processing}>
                        <Plus className="size-4" /> {t('Créer')}
                    </Button>
                </form>
            </FeuilleBas>
        </AppLayout>
    );
}
