import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, AudioLines, BookOpen, ChevronRight, Headphones, Loader2, Mic, RotateCcw, Route as RouteIcon, Sparkles } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { LearningModePicker } from './learning-mode-picker';
import { Renard } from './renard';

export interface JourneyAction {
    kind: string;
    title: string;
    description: string;
    url: string;
    /** Pour l'élève d'un centre : le devoir à faire (kind « devoir »). */
    devoir?: { classe: string | null; echeance: string | null; en_retard: boolean; fait: number; total: number };
    /** Pour l'élève d'un centre au parcours créé par le centre : l'étape suivante (kind « etape »). */
    etape?: { classe: string | null; numero: number; total: number; competence: string | null; libelle: string };
}

/**
 * Le haut de l'accueil : le salut (renard + prénom + niveau), puis LA prochaine
 * action dans une seule grande carte dont le bouton est visible sans défiler
 * (il tombe vers 330 px sur un Pixel 7).
 */
export function DailyMission({
    action,
    name,
    level,
    serie = 0,
    seriePerdue = false,
}: {
    action: JourneyAction;
    reviewCount: number;
    name?: string;
    level?: string;
    serie?: number;
    seriePerdue?: boolean;
}) {
    const missionLabel =
        action.kind === 'exam'
            ? 'Ton prochain palier'
            : action.kind === 'remedial'
              ? 'Un point à consolider'
              : action.kind === 'practice'
                ? 'À toi de jouer'
                : action.kind === 'devoir'
                  ? 'Ton prochain devoir'
                  : action.kind === 'devoirs_finis'
                    ? 'Tes devoirs'
                    : action.kind === 'sans_classe'
                      ? 'Ton centre'
                      : action.kind === 'entrainement'
                        ? 'En attendant ton prochain devoir'
                        : action.kind === 'etape'
                          ? 'Ton parcours'
                          : action.kind === 'parcours_fini'
                            ? 'Ton parcours'
                            : 'Ta prochaine mission';
    // Un devoir s'ouvre sans attendre : ses exercices sont déjà écrits par l'enseignant.
    // Pareil pour une étape du parcours du centre : l'exercice existe déjà.
    const sansPreparation = ['devoir', 'devoirs_finis', 'sans_classe', 'etape', 'parcours_fini'].includes(action.kind);
    // Ouvrir une étape dont les exercices ne sont pas encore écrits demande une
    // trentaine de secondes : l'IA les rédige à la demande. Sans état visible, le
    // bouton restait muet tout ce temps et la séance paraissait ne pas démarrer.
    const [preparing, setPreparing] = useState(false);
    const actionLabel =
        action.kind === 'exam'
            ? 'Passer mon épreuve'
            : action.kind === 'onboarding'
              ? 'Créer mon parcours'
              : action.kind === 'devoir'
                ? 'Faire mon devoir'
                : action.kind === 'devoirs_finis'
                  ? 'Voir mes résultats'
                  : action.kind === 'sans_classe'
                    ? 'Entrer le code de ma classe'
                    : action.kind === 'entrainement'
                      ? 'M’entraîner'
                      : action.kind === 'etape'
                        ? 'Faire cette étape'
                        : action.kind === 'parcours_fini'
                          ? 'Voir mon parcours'
                          : 'Continuer ma séance';
    const devoir = action.devoir;
    const etape = action.etape;
    // Une seule ligne de repères sous le titre : la classe, l'échéance, l'avancée.
    // La consigne générique (« Complétez les exercices… ») ne s'affiche que
    // quand il n'y a pas ces repères, et sur une ligne au plus sur téléphone.
    const aDesReperes = Boolean(devoir || etape);
    return (
        <section className="mx-auto max-w-5xl px-4 pt-3 sm:pt-5" aria-labelledby="daily-mission-title">
            <header className="mb-2 flex min-h-12 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    {/* Le renard salue (ou fete la serie en cours). */}
                    <Renard pose={serie > 0 ? 'serie' : 'welcome'} size={44} decoratif className="mx-0 h-11 w-11 shrink-0 drop-shadow-none" />
                    <p className="min-w-0 truncate text-xl font-bold tracking-tight">
                        Bonjour{name ? `, ${name.split(' ')[0]}` : ''} <span className="text-primary-texte">!</span>
                    </p>
                </div>
                {/* Le niveau mene a la fiche CECRL, ouverte sur ce niveau. */}
                {level && (
                    <Link
                        href={`${route('niveaux')}#${level}`}
                        className="border-primary/25 bg-primary/5 text-primary-texte hover:bg-primary/10 inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-sm font-bold"
                        aria-label={`Niveau ${level} : voir ce que ce niveau veut dire`}
                    >
                        Niveau {level}
                    </Link>
                )}
            </header>
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#193b67] via-[#173458] to-[#14243e] p-4 text-white sm:p-6">
                <div className="flex items-start gap-3 sm:gap-7">
                    <div className="min-w-0 flex-1">
                        <p className="mb-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-100">
                            <Sparkles size={14} aria-hidden="true" />
                            {missionLabel}
                        </p>
                        <h1 id="daily-mission-title" className="text-xl leading-snug font-extrabold tracking-tight text-white sm:text-3xl">
                            {action.title}
                        </h1>
                        {action.description && (
                            <p className={`mt-1 text-sm leading-snug text-blue-100/90 ${aDesReperes ? 'hidden sm:block' : 'line-clamp-2'}`}>
                                {action.description}
                            </p>
                        )}
                        {devoir && (
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-semibold text-blue-50">
                                {devoir.echeance && (
                                    <span className={devoir.en_retard ? 'rounded-full bg-rose-500/30 px-2 text-rose-50' : ''}>{devoir.echeance}</span>
                                )}
                                <span>
                                    {devoir.echeance && (
                                        <span aria-hidden="true" className="mr-1.5">
                                            ·
                                        </span>
                                    )}
                                    {devoir.fait}/{devoir.total} exercice{devoir.total > 1 ? 's' : ''}
                                </span>
                                {devoir.classe && <span className="w-full truncate font-medium text-blue-100/90">Classe « {devoir.classe} »</span>}
                            </p>
                        )}
                        {etape && (
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-semibold text-blue-50">
                                <span>{etape.libelle}</span>
                                {etape.classe && <span className="w-full truncate font-medium text-blue-100/90">Classe « {etape.classe} »</span>}
                            </p>
                        )}
                    </div>
                    {/* Serie retombee a zero : il console. Sinon il encourage. */}
                    <Renard
                        pose={serie === 0 && seriePerdue ? 'serie-perdue' : 'encourage'}
                        size={120}
                        decoratif
                        className="mx-0 h-20 w-16 shrink-0 sm:h-24 sm:w-20"
                    />
                </div>
                <Link
                    href={action.url}
                    onStart={() => setPreparing(!sansPreparation)}
                    onFinish={() => setPreparing(false)}
                    aria-busy={preparing}
                    aria-live="polite"
                    data-action-principale
                    className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-base font-bold text-[#193b67] transition hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white aria-busy:pointer-events-none aria-busy:opacity-80 sm:inline-flex sm:w-auto sm:px-6"
                >
                    {preparing ? (
                        <>
                            Préparation de ta séance… <Loader2 size={18} aria-hidden="true" className="animate-spin" />
                        </>
                    ) : (
                        <>
                            {actionLabel} <ArrowRight size={18} aria-hidden="true" />
                        </>
                    )}
                </Link>
                {preparing && (
                    <p className="mt-2 text-[13px] text-blue-100/90">
                        Tes exercices sont en cours d’écriture, cela peut prendre une trentaine de secondes.
                    </p>
                )}
            </div>
        </section>
    );
}

/** Une ligne de liste dense (56 px) : pastille d'icône, titre, sous-titre, chevron. */
export function LigneAccueil({
    href,
    icone,
    teinte,
    titre,
    detail,
    fin,
}: {
    href: string;
    icone: ReactNode;
    teinte: string;
    titre: ReactNode;
    detail?: ReactNode;
    fin?: ReactNode;
}) {
    return (
        <li>
            <Link
                href={href}
                className="hover:bg-accent focus-visible:outline-primary flex min-h-14 items-center gap-3 px-3 py-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${teinte}`} aria-hidden="true">
                    {icone}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="text-foreground block truncate text-[15px] font-semibold">{titre}</span>
                    {detail && <span className="text-muted-foreground block truncate text-[13px]">{detail}</span>}
                </span>
                {fin}
                <ChevronRight size={18} aria-hidden="true" className="text-muted-foreground shrink-0" />
            </Link>
        </li>
    );
}

export function MissionExtras({
    reviewCount,
    dueErrorsCount = 0,
    centreSeul = false,
}: {
    reviewCount: number;
    dueErrorsCount?: number;
    centreSeul?: boolean;
}) {
    const available = usePage().props.practiceAvailability as { speaking: boolean; listening: boolean } | undefined;
    return (
        <section aria-labelledby="a-ton-rythme" className="space-y-2">
            <div className="flex items-baseline justify-between px-1">
                <h2 id="a-ton-rythme" className="text-sm font-bold">
                    À ton rythme
                </h2>
                <span className="text-muted-foreground text-xs">Facultatif</span>
            </div>
            <ul className="divide-border/70 border-border/70 bg-card divide-y overflow-hidden rounded-2xl border">
                {/* Reprendre ses erreurs est le geste qui fait le plus progresser,
                et celui qu'on saute le plus souvent. */}
                <LigneAccueil
                    href="/errors"
                    teinte="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                    icone={<RotateCcw size={18} />}
                    titre="Reprendre mes erreurs"
                    detail={dueErrorsCount > 0 ? `${dueErrorsCount} à revoir` : 'Rien à revoir pour l’instant'}
                />
                <LigneAccueil
                    href={reviewCount > 0 ? route('dictionary.review_page') : route('dictionary.index')}
                    teinte="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                    icone={<BookOpen size={18} />}
                    titre={reviewCount > 0 ? 'Réviser mes mots' : 'Mes mots'}
                    detail={reviewCount > 0 ? `${Math.min(reviewCount, 5)} mots à retrouver` : 'Tes mots et exemples'}
                />
                {/* Le centre qui crée le parcours de ses classes ferme la pratique libre :
                les liens de pratique menaient à une page fermée. */}
                {centreSeul ? (
                    <LigneAccueil
                        href={route('parcours.index')}
                        teinte="bg-primary/10 text-primary-texte"
                        icone={<RouteIcon size={18} />}
                        titre="Mon parcours"
                        detail="Les étapes de ta classe"
                    />
                ) : (
                    <>
                        {available?.speaking && (
                            <LigneAccueil
                                href={route('practice.skill', 'speaking')}
                                teinte="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                icone={<Mic size={18} />}
                                titre="Pratiquer à l’oral"
                                detail="Parler et être corrigé"
                            />
                        )}
                        {available?.listening && (
                            <LigneAccueil
                                href={route('practice.skill', 'listening')}
                                teinte="bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                                icone={<AudioLines size={18} />}
                                titre="Comprendre un audio"
                                detail="Écouter et répondre"
                            />
                        )}
                        <LigneAccueil
                            href={route('practice.index')}
                            teinte="bg-primary/10 text-primary-texte"
                            icone={<Headphones size={18} />}
                            titre="Pratique libre"
                            detail="Choisir un exercice"
                        />
                    </>
                )}
                {/* Le choix « Dans mon parcours, autoriser » ne règle rien pour le centre seul. */}
                {!centreSeul && (
                    <li>
                        <LearningModePicker />
                    </li>
                )}
            </ul>
        </section>
    );
}
