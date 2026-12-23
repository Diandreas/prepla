import { StudyHeading } from '@/components/study-heading';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/app-layout';
import { ChevronDown, Send } from '@/components/prepla-icons';
import Compteur from '@/components/live/compteur';
import SalleVideo from '@/components/live/salle-video';

/*
 * La salle PrePla d'un live : la video Daily.co s'affiche dans la page (sinon
 * Google Meet ou le lien colle, dans un onglet a part), et ici tout ce qui rend le cours interactif. L'etat est relu toutes les 3 s
 * (sondage HTTP court, rien de lourd pour le serveur).
 */

interface Live {
    id: number;
    title: string;
    agenda: string | null;
    classe: string;
    starts_at: string;
    duration_minutes: number;
    statut: string;
    summary: string | null;
    recording_url: string | null;
    assignment_id: number | null;
    fournisseur: 'daily' | 'google' | 'lien';
    integre: boolean;
}
interface Question { id: number; body: string; votes: number; repondue: boolean; aVote: boolean; moi: boolean; auteur: string | null }
interface Sondage { id: number; question: string; options: string[]; ferme: boolean; maReponse: number | null; quiz: boolean; correct: number | null; resultats: number[] | null; total: number }
interface Etat {
    statut: string;
    meeting: boolean;
    chat: { id: number; auteur: string | null; moi: boolean; body: string; at: string }[];
    questions: Question[];
    ressources: { id: number; titre: string; type: string; url: string }[];
    sondage: Sondage | null;
    maMain: boolean;
    mains?: { user_id: number; name: string | null }[];
    reactions?: Record<string, number>;
    connectes?: number;
    rejoints?: number;
}

const REACTIONS: [string, string, string][] = [
    ['compris', '👍', "J'ai compris"],
    ['trop_vite', '🐢', 'Trop vite'],
    ['repete', '🔁', 'Tu peux répéter ?'],
];

