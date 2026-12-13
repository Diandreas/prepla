import { Renard } from '@/components/renard';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { appel } from '@/lib/cours-api';
import { instanceCourante } from '@/lib/instance';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Download, ExternalLink, Eye, EyeOff, Lock, Mic, RotateCw, Square, Video, X } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Etat {
    fait: boolean;
    score: number | null;
    ecoutes: number;
    pourcentage_vu: number;
    reponse: any;
    correction: { statut: string | null; ia: any; commentaire: string | null; note: number | null } | null;
}
export interface BlocEleve {
    id: number;
    type: string;
    titre: string | null;
    obligatoire: boolean;
    contenu: any;
    etat: Etat | null;
}
interface Props {
    apercu: boolean;
    parcours: { id: number; titre: string };
    seance: { id: number; titre: string; description: string | null; duree_minutes: number | null; blocs_ordre_impose: boolean };
    blocs: BlocEleve[];
    retourUrl: string;
    /** La seance suivante du parcours si elle est ouverte (rechargee a l'ecran de fin) ; null en apercu. */
    suivanteUrl?: string | null;
}

const ETAT_VIDE: Etat = { fait: false, score: null, ecoutes: 0, pourcentage_vu: 0, reponse: null, correction: null };

/* Blocs « a lire » : le bouton du bas enregistre l'etape puis avance.
   Blocs a lien : le bouton du bas est l'action (ouvrir, rejoindre).
   Les autres (quiz, ecrit, oral) gardent leur bouton dans le contenu. */
const A_LIRE = ['consigne', 'texte', 'vocabulaire', 'video', 'audio', 'document'];

/** Video televersee (hors Drive) : validee au pourcentage vu, envoye au serveur. */
const videoFichier = (b: BlocEleve | undefined) =>
    b?.type === 'video' && b.contenu?.source === 'media' && Boolean(b.contenu?.media) && !b.contenu?.media?.drive;

/** Video integree (YouTube, Vimeo, Drive) : on ne mesure pas le visionnage, on attend la part de la duree demandee. */
const attenteVideo = (b: BlocEleve | undefined) =>
    b?.type === 'video' && !videoFichier(b) ? Math.round(((b.contenu?.duree_secondes ?? 0) * (b.contenu?.seuil_visionnage ?? 0)) / 100) : 0;

