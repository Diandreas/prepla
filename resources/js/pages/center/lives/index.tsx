import { champ, Liste, Ligne, LigneVide, MenuActions, Section, TitrePage } from '@/components/center/mobile-ui';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { X } from '@/components/prepla-icons';
import { useState } from 'react';

interface Classe {
    id: number;
    name: string;
    eleves: number;
}
type Fournisseur = 'daily' | 'google' | 'lien';
interface Live {
    id: number;
    title: string;
    agenda: string | null;
    classe: { id: number; name: string | null };
    starts_at: string;
    duration_minutes: number;
    statut: 'a_venir' | 'en_cours' | 'termine' | 'annule';
    meeting_uri: string | null;
    fournisseur: Fournisseur;
    serie: boolean;
    rejoints: number | null;
    recording_url: string | null;
}
type Mode = 'maintenant' | 'planifie' | 'serie';

const STATUTS: Record<Live['statut'], string> = { a_venir: 'À venir', en_cours: 'En cours', termine: 'Terminé', annule: 'Annulé' };

const FOURNISSEURS: Record<Fournisseur, [string, string]> = {
    daily: ['Salle vidéo PrePla', 'La vidéo s’affiche dans la page du live, à côté des questions et du chat.'],
    google: ['Google Meet automatique', 'Une salle Meet est créée avec votre compte Google.'],
    lien: ['Lien de réunion', 'Collez le lien d’une visio existante (Zoom, Teams, Meet…), en https.'],
};

