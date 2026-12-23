import { StudyHeading } from '@/components/study-heading';
import { ArtIcon } from '@/components/art-icon';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, CheckCircle2 } from '@/components/prepla-icons';
import { useT } from '@/lib/i18n/traduire';

/**
 * « Comment apprendre ici » : la page qui manquait.
 *
 * La plateforme explique chaque écran une fois qu'on y est, mais personne ne
 * disait COMMENT s'y prendre. Un apprenant seul devant une liste d'exercices
 * refait ce qu'il réussit déjà et évite ce qui résiste.
 *
 * Tout tient en une page, et la dernière carte est la SIENNE.
 */
interface Portrait {
    prenom: string | null;
    niveau: string | null;
    examen_vise: string | null;
    jours_avant_examen: number | null;
    serie_en_cours: number;
    activite: { exercices_en_tout: number };
    prochaine_etape: { quoi: string; pourquoi: string; ou: string | null };
}

const ETAPES = [
    {
        icon: 'book',
        tone: 'blue' as const,
        titre: 'Commence par ton parcours',
        texte: "Une leçon courte, puis des exercices dessus : tu n'as rien à choisir.",
    },
    {
        icon: 'puzzle',
        tone: 'mint' as const,
        titre: "Entraîne-toi au format de l'examen",
        texte: "Dans « Pratiquer », fais chaque partie de l'épreuve : le jour J, rien ne te surprendra.",
    },
    {
        icon: 'review',
        tone: 'rose' as const,
        titre: 'Reprends tes erreurs, toujours',
        texte: "Dix minutes sur tes erreurs valent une heure d'exercices neufs.",
    },
    {
        icon: 'speaking',
        tone: 'amber' as const,
        titre: 'Parle à voix haute, même seul',
        texte: "Enregistre-toi, écoute-toi, recommence : c'est comme ça qu'on ose le jour J.",
    },
];

const REGLES = [
    'Mieux vaut vingt minutes chaque jour qu’une matinée le dimanche.',
    'Un exercice raté t’apprend plus qu’un exercice réussi : ne le fuis pas.',
    'Si tu bloques, demande au coach — il sait où tu en es.',
    'Fais une épreuve blanche complète avant le jour J, en conditions réelles.',
];

export default function Guide({ portrait }: { portrait: Portrait | null }) {
    const prenom = portrait?.prenom;
    const debutant = (portrait?.activite?.exercices_en_tout ?? 0) === 0;
    const { t } = useT();

    return (
        <AppLayout>
            <Head title={t('Comment apprendre ici')} />
            <div className="mx-auto w-full max-w-2xl px-4 pt-4 pb-6 md:py-8">
                <StudyHeading
                    page="tools"
                    title={prenom ? t('{prenom}, voilà comment on avance ici.', { prenom }) : t('Voilà comment on avance ici.')}
                />
                <p className="text-muted-foreground mt-1.5 text-[15px] leading-snug">
                    {debutant ? t('Quatre gestes, pas un de plus. Lis-les une fois, puis commence.') : t('Quatre gestes. Si tu tournes en rond, il en manque souvent un.')}
                </p>
                {portrait?.examen_vise && (
                    <p className="text-muted-foreground mt-1 text-sm font-semibold">
                        {t('Ton objectif : {examen}', { examen: portrait.examen_vise })}
                        {portrait.niveau ? t(' · niveau {niveau}', { niveau: portrait.niveau }) : ''}
                        {portrait.jours_avant_examen != null ? t(' · dans {n} jours', { n: portrait.jours_avant_examen }) : ''}
                    </p>
                )}

                <section aria-labelledby="guide-etapes" className="mt-5">
                    <h2 id="guide-etapes" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                        {t('Les quatre gestes')}
                    </h2>
                    <ol className="divide-border mt-1 divide-y">
                        {ETAPES.map((etape, index) => (
                            <li key={etape.titre} className="flex min-h-[72px] items-center gap-3 py-2.5">
                                <ArtIcon name={etape.icon} size={40} tone={etape.tone} />
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-foreground text-base leading-snug font-bold">
                                        <span className="sr-only">{index + 1}. </span>
                                        {t(etape.titre)}
                                    </h3>
                                    <p className="text-muted-foreground text-[15px] leading-snug">{t(etape.texte)}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                <section aria-labelledby="guide-regles" className="mt-5">
                    <h2 id="guide-regles" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                        {t('Quatre choses qui changent tout')}
                    </h2>
                    <ul className="mt-2 space-y-2">
                        {REGLES.map((regle) => (
                            <li key={regle} className="text-foreground flex items-start gap-2.5 text-[15px] leading-snug">
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                <span>{t(regle)}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {portrait?.prochaine_etape && (
                    <section aria-labelledby="guide-maintenant" className="mt-6">
                        <h2 id="guide-maintenant" className="text-muted-foreground px-1 text-xs font-bold tracking-wider uppercase">
                            {t('Et pour toi, maintenant')}
                        </h2>
                        <p className="text-foreground mt-2 text-[15px] leading-snug">
                            <span className="font-bold">{t(portrait.prochaine_etape.quoi)}</span>
                            {' — '}
                            {t(portrait.prochaine_etape.pourquoi)}.
                        </p>
                        {portrait.serie_en_cours > 1 && (
                            <p className="text-muted-foreground mt-1 text-sm font-semibold">{t('{n} jours d’affilée. Ne casse pas la série.', { n: portrait.serie_en_cours })}</p>
                        )}
                        <div className="mt-4 flex flex-col gap-2">
                            <Link
                                href="/practice"
                                data-cta
                                className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {t(portrait.prochaine_etape.ou ?? 'Pratiquer')}
                                <ArrowRight className="h-5 w-5" aria-hidden="true" />
                            </Link>
                            <Link
                                href="/ai-tools/explainer"
                                className="text-primary-texte hover:bg-muted focus-visible:ring-ring inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {t('En parler avec le coach')}
                            </Link>
                        </div>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
