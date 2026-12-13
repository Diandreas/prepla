import { Illustration } from '@/components/illustration';
import BandeauLive from '@/components/live/bandeau-live';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Circle, Lock } from 'lucide-react';

interface EtapeDeLEleve {
    id: number;
    numero: number;
    total: number;
    kind: 'exercice' | 'replay';
    exercise_id: number | null;
    live_session_id: number | null;
    url: string;
    titre: string;
    consigne: string | null;
    seuil_reussite: number | null;
    type: string;
    competence: string | null;
    statut: 'fait' | 'en_cours' | 'a_venir';
}
interface Parcours {
    total: number;
    faites: number;
    termine: boolean;
    etapes: EtapeDeLEleve[];
}

/** « Mon parcours » : les étapes préparées par le centre pour la classe de l'élève. */
export default function MonParcours({
    classe,
    parcours,
    devoirsEnAttente,
}: {
    classe: string | null;
    parcours: Parcours | null;
    devoirsEnAttente: number;
}) {
    const { flash } = usePage().props as { flash?: { success?: string } };

    return (
        <AppLayout>
            <Head title="Mon parcours" />
            <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Mon parcours</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {classe ? `Préparé par ton centre pour ta classe « ${classe} ».` : 'Préparé par ton centre pour ta classe.'}
                    </p>
                </div>

                {/* Les lives de sa classe : en cours, ou le prochain. */}
                <BandeauLive />

                {flash?.success && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}

                {devoirsEnAttente > 0 && (
                    <Link
                        href={route('devoirs.index')}
                        className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
                    >
                        <span>
                            Tu as {devoirsEnAttente} devoir{devoirsEnAttente > 1 ? 's' : ''} à faire : commence par là.
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                )}

                {!classe ? (
                    <div className="border-border text-muted-foreground flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm">
                        <Illustration src="/illustrations/etats/premiere-lecon.webp" alt="" size={64} className="mx-0 shrink-0" />
                        <p className="min-w-0 flex-1">
                            Tu n’es dans aucune classe pour le moment.{' '}
                            <Link href={route('center.join')} className="text-primary font-semibold hover:underline">
                                Rejoindre une classe
                            </Link>
                        </p>
                    </div>
                ) : !parcours || parcours.total === 0 ? (
                    <div className="border-border text-muted-foreground flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm">
                        <Illustration src="/illustrations/etats/carnet-vide.webp" alt="" size={64} className="mx-0 shrink-0" />
                        <p className="min-w-0 flex-1">
                            Ton centre n’a pas encore préparé le parcours de ta classe. Ton enseignant te donnera bientôt du travail.
                        </p>
                    </div>
                ) : (
                    <section aria-labelledby="etapes" className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 id="etapes" className="text-sm font-bold">
                                Étapes
                            </h2>
                            <span className="text-muted-foreground text-xs tabular-nums">
                                {parcours.faites}/{parcours.total} faite{parcours.faites > 1 ? 's' : ''}
                            </span>
                        </div>
                        {parcours.termine && (
                            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                                Tu as terminé ton parcours. Bravo ! Ton enseignant t’en préparera la suite.
                            </div>
                        )}
                        <ol className="space-y-2">
                            {parcours.etapes.map((etape) => {
                                const contenu = (
                                    <>
                                        <span className="shrink-0">
                                            {etape.statut === 'fait' ? (
                                                <CheckCircle2 size={20} className="text-emerald-600" aria-label="Faite" />
                                            ) : etape.statut === 'en_cours' ? (
                                                <Circle size={20} className="text-primary" aria-label="En cours" />
                                            ) : (
                                                <Lock size={18} className="text-muted-foreground" aria-label="À venir" />
                                            )}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="text-muted-foreground block text-xs">
                                                Étape {etape.numero} sur {etape.total}
                                                {etape.competence && ` · ${etape.competence}`}
                                            </span>
                                            <span className="block truncate text-sm font-bold">{etape.titre}</span>
                                            {etape.consigne && etape.statut === 'en_cours' && (
                                                <span className="mt-1 block text-xs">{etape.consigne}</span>
                                            )}
                                            {etape.seuil_reussite && etape.statut !== 'fait' && (
                                                <span className="text-muted-foreground mt-0.5 block text-xs">
                                                    À réussir à {etape.seuil_reussite} % au moins
                                                </span>
                                            )}
                                        </span>
                                        {etape.statut === 'en_cours' && <ArrowRight size={18} className="text-primary shrink-0" aria-hidden="true" />}
                                    </>
                                );
                                const classes = `flex items-center gap-3 rounded-xl border p-4 ${
                                    etape.statut === 'en_cours' ? 'border-primary/50 bg-primary/5' : 'border-border bg-card'
                                } ${etape.statut === 'a_venir' ? 'opacity-70' : ''}`;

                                // On refait une étape faite si on veut ; celle à venir attend son tour.
                                return (
                                    <li key={etape.id}>
                                        {etape.statut === 'a_venir' ? (
                                            <div className={classes}>{contenu}</div>
                                        ) : etape.kind === 'replay' ? (
                                            // Le replay part vers l'enregistrement (Drive, YouTube…) : lien classique, nouvel onglet.
                                            <a
                                                href={etape.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`${classes} hover:border-primary/40 transition`}
                                            >
                                                {contenu}
                                            </a>
                                        ) : (
                                            <Link href={etape.url} className={`${classes} hover:border-primary/40 transition`}>
                                                {contenu}
                                            </Link>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
