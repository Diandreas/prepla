import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, usePage } from '@inertiajs/react';
import type { TFunction } from 'i18next';
import {
    ArrowLeft,
    BookA,
    CheckCircle2,
    ChevronRight,
    Circle,
    CircleDot,
    Clock,
    File,
    FileText,
    Headphones,
    Link2,
    ListChecks,
    Lock,
    Mic,
    PenLine,
    Play,
    PlayCircle,
    StickyNote,
    Target,
    Video,
    type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LIBELLES } from './seance';

export interface SeanceDuParcours {
    id: number;
    titre: string;
    description: string | null;
    obligatoire: boolean;
    duree_minutes: number | null;
    types: string[];
    nb_blocs: number;
    limite_at: string | null;
    finie: boolean;
    ouverte: boolean;
    raison: { code: 'debut' | 'date' | 'completion' | 'quiz'; valeur: string; seuil: number | null } | null;
    score: number | null;
    blocs_faits: number;
    en_retard: boolean;
}
export interface ParcoursEleve {
    id: number;
    titre: string;
    description: string | null;
    total: number;
    finies: number;
    termine: boolean;
    prochaine: SeanceDuParcours | null;
    modules: { id: number; titre: string; description: string | null; finies: number; total: number; seances: SeanceDuParcours[] }[];
}

/** Une icone par type de bloc, pour resumer une seance sans phrase. */
export const ICONES: Record<string, LucideIcon> = {
    consigne: StickyNote,
    texte: FileText,
    vocabulaire: BookA,
    video: PlayCircle,
    audio: Headphones,
    audio_texte: Headphones,
    document: File,
    exercice: Target,
    quiz: ListChecks,
    ecrit: PenLine,
    oral: Mic,
    lien: Link2,
    live: Video,
};

/** 3 ou 4 icones de types, puis « +N ». */
export function IconesTypes({ types, max = 4 }: { types: string[]; max?: number }) {
    const { t } = useTranslation();
    const montres = types.length > max ? types.slice(0, max - 1) : types;
    const reste = types.length - montres.length;
    return (
        <span
            className="inline-flex shrink-0 items-center gap-1"
            title={types
                .map((ty) => (ty === 'audio_texte' ? t('courses.type.audio_text', 'audio + texte') : t(`courses.type.${ty}`, LIBELLES[ty] ?? ty)))
                .join(', ')}
        >
            {montres.map((ty, i) => {
                const Icone = ICONES[ty] ?? Circle;
                return <Icone key={i} className="size-3.5" aria-hidden="true" />;
            })}
            {reste > 0 && <span className="text-xs font-medium">+{reste}</span>}
        </span>
    );
}

export function raisonCadenas(s: SeanceDuParcours, t: TFunction): string | null {
    if (!s.raison) return null;
    const date = (v: string) => new Date(v).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    switch (s.raison.code) {
        case 'debut':
        case 'date':
            return t('courses.lock_date', 'Disponible le {{date}}', { date: date(s.raison.valeur) });
        case 'completion':
            return t('courses.lock_completion', 'Termine d’abord « {{titre}} »', { titre: s.raison.valeur });
        case 'quiz':
            return t('courses.lock_quiz', 'Obtiens {{n}} % aux quiz de « {{titre}} »', { n: s.raison.seuil, titre: s.raison.valeur });
    }
}

export function ProchainCours({ parcours }: { parcours: ParcoursEleve }) {
    const { t } = useTranslation();
    const p = parcours.prochaine;
    if (!p) return null;
    return (
        <Link
            href={`/mes-cours/seances/${p.id}`}
            className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2.5 transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20" aria-hidden="true">
                <Play className="size-5" fill="currentColor" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-xs opacity-85">
                    {t('courses.next_lesson', 'Prochain cours')}
                    {p.duree_minutes ? ` · ${t('courses.minutes', '{{n}} min', { n: p.duree_minutes })}` : ''}
                </span>
                <span className="block truncate text-[15px] font-semibold">{p.titre}</span>
            </span>
            <span className="text-primary shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-semibold">
                {p.blocs_faits > 0 ? t('courses.resume', 'Reprendre') : t('courses.start', 'Commencer')}
            </span>
        </Link>
    );
}