export default function LiveSalle({
    live,
    role,
    notes: notesInitiales,
    exercices,
    medias,
}: {
    live: Live;
    role: 'animateur' | 'eleve';
    notes: string | null;
    exercices: { id: number; titre: string }[];
    medias: { id: number; titre: string; type: string }[];
}) {
    const { t } = useTranslation();
    const L = useCallback((cle: string, fr: string, vars?: Record<string, unknown>) => t(`live.${cle}`, { defaultValue: fr, ...vars }) as string, [t]);
    const prof = role === 'animateur';

    const [etat, setEtat] = useState<Etat | null>(null);
    const [chat, setChat] = useState<Etat['chat']>([]);
    const dernier = useRef(0);

    const relire = useCallback(async () => {
        try {
            const { data } = await axios.get<Etat>(route('live.etat', live.id), { params: { depuis: dernier.current } });
            if (data.chat.length) {
                dernier.current = data.chat[data.chat.length - 1].id;
                setChat((c) => [...c, ...data.chat].slice(-200));
            }
            setEtat(data);
        } catch {
            /* reseau coupe : on reessaie au prochain tour */
        }
    }, [live.id]);

    useEffect(() => {
        relire();
        const id = window.setInterval(() => {
            if (document.visibilityState === 'visible') relire();
        }, 3000);
        return () => window.clearInterval(id);
    }, [relire]);

    const envoyer = async (url: string, donnees: object = {}) => {
        try {
            await axios.post(url, donnees);
        } finally {
            relire();
        }
    };

    const termine = etat ? ['termine', 'annule'].includes(etat.statut) : ['termine', 'annule'].includes(live.statut);
    const enCours = (etat?.statut ?? live.statut) === 'en_cours';

    // --- champs ---
    const [message, setMessage] = useState('');
    const [question, setQuestion] = useState('');
    const [notes, setNotes] = useState(notesInitiales ?? '');
    const [notesEtat, setNotesEtat] = useState<'' | 'saving' | 'saved'>('');
    const notesTimer = useRef<number | undefined>(undefined);
    function changerNotes(v: string) {
        setNotes(v);
        setNotesEtat('saving');
        window.clearTimeout(notesTimer.current);
        notesTimer.current = window.setTimeout(async () => {
            await axios.put(route('live.notes', live.id), { notes: v });
            setNotesEtat('saved');
        }, 800);
    }

    // --- sondage (enseignant) ---
    const [sq, setSq] = useState('');
    const [so, setSo] = useState<string[]>(['', '']);
    const [correct, setCorrect] = useState<number | null>(null);
    async function lancerSondage(e: React.FormEvent) {
        e.preventDefault();
        const options = so.map((o) => o.trim()).filter(Boolean);
        if (!sq.trim() || options.length < 2) return;
        await envoyer(route('live.sondage', live.id), { question: sq, options, correct: correct !== null && correct < options.length ? correct : null });
        setSq('');
        setSo(['', '']);
        setCorrect(null);
    }

    // --- ressource (enseignant) ---
    const [rType, setRType] = useState<'lien' | 'document' | 'exercice'>('lien');
    const [rUrl, setRUrl] = useState('');
    const [rTitre, setRTitre] = useState('');
    const [rId, setRId] = useState('');
    async function partager(e: React.FormEvent) {
        e.preventDefault();
        await envoyer(route('live.ressource', live.id), { type: rType, url: rUrl || null, titre: rTitre || null, id: rId ? Number(rId) : null });
        setRUrl('');
        setRTitre('');
        setRId('');
    }

    // Mobile d'abord : champs de 16 px et 44 px de haut, boutons de 44 px.
    const champ =
        'h-11 w-full min-w-0 rounded-xl border border-muted-foreground/40 bg-background px-3 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none md:text-sm';
    const boutonEnvoi =
        'bg-primary text-primary-foreground focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-xl hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none';
    const petitBouton =
        'border-border text-foreground hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-xl border px-3 text-[15px] font-semibold focus-visible:ring-2 focus-visible:outline-none';
    const titreSection = 'text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase';
    const repli =
        'border-border group rounded-2xl border [&_summary::-webkit-details-marker]:hidden';
    const enteteRepli =
        'flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 text-[15px] font-semibold text-foreground';

    // Un seul fil : les messages et les questions au prof, dans deux onglets.
    const [fil, setFil] = useState<'messages' | 'questions'>('messages');
    const questions = etat?.questions ?? [];
    const ressources = etat?.ressources ?? [];

    // L'action principale, collée en bas : rejoindre à l'heure, sinon l'agenda ;
    // après le cours, le replay ou le devoir.
    const peutRejoindre = !termine && !live.integre && (etat?.meeting ?? enCours);
    const principal =
        'inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
    let action: React.ReactNode = null;
    if (peutRejoindre) {
        action = (
            <a href={route('live.rejoindre', live.id)} target="_blank" rel="noopener" data-action-principale className={`${principal} bg-rose-700 text-white hover:bg-rose-800`}>
                {live.fournisseur === 'google' ? L('rejoindre', 'Rejoindre sur Google Meet') : L('rejoindre_lien', 'Rejoindre la réunion')}
            </a>
        );
    } else if (!termine && !enCours) {
        action = (
            <a href={route('live.ics', live.id)} data-action-principale className={`${principal} bg-primary text-primary-foreground`}>
                {L('calendrier', 'Ajouter à l’agenda')}
            </a>
        );
    } else if (termine && live.recording_url) {
        action = (
            <a href={live.recording_url} target="_blank" rel="noopener" data-action-principale className={`${principal} bg-primary text-primary-foreground`}>
                {L('replay', 'Voir le replay')}
            </a>
        );
    } else if (termine && live.assignment_id && !prof) {
        action = (
            <a href={route('devoirs.show', live.assignment_id)} data-action-principale className={`${principal} bg-primary text-primary-foreground`}>
                {L('devoir', 'Faire le devoir de la séance')}
            </a>
        );
    }

    return (
        <AppLayout>
            <Head title={live.title} />
            <div className={`mx-auto w-full max-w-5xl space-y-4 px-4 pt-3 sm:py-6 ${action ? 'pb-24 md:pb-6' : 'pb-6'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                            <span aria-hidden="true">● </span>
                            {enCours ? L('en_cours', 'En direct') : L('titre', 'Cours en direct')} · {live.classe}
                        </p>
                        {prof ? (
                            <h1 className="text-foreground text-xl leading-tight font-black tracking-tight sm:text-2xl">{live.title}</h1>
                        ) : (
                            <StudyHeading page="practice" title={live.title} />
                        )}
                        {!enCours && !termine && (
                            <p className="mt-0.5">
                                <Compteur debut={live.starts_at} />
                            </p>
                        )}
                    </div>
                    {prof && (
                        <div className="flex flex-wrap gap-2">
                            {!termine && (
                                <button
                                    type="button"
                                    className={`${petitBouton} text-rose-700 dark:text-rose-300`}
                                    onClick={() => confirm(L('confirmer_fin', 'Terminer le live pour tout le monde ?')) && router.post(route('center.lives.terminer', live.id))}
                                >
                                    {L('terminer', 'Terminer le live')}
                                </button>
                            )}
                            {termine && (
                                <a className={petitBouton} href={route('center.lives.show', live.id)}>
                                    {L('bilan', 'Bilan du live')}
                                </a>
                            )}
                        </div>
                    )}
                </div>

                {live.agenda && (
                    <p className="text-foreground text-[15px] leading-relaxed whitespace-pre-line">
                        <span className="font-semibold">{L('agenda', 'Ordre du jour')} : </span>
                        {live.agenda}
                    </p>
                )}

                {live.integre && !termine && (etat?.meeting ?? enCours) && <SalleVideo liveId={live.id} L={L} />}

                {termine && (
                    <div className="border-border space-y-1 rounded-2xl border p-4 text-[15px]">
                        <p className="font-semibold">{L('fini', 'Ce live est terminé.')}</p>
                        {live.summary && <p className="whitespace-pre-line">{live.summary}</p>}
                        {/* Le replay et le devoir sont aussi dans la barre du bas ; le second reste ici s'il y a les deux. */}
                        {live.recording_url && live.assignment_id && !prof && (
                            <a className="text-primary-texte inline-flex min-h-11 items-center font-semibold hover:underline" href={route('devoirs.show', live.assignment_id)}>
                                {L('devoir', 'Faire le devoir de la séance')}
                            </a>
                        )}
                    </div>
                )}

                {prof && etat && !termine && (
                    <div className="border-border divide-border grid grid-cols-2 divide-x rounded-2xl border sm:grid-cols-4">
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-xl font-black">{etat.connectes ?? 0}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{L('connectes', 'élèves sur la page')}</p>
                        </div>
                        <div className="px-2 py-2.5 text-center">
                            <p className="text-xl font-black">{etat.rejoints ?? 0}</p>
                            <p className="text-muted-foreground text-xs font-semibold">{L('rejoints_video', 'ont rejoint la vidéo')}</p>
                        </div>
                        <div className="border-border col-span-2 flex justify-around border-t px-2 py-2.5 text-center sm:border-t-0">
                            {REACTIONS.map(([k, e, fr]) => (
                                <div key={k}>
                                    <p className="text-xl">
                                        {e} <span className="font-bold">{etat.reactions?.[k] ?? 0}</span>
                                    </p>
                                    <p className="text-muted-foreground text-xs">{L(`r_${k}`, fr)}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid gap-4 lg:grid-cols-3">
                    <div className="space-y-4 lg:col-span-2">
                        {/* Sondage / quiz éclair */}
                        {etat?.sondage && (
                            <section className="border-primary/40 space-y-2 rounded-2xl border p-4" aria-label={etat.sondage.quiz ? L('quiz', 'Quiz éclair') : L('sondage', 'Sondage')}>
                                <h2 className="text-foreground text-base font-bold">
                                    {etat.sondage.quiz ? L('quiz', 'Quiz éclair') : L('sondage', 'Sondage')} : {etat.sondage.question}
                                </h2>
                                {etat.sondage.options.map((o, i) => {
                                    const n = etat.sondage!.resultats?.[i];
                                    const pct = n !== undefined && etat.sondage!.total ? Math.round((n / etat.sondage!.total) * 100) : 0;
                                    const choisi = etat.sondage!.maReponse === i;
                                    const bon = etat.sondage!.correct === i;
                                    return (
                                        <button
                                            key={i}
                                            type="button"
                                            disabled={prof || etat.sondage!.ferme}
                                            onClick={() => envoyer(route('live.sondage.repondre', [live.id, etat.sondage!.id]), { option: i })}
                                            className={`relative block min-h-12 w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-[15px] ${choisi ? 'border-primary border-2' : 'border-border'} ${bon ? 'ring-2 ring-emerald-500' : ''}`}
                                        >
                                            {n !== undefined && <span className="bg-primary/10 absolute inset-y-0 left-0" style={{ width: `${pct}%` }} />}
                                            <span className="relative">
                                                {o}
                                                {n !== undefined && ` · ${n} (${pct}%)`}
                                            </span>
                                        </button>
                                    );
                                })}
                                <p className="text-muted-foreground text-sm">
                                    {L('reponses', '{{n}} réponses', { n: etat.sondage.total })}
                                    {etat.sondage.ferme ? ` · ${L('ferme', 'fermé')}` : ''}
                                </p>
                                {prof && !etat.sondage.ferme && (
                                    <button type="button" className={petitBouton} onClick={() => envoyer(route('live.sondage.fermer', [live.id, etat.sondage!.id]))}>
                                        {L('fermer_sondage', 'Fermer et montrer les résultats')}
                                    </button>
                                )}
                            </section>
                        )}

                        {/* Main levée et réactions (élève, pendant le cours) */}
                        {!prof && enCours && (
                            <div className="space-y-2">
                                <button
                                    type="button"
                                    onClick={() => envoyer(route('live.main', live.id))}
                                    aria-pressed={etat?.maMain}
                                    className={`flex h-12 w-full items-center justify-center rounded-xl border text-base font-bold ${etat?.maMain ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-foreground hover:bg-muted'}`}
                                >
                                    ✋ {etat?.maMain ? L('baisser', 'Baisser la main') : L('lever', 'Lever la main')}
                                </button>
                                <div className="grid grid-cols-3 gap-2">
                                    {REACTIONS.map(([k, e, fr]) => (
                                        <button
                                            key={k}
                                            type="button"
                                            onClick={() => envoyer(route('live.message', live.id), { kind: 'reaction', body: k })}
                                            className="border-border hover:bg-muted min-h-14 rounded-xl border p-1.5 text-center text-sm"
                                        >
                                            <span className="block text-xl" aria-hidden="true">
                                                {e}
                                            </span>
                                            {L(`r_${k}`, fr)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {prof && !termine && (
                            <section className="space-y-1" aria-labelledby="titre-mains">
                                <h2 id="titre-mains" className={titreSection}>
                                    ✋ {L('mains', 'Mains levées')}
                                </h2>
                                {(etat?.mains ?? []).length === 0 && <p className="text-muted-foreground px-1 text-[15px]">{L('aucune_main', 'Personne pour le moment.')}</p>}
                                {(etat?.mains ?? []).map((m) => (
                                    <div key={m.user_id} className="flex min-h-12 items-center justify-between px-1 text-[15px]">
                                        <span>{m.name}</span>
                                        <button type="button" className={petitBouton} onClick={() => envoyer(route('live.main.baisser', [live.id, m.user_id]))}>
                                            {L('baisser', 'Baisser la main')}
                                        </button>
                                    </div>
                                ))}
                            </section>
                        )}

                        {/* Le fil du cours : messages et questions au prof, dans un seul bloc à deux onglets. */}
                        <section aria-labelledby="titre-fil" className="space-y-2">
                            <h2 id="titre-fil" className={titreSection}>
                                {L('chat', 'Discussion de la séance')}
                            </h2>
                            <div className="border-border overflow-hidden rounded-2xl border">
                                <div role="tablist" aria-label={L('chat', 'Discussion de la séance')} className="border-border grid grid-cols-2 border-b">
                                    {(['messages', 'questions'] as const).map((onglet) => (
                                        <button
                                            key={onglet}
                                            type="button"
                                            role="tab"
                                            aria-selected={fil === onglet}
                                            onClick={() => setFil(onglet)}
                                            className={`min-h-11 border-b-2 text-[15px] font-semibold transition-colors ${fil === onglet ? 'border-primary text-foreground' : 'text-muted-foreground hover:text-foreground border-transparent'}`}
                                        >
                                            {onglet === 'messages' ? L('messages', 'Messages') : `${L('questions', 'Questions')}${questions.length ? ` (${questions.length})` : ''}`}
                                        </button>
                                    ))}
                                </div>

                                {fil === 'messages' ? (
                                    <div role="tabpanel" className="space-y-2 p-3">
                                        <div className="max-h-64 space-y-1.5 overflow-y-auto text-[15px]" aria-live="polite">
                                            {chat.length === 0 && <p className="text-muted-foreground">{L('chat_vide', 'Aucun message.')}</p>}
                                            {chat.map((m) => (
                                                <p key={m.id} className={m.moi ? 'text-right' : ''}>
                                                    <span className="text-sm font-semibold">{m.auteur}</span> <span className="break-words">{m.body}</span>
                                                </p>
                                            ))}
                                        </div>
                                        {!termine && (
                                            <form
                                                className="flex gap-2"
                                                onSubmit={(e) => {
                                                    e.preventDefault();
                                                    if (message.trim()) {
                                                        envoyer(route('live.message', live.id), { kind: 'chat', body: message });
                                                        setMessage('');
                                                    }
                                                }}
                                            >
                                                <input
                                                    className={champ}
                                                    value={message}
                                                    onChange={(e) => setMessage(e.target.value)}
                                                    maxLength={1000}
                                                    aria-label={L('ecrire', 'Écrire un message')}
                                                    placeholder={L('ecrire', 'Écrire un message')}
                                                />
                                                <button type="submit" className={boutonEnvoi} aria-label={L('envoyer', 'Envoyer')}>
                                                    <Send className="size-5" aria-hidden="true" />
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                ) : (
                                    <div role="tabpanel" className="space-y-2 p-3">
                                        {!prof && !termine && (
                                            <form
                                                className="flex gap-2"
                                                onSubmit={(e) => {
                                                    e.preventDefault();
                                                    if (question.trim()) {
                                                        envoyer(route('live.message', live.id), { kind: 'question', body: question });
                                                        setQuestion('');
                                                    }
                                                }}
                                            >
                                                <input
                                                    className={champ}
                                                    value={question}
                                                    onChange={(e) => setQuestion(e.target.value)}
                                                    maxLength={1000}
                                                    aria-label={L('poser', 'Poser une question au professeur')}
                                                    placeholder={L('poser', 'Poser une question au professeur')}
                                                />
                                                <button type="submit" className={boutonEnvoi} aria-label={L('envoyer', 'Envoyer')}>
                                                    <Send className="size-5" aria-hidden="true" />
                                                </button>
                                            </form>
                                        )}
                                        {questions.length === 0 && <p className="text-muted-foreground text-[15px]">{L('aucune_question', 'Aucune question pour le moment.')}</p>}
                                        <ul className="divide-border divide-y">
                                            {questions.map((q) => (
                                                <li key={q.id} className={`flex min-h-12 items-start gap-2 py-2 text-[15px] ${q.repondue ? 'opacity-60' : ''}`}>
                                                    <button
                                                        type="button"
                                                        disabled={prof || q.moi || termine}
                                                        onClick={() => envoyer(route('live.voter', [live.id, q.id]))}
                                                        className={`min-h-11 min-w-11 shrink-0 rounded-xl border px-2 text-sm font-bold ${q.aVote ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}
                                                        aria-pressed={q.aVote}
                                                    >
                                                        ▲ {q.votes}
                                                    </button>
                                                    <p className="min-w-0 flex-1 pt-2">
                                                        {q.body}
                                                        {q.auteur && <span className="text-muted-foreground block text-sm">{q.auteur}</span>}
                                                    </p>
                                                    {prof && (
                                                        <button type="button" className={petitBouton} onClick={() => envoyer(route('live.question.repondue', [live.id, q.id]))}>
                                                            {q.repondue ? L('rouvrir', 'Rouvrir') : L('repondue', 'Répondue')}
                                                        </button>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>

                    <div className="space-y-3">
                        {/* Ressources : repliées, une ligne de 56 px qui s'ouvre. */}
                        <details className={repli} open={prof && !termine}>
                            <summary className={enteteRepli}>
                                <span>
                                    {L('ressources', 'Ressources de la séance')}
                                    {ressources.length > 0 && <span className="text-muted-foreground font-normal"> · {ressources.length}</span>}
                                </span>
                                <ChevronDown className="text-muted-foreground size-5 transition-transform group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            <div className="space-y-2 px-4 pb-4 text-[15px]">
                                {prof && !termine && (
                                    <form onSubmit={partager} className="bg-muted/40 space-y-2 rounded-xl p-2">
                                        <select
                                            className={champ}
                                            aria-label={L('ressources', 'Ressources de la séance')}
                                            value={rType}
                                            onChange={(e) => {
                                                setRType(e.target.value as typeof rType);
                                                setRId('');
                                            }}
                                        >
                                            <option value="lien">{L('lien', 'Lien')}</option>
                                            <option value="document">{L('document', 'Document de la médiathèque')}</option>
                                            <option value="exercice">{L('exercice', 'Exercice du centre')}</option>
                                        </select>
                                        {rType === 'lien' && (
                                            <input type="url" className={champ} placeholder="https://" aria-label={L('lien', 'Lien')} value={rUrl} onChange={(e) => setRUrl(e.target.value)} required />
                                        )}
                                        {rType !== 'lien' && (
                                            <select className={champ} aria-label={rType === 'document' ? L('document', 'Document') : L('exercice', 'Exercice')} value={rId} onChange={(e) => setRId(e.target.value)} required>
                                                <option value="">—</option>
                                                {(rType === 'document' ? medias : exercices).map((x) => (
                                                    <option key={x.id} value={x.id}>
                                                        {x.titre}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                        <div className="flex gap-2">
                                            <input
                                                className={champ}
                                                placeholder={L('titre_ressource', 'Titre (facultatif)')}
                                                aria-label={L('titre_ressource', 'Titre (facultatif)')}
                                                value={rTitre}
                                                onChange={(e) => setRTitre(e.target.value)}
                                                maxLength={200}
                                            />
                                            <button type="submit" className={`${petitBouton} bg-primary text-primary-foreground border-primary`}>
                                                {L('partager', 'Partager')}
                                            </button>
                                        </div>
                                    </form>
                                )}
                                {ressources.length === 0 && <p className="text-muted-foreground">{L('aucune_ressource', 'Rien de partagé pour le moment.')}</p>}
                                {ressources.length > 0 && (
                                    <ul className="divide-border divide-y">
                                        {ressources.map((r) => (
                                            <li key={r.id}>
                                                <a href={r.url} target="_blank" rel="noopener" className="text-primary-texte flex min-h-12 items-center gap-2 font-semibold hover:underline">
                                                    <span aria-hidden="true">{r.type === 'exercice' ? '✏️' : r.type === 'document' ? '📄' : '🔗'}</span> {r.titre}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </details>

                        {prof && !termine && (
                            <details className={repli}>
                                <summary className={enteteRepli}>
                                    {L('lancer_sondage', 'Lancer un sondage ou un quiz éclair')}
                                    <ChevronDown className="text-muted-foreground size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                                </summary>
                                <form onSubmit={lancerSondage} className="space-y-2 px-4 pb-4 text-[15px]">
                                    <input className={champ} placeholder={L('question', 'Question')} aria-label={L('question', 'Question')} value={sq} onChange={(e) => setSq(e.target.value)} maxLength={300} required />
                                    {so.map((o, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <input
                                                className={champ}
                                                placeholder={L('option', 'Réponse {{n}}', { n: i + 1 })}
                                                aria-label={L('option', 'Réponse {{n}}', { n: i + 1 })}
                                                value={o}
                                                onChange={(e) => setSo(so.map((x, j) => (j === i ? e.target.value : x)))}
                                                maxLength={120}
                                            />
                                            <label className="flex min-h-11 shrink-0 items-center gap-1 px-1 text-sm" title={L('bonne_reponse', 'Bonne réponse (quiz)')}>
                                                <input type="radio" name="correct" className="size-5" checked={correct === i} onChange={() => setCorrect(i)} /> ✓
                                            </label>
                                        </div>
                                    ))}
                                    <div className="flex flex-wrap gap-2">
                                        {so.length < 6 && (
                                            <button type="button" className={petitBouton} onClick={() => setSo([...so, ''])}>
                                                + {L('ajouter_option', 'Réponse')}
                                            </button>
                                        )}
                                        {correct !== null && (
                                            <button type="button" className={petitBouton} onClick={() => setCorrect(null)}>
                                                {L('sans_bonne', 'Sondage sans bonne réponse')}
                                            </button>
                                        )}
                                        <button type="submit" className={`${petitBouton} bg-primary text-primary-foreground border-primary`}>
                                            {L('lancer', 'Lancer')}
                                        </button>
                                    </div>
                                </form>
                            </details>
                        )}

                        {/* Notes personnelles : repliées aussi. */}
                        {!prof && (
                            <details className={repli}>
                                <summary className={enteteRepli}>
                                    {L('notes', 'Mes notes')}
                                    <ChevronDown className="text-muted-foreground size-5 transition-transform group-open:rotate-180" aria-hidden="true" />
                                </summary>
                                <div className="px-4 pb-4">
                                    <textarea
                                        rows={8}
                                        className="border-muted-foreground/40 bg-background text-foreground focus:border-primary focus:ring-primary w-full rounded-xl border px-3 py-2.5 text-base focus:ring-1 focus:outline-none md:text-sm"
                                        value={notes}
                                        aria-label={L('notes', 'Mes notes')}
                                        onChange={(e) => changerNotes(e.target.value)}
                                        placeholder={L('notes_aide', 'Tes notes restent privées et sont gardées après le live.')}
                                    />
                                    <p className="text-muted-foreground mt-1 min-h-5 text-sm">
                                        {notesEtat === 'saving' ? L('enregistrement', 'Enregistrement…') : notesEtat === 'saved' ? L('enregistre', 'Enregistré') : ''}
                                    </p>
                                </div>
                            </details>
                        )}
                    </div>
                </div>
            </div>

            {action && (
                <nav
                    aria-label={L('titre', 'Cours en direct')}
                    className="border-border/70 bg-background/95 fixed inset-x-0 bottom-[var(--app-tabbar-total)] z-30 border-t backdrop-blur md:static md:border-0 md:bg-transparent md:backdrop-blur-none"
                >
                    <div className="mx-auto flex max-w-5xl px-4 py-2 md:pb-6">{action}</div>
                </nav>
            )}
        </AppLayout>
    );
}
