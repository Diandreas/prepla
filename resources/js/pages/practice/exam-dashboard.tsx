import { ArtIcon } from '@/components/art-icon';
import { Illustration } from '@/components/illustration';
import { Renard } from '@/components/renard';
import AppLayout from '@/layouts/app-layout';
import { instanceCourante } from '@/lib/instance';
import type { ExamRecord, ExamSection, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import * as Flags from 'country-flag-icons/react/3x2';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Clock3, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function FlagImg({ flag }: { flag: string }) {
    const points = [...flag].map((character) => character.codePointAt(0)! - 0x1f1e6);
    const code = points.length === 2 && points.every((point) => point >= 0 && point <= 25) ? String.fromCharCode(65 + points[0], 65 + points[1]) : '';
    const Flag = code ? (Flags as Record<string, React.ComponentType<{ className?: string }>>)[code] : null;
    return Flag ? <Flag className="w-6 rounded-sm" /> : <span>{flag}</span>;
}

interface Props {
    learnerLevel: string;
    canSimulate: boolean;
    /** La durée officielle du niveau, quand l'examen en décrit une. */
    levelDuration?: number | null;
    levelIsOfficial?: boolean;
    exam: ExamRecord & { sections: ExamSection[] };
    sectionProgress: Record<number, number>;
    /** Ce qu'on propose de faire maintenant, et pourquoi. */
    prochain?: { pourquoi: string };
    /** Les parties de l'épreuve, dans l'ordre, telles que l'examen les nomme. */
    examParts?: ExamPart[];
    /** Le document qui atteste la structure de ce palier, et sa date de lecture. */
    attestation?: { document: string; date: string } | null;
    /** Les types qui ne reproduisent aucune partie de l'épreuve. */
    pedagogicalTypeIds?: number[];
}

/**
 * Une partie de l'épreuve — « Leseverstehen, Teil 1 » — telle que le candidat la
 * rencontre : son nom officiel, sa tâche, son nombre d'items et ses points.
 */
interface ExamPart {
    section_slug: string;
    section_name: string;
    skill_type: string | null;
    part: number | null;
    name: string | null;
    name_fr: string | null;
    task: string | null;
    items: number | null;
    item_range: string | null;
    /** Une ou deux ecoutes : l'organisme le publie partie par partie. */
    ecoutes?: number | null;
    points: number | null;
    source: string | null;
    exercise_type_id: number | null;
    /** Pourquoi cette partie ne s'ouvre pas encore, le cas échéant. */
    raison?: string | null;
}

// La scène du renard pour chaque compétence (la grammaire n'en a pas : elle garde son icône).
const skillScenes: Record<string, string> = {
    reading: '/illustrations/competences/lecture.webp',
    listening: '/illustrations/competences/ecoute.webp',
    writing: '/illustrations/competences/ecrit.webp',
    speaking: '/illustrations/competences/oral.webp',
};

const skills: Record<string, { icon: string; tone: 'blue' | 'mint' | 'amber' | 'rose'; description: string }> = {
    reading: { icon: 'book', tone: 'blue', description: 'Comprends les textes, repère les idées essentielles.' },
    listening: { icon: 'listening', tone: 'mint', description: 'Entraîne ton oreille et repère les informations utiles.' },
    writing: { icon: 'writing', tone: 'rose', description: 'Structure tes idées et trouve les mots justes.' },
    speaking: { icon: 'speaking', tone: 'amber', description: 'Prends la parole et gagne en aisance.' },
    // Les Sprachbausteine de telc sont un module de GRAMMAIRE : sans entrée ici,
    // ils héritaient de la description de la lecture — « comprends les textes ».
    grammar: { icon: 'writing', tone: 'blue', description: 'Travaille les structures et le choix des mots.' },
};

export default function ExamDashboard({
    exam,
    sectionProgress,
    learnerLevel,
    canSimulate,
    levelDuration,
    levelIsOfficial,
    examParts = [],
    attestation = null,
    pedagogicalTypeIds = [],
    prochain,
}: Props) {
    const isBeginner = ['A0', 'A1', 'A2'].includes(learnerLevel);
    const availableSections = exam.sections.filter((section) => (section.exercise_types?.length ?? 0) > 0);
    const { t } = useTranslation();
    const { flash } = usePage<SharedData & { flash?: { error?: string; success?: string } }>().props;
    // La durée du niveau quand l'examen la publie : un examen peut annoncer un
    // temps COMMUN à deux modules — telc donne 90 minutes pour la lecture et les
    // Sprachbausteine ensemble — et la somme des modules la dépasserait alors.
    const totalExamMinutes = levelDuration ?? (exam.sections.reduce((total, section) => total + (section.time_limit ?? 0), 0) || 180);
    const attempts = Object.values(sectionProgress).reduce((total, count) => total + count, 0);
    // Les parties de l'épreuve, regroupées par module et dans l'ordre. C'est sous
    // ces noms que le candidat révise, et non sous nos noms de formats internes.
    const partsBySection = examParts.reduce<{ slug: string; name: string; skill: string | null; parts: ExamPart[] }[]>((groups, part) => {
        const last = groups[groups.length - 1];
        if (last && last.slug === part.section_slug) {
            last.parts.push(part);
        } else {
            groups.push({ slug: part.section_slug, name: part.section_name, skill: part.skill_type, parts: [part] });
        }
        return groups;
    }, []);
    const allPartsOfficial = examParts.length > 0 && examParts.every((part) => part.source === 'officiel');
    const pedagogicalCount = pedagogicalTypeIds.length;

    // Un module de l'épreuve tient en une ligne repliée : ses parties s'ouvrent
    // sur demande, la page ne fait plus quatre écrans.
    const ligne =
        'hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 items-center gap-3 px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset';
    const titreSection = 'text-muted-foreground mb-2 px-1 text-xs font-bold tracking-wider uppercase';

    return (
        <AppLayout>
            <Head title={`${exam.name} - ${t('page_titles.practice')}`} />
            <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-3 pb-6 sm:space-y-7 sm:px-6 sm:py-8">
                <header className="flex items-center gap-2">
                    {exam.language?.flag && <FlagImg flag={exam.language.flag} />}
                    <h1 className="text-foreground min-w-0 flex-1 truncate text-base font-extrabold sm:text-2xl">
                        {exam.name} <span className="text-muted-foreground font-bold">· {learnerLevel}</span>
                    </h1>
                    {attempts > 0 && (
                        <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('practice.section_attempts', { count: attempts, defaultValue: '{{count}} tentatives' })}
                        </span>
                    )}
                </header>

                {flash?.error && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                    >
                        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-sm font-bold">{flash.error}</p>
                            <p className="mt-1 text-xs leading-relaxed opacity-80">
                                {t(
                                    'practice.generation_error_hint',
                                    'Tu peux choisir un autre format ou réessayer un peu plus tard. Ta progression est conservée.',
                                )}
                            </p>
                        </div>
                    </div>
                )}
                {flash?.success && (
                    <p
                        role="status"
                        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                    >
                        {flash.success}
                    </p>
                )}

                {/* CE QU'ON FAIT MAINTENANT : une action, motivée, en haut. */}
                {prochain && (
                    <section aria-labelledby="practice-continuer" className="border-primary/25 bg-primary/5 rounded-2xl border p-3 sm:p-5">
                        <div className="flex items-center gap-3">
                            <Renard pose="encourage" size={56} decoratif className="mx-0 h-14 w-14 shrink-0 drop-shadow-none" />
                            <div className="min-w-0 flex-1">
                                <h2 id="practice-continuer" className="text-primary-texte text-xs font-bold tracking-wider uppercase">
                                    On continue
                                </h2>
                                <p className="text-foreground mt-0.5 text-[15px] leading-snug font-bold">{prochain.pourquoi}</p>
                            </div>
                        </div>
                        <Link
                            href={route('practice.continuer', exam.id)}
                            data-action-principale
                            className="bg-primary text-primary-foreground focus-visible:ring-ring mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-extrabold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none sm:w-auto"
                        >
                            Commencer
                            <ArrowRight className="h-5 w-5" aria-hidden="true" />
                        </Link>
                    </section>
                )}

                <section aria-labelledby="practice-skills-title">
                    <h2 id="practice-skills-title" className={titreSection}>
                        {t('practice.by_skill', 'Quelle compétence veux-tu travailler ?')}
                    </h2>
                    {availableSections.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                            {availableSections.map((section) => {
                                const skill = skills[section.skill_type] ?? skills.reading;
                                const count = sectionProgress[section.id] ?? 0;
                                const types = section.exercise_types?.length ?? 0;
                                return (
                                    <Link
                                        key={section.id}
                                        href={route('practice.section', [exam.id, section.id])}
                                        className="group border-border bg-card hover:border-primary/50 focus-visible:ring-ring flex min-h-[72px] items-center gap-2.5 rounded-2xl border p-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:gap-4 sm:p-4"
                                    >
                                        {instanceCourante().mascotte && skillScenes[section.skill_type] ? (
                                            <Illustration
                                                src={skillScenes[section.skill_type]}
                                                alt=""
                                                size={44}
                                                className="mx-0 size-9 shrink-0 drop-shadow-none min-[400px]:size-11"
                                            />
                                        ) : (
                                            <ArtIcon name={skill.icon} size={40} tone={skill.tone} />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <h3
                                                lang="fr"
                                                className="text-foreground line-clamp-2 text-sm leading-tight font-extrabold break-words hyphens-auto sm:text-base"
                                            >
                                                {section.name}
                                            </h3>
                                            <p className="text-muted-foreground mt-0.5 truncate text-xs font-semibold">
                                                {count > 0 ? (
                                                    <span className="text-emerald-700 dark:text-emerald-300">
                                                        {t('practice.section_attempts', { count, defaultValue: '{{count}} tentatives' })}
                                                    </span>
                                                ) : (
                                                    t('practice.section_exercise_types', { count: types })
                                                )}
                                            </p>
                                            {/* La description complète reste là où il y a la place. */}
                                            <p className="text-muted-foreground mt-1 hidden text-xs leading-relaxed sm:block">
                                                {t(`practice.skill_description_${section.skill_type}`, skill.description)}
                                                {!isBeginner && section.time_limit != null && section.time_limit > 0 && (
                                                    <span className="ml-1 inline-flex items-center gap-1">
                                                        · <Clock3 className="h-3 w-3" aria-hidden="true" /> {section.time_limit} min à l’examen
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="border-border bg-card text-muted-foreground rounded-2xl border p-4 text-center text-sm">
                            {t(
                                'practice.no_sections',
                                'Les compétences de cet examen ne sont pas encore disponibles. Retrouve tes leçons dans ton parcours.',
                            )}
                        </p>
                    )}
                </section>

                {/* L'ÉPREUVE BLANCHE, en une ligne ; pour un débutant, le rappel du parcours. */}
                <section aria-labelledby="practice-exam-title">
                    <h2 id="practice-exam-title" className={titreSection}>
                        {levelIsOfficial ? 'Épreuve blanche' : 'Entraînement au format'}
                    </h2>
                    <div className="border-border bg-card overflow-hidden rounded-2xl border">
                        {canSimulate ? (
                            <Link href={route('practice.simulate', exam.id)} className={`group ${ligne}`}>
                                <ArtIcon name="clock" size={36} tone="amber" />
                                <div className="min-w-0 flex-1">
                                    <p className="text-foreground text-[15px] leading-tight font-bold">
                                        {isBeginner ? `Entraînement préparé au niveau ${learnerLevel}` : t('practice.exam_mode_title')}
                                    </p>
                                    <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
                                        {isBeginner
                                            ? 'Sujets publiés pour ton niveau, sans résultat officiel.'
                                            : `Durée de référence : ${totalExamMinutes} min. Le contenu disponible peut ne pas couvrir une épreuve complète.`}
                                    </p>
                                </div>
                                <span className="text-primary-texte hidden shrink-0 text-sm font-bold min-[400px]:inline">
                                    {t('practice.exam_mode_start')}
                                </span>
                                <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0 min-[400px]:hidden" aria-hidden="true" />
                            </Link>
                        ) : (
                            <Link href={route('dashboard')} className={`group ${ligne}`}>
                                <ArtIcon name="clock" size={36} tone="amber" />
                                <div className="min-w-0 flex-1">
                                    <p className="text-foreground text-[15px] leading-tight font-bold">D’abord les bases · niveau {learnerLevel}</p>
                                    <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
                                        L’examen complet n’est pas la prochaine étape : ton parcours alterne leçon, pratique et validation.
                                    </p>
                                </div>
                                <span className="text-primary-texte hidden shrink-0 text-sm font-bold min-[400px]:inline">Mon parcours</span>
                                <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0 min-[400px]:hidden" aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                </section>

                {partsBySection.length > 0 && (
                    <section aria-labelledby="practice-exam-parts-title">
                        <h2 id="practice-exam-parts-title" className={titreSection}>
                            Partie par partie
                        </h2>
                        <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border">
                            {partsBySection.map((group) => {
                                const skill = skills[group.skill ?? 'reading'] ?? skills.reading;
                                return (
                                    <details key={group.slug} className="group/module">
                                        <summary className={`${ligne} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                                            <ArtIcon name={skill.icon} size={32} tone={skill.tone} />
                                            <span className="text-foreground min-w-0 flex-1 text-[15px] leading-tight font-bold">{group.name}</span>
                                            <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                                                {group.parts.length === 1 ? '1 partie' : group.parts.length + ' parties'}
                                            </span>
                                            <ChevronDown
                                                className="text-muted-foreground h-4 w-4 shrink-0 transition-transform group-open/module:rotate-180"
                                                aria-hidden="true"
                                            />
                                        </summary>
                                        <ul className="divide-border bg-muted/30 divide-y border-t">
                                            {group.parts.map((part, index) => {
                                                const label = part.name ?? 'Partie ' + (part.part ?? index + 1);
                                                const corps = (
                                                    <>
                                                        <p className="text-foreground text-sm leading-tight font-bold">
                                                            {label}
                                                            {part.name_fr && (
                                                                <span className="text-muted-foreground ml-1.5 text-xs font-medium">
                                                                    {part.name_fr}
                                                                </span>
                                                            )}
                                                        </p>
                                                        {part.task && (
                                                            <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs leading-snug sm:line-clamp-none">
                                                                {part.task}
                                                            </p>
                                                        )}
                                                        <p className="text-muted-foreground mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-semibold">
                                                            {part.items != null && (
                                                                <span>
                                                                    {part.items === 1 ? '1 tâche' : part.items + ' questions'}
                                                                    {part.item_range ? ' · ' + part.item_range : ''}
                                                                </span>
                                                            )}
                                                            {part.points != null && <span>{part.points} points</span>}
                                                            {/* Une ou deux écoutes change tout : s'entraîner en réécoutant
                                                                à volonté, c'est se préparer à un autre examen. */}
                                                            {part.ecoutes != null && (
                                                                <span>{part.ecoutes === 1 ? 'une seule écoute' : part.ecoutes + ' écoutes'}</span>
                                                            )}
                                                            {part.source === 'officiel' ? (
                                                                <span className="text-emerald-700 dark:text-emerald-300">détail officiel</span>
                                                            ) : part.source === 'architecture' ? (
                                                                <span className="text-amber-700 dark:text-amber-300">partie reconstituée</span>
                                                            ) : (
                                                                <span className="text-sky-700 dark:text-sky-300">tâche reconstituée</span>
                                                            )}
                                                            {!part.exercise_type_id && (
                                                                <span>{part.raison ?? 'entraînement pas encore disponible'}</span>
                                                            )}
                                                        </p>
                                                    </>
                                                );

                                                return (
                                                    <li key={part.section_slug + '-' + (part.part ?? index)}>
                                                        {part.exercise_type_id ? (
                                                            <Link
                                                                href={
                                                                    route('practice.drill.type', [exam.id, part.exercise_type_id]) +
                                                                    (part.part ? '?partie=' + part.part : '')
                                                                }
                                                                className="group hover:bg-muted/60 focus-visible:ring-ring flex min-h-14 items-center gap-3 py-2 pr-3 pl-4 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                                                            >
                                                                <div className="min-w-0 flex-1">{corps}</div>
                                                                <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
                                                            </Link>
                                                        ) : (
                                                            <div className="py-2 pr-3 pl-4 opacity-70">{corps}</div>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </details>
                                );
                            })}
                        </div>
                        {/* D'où vient ce qu'on affirme : quel document l'atteste, et quand il a été lu.
                            Replié : la source reste à un geste, sans pousser la page. */}
                        <details className="text-muted-foreground mt-1 px-1 text-xs leading-snug">
                            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 font-semibold [&::-webkit-details-marker]:hidden">
                                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                                {allPartsOfficial ? 'Détail officiel : d’où il vient' : 'D’où viennent ces parties ?'}
                            </summary>
                            <p>
                                {allPartsOfficial
                                    ? 'Chaque partie telle qu’elle tombe à l’examen, avec ses questions et ses points.'
                                    : 'Chaque partie telle qu’elle tombe à l’examen. Là où l’examen ne publie pas le détail d’une tâche, nous l’avons reconstitué, sans annoncer ni questions ni points.'}
                            </p>
                            {attestation?.document && (
                                <p className="mt-1 break-words">
                                    Vérifié le {attestation.date} sur&nbsp;: {attestation.document}
                                </p>
                            )}
                            {pedagogicalCount > 0 && (
                                <p className="mt-1">
                                    Les compétences ci-dessus proposent aussi {pedagogicalCount} formats d’entraînement qui ne reproduisent pas une
                                    partie de l’épreuve.
                                </p>
                            )}
                        </details>
                    </section>
                )}

                <section aria-labelledby="practice-personal-title">
                    <h2 id="practice-personal-title" className={titreSection}>
                        {t('practice.personalized_title', 'Ton espace personnel')}
                    </h2>
                    <div className="border-border bg-card divide-border grid grid-cols-1 divide-y overflow-hidden rounded-2xl border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                        <Link href={route('errors.practice')} className={`group ${ligne}`}>
                            <ArtIcon name="review" size={32} tone="rose" />
                            <div className="min-w-0 flex-1">
                                <p className="text-foreground text-[15px] leading-tight font-bold">
                                    {t('practice.mistakes_review_title', 'Rebondir après une erreur')}
                                </p>
                                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                    {t('practice.mistakes_review_desc', 'Reprends ce qui t’a posé problème et consolide tes acquis.')}
                                </p>
                            </div>
                            <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
                        </Link>
                        <Link href={route('dictionary.index')} className={`group ${ligne}`}>
                            <ArtIcon name="vocabulary" size={32} tone="mint" />
                            <div className="min-w-0 flex-1">
                                <p className="text-foreground text-[15px] leading-tight font-bold">
                                    {t('practice.dictionary_title', 'Mon dictionnaire')}
                                </p>
                                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                    {t('practice.dictionary_desc', 'Retrouve tes mots sauvegardés et révise-les régulièrement.')}
                                </p>
                            </div>
                            <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
                        </Link>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