/** Une seance sur une ligne : statut, titre, icones de types, duree, chevron. */
function LigneSeance({ s }: { s: SeanceDuParcours }) {
    const { t } = useTranslation();
    const cadenas = !s.ouverte ? raisonCadenas(s, t) : null;
    const contenu = (
        <>
            {s.finie ? (
                <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label={t('courses.done', 'Fait')} />
            ) : s.ouverte && s.blocs_faits > 0 ? (
                // Seance commencee : un point au centre distingue « en cours » de « pas commencee ».
                <CircleDot className="text-primary size-5 shrink-0" aria-label={t('courses.in_progress', 'En cours')} />
            ) : s.ouverte ? (
                <Circle className="text-primary size-5 shrink-0" aria-hidden="true" />
            ) : (
                <Lock className="text-muted-foreground size-5 shrink-0" aria-label={t('courses.locked', 'Verrouillée')} />
            )}
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                    <span className="truncate text-[15px] font-medium">{s.titre}</span>
                    {!s.obligatoire && (
                        <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-1.5 py-0.5 text-xs">
                            {t('courses.optional', 'Facultatif')}
                        </span>
                    )}
                </span>
                <span className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-xs">
                    {cadenas ? (
                        <span className="truncate">{cadenas}</span>
                    ) : (
                        <>
                            <IconesTypes types={s.types} />
                            {s.duree_minutes ? <span className="shrink-0">· {t('courses.minutes', '{{n}} min', { n: s.duree_minutes })}</span> : null}
                            {s.score !== null && <span className="shrink-0">· {s.score} %</span>}
                            {s.limite_at && !s.finie && (
                                <span className={`inline-flex min-w-0 items-center gap-1 ${s.en_retard ? 'text-destructive' : ''}`}>
                                    · <Clock className="size-3 shrink-0" aria-hidden="true" />
                                    <span className="truncate">
                                        {t('courses.deadline', 'À faire avant le {{date}}', { date: new Date(s.limite_at).toLocaleDateString() })}
                                    </span>
                                </span>
                            )}
                        </>
                    )}
                </span>
            </span>
            {s.ouverte && <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />}
        </>
    );
    return (
        <li>
            {s.ouverte ? (
                <Link
                    href={`/mes-cours/seances/${s.id}`}
                    className="hover:bg-muted/50 focus-visible:bg-muted/50 flex min-h-14 items-center gap-3 px-3 py-2 transition-colors focus-visible:outline-none"
                >
                    {contenu}
                </Link>
            ) : (
                <div className="flex min-h-14 items-center gap-3 px-3 py-2 opacity-75">{contenu}</div>
            )}
        </li>
    );
}

export default function Parcours({ parcours }: { parcours: ParcoursEleve }) {
    const { t } = useTranslation();
    const { flash } = usePage().props as { flash?: { error?: string } };
    const pct = parcours.total ? Math.round((parcours.finies / parcours.total) * 100) : 0;

    return (
        <AppLayout>
            <Head title={parcours.titre} />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-2 pb-4 md:p-6">
                <header>
                    <div className="flex items-center gap-1">
                        <Link
                            href="/mes-cours"
                            aria-label={t('courses.my_courses', 'Mes cours')}
                            title={t('courses.my_courses', 'Mes cours')}
                            className="text-muted-foreground hover:bg-muted hover:text-foreground -ml-3 grid size-11 shrink-0 place-items-center rounded-full transition-colors"
                        >
                            <ArrowLeft className="size-5" />
                        </Link>
                        <h1 className="min-w-0 flex-1 truncate text-xl font-bold tracking-tight">{parcours.titre}</h1>
                    </div>
                    {parcours.description && <p className="text-muted-foreground line-clamp-2 text-sm">{parcours.description}</p>}
                    <div className="mt-2 flex items-center gap-3">
                        <div
                            className="bg-primary/15 dark:bg-foreground/20 h-1.5 flex-1 overflow-hidden rounded-full"
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={t('courses.sessions_done', '{{done}} / {{total}} séances terminées', {
                                done: parcours.finies,
                                total: parcours.total,
                            })}
                        >
                            <div className="bg-primary h-full rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-muted-foreground shrink-0 text-xs font-medium tabular-nums">
                            {parcours.finies}/{parcours.total}
                        </span>
                    </div>
                </header>

                {flash?.error && (
                    <div
                        className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
                        role="alert"
                    >
                        {flash.error}
                    </div>
                )}

                {parcours.termine ? (
                    // A la place du « Prochain cours » : le renard fete le parcours fini.
                    <div
                        className="flex min-h-16 items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 py-1.5 pr-3 pl-1.5 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                        role="status"
                    >
                        <Renard pose="bravo" size={64} decoratif className="mx-0 shrink-0 drop-shadow-none" />
                        <div className="min-w-0 flex-1 py-1.5">
                            <p className="text-[15px] font-semibold">{t('courses.path_done_title', 'Bravo, parcours terminé !')}</p>
                            <p className="text-xs opacity-85">
                                {t('courses.path_done_text', 'Tu as fait toutes les séances. Tu peux les revoir quand tu veux.')}
                            </p>
                        </div>
                    </div>
                ) : (
                    <ProchainCours parcours={parcours} />
                )}

                {parcours.modules.map((m) => (
                    <section key={m.id} aria-labelledby={`module-${m.id}`}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-2 px-1">
                            <h2 id={`module-${m.id}`} className="min-w-0 truncate text-base font-semibold">
                                {m.titre}
                            </h2>
                            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                                {m.finies}/{m.total}
                            </span>
                        </div>
                        {m.description && <p className="text-muted-foreground mb-1.5 line-clamp-2 px-1 text-sm">{m.description}</p>}
                        <ul className="bg-card divide-y overflow-hidden rounded-xl border">
                            {m.seances.map((s) => (
                                <LigneSeance key={s.id} s={s} />
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </AppLayout>
    );
}
