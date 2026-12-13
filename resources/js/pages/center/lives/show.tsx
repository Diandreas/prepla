import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { BarreActionBas, champ, libelle, LienRetour, Liste, Ligne, LigneInterrupteur, LigneVide, Section, zoneTexte } from '@/components/center/mobile-ui';
import { useT } from '@/lib/i18n/traduire';

interface Presence { id: number; name: string; present: boolean; source: 'google' | 'prepla' | null; minutes: number | null; interactions: number }
interface Live {
    id: number;
    title: string;
    classe: { id: number; name: string | null };
    starts_at: string;
    statut: string;
    fournisseur: 'daily' | 'google' | 'lien';
    recording_url: string | null;
    summary: string | null;
    assignment_id: number | null;
    replay_published: boolean;
    /** Le replay est déjà une étape du parcours de la classe. */
    dans_le_parcours: boolean;
    duree_reelle: number | null;
}

export default function LiveBilan({
    live,
    presence,
    questions,
    sondages,
    devoirs,
}: {
    live: Live;
    presence: Presence[];
    questions: { id: number; body: string; auteur: string | null; votes: number }[];
    sondages: { question: string; options: string[]; correct: number | null; resultats: number[] }[];
    devoirs: { id: number; title: string }[];
}) {
    const { t, locale } = useT();
    const { flash, errors } = usePage().props as { flash?: { success?: string }; errors?: Record<string, string> };
    const form = useForm({
        recording_url: live.recording_url ?? '',
        summary: live.summary ?? '',
        assignment_id: live.assignment_id ? String(live.assignment_id) : '',
        replay_published: live.replay_published,
    });
    const presents = presence.filter((p) => p.present).length;

    function enregistrer(e: React.FormEvent) {
        e.preventDefault();
        form.transform((d) => ({ ...d, assignment_id: d.assignment_id ? Number(d.assignment_id) : null, recording_url: d.recording_url || null }));
        form.patch(route('center.lives.update', live.id), { preserveScroll: true });
    }

    function ajouterAuParcours() {
        router.post(route('center.classes.parcours.store', live.classe.id), { live_session_id: live.id }, { preserveScroll: true });
    }

    const enDirect = live.statut === 'a_venir' || live.statut === 'en_cours';
    const quand = new Date(live.starts_at);
    const dateLisible = `${quand.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} · ${quand.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`;

    return (
        <AppLayout>
            <Head title={live.title} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <div>
                    <LienRetour href={route('center.lives.index', { classe: live.classe.id })}>{t('Live class')}</LienRetour>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{live.title}</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {live.classe.name} · {dateLisible}
                        {live.duree_reelle !== null && ` · ${t('{n} min', { n: live.duree_reelle })}`}
                    </p>
                </div>
                {!enDirect && (
                    <Button asChild variant="outline" size="touch" className="w-full sm:w-auto">
                        <Link href={route('live.show', live.id)}>{t('Ouvrir la salle')}</Link>
                    </Button>
                )}
                {flash?.success && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {t(flash.success)}
                    </div>
                )}

                <Section titre={`${t('Présence')} · ${presents}/${presence.length}`}>
                    {presence.length === 0 ? (
                        <LigneVide>{t('Aucun élève dans cette classe.')}</LigneVide>
                    ) : (
                        <Liste>
                            {presence.map((p) => (
                                <Ligne
                                    key={p.id}
                                    debut={<AvatarInitiales nom={p.name} />}
                                    titre={p.name}
                                    meta={
                                        <span className={p.present ? 'text-emerald-700 dark:text-emerald-400' : undefined}>
                                            {p.present
                                                ? p.source === 'google'
                                                    ? live.fournisseur === 'google'
                                                        ? t('Présent (Google Meet)')
                                                        : t('Présent (salle vidéo)')
                                                    : t('Présent (PrePla)')
                                                : t('Absent')}
                                            {p.minutes !== null && ` · ${t('{n} min', { n: p.minutes })}`}
                                            {p.interactions > 0 && ` · ${t('{n} interactions', { n: p.interactions })}`}
                                        </span>
                                    }
                                />
                            ))}
                        </Liste>
                    )}
                </Section>

                <Section titre={t('Après le live')}>
                    <form onSubmit={enregistrer} className="space-y-3">
                        <label className="block">
                            <span className={libelle}>{t('Lien de l’enregistrement')}</span>
                            <input
                                type="url"
                                className={champ}
                                value={form.data.recording_url}
                                onChange={(e) => form.setData('recording_url', e.target.value)}
                                placeholder="https://drive.google.com/..."
                            />
                            {form.errors.recording_url && <span className="mt-1 block text-sm text-rose-600 dark:text-rose-400">{form.errors.recording_url}</span>}
                        </label>
                        <LigneInterrupteur
                            titre={t('Publier le replay')}
                            aide={t('Pour les élèves de la classe')}
                            actif={form.data.replay_published}
                            onChange={(v) => form.setData('replay_published', v)}
                        />
                        <label className="block">
                            <span className={libelle}>{t('Résumé du cours')}</span>
                            <textarea rows={4} className={zoneTexte} value={form.data.summary} onChange={(e) => form.setData('summary', e.target.value)} />
                        </label>
                        <label className="block">
                            <span className={libelle}>{t('Devoir à faire après le live')}</span>
                            <select className={champ} value={form.data.assignment_id} onChange={(e) => form.setData('assignment_id', e.target.value)}>
                                <option value="">{t('Aucun')}</option>
                                {devoirs.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.title}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <Button type="submit" size="xl" variant={enDirect ? 'outline' : 'default'} className="w-full" disabled={form.processing}>
                            {t('Enregistrer')}
                        </Button>
                    </form>
                    <div className="pt-1 text-sm">
                        {live.dans_le_parcours ? (
                            <p className="text-muted-foreground">
                                {t('Ce replay est une étape du parcours de la classe.')}{' '}
                                <Link href={route('center.classes.parcours', live.classe.id)} className="font-medium text-primary hover:underline">
                                    {t('Voir le parcours')}
                                </Link>
                            </p>
                        ) : live.replay_published && live.recording_url ? (
                            <Button type="button" variant="outline" size="touch" className="w-full sm:w-auto" onClick={ajouterAuParcours}>
                                {t('Ajouter le replay au parcours de la classe')}
                            </Button>
                        ) : (
                            <p className="text-[13px] text-muted-foreground">{t('Publiez le replay pour pouvoir l’ajouter au parcours de la classe.')}</p>
                        )}
                        {errors?.live_session_id && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{errors.live_session_id}</p>}
                    </div>
                </Section>

                {questions.length > 0 && (
                    <Section titre={t('Questions des élèves')}>
                        <Liste>
                            {questions.map((q) => (
                                <Ligne
                                    key={q.id}
                                    debut={<span className="w-8 text-center text-[13px] font-bold tabular-nums">▲ {q.votes}</span>}
                                    titre={<span className="font-medium whitespace-normal">{q.body}</span>}
                                    meta={q.auteur ?? undefined}
                                />
                            ))}
                        </Liste>
                    </Section>
                )}
                {sondages.length > 0 && (
                    <Section titre={t('Sondages')}>
                        <div className="space-y-3 text-sm">
                            {sondages.map((s, i) => (
                                <div key={i}>
                                    <p className="text-[15px] font-medium">{s.question}</p>
                                    {s.options.map((o, j) => (
                                        <p key={j} className={s.correct === j ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                                            {o} : {s.resultats[j]}
                                        </p>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {/* Avant ou pendant le live, l'action principale : entrer dans la salle. */}
                {enDirect && (
                    <BarreActionBas>
                        <Button asChild size="xl" className="w-full md:w-auto">
                            <Link href={route('live.show', live.id)}>{t('Ouvrir la salle')}</Link>
                        </Button>
                    </BarreActionBas>
                )}
            </div>
        </AppLayout>
    );
}