export default function LivesIndex({
    classes,
    classeChoisie,
    aVenir,
    passes,
    fournisseurs,
    google,
    accessTypeParDefaut,
}: {
    classes: Classe[];
    classeChoisie: number | null;
    aVenir: Live[];
    passes: Live[];
    fournisseurs: Fournisseur[];
    google: { disponible: boolean; connecte: boolean; email: string | null; lectureAutorisee: boolean };
    accessTypeParDefaut: 'OPEN' | 'TRUSTED';
}) {
    const { t, locale } = useT();
    const { flash, errors } = usePage().props as { flash?: { success?: string; error?: string }; errors: Record<string, string> };
    const ouvrirFormulaire = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nouveau');
    const [formulaire, setFormulaire] = useState(ouvrirFormulaire || (classes.length > 0 && aVenir.length === 0));

    const form = useForm({
        classe: String(classeChoisie ?? classes[0]?.id ?? ''),
        mode: 'maintenant' as Mode,
        title: '',
        agenda: '',
        starts_at: '',
        duration_minutes: 60,
        repetitions: 8,
        access_type: accessTypeParDefaut,
        meeting_uri: '',
        fournisseur: (fournisseurs[0] ?? 'lien') as Fournisseur,
    });

    function creer(e: React.FormEvent) {
        e.preventDefault();
        form.transform((donnees) => {
            // La classe sert uniquement à construire l'URL : on la retire du corps envoyé.
            const reste: Omit<typeof donnees, 'classe'> & { classe?: string } = { ...donnees };
            delete reste.classe;
            return { ...reste, meeting_uri: reste.fournisseur === 'lien' ? reste.meeting_uri : '' };
        });
        form.post(route('center.lives.store', Number(form.data.classe)), { preserveScroll: true });
    }

    const date = (iso: string) =>
        new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

    function filtrer(id: string) {
        router.get(route('center.lives.index'), id ? { classe: id } : {}, { preserveState: true });
    }

    const erreur = flash?.error ?? errors.google ?? (errors.daily ? t(errors.daily) : undefined);

    return (
        <AppLayout>
            <Head title={t('Live class')} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <TitrePage titre={t('Live class')} sousTitre={t('Cours en direct : vidéo, main levée, questions, sondages.')} />
                <Button size="touch" className="w-full sm:w-auto" onClick={() => setFormulaire((o) => !o)} disabled={classes.length === 0} aria-expanded={formulaire}>
                    {formulaire ? (
                        <X className="size-4" />
                    ) : (
                        <span aria-hidden className="relative flex h-2.5 w-2.5 items-center justify-center rounded-full bg-rose-500 ring-2 ring-primary-foreground/70" />
                    )}
                    {formulaire ? t('Fermer') : t('Nouveau live')}
                </Button>
                {flash?.success && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {t(flash.success)}
                    </div>
                )}
                {erreur && (
                    <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/30 dark:text-rose-300">
                        {erreur}
                    </div>
                )}

                {google.disponible && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-2 text-sm">
                            {google.connecte ? (
                                <>
                                    <span>
                                        {t('Compte Google connecté')} {google.email && <span className="text-sm font-medium">({google.email})</span>}
                                        {!google.lectureAutorisee && (
                                            <span className="text-muted-foreground block text-[13px]">
                                                {t('La présence Google ne pourra pas être relue : reconnectez le compte pour l’autoriser.')}
                                            </span>
                                        )}
                                    </span>
                                    <div className="flex gap-2">
                                        <MenuActions
                                            libelle={t('Compte Google')}
                                            actions={[
                                                { libelle: t('Reconnecter'), href: route('center.google.connecter'), externe: true },
                                                { libelle: t('Déconnecter'), onSelect: () => router.delete(route('center.google.deconnecter')) },
                                            ]}
                                        />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <span>
                                        {t(
                                            'Connectez votre compte Google pour créer les salles Meet automatiquement. Sinon, collez un lien Meet existant.',
                                        )}
                                    </span>
                                    <Button size="touch" variant="outline" asChild>
                                        <a href={route('center.google.connecter')}>{t('Connecter Google')}</a>
                                    </Button>
                                </>
                            )}
                    </div>
                )}

                {formulaire && classes.length > 0 && (
                    <Section titre={t('Nouveau live')}>
                            <form onSubmit={creer} className="space-y-3 text-sm">
                                <div className="flex flex-wrap gap-2" role="radiogroup">
                                    {(
                                        [
                                            ['maintenant', 'Lancer maintenant'],
                                            ['planifie', 'Planifier'],
                                            ['serie', 'Série récurrente'],
                                        ] as [Mode, string][]
                                    ).map(([m, libelle]) => (
                                        <button
                                            type="button"
                                            key={m}
                                            role="radio"
                                            aria-checked={form.data.mode === m}
                                            onClick={() => form.setData('mode', m)}
                                            className={`min-h-11 rounded-full border px-4 font-medium ${form.data.mode === m ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}
                                        >
                                            {t(libelle)}
                                        </button>
                                    ))}
                                </div>
                                <label className="block">
                                    <span className="text-sm font-medium">{t('Classe')}</span>
                                    <select
                                        className={`${champ} mt-1`}
                                        value={form.data.classe}
                                        onChange={(e) => form.setData('classe', e.target.value)}
                                    >
                                        {classes.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name} ({t('{n} élèves', { n: c.eleves })})
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block">
                                    <span className="text-sm font-medium">{t('Titre')}</span>
                                    <input
                                        className={`${champ} mt-1`}
                                        value={form.data.title}
                                        onChange={(e) => form.setData('title', e.target.value)}
                                        required
                                        maxLength={160}
                                    />
                                    {form.errors.title && <span className="text-xs text-rose-600">{form.errors.title}</span>}
                                </label>
                                <label className="block">
                                    <span className="text-sm font-medium">{t('Ordre du jour')}</span>
                                    <textarea
                                        className={`${champ} mt-1`}
                                        rows={3}
                                        value={form.data.agenda}
                                        onChange={(e) => form.setData('agenda', e.target.value)}
                                    />
                                </label>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {form.data.mode !== 'maintenant' && (
                                        <label className="block">
                                            <span className="text-sm font-medium">
                                                {form.data.mode === 'serie' ? t('Première séance') : t('Date et heure')}
                                            </span>
                                            <input
                                                type="datetime-local"
                                                className={`${champ} mt-1`}
                                                value={form.data.starts_at}
                                                onChange={(e) => form.setData('starts_at', e.target.value)}
                                                required
                                            />
                                            {form.errors.starts_at && <span className="text-xs text-rose-600">{form.errors.starts_at}</span>}
                                        </label>
                                    )}
                                    <label className="block">
                                        <span className="text-sm font-medium">{t('Durée (minutes)')}</span>
                                        <input
                                            type="number"
                                            min={10}
                                            max={480}
                                            className={`${champ} mt-1`}
                                            value={form.data.duration_minutes}
                                            onChange={(e) => form.setData('duration_minutes', Number(e.target.value))}
                                        />
                                    </label>
                                    {form.data.mode === 'serie' && (
                                        <label className="block">
                                            <span className="text-sm font-medium">{t('Nombre de semaines')}</span>
                                            <input
                                                type="number"
                                                min={2}
                                                max={26}
                                                className={`${champ} mt-1`}
                                                value={form.data.repetitions}
                                                onChange={(e) => form.setData('repetitions', Number(e.target.value))}
                                            />
                                            <span className="text-muted-foreground text-[13px]">
                                                {t('Même jour, même heure, chaque semaine, même salle.')}
                                            </span>
                                        </label>
                                    )}
                                </div>
                                <fieldset className="space-y-2">
                                    <legend className="font-medium">{t('Salle vidéo')}</legend>
                                    <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
                                        {fournisseurs.map((f) => (
                                            <button
                                                type="button"
                                                key={f}
                                                role="radio"
                                                aria-checked={form.data.fournisseur === f}
                                                onClick={() => form.setData('fournisseur', f)}
                                                className={`min-h-14 rounded-lg border px-3 py-2 text-left ${form.data.fournisseur === f ? 'border-primary ring-primary/30 ring-2' : 'border-border'}`}
                                            >
                                                <span className="block font-medium">{t(FOURNISSEURS[f][0])}</span>
                                                <span className="text-muted-foreground block text-[13px]">{t(FOURNISSEURS[f][1])}</span>
                                            </button>
                                        ))}
                                    </div>
                                </fieldset>
                                {form.data.fournisseur === 'google' && (
                                    <label className="block">
                                        <span className="text-sm font-medium">{t('Accès à la salle Meet')}</span>
                                        <select
                                            className={`${champ} mt-1`}
                                            value={form.data.access_type}
                                            onChange={(e) => form.setData('access_type', e.target.value as 'OPEN' | 'TRUSTED')}
                                        >
                                            <option value="OPEN">{t('Ouvert : le lien suffit pour entrer')}</option>
                                            <option value="TRUSTED">{t('Contrôlé : les élèves hors de votre domaine demandent à entrer')}</option>
                                        </select>
                                    </label>
                                )}
                                {form.data.fournisseur === 'lien' && (
                                    <label className="block">
                                        <span className="text-sm font-medium">{t('Lien de la réunion')}</span>
                                        <input
                                            type="url"
                                            placeholder="https://"
                                            pattern="https://.*"
                                            required
                                            className={`${champ} mt-1`}
                                            value={form.data.meeting_uri}
                                            onChange={(e) => form.setData('meeting_uri', e.target.value)}
                                        />
                                        {form.errors.meeting_uri && <span className="text-xs text-rose-600">{form.errors.meeting_uri}</span>}
                                    </label>
                                )}
                                <p className="text-muted-foreground text-[13px]">
                                    {t('Les élèves de la classe sont prévenus (notification, ou e-mail à défaut).')}
                                </p>
                                <Button type="submit" size="xl" className="w-full sm:w-auto" disabled={form.processing}>
                                    {form.data.mode === 'maintenant' ? t('Lancer le live') : t('Planifier')}
                                </Button>
                            </form>
                    </Section>
                )}

                {classes.length > 1 && (
                    <label className="block">
                        <span className="sr-only">{t('Classe')}</span>
                        <select className={champ} value={classeChoisie ?? ''} onChange={(e) => filtrer(e.target.value)}>
                            <option value="">{t('Toutes mes classes')}</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}

                <Section titre={t('À venir')}>
                    {aVenir.length === 0 ? (
                        <LigneVide>{t('Aucun live prévu.')}</LigneVide>
                    ) : (
                        <Liste>
                            {aVenir.map((l) => {
                                // « Demarrer » a portee de pouce : en cours, ou dans moins d'une heure.
                                const bientot = l.statut === 'en_cours' || new Date(l.starts_at).getTime() - Date.now() < 3_600_000;
                                return (
                                    <Ligne
                                        key={l.id}
                                        href={route('center.lives.show', l.id)}
                                        chevron={false}
                                        className="min-h-[4.5rem]"
                                        debut={
                                            <span className={`h-2.5 w-2.5 rounded-full ${l.statut === 'en_cours' ? 'bg-rose-500' : 'bg-muted-foreground/40'}`} aria-hidden />
                                        }
                                        titre={
                                            <>
                                                {l.title}
                                                {l.statut === 'en_cours' && <span className="ml-1.5 text-[13px] font-semibold text-rose-600 dark:text-rose-400">{t('En cours')}</span>}
                                                {l.serie && <span className="ml-1.5 text-[13px] font-normal text-muted-foreground">{t('Série')}</span>}
                                            </>
                                        }
                                        meta={`${l.classe.name} · ${date(l.starts_at)} · ${t('{n} min', { n: l.duration_minutes })}`}
                                        apres={
                                            <span className="flex shrink-0 items-center gap-1">
                                                {bientot && (
                                                    <Button size="touch" onClick={() => router.post(route('center.lives.demarrer', l.id))}>
                                                        {l.statut === 'en_cours' ? t('Ouvrir') : t('Démarrer')}
                                                    </Button>
                                                )}
                                                <MenuActions
                                                    libelle={t('Actions pour {titre}', { titre: l.title })}
                                                    actions={[
                                                        !bientot && { libelle: t('Démarrer'), onSelect: () => router.post(route('center.lives.demarrer', l.id)) },
                                                        { libelle: t('Voir le détail'), href: route('center.lives.show', l.id) },
                                                        l.statut === 'a_venir' && {
                                                            libelle: t('Annuler le live'),
                                                            danger: true,
                                                            onSelect: () => confirm(t('Annuler ce live ?')) && router.post(route('center.lives.annuler', l.id), {}, { preserveScroll: true }),
                                                        },
                                                    ]}
                                                />
                                            </span>
                                        }
                                    />
                                );
                            })}
                        </Liste>
                    )}
                </Section>

                <Section titre={t('Passés')}>
                    {passes.length === 0 ? (
                        <LigneVide>{t('Aucun live passé.')}</LigneVide>
                    ) : (
                        <Liste>
                            {passes.map((l) => (
                                <Ligne
                                    key={l.id}
                                    href={route('center.lives.show', l.id)}
                                    titre={l.title}
                                    meta={[
                                        l.classe.name,
                                        date(l.starts_at),
                                        t(STATUTS[l.statut]),
                                        l.rejoints !== null && l.statut === 'termine' ? t('{n} présents', { n: l.rejoints }) : null,
                                    ]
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