/** Le lecteur de seance : plein ecran, bloc par bloc, completion enregistree, reprise au premier bloc non fait. */
export default function Seance({ apercu, parcours, seance, blocs, retourUrl, suivanteUrl = null }: Props) {
    const { t } = useTranslation();
    const [etats, setEtats] = useState<Record<number, Etat>>(() => Object.fromEntries(blocs.map((b) => [b.id, b.etat ?? ETAT_VIDE])));
    const premierNonFait = blocs.findIndex((b) => !(b.etat?.fait ?? false));
    const [index, setIndex] = useState(premierNonFait === -1 ? 0 : premierNonFait);
    const [erreur, setErreur] = useState<string | null>(null);
    const [envoi, setEnvoi] = useState(false);
    // Ecran de fin : la seance est terminee, on fete avant de repartir.
    const [terminee, setTerminee] = useState(false);
    // Compte a rebours de la video integree, remonte ici pour piloter le bouton du bas.
    const [reste, setReste] = useState(() => attenteVideo(blocs[index]));

    const bloc = blocs[index];
    const majEtat = (id: number, partiel: Partial<Etat>) => setEtats((e) => ({ ...e, [id]: { ...(e[id] ?? ETAT_VIDE), ...partiel } }));

    useEffect(() => {
        if (reste <= 0) return;
        const id = window.setTimeout(() => setReste((r) => r - 1), 1000);
        return () => window.clearTimeout(id);
    }, [reste]);

    // Chaque etape s'ouvre en haut de l'ecran.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [index]);

    /** Envoie une action ; en apercu, rien ne part au serveur. */
    const envoyer = async (b: BlocEleve, corps: Record<string, unknown> | FormData): Promise<any> => {
        setErreur(null);
        if (apercu) {
            const action = corps instanceof FormData ? corps.get('action') : corps.action;
            const r = { fait: action !== 'ecoute', ecoutes: (etats[b.id]?.ecoutes ?? 0) + (action === 'ecoute' ? 1 : 0) };
            majEtat(b.id, r);
            return r;
        }
        try {
            const r = await appel<any>(`/mes-cours/blocs/${b.id}`, 'POST', corps);
            majEtat(b.id, {
                fait: r.fait,
                score: r.score,
                ecoutes: r.ecoutes,
                pourcentage_vu: r.pourcentage_vu,
                ...(r.correction ? { correction: r.correction } : {}),
            });
            return r;
        } catch (e) {
            setErreur((e as Error).message);
            return null;
        }
    };

    const accessibleSelon = (i: number, e: Record<number, Etat>) =>
        !seance.blocs_ordre_impose || blocs.slice(0, i).every((b) => !b.obligatoire || e[b.id]?.fait);
    const accessible = (i: number) => accessibleSelon(i, etats);
    const finie = blocs.filter((b) => b.obligatoire).every((b) => etats[b.id]?.fait);

    const aller = (i: number) => {
        setErreur(null);
        // Depuis l'ecran de fin, toucher une etape du haut la rouvre.
        setTerminee(false);
        setReste(attenteVideo(blocs[i]));
        setIndex(i);
    };
    const dernier = index === blocs.length - 1;
    /** L'ecran de fin ; la seance suivante a pu s'ouvrir a l'instant : on recharge son adresse. */
    const terminer = () => {
        setErreur(null);
        setTerminee(true);
        window.scrollTo(0, 0);
        if (!apercu) router.reload({ only: ['suivanteUrl'] });
    };
    const suivant = () => (dernier ? (finie ? terminer() : router.visit(retourUrl)) : aller(index + 1));

    /** Enregistre l'etape « a lire » puis avance, seulement si l'enregistrement a reussi. */
    const validerPuisAvancer = async () => {
        setEnvoi(true);
        const r = await envoyer(bloc, { action: 'terminer' });
        setEnvoi(false);
        if (!r) return;
        // L'etat renvoye, pas celui du rendu en cours (pas encore mis a jour).
        const apres = { ...etats, [bloc.id]: { ...(etats[bloc.id] ?? ETAT_VIDE), fait: Boolean(r.fait) } };
        if (dernier) {
            if (blocs.every((b) => !b.obligatoire || apres[b.id]?.fait)) terminer();
            else router.visit(retourUrl);
        } else if (accessibleSelon(index + 1, apres)) aller(index + 1);
    };

    const enTete = apercu ? 'pt-[calc(5.5rem+env(safe-area-inset-top))]' : 'pt-[calc(4rem+env(safe-area-inset-top))]';

    return (
        <AppLayout focusMode>
            <Head title={seance.titre} />

            {/* ── Barre de seance : fermer, titre, « 3/8 », progression segmentee ── */}
            <header className="border-border/70 bg-background/90 fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
                {apercu && (
                    <p className="flex h-6 items-center justify-center gap-1.5 bg-amber-100 px-3 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                        <Eye className="size-3.5 shrink-0" />{' '}
                        <span className="truncate">{t('courses.preview_short', 'Aperçu élève : rien n’est enregistré')}</span>
                    </p>
                )}
                <div className="mx-auto flex h-11 max-w-[720px] items-center gap-1 px-1 md:px-0">
                    <Link
                        href={retourUrl}
                        aria-label={apercu ? t('courses.close_preview', 'Fermer l’aperçu') : t('courses.back_to_path', 'Retour au parcours')}
                        title={parcours.titre}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring relative z-10 grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </Link>
                    <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{seance.titre}</h1>
                    {blocs.length > 0 && (
                        <span className="text-muted-foreground shrink-0 px-2 text-[13px] font-medium tabular-nums">
                            {terminee ? blocs.filter((b) => etats[b.id]?.fait).length : index + 1}/{blocs.length}
                        </span>
                    )}
                </div>
                {blocs.length > 0 && (
                    <ol className="mx-auto -mt-1 flex max-w-[720px] gap-1 px-3 md:px-0" aria-label={t('courses.steps', 'Étapes de la séance')}>
                        {blocs.map((b, i) => {
                            const ouvert = accessible(i);
                            const fait = etats[b.id]?.fait;
                            const nom = b.titre || t(`courses.type.${b.type}`, LIBELLES[b.type] ?? b.type);
                            return (
                                <li key={b.id} className="flex-1">
                                    <button
                                        type="button"
                                        disabled={!ouvert}
                                        onClick={() => aller(i)}
                                        aria-current={i === index && !terminee ? 'step' : undefined}
                                        aria-label={`${t('courses.step_n', 'Étape {{n}}', { n: i + 1 })} : ${nom}${fait ? ` (${t('courses.done', 'Fait')})` : ''}${!ouvert ? ` (${t('courses.locked', 'Verrouillée')})` : ''}`}
                                        title={nom}
                                        className="relative flex h-6 w-full items-center after:absolute after:inset-x-0 after:-top-3.5 after:-bottom-1.5 after:content-[''] disabled:cursor-not-allowed"
                                    >
                                        <span
                                            className={`block h-1 w-full rounded-full transition-colors ${i === index && !terminee ? 'bg-primary' : fait ? 'bg-emerald-500' : ouvert ? 'bg-muted-foreground/25' : 'bg-muted-foreground/10'}`}
                                        />
                                        {!ouvert && (
                                            <Lock
                                                className="bg-background text-muted-foreground absolute top-1/2 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </header>

            <main className={`mx-auto w-full max-w-[720px] ${enTete} pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pt-24`}>
                {terminee ? (
                    <FinDeSeance blocs={blocs} etats={etats} />
                ) : blocs.length === 0 ? (
                    <p className="text-muted-foreground px-4 pt-3 text-sm">{t('courses.empty_session', 'Cette séance est vide pour le moment.')}</p>
                ) : (
                    <section
                        className="animate-in fade-in slide-in-from-right-2 md:bg-card px-4 pt-3 duration-200 motion-reduce:animate-none md:rounded-xl md:border md:p-6"
                        key={bloc.id}
                        aria-labelledby={`bloc-${bloc.id}`}
                    >
                        <div className={`flex items-start gap-2 ${bloc.type === 'texte' ? 'mb-1.5' : 'mb-3'}`}>
                            {/* Bloc texte : son contenu a deja son vrai titre (h2) ; le titre de bloc devient un sur-titre. */}
                            <h2
                                id={`bloc-${bloc.id}`}
                                className={
                                    bloc.type === 'texte'
                                        ? 'text-muted-foreground min-w-0 flex-1 text-xs leading-5 font-semibold tracking-wide uppercase'
                                        : 'min-w-0 flex-1 text-[17px] leading-snug font-semibold'
                                }
                            >
                                {bloc.titre || t(`courses.type.${bloc.type}`, LIBELLES[bloc.type] ?? bloc.type)}
                            </h2>
                            {etats[bloc.id]?.fait ? (
                                <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                    <Check className="size-3" aria-hidden="true" /> {t('courses.done', 'Fait')}
                                </span>
                            ) : !bloc.obligatoire ? (
                                <span className="bg-muted text-muted-foreground mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs">
                                    {t('courses.optional', 'Facultatif')}
                                </span>
                            ) : null}
                        </div>
                        <LecteurBloc bloc={bloc} etat={etats[bloc.id] ?? ETAT_VIDE} envoyer={envoyer} apercu={apercu} />
                    </section>
                )}
            </main>

            {/* ── Barre d'action, collee en bas, hors de la section animee (un parent
                transforme deviendrait le repere du position:fixed). ── */}
            {terminee ? (
                <BarreFin suivanteUrl={suivanteUrl} retourUrl={retourUrl} revoir={() => aller(0)} />
            ) : (
                blocs.length > 0 && (
                    <BarreAction
                        bloc={bloc}
                        etat={etats[bloc.id] ?? ETAT_VIDE}
                        apercu={apercu}
                        index={index}
                        dernier={dernier}
                        finie={finie}
                        suivantOuvert={dernier || accessible(index + 1)}
                        reste={reste}
                        envoi={envoi}
                        erreur={erreur}
                        precedent={() => aller(index - 1)}
                        suivant={suivant}
                        valider={validerPuisAvancer}
                        envoyer={envoyer}
                    />
                )
            )}
        </AppLayout>
    );
}

export const LIBELLES: Record<string, string> = {
    texte: 'Texte',
    video: 'Vidéo',
    audio: 'Audio',
    document: 'Document',
    exercice: 'Exercice',
    quiz: 'Quiz',
    ecrit: 'Production écrite',
    oral: 'Production orale',
    vocabulaire: 'Vocabulaire',
    lien: 'Lien',
    consigne: 'Consigne',
    live: 'Séance live',
};

type Envoyer = (b: BlocEleve, corps: Record<string, unknown> | FormData) => Promise<any>;

/** Le seul bouton principal de l'ecran, avec Precedent en icone a gauche. */
function BarreAction({
    bloc,
    etat,
    apercu,
    index,
    dernier,
    finie,
    suivantOuvert,
    reste,
    envoi,
    erreur,
    precedent,
    suivant,
    valider,
    envoyer,
}: {
    bloc: BlocEleve;
    etat: Etat;
    apercu: boolean;
    index: number;
    dernier: boolean;
    finie: boolean;
    suivantOuvert: boolean;
    reste: number;
    envoi: boolean;
    erreur: string | null;
    precedent: () => void;
    suivant: () => void;
    valider: () => void;
    envoyer: Envoyer;
}) {
    const { t } = useTranslation();
    const c = bloc.contenu ?? {};
    const principal = 'h-12 min-w-0 flex-1 rounded-xl text-base font-semibold [&_svg]:size-5';
    const libelleSuivant = dernier
        ? finie
            ? t('courses.finish', 'Terminer')
            : t('courses.back_to_path', 'Retour au parcours')
        : t('courses.next', 'Suivant');
    const flecheSuivant = dernier ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />;
    // Bouton « passer » en icone : blocs a lien encore non faits, et video en
    // attente (sans lui, une video facultative bloquait l'etape suivante).
    let passer = false;
    const libellePasser = dernier
        ? finie
            ? t('courses.skip_and_finish', 'Passer et terminer la séance')
            : t('courses.skip_to_path', 'Passer et revenir au parcours')
        : t('courses.skip_step', 'Passer cette étape');

    let bouton: ReactNode;
    const boutonSuivant = (secondaire = false, raison?: string) => (
        <Button variant={secondaire ? 'secondary' : 'default'} className={principal} disabled={!suivantOuvert} onClick={suivant}>
            {!suivantOuvert && <Lock aria-hidden="true" />}
            <span className="flex min-w-0 flex-col items-center leading-tight">
                <span className="truncate">{libelleSuivant}</span>
                {!suivantOuvert && raison && <span className="truncate text-xs font-normal">{raison}</span>}
            </span>
            {suivantOuvert && flecheSuivant}
        </Button>
    );

    if (A_LIRE.includes(bloc.type) && !etat.fait) {
        const fichier = videoFichier(bloc);
        const seuil: number = c.seuil_visionnage ?? 0;
        if (fichier && seuil > 0) {
            // Validee par le serveur au pourcentage vu : le bouton s'ouvre quand le bloc est fait.
            passer = suivantOuvert;
            bouton = (
                <Button className={principal} disabled>
                    <span className="truncate">{t('courses.watch_needed', 'Regarde {{n}} % de la vidéo', { n: seuil })}</span>
                </Button>
            );
        } else if (bloc.type === 'video' && reste > 0) {
            passer = suivantOuvert;
            bouton = (
                <Button className={principal} disabled>
                    <span className="truncate">{t('courses.wait_seconds', 'Encore {{n}} s', { n: reste })}</span>
                </Button>
            );
        } else {
            const libelles: Record<string, string> = {
                consigne: t('courses.understood', 'Compris'),
                texte: t('courses.read_done', 'J’ai lu'),
                vocabulaire: t('courses.revised', 'J’ai révisé ces mots'),
                video: t('courses.watched', 'J’ai regardé la vidéo'),
                audio: t('courses.listened', 'J’ai écouté'),
                document: t('courses.mark_done', 'J’ai terminé'),
            };
            bouton = (
                <Button className={principal} disabled={envoi} onClick={valider}>
                    <span className="truncate">{libelles[bloc.type]}</span>
                    {dernier ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                </Button>
            );
        }
    } else if (bloc.type === 'exercice' && !etat.fait && c.exercise_id && !apercu) {
        passer = suivantOuvert;
        bouton = (
            <Button asChild className={principal}>
                <Link href={route('exercise.show', c.exercise_id)}>
                    <span className="truncate">{t('courses.do_exercise', 'Faire l’exercice')}</span> <ArrowRight aria-hidden="true" />
                </Link>
            </Button>
        );
    } else if ((bloc.type === 'lien' || bloc.type === 'live') && !etat.fait && c.url) {
        passer = suivantOuvert;
        bouton = (
            <Button asChild className={principal}>
                <a href={c.url} target="_blank" rel="noopener noreferrer" onClick={() => envoyer(bloc, { action: 'terminer' })}>
                    {bloc.type === 'live' ? <Video aria-hidden="true" /> : <ExternalLink aria-hidden="true" />}
                    <span className="truncate">
                        {bloc.type === 'live' ? t('courses.join_live', 'Rejoindre la séance live') : t('courses.open_link', 'Ouvrir le lien')}
                    </span>
                </a>
            </Button>
        );
    } else if (['quiz', 'ecrit', 'oral'].includes(bloc.type) && !etat.fait) {
        // Le bouton Verifier / Envoyer du contenu reste l'action principale : Suivant passe en secondaire.
        bouton = boutonSuivant(true, t('courses.finish_step_first', 'Termine cette étape pour continuer'));
    } else {
        bouton = boutonSuivant();
    }

    return (
        <nav
            className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
            aria-label={t('courses.step_actions', 'Actions de l’étape')}
        >
            {erreur && (
                <p className="text-destructive mx-auto max-w-[720px] px-4 pt-2 text-sm" role="alert">
                    {erreur}
                </p>
            )}
            <div className="mx-auto flex max-w-[720px] items-center gap-2 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
                <Button
                    variant="outline"
                    size="icon"
                    className="size-12 shrink-0 rounded-xl [&_svg]:size-5"
                    disabled={index === 0}
                    onClick={precedent}
                    aria-label={t('courses.previous', 'Précédent')}
                    title={t('courses.previous', 'Précédent')}
                >
                    <ArrowLeft aria-hidden="true" />
                </Button>
                {bouton}
                {passer && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-12 shrink-0 rounded-xl [&_svg]:size-5"
                        onClick={suivant}
                        aria-label={libellePasser}
                        title={libellePasser}
                    >
                        {/* Au dernier bloc, passer termine la seance (ou ramene au parcours) : le libelle le dit. */}
                        <ArrowRight aria-hidden="true" />
                    </Button>
                )}
            </div>
        </nav>
    );
}

/** L'ecran de fin : le renard fete la seance, un resume court, puis la suite. */
function FinDeSeance({ blocs, etats }: { blocs: BlocEleve[]; etats: Record<number, Etat> }) {
    const { t } = useTranslation();
    const faites = blocs.filter((b) => etats[b.id]?.fait).length;
    const scores = blocs
        .filter((b) => b.type === 'quiz')
        .map((b) => etats[b.id]?.score)
        .filter((n): n is number => n !== null && n !== undefined);
    const score = scores.length ? Math.round(scores.reduce((a, n) => a + n, 0) / scores.length) : null;
    return (
        <section
            className="animate-in fade-in zoom-in-95 flex flex-col items-center px-4 pt-6 text-center duration-300 motion-reduce:animate-none md:pt-10"
            aria-labelledby="fin-seance"
            aria-live="polite"
        >
            {instanceCourante().mascotte ? (
                <Renard pose="lecon-finie" size={150} decoratif />
            ) : (
                <CheckCircle2 className="size-16 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            )}
            <h2 id="fin-seance" className="mt-3 text-2xl font-bold tracking-tight">
                {t('courses.session_done_title', 'Séance terminée !')}
            </h2>
            <p className="text-muted-foreground mt-1 text-[15px]">{t('courses.session_done_text', 'Beau travail ! Continue comme ça.')}</p>
            <dl className="mt-5 flex items-stretch justify-center gap-3">
                <div className="bg-muted/60 min-w-28 rounded-2xl px-4 py-3">
                    <dt className="text-muted-foreground text-xs">{t('courses.steps_done_label', 'Étapes faites')}</dt>
                    <dd className="text-xl font-bold tabular-nums">
                        {faites}/{blocs.length}
                    </dd>
                </div>
                {score !== null && (
                    <div className="min-w-28 rounded-2xl bg-emerald-50 px-4 py-3 dark:bg-emerald-950/50">
                        <dt className="text-xs text-emerald-800 dark:text-emerald-300">{t('courses.quiz_score_label', 'Quiz')}</dt>
                        <dd className="text-xl font-bold text-emerald-800 tabular-nums dark:text-emerald-300">{score} %</dd>
                    </div>
                )}
            </dl>
        </section>
    );
}

/** La barre du bas de l'ecran de fin : la seance suivante si elle est ouverte, sinon le parcours. */
function BarreFin({ suivanteUrl, retourUrl, revoir }: { suivanteUrl: string | null; retourUrl: string; revoir: () => void }) {
    const { t } = useTranslation();
    const principal = 'h-12 w-full rounded-xl text-base font-semibold [&_svg]:size-5';
    const secondaire =
        'inline-flex min-h-11 items-center justify-center px-3 text-sm font-medium text-primary-texte hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg';
    return (
        <nav
            className="border-border/70 bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
            aria-label={t('courses.step_actions', 'Actions de l’étape')}
        >
            <div className="mx-auto flex max-w-[720px] flex-col items-stretch px-4 pt-2 pb-[calc(0.25rem+env(safe-area-inset-bottom))]">
                <Button asChild className={principal}>
                    <Link href={suivanteUrl ?? retourUrl}>
                        <span className="truncate">
                            {suivanteUrl ? t('courses.next_session', 'Séance suivante') : t('courses.back_to_path', 'Retour au parcours')}
                        </span>
                        <ArrowRight aria-hidden="true" />
                    </Link>
                </Button>
                {suivanteUrl ? (
                    <Link href={retourUrl} className={secondaire}>
                        {t('courses.back_to_path', 'Retour au parcours')}
                    </Link>
                ) : (
                    <button type="button" onClick={revoir} className={secondaire}>
                        {t('courses.review_steps', 'Revoir les étapes')}
                    </button>
                )}
            </div>
        </nav>
    );
}

function Html({ html }: { html: string }) {
    // Contenu assaini par le serveur (App\Services\Cours\HtmlAssaini).
    return (
        <div
            className="prose prose-sm sm:prose-base dark:prose-invert prose-headings:mb-2 prose-headings:mt-3 prose-h2:text-lg prose-h3:text-base prose-p:my-2 prose-p:leading-relaxed prose-a:text-primary-texte prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-img:my-3 prose-img:max-w-full prose-img:rounded-lg max-w-none [&>:first-child]:mt-0"
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}

function LecteurBloc({ bloc, etat, envoyer, apercu }: { bloc: BlocEleve; etat: Etat; envoyer: Envoyer; apercu: boolean }) {
    const { t } = useTranslation();
    const c = bloc.contenu ?? {};

    switch (bloc.type) {
        case 'texte':
            return <Html html={c.html ?? ''} />;
        case 'video':
            return <LecteurVideo bloc={bloc} etat={etat} envoyer={envoyer} />;
        case 'audio':
            return <LecteurAudio bloc={bloc} etat={etat} envoyer={envoyer} />;
        case 'document':
            return (
                <>
                    {!c.media ? (
                        <p className="text-muted-foreground text-sm">{t('courses.no_file', 'Aucun fichier.')}</p>
                    ) : c.media.drive || c.media.type !== 'image' ? (
                        // Hauteur = l'ecran moins les deux barres et le titre du bloc.
                        <iframe
                            src={c.media.drive ? c.media.url : `${c.media.url}${c.telechargeable ? '' : '#toolbar=0'}`}
                            title={c.media.titre}
                            className="-mx-4 block h-[calc(100dvh-12rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[calc(100%+2rem)] border-y md:mx-0 md:h-[calc(100dvh-16rem)] md:w-full md:rounded md:border"
                        />
                    ) : (
                        <img
                            src={c.media.url}
                            alt={c.media.titre}
                            className="max-h-[calc(100dvh-12rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full rounded object-contain"
                            onContextMenu={c.telechargeable ? undefined : (e) => e.preventDefault()}
                        />
                    )}
                    {c.media && c.telechargeable && !c.media.drive && (
                        <a
                            href={c.media.url}
                            download
                            className="text-primary-texte mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium hover:underline"
                        >
                            <Download className="size-4" /> {t('courses.download', 'Télécharger')}
                        </a>
                    )}
                </>
            );
        case 'exercice':
            return (
                <div className="space-y-2 text-[15px]">
                    {c.seuil && (
                        <p className="text-muted-foreground">{t('courses.exercise_threshold', 'À réussir avec au moins {{n}} %.', { n: c.seuil })}</p>
                    )}
                    {etat.score !== null && <p>{t('courses.best_score', 'Meilleur score : {{n}} %', { n: etat.score })}</p>}
                    {c.exercise_id ? (
                        apercu ? (
                            <p className="text-muted-foreground text-sm">
                                {t('courses.exercise_preview', 'L’élève ouvre ici l’exercice n° {{id}}.', { id: c.exercise_id })}
                            </p>
                        ) : (
                            etat.fait && (
                                <Button asChild variant="outline" className="h-11">
                                    <Link href={route('exercise.show', c.exercise_id)}>
                                        <RotateCw className="size-4" /> {t('courses.redo_exercise', 'Refaire l’exercice')}
                                    </Link>
                                </Button>
                            )
                        )
                    ) : (
                        <p className="text-muted-foreground text-sm">{t('courses.no_exercise', 'Aucun exercice choisi.')}</p>
                    )}
                </div>
            );
        case 'quiz':
            return <LecteurQuiz bloc={bloc} etat={etat} envoyer={envoyer} apercu={apercu} />;
        case 'ecrit':
            return <ProductionEcrite bloc={bloc} etat={etat} envoyer={envoyer} />;
        case 'oral':
            return <ProductionOrale bloc={bloc} etat={etat} envoyer={envoyer} />;
        case 'vocabulaire':
            return (
                <>
                    <p className="text-muted-foreground mb-2 text-xs">{t('courses.flip_hint', 'Touche une carte pour voir la traduction.')}</p>
                    <div className="grid grid-cols-2 gap-2">
                        {(c.mots ?? []).map((m: any, i: number) => (
                            <Flashcard key={i} mot={m} />
                        ))}
                    </div>
                </>
            );
        case 'lien': {
            if (!c.url) return null;
            const apercuLien = (
                <>
                    <ExternalLink className="text-primary size-5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                        <span className="block truncate font-medium">{c.libelle || c.url}</span>
                        {c.libelle && <span className="text-muted-foreground block truncate text-xs">{c.url}</span>}
                    </span>
                </>
            );
            // Tant que le bloc n'est pas fait, « Ouvrir le lien » de la barre du bas est la seule cible :
            // la carte ne fait que presenter le lien. Une fois fait, elle permet de le rouvrir.
            return etat.fait ? (
                <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-muted/50 hover:bg-muted flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] transition-colors"
                >
                    {apercuLien}
                </a>
            ) : (
                <div className="bg-muted/50 flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px]">{apercuLien}</div>
            );
        }
        case 'consigne':
            return (
                <blockquote className="border-primary/50 border-l-[3px] pl-3 text-[15px] leading-relaxed whitespace-pre-line">{c.texte}</blockquote>
            );
        case 'live': {
            const date = c.date ? new Date(c.date) : null;
            return (
                <div className="space-y-2 text-[15px]">
                    {date && <p>{t('courses.live_at', 'Rendez-vous le {{date}}', { date: date.toLocaleString() })}</p>}
                    {!c.url && (
                        <p className="text-muted-foreground text-sm">{t('courses.live_link_soon', 'Le lien sera communiqué par ton enseignant.')}</p>
                    )}
                </div>
            );
        }
        default:
            return null;
    }
}

function LecteurVideo({ bloc, etat, envoyer }: { bloc: BlocEleve; etat: Etat; envoyer: Envoyer }) {
    const { t } = useTranslation();
    const c = bloc.contenu;
    const seuil: number = c.seuil_visionnage ?? 0;
    const dernierEnvoi = useRef(etat.pourcentage_vu ?? 0);
    const vuMax = useRef(0);
    // Le bouton « J'ai regarde » est dans la barre du bas (compte a rebours remonte dans Seance).
    const fichier = videoFichier(bloc);
    const src =
        c.source === 'youtube' && c.video_id
            ? `https://www.youtube-nocookie.com/embed/${c.video_id}`
            : c.source === 'vimeo' && c.video_id
              ? `https://player.vimeo.com/video/${c.video_id}`
              : c.media?.drive
                ? c.media.url
                : null;

    return (
        <div className="space-y-2">
            {fichier ? (
                <video
                    controls
                    playsInline
                    controlsList="nodownload"
                    src={c.media.url}
                    className="-mx-4 block aspect-video w-[calc(100%+2rem)] max-w-none bg-black object-contain md:mx-0 md:w-full md:rounded-lg"
                    onTimeUpdate={(e) => {
                        const v = e.currentTarget;
                        if (!v.duration) return;
                        // Seul ce qui a ete regarde compte : sauter a la fin ne valide rien.
                        if (v.currentTime - vuMax.current < 3) vuMax.current = Math.max(vuMax.current, v.currentTime);
                        const pct = Math.floor((vuMax.current / v.duration) * 100);
                        if (pct >= dernierEnvoi.current + 10 || (pct >= seuil && dernierEnvoi.current < seuil) || pct >= 99) {
                            if (pct > dernierEnvoi.current) {
                                dernierEnvoi.current = pct;
                                envoyer(bloc, { action: 'video', pourcentage: pct });
                            }
                        }
                    }}
                />
            ) : src ? (
                <div className="-mx-4 aspect-video overflow-hidden bg-black md:mx-0 md:rounded-lg">
                    <iframe
                        src={src}
                        title={bloc.titre ?? 'video'}
                        className="size-full"
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                    />
                </div>
            ) : (
                <p className="text-muted-foreground text-sm">{t('courses.no_video', 'Aucune vidéo.')}</p>
            )}
            {seuil > 0 && fichier && !etat.fait && (
                <p className="text-muted-foreground text-xs">
                    {t('courses.watch_threshold', 'Regarde au moins {{n}} % de la vidéo pour la valider.', { n: seuil })}
                </p>
            )}
        </div>
    );
}

function LecteurAudio({ bloc, etat, envoyer }: { bloc: BlocEleve; etat: Etat; envoyer: Envoyer }) {
    const { t } = useTranslation();
    const c = bloc.contenu;
    const max: number | null = c.ecoutes_max ?? null;
    const [texteVisible, setTexteVisible] = useState(c.mode_texte === 'lecture' || !c.texte_masque);
    const audio = useRef<HTMLAudioElement>(null);
    const epuise = max !== null && etat.ecoutes >= max;
    const enCours = useRef(false);

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                {!c.media ? (
                    <p className="text-muted-foreground text-sm">{t('courses.no_audio', 'Aucun audio.')}</p>
                ) : c.media.drive ? (
                    <iframe src={c.media.url} title={c.media.titre} className="h-24 w-full rounded border" />
                ) : (
                    <audio
                        ref={audio}
                        controls={!epuise || enCours.current}
                        controlsList="nodownload noplaybackrate"
                        src={c.media.url}
                        className="h-11 min-w-0 flex-1"
                        onPlay={async (e) => {
                            const a = e.currentTarget;
                            if (max === null || enCours.current) return;
                            // Une ecoute commence au debut ; au-dela du maximum, on refuse.
                            if (a.currentTime > 1) return;
                            a.pause();
                            const r = await envoyer(bloc, { action: 'ecoute' });
                            if (r) {
                                enCours.current = true;
                                a.play();
                            }
                        }}
                        onEnded={() => {
                            enCours.current = false;
                        }}
                    />
                )}
                {max !== null && (
                    <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                        {t('courses.listens', 'Écoutes : {{n}} / {{max}}', { n: etat.ecoutes, max })}
                    </span>
                )}
            </div>
            {c.mode_texte !== 'aucun' && c.texte_html && (
                <div>
                    {c.mode_texte === 'transcription' && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-primary-texte -ml-3 h-11"
                            onClick={() => setTexteVisible((v) => !v)}
                            aria-expanded={texteVisible}
                        >
                            {texteVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            {texteVisible
                                ? t('courses.hide_transcript', 'Masquer la transcription')
                                : t('courses.show_transcript', 'Afficher la transcription')}
                        </Button>
                    )}
                    {texteVisible && (
                        <div className="mt-1">
                            <Html html={c.texte_html} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/** Un choix de quiz : bouton pleine largeur d'au moins 44 px, etat coche visible. */
function Choix({
    nom,
    coche,
    onChoisir,
    children,
    centre = false,
}: {
    nom: string;
    coche: boolean;
    onChoisir: () => void;
    children: ReactNode;
    centre?: boolean;
}) {
    return (
        <label
            className={`hover:bg-muted/50 has-[:focus-visible]:ring-ring flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-[15px] leading-snug transition-colors has-[:focus-visible]:ring-2 ${centre ? 'justify-center' : ''} ${coche ? 'border-primary bg-primary/10 font-medium' : 'border-border'}`}
        >
            <input type="radio" name={nom} checked={coche} onChange={onChoisir} className="sr-only" />
            <span
                className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${coche ? 'border-primary' : 'border-muted-foreground/40'}`}
                aria-hidden="true"
            >
                {coche && <span className="bg-primary size-2.5 rounded-full" />}
            </span>
            {children}
        </label>
    );
}

function LecteurQuiz({ bloc, etat, envoyer, apercu }: { bloc: BlocEleve; etat: Etat; envoyer: Envoyer; apercu: boolean }) {
    const { t } = useTranslation();
    const questions: any[] = bloc.contenu.questions ?? [];
    const [reponses, setReponses] = useState<any[]>(() =>
        questions.map((q) => (q.type === 'trous' ? q.segments.filter((s: any) => s === null).map(() => '') : null)),
    );
    const [resultat, setResultat] = useState<{ score: number; reussi: boolean; details: boolean[] } | null>(null);
    const [envoi, setEnvoi] = useState(false);
    const fixer = (i: number, v: any) => setReponses((r) => r.map((x, j) => (j === i ? v : x)));

    return (
        <form
            className="space-y-4"
            onSubmit={async (e) => {
                e.preventDefault();
                setEnvoi(true);
                const r = await envoyer(bloc, { action: 'quiz', reponses });
                setEnvoi(false);
                if (r && !apercu) setResultat(r);
            }}
        >
            {questions.map((q, i) => (
                <fieldset key={i} className="space-y-2">
                    {q.type === 'trous' ? (
                        // Pas d'enonce pour un texte a trous : le numero reste dans la phrase.
                        <p className="text-[15px] leading-[2.75rem]">
                            <span className="mr-1 font-medium">{i + 1}.</span>
                            {(() => {
                                let k = -1;
                                return q.segments.map((s: string | null, j: number) => {
                                    if (s !== null) return <span key={j}>{s}</span>;
                                    k += 1;
                                    const n = k;
                                    return (
                                        <input
                                            key={j}
                                            aria-label={t('courses.blank', 'Trou {{n}}', { n: n + 1 })}
                                            autoCapitalize="off"
                                            autoComplete="off"
                                            className="border-input bg-background focus-visible:ring-ring mx-1 h-10 w-28 rounded-lg border px-2 text-center text-base focus-visible:ring-2 focus-visible:outline-none"
                                            value={reponses[i]?.[n] ?? ''}
                                            onChange={(e) =>
                                                fixer(
                                                    i,
                                                    (reponses[i] as string[]).map((x, m) => (m === n ? e.target.value : x)),
                                                )
                                            }
                                        />
                                    );
                                });
                            })()}
                        </p>
                    ) : (
                        <legend className="mb-2 text-[15px] leading-snug font-medium">
                            {i + 1}. {q.enonce}
                        </legend>
                    )}
                    {q.type === 'qcm' && (
                        <div className="space-y-2">
                            {q.choix.map((ch: string, j: number) => (
                                <Choix key={j} nom={`q${bloc.id}-${i}`} coche={reponses[i] === j} onChoisir={() => fixer(i, j)}>
                                    {ch}
                                </Choix>
                            ))}
                        </div>
                    )}
                    {q.type === 'vrai_faux' && (
                        <div className="grid grid-cols-2 gap-2">
                            {[true, false].map((v) => (
                                <Choix key={String(v)} nom={`q${bloc.id}-${i}`} coche={reponses[i] === v} onChoisir={() => fixer(i, v)} centre>
                                    {v ? t('courses.true', 'Vrai') : t('courses.false', 'Faux')}
                                </Choix>
                            ))}
                        </div>
                    )}
                </fieldset>
            ))}
            <div className="flex items-center gap-3">
                <Button type="submit" variant={etat.fait ? 'outline' : 'default'} className="h-11 px-6" disabled={envoi}>
                    {t('courses.check', 'Vérifier')}
                </Button>
                <span className="text-muted-foreground text-xs">
                    {t('courses.quiz_threshold', 'Réussite à partir de {{n}} %.', { n: bloc.contenu.seuil })}
                </span>
            </div>
            {apercu && <p className="text-muted-foreground text-xs">{t('courses.preview_quiz', 'En aperçu, le quiz n’est pas corrigé.')}</p>}
            {(resultat || etat.score !== null) && (
                <div
                    className={`flex items-center gap-2 rounded-lg py-1 pr-3 text-sm font-medium ${instanceCourante().mascotte ? 'pl-1' : 'py-2 pl-3'} ${(resultat ? resultat.reussi : etat.fait) ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'}`}
                    role="status"
                >
                    <Renard
                        pose={(resultat ? resultat.reussi : etat.fait) ? 'bravo' : 'encourage'}
                        size={48}
                        decoratif
                        className="mx-0 shrink-0 drop-shadow-none"
                    />
                    <p className="min-w-0 flex-1">
                        {resultat
                            ? resultat.reussi
                                ? t('courses.quiz_passed', 'Réussi : {{n}} %', { n: resultat.score })
                                : t('courses.quiz_failed', '{{n}} % : pas encore le seuil, réessayez.', { n: resultat.score })
                            : t('courses.best_score', 'Meilleur score : {{n}} %', { n: etat.score })}
                    </p>
                </div>
            )}
        </form>
    );
}

function Correction({ etat }: { etat: Etat }) {
    const { t } = useTranslation();
    const c = etat.correction;
    if (!c) return null;
    return (
        <div className={`bg-muted/60 flex items-start gap-2 rounded-lg py-2 pr-3 text-sm ${instanceCourante().mascotte ? 'pl-2' : 'pl-3'}`}>
            <Renard pose={c.statut === 'corrige' ? 'bravo' : 'merci'} size={48} decoratif className="mx-0 shrink-0 drop-shadow-none" />
            <div className="min-w-0 flex-1 space-y-1 self-center">
                {c.statut === 'corrige' ? (
                    <>
                        <p className="font-medium">
                            {t('courses.teacher_feedback', 'Correction de ton enseignant')}
                            {c.note !== null ? ` · ${c.note}/20` : ''}
                        </p>
                        {c.commentaire && <p className="whitespace-pre-line">{c.commentaire}</p>}
                    </>
                ) : (
                    <p>{t('courses.waiting_teacher', 'Envoyé : ton enseignant va corriger.')}</p>
                )}
                {c.ia?.feedback && (
                    <p className="text-muted-foreground line-clamp-6">
                        <span className="font-medium">{t('courses.ai_feedback', 'Premier avis automatique')} :</span> {String(c.ia.feedback)}
                    </p>
                )}
            </div>
        </div>
    );
}

/** Pendant l'envoi d'une production : le renard lit ou ecoute (l'analyse automatique peut prendre quelques secondes). */
function AttenteProduction({ pose, texte }: { pose: 'reflechit' | 'ecoute'; texte: string }) {
    return (
        <div
            className={`bg-muted/60 flex items-center gap-2 rounded-lg py-1 pr-3 text-sm ${instanceCourante().mascotte ? 'pl-1' : 'pl-3'}`}
            role="status"
        >
            <Renard pose={pose} size={48} decoratif className="mx-0 shrink-0 drop-shadow-none" />
            <p className="text-muted-foreground min-w-0 flex-1 py-2">{texte}</p>
        </div>
    );
}

function ProductionEcrite({ bloc, etat, envoyer }: { bloc: BlocEleve; etat: Etat; envoyer: Envoyer }) {
    const { t } = useTranslation();
    const c = bloc.contenu;
    const [texte, setTexte] = useState<string>(etat.reponse?.texte ?? '');
    const [envoi, setEnvoi] = useState(false);
    const mots = useMemo(() => texte.trim().split(/\s+/).filter(Boolean).length, [texte]);
    const dansLaFourchette = mots > 0 && (!c.mots_min || mots >= c.mots_min) && (!c.mots_max || mots <= c.mots_max);
    return (
        <form
            className="space-y-2"
            onSubmit={async (e) => {
                e.preventDefault();
                setEnvoi(true);
                await envoyer(bloc, { action: 'ecrit', texte });
                setEnvoi(false);
            }}
        >
            <p className="text-[15px] leading-relaxed whitespace-pre-line">{c.consigne}</p>
            {/* 16 px : en dessous, l'iPhone zoome ; la zone grandit avec le texte. */}
            <textarea
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                rows={6}
                className="border-input bg-background focus-visible:ring-ring block [field-sizing:content] max-h-[50dvh] min-h-36 w-full resize-none rounded-xl border p-3 text-base leading-relaxed focus-visible:ring-2 focus-visible:outline-none"
                aria-label={t('courses.your_text', 'Ton texte')}
            />
            <div className="flex items-center justify-between gap-3">
                <span
                    className={`text-xs tabular-nums ${dansLaFourchette ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}
                    aria-live="polite"
                >
                    {t('courses.word_count', '{{n}} mots', { n: mots })}
                    {c.mots_min && c.mots_max
                        ? ` · ${c.mots_min}–${c.mots_max}`
                        : c.mots_min
                          ? ` · min ${c.mots_min}`
                          : c.mots_max
                            ? ` · max ${c.mots_max}`
                            : ''}
                </span>
                <Button type="submit" variant={etat.fait ? 'outline' : 'default'} className="h-11 px-6" disabled={envoi || mots === 0}>
                    {etat.fait ? t('courses.resend', 'Renvoyer') : t('courses.send', 'Envoyer')}
                </Button>
            </div>
            {envoi ? (
                <AttenteProduction pose="reflechit" texte={t('courses.reading_text', 'Je lis ton texte, un instant…')} />
            ) : (
                <Correction etat={etat} />
            )}
        </form>
    );
}

function ProductionOrale({ bloc, etat, envoyer }: { bloc: BlocEleve; etat: Etat; envoyer: Envoyer }) {
    const { t } = useTranslation();
    const c = bloc.contenu;
    const [enregistre, setEnregistre] = useState(false);
    const [blob, setBlob] = useState<Blob | null>(null);
    const [secondes, setSecondes] = useState(0);
    const [erreurMicro, setErreurMicro] = useState<string | null>(null);
    const [envoi, setEnvoi] = useState(false);
    const recorder = useRef<MediaRecorder | null>(null);
    const minuterie = useRef<number | null>(null);
    const apercuUrl = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
    const max: number = c.duree_max_secondes ?? 120;

    const arreter = () => {
        recorder.current?.stop();
        if (minuterie.current) window.clearInterval(minuterie.current);
        setEnregistre(false);
    };
    const demarrer = async () => {
        setErreurMicro(null);
        try {
            const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
            const morceaux: Blob[] = [];
            const r = new MediaRecorder(flux);
            r.ondataavailable = (e) => morceaux.push(e.data);
            r.onstop = () => {
                setBlob(new Blob(morceaux, { type: r.mimeType || 'audio/webm' }));
                flux.getTracks().forEach((p) => p.stop());
            };
            recorder.current = r;
            r.start();
            setSecondes(0);
            setEnregistre(true);
            minuterie.current = window.setInterval(
                () =>
                    setSecondes((s) => {
                        if (s + 1 >= max) arreter();
                        return s + 1;
                    }),
                1000,
            );
        } catch {
            setErreurMicro(t('courses.mic_error', 'Micro indisponible : autorisez l’accès au micro.'));
        }
    };

    return (
        <div className="space-y-3">
            <p className="text-[15px] leading-relaxed whitespace-pre-line">{c.consigne}</p>
            {/* Un gros bouton micro rond : le chrono s'affiche dessous pendant l'enregistrement. */}
            <div className="flex flex-col items-center gap-1.5 py-1">
                <button
                    type="button"
                    onClick={enregistre ? arreter : demarrer}
                    aria-label={
                        enregistre
                            ? t('courses.stop', 'Arrêter')
                            : blob
                              ? t('courses.record_again', 'Recommencer')
                              : t('courses.record', 'Enregistrer')
                    }
                    className={`focus-visible:ring-ring grid size-16 place-items-center rounded-full shadow-sm transition-transform focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 ${enregistre ? 'bg-destructive animate-pulse text-white motion-reduce:animate-none' : blob ? 'border-primary bg-background text-primary border-2' : 'bg-primary text-primary-foreground'}`}
                >
                    {enregistre ? <Square className="size-6" fill="currentColor" /> : <Mic className="size-7" />}
                </button>
                <p className="text-muted-foreground text-xs tabular-nums">
                    {enregistre
                        ? `${t('courses.stop', 'Arrêter')} · ${secondes} / ${max} s`
                        : `${blob ? t('courses.record_again', 'Recommencer') : t('courses.record', 'Enregistrer')} · ${t('courses.max_duration', 'Durée maximale : {{n}} s', { n: max })}`}
                </p>
            </div>
            {erreurMicro && (
                <p className="text-destructive text-sm" role="alert">
                    {erreurMicro}
                </p>
            )}
            {apercuUrl && <audio controls src={apercuUrl} className="h-11 w-full" />}
            {blob && (
                <Button
                    className="h-11 w-full"
                    disabled={envoi}
                    onClick={async () => {
                        const f = new FormData();
                        f.append('action', 'oral');
                        f.append('audio', new File([blob], 'enregistrement.webm', { type: blob.type }));
                        setEnvoi(true);
                        const r = await envoyer(bloc, f);
                        setEnvoi(false);
                        if (r) setBlob(null);
                    }}
                >
                    {t('courses.send', 'Envoyer')}
                </Button>
            )}
            {etat.reponse?.audio_url && !blob && <audio controls src={etat.reponse.audio_url} className="h-11 w-full" />}
            {envoi ? (
                <AttenteProduction pose="ecoute" texte={t('courses.listening_audio', 'J’écoute ton enregistrement…')} />
            ) : (
                <Correction etat={etat} />
            )}
        </div>
    );
}

function Flashcard({ mot }: { mot: { mot: string; traduction: string; exemple?: string } }) {
    const [retournee, setRetournee] = useState(false);
    return (
        <button
            type="button"
            onClick={() => setRetournee((r) => !r)}
            aria-pressed={retournee}
            className={`focus-visible:ring-ring relative min-h-16 rounded-xl px-3 py-2 pr-7 text-left transition focus-visible:ring-2 focus-visible:outline-none active:scale-[.98] ${retournee ? 'bg-primary/10' : 'bg-muted/60 hover:bg-muted'}`}
        >
            <RotateCw className="text-muted-foreground absolute top-2 right-2 size-3.5" aria-hidden="true" />
            {retournee ? (
                <>
                    <span className="text-primary-texte block text-[15px] leading-snug font-semibold">{mot.traduction}</span>
                    {mot.exemple && <span className="text-muted-foreground mt-0.5 line-clamp-2 block text-xs leading-snug">{mot.exemple}</span>}
                </>
            ) : (
                <span className="block text-[15px] leading-snug font-semibold">{mot.mot}</span>
            )}
        </button>
    );
}
