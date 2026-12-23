import { StudyHeading } from '@/components/study-heading';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Illustration } from '@/components/illustration';
import { instanceCourante } from '@/lib/instance';
import { useT, type Vars } from '@/lib/i18n/traduire';
import { PreplaIcon, ArrowLeft } from '@/components/prepla-icons';
import { AttemptRow } from './index';
import * as Flags from 'country-flag-icons/react/3x2';
import type { ExerciseAttempt } from '@/types';

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map(c => c.codePointAt(0)! - 0x1F1E6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImg({ flag, size = 16 }: { flag: string; size?: number }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) return <FlagComponent style={{ width: size, borderRadius: 2, display: 'inline-block', verticalAlign: 'middle' }} />;
    return <span>{flag}</span>;
}

interface Props {
    attempts: {
        data: ExerciseAttempt[];
        current_page: number;
        last_page: number;
        next_page_url: string | null;
        prev_page_url: string | null;
    };
}

/** « Aujourd’hui », « Hier », « vendredi 5 déc. » : le jour d'une tentative. */
function jourDe(iso: string, t: (fr: string, vars?: Vars) => string, locale: string): { cle: string; libelle: string } {
    const d = new Date(iso);
    const cle = d.toLocaleDateString('fr-CA');
    const aujourdhui = new Date();
    const hier = new Date();
    hier.setDate(aujourdhui.getDate() - 1);
    if (cle === aujourdhui.toLocaleDateString('fr-CA')) return { cle, libelle: t('Aujourd’hui') };
    if (cle === hier.toLocaleDateString('fr-CA')) return { cle, libelle: t('Hier') };
    const memeAnnee = d.getFullYear() === aujourdhui.getFullYear();
    return { cle, libelle: d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short', ...(memeAnnee ? {} : { year: 'numeric' }) }) };
}

export default function Attempts({ attempts }: Props) {
    const { t, locale } = useT();
    // « Voir plus » ajoute la page suivante sous les précédentes (pas de pagination).
    const [liste, setListe] = useState<ExerciseAttempt[]>(attempts.data);
    const [chargement, setChargement] = useState(false);
    useEffect(() => {
        setListe((avant) => {
            if (attempts.current_page <= 1) return attempts.data;
            const deja = new Set(avant.map((a) => a.id));
            return [...avant, ...attempts.data.filter((a) => !deja.has(a.id))];
        });
    }, [attempts]);

    const voirPlus = () => {
        if (!attempts.next_page_url) return;
        router.get(attempts.next_page_url, {}, {
            only: ['attempts'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setChargement(true),
            onFinish: () => setChargement(false),
        });
    };

    // Groupées par jour, dans l'ordre (les plus récentes d'abord).
    const jours: { cle: string; libelle: string; tentatives: ExerciseAttempt[] }[] = [];
    for (const attempt of liste) {
        const jour = jourDe(attempt.created_at, t, locale);
        const dernier = jours[jours.length - 1];
        if (dernier && dernier.cle === jour.cle) dernier.tentatives.push(attempt);
        else jours.push({ ...jour, tentatives: [attempt] });
    }

    return (
        <AppLayout>
            <Head title={t('Mes tentatives')} />
            <div className="mx-auto max-w-3xl space-y-4 px-4 pt-1 pb-6 md:py-6">
                <div className="-ml-2 flex items-center gap-1">
                    <Link
                        href={route('results.index')}
                        aria-label={t('Retour aux résultats')}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                    </Link>
                    <StudyHeading page="results" className="min-w-0 flex-1" title={t('Mes tentatives')} />
                </div>

                {liste.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                        {instanceCourante().mascotte ? (
                            <Illustration src="/illustrations/etats/carnet-vide.webp" alt="" size={112} className="mb-3" />
                        ) : (
                            <PreplaIcon name="tasks" size={48} className="mb-4 opacity-40" />
                        )}
                        <p className="text-foreground text-lg font-black">{t('Aucune tentative pour le moment')}</p>
                        <p className="text-muted-foreground mt-1 text-[15px]">{t('Fais des exercices pour voir tes résultats ici.')}</p>
                        <Link
                            href={route('practice.index')}
                            className="bg-primary text-primary-foreground mt-5 flex h-12 w-full max-w-sm items-center justify-center rounded-xl px-5 text-base font-bold transition-opacity hover:opacity-90"
                        >
                            {t('Commencer à pratiquer')}
                        </Link>
                    </div>
                ) : (
                    jours.map((jour) => (
                        <section key={jour.cle} aria-label={jour.libelle} className="space-y-2">
                            <h2 className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">{jour.libelle}</h2>
                            <ul className="border-border divide-border divide-y overflow-hidden rounded-2xl border">
                                {jour.tentatives.map((attempt) => (
                                    <li key={attempt.id}>
                                        <AttemptRow
                                            attempt={attempt}
                                            sansDate
                                            flag={
                                                attempt.exercise?.exam?.language?.flag ? (
                                                    <span className="mr-1">
                                                        <FlagImg flag={attempt.exercise.exam.language.flag} size={14} />
                                                    </span>
                                                ) : null
                                            }
                                        />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))
                )}

                {attempts.next_page_url && liste.length > 0 && (
                    <button
                        type="button"
                        onClick={voirPlus}
                        disabled={chargement}
                        className="border-border text-foreground hover:bg-muted focus-visible:ring-ring flex h-12 w-full items-center justify-center rounded-xl border text-[15px] font-semibold focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                    >
                        {chargement ? t('Chargement…') : t('Voir plus')}
                    </button>
                )}
            </div>
        </AppLayout>
    );
}
