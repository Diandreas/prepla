import { useT } from '@/lib/i18n/traduire';
import { Link } from '@inertiajs/react';
import { useState } from 'react';
import '../../css/lesson-trail.css';
import { type JourneyAction, titreDeMission } from './daily-mission';
import { MontrealBanner } from './montreal-banner';
import { ChevronRight, ClipboardList, LoaderCircle, LockKeyhole, PreplaIcon } from './prepla-icons';
import { Renard } from './renard';
import { DialogTrigger } from './ui/dialog';

interface Props {
    action: JourneyAction;
    level?: string;
    goal?: string;
    following: { id: string | number; icon: string; title: string; level: string }[];
    reviewCount: number;
    dueErrors: number;
    progress: string;
    lostStreak: boolean;
    started: boolean;
}

// Le chemin est une fenêtre sur le chapitre. La destination de la séance
// reste celle du serveur, y compris en rattrapage ou à un changement de palier.
export function LessonTrail({ action, level, goal, following, reviewCount, dueErrors, progress, lostStreak, started }: Props) {
    const { t } = useT();
    const [busy, setBusy] = useState(false);
    const exam = action.kind === 'exam';
    const practice = action.kind === 'practice';
    const icon = exam ? 'trophy' : practice ? 'target' : action.kind === 'remedial' ? 'lightbulb' : 'book';
    const label = exam
        ? t('Passer mon épreuve')
        : practice
          ? t('M’entraîner')
          : action.kind === 'remedial'
            ? t('Revoir la leçon')
            : started
              ? t('Continuer ma séance')
              : t('Commencer la leçon');
    const review = dueErrors > 0 || reviewCount > 0;
    const links = following.length;
    return (
        <section aria-labelledby="daily-mission-title" className="lesson-trail">
            <MontrealBanner
                page="home"
                guide={
                    <DialogTrigger asChild>
                        <button className="trail-guide" type="button" aria-label={t('Mon parcours') + ' · ' + progress} title={t('Mon parcours')}>
                            <ClipboardList size={28} aria-hidden />
                            <span>{progress}</span>
                        </button>
                    </DialogTrigger>
                }
                levelLink={
                    level && (
                        <Link
                            href={`${route('niveaux')}#${level}`}
                            className="inline-flex min-h-11 items-center px-2 text-[13px] font-bold underline underline-offset-4"
                            aria-label={t('Niveau {niveau} : voir ce que ce niveau veut dire', { niveau: level })}
                        >
                            {t('Niveau {niveau}', { niveau: level })}
                        </Link>
                    )
                }
            >
                <h1 id="daily-mission-title">{titreDeMission(action.title, t)}</h1>
            </MontrealBanner>
            <p className="trail-focus text-muted-foreground">{goal ?? t(action.description)}</p>
            <div className="trail-map" data-links={links}>
                <Link
                    href={action.url}
                    data-action-principale
                    aria-current="step"
                    aria-busy={busy}
                    aria-live="polite"
                    onStart={() => setBusy(true)}
                    onFinish={() => setBusy(false)}
                    className="trail-start"
                >
                    <span className="trail-bubble">{busy ? t('Préparation de ta séance…') : label}</span>
                    <span className="trail-disc">
                        {busy ? <LoaderCircle size={38} className="animate-spin" /> : <PreplaIcon name={icon} size={42} />}
                    </span>
                </Link>
                <div className="trail-bend">
                    {links > 0 && (
                        <svg className="trail-line" aria-hidden="true" viewBox="0 0 320 212" preserveAspectRatio="none">
                            <path d={links > 1 ? 'M160 0 C160 46 82 36 82 102 S150 165 160 208' : 'M160 0 C160 46 82 36 82 102'} />
                        </svg>
                    )}
                    <div className="trail-friend" aria-hidden="true">
                        <Renard
                            pose={
                                busy
                                    ? 'reflechit'
                                    : lostStreak
                                      ? 'serie-perdue'
                                      : exam
                                        ? 'encourage'
                                        : practice
                                          ? 'ecoute'
                                          : action.kind === 'remedial'
                                            ? 'reflechit'
                                            : 'welcome'
                            }
                            size={156}
                            decoratif
                        />
                    </div>
                    {following.map((item, i) => (
                        <div key={item.id} className={`trail-stop stop-${i}`}>
                            <div className="trail-disc">
                                <PreplaIcon name={item.icon} size={31} variant="ink" />
                                <span className="trail-lock">
                                    <LockKeyhole size={14} />
                                </span>
                            </div>
                            <span className="trail-label">
                                {item.title}
                                {item.level && item.level !== level ? ' · ' + item.level : ''}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
            {busy && (
                <p role="status" className="text-muted-foreground px-2 text-center text-sm">
                    {t('Tes exercices sont en cours d’écriture, cela peut prendre une trentaine de secondes.')}
                </p>
            )}
            {review && (
                <Link
                    href={dueErrors > 0 ? route('errors.practice') : route('dictionary.review_page')}
                    className="trail-review text-primary-texte hover:bg-primary/5"
                >
                    <PreplaIcon name={dueErrors > 0 ? 'review' : 'vocabulary'} size={24} />
                    {dueErrors > 0 ? t('Revoir mes erreurs ({n})', { n: dueErrors }) : t('Réviser mes mots') + ' (' + Math.min(reviewCount, 5) + ')'}
                    <ChevronRight size={16} />
                </Link>
            )}
        </section>
    );
}
