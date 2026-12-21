import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { AvatarInitiales } from '@/components/center/liste-centre';
import { champ, FeuilleBas, Liste, Ligne, LigneInterrupteur, Section, TitrePage, TitreSection } from '@/components/center/mobile-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserPlus } from '@/components/prepla-icons';
import { dateHeure, ilYA } from '@/lib/suivi';
import { useT, type Vars } from '@/lib/i18n/traduire';

interface Classe { id: number; name: string; level: string | null; eleves: number; derniere_activite: string | null }
interface Membre { id: number; name: string; email: string; role: string; depuis: string | null; classes: Classe[] }
interface Invitation { id: number; name: string; email: string; role: string; expire: string | null }

/** Une classe qui ne travaille plus depuis une semaine se voit d'un coup d'oeil. */
function etat(derniere: string | null, t: (fr: string, vars?: Vars) => string): { texte: string; classe: string } {
    if (!derniere) return { texte: t('Aucune activité'), classe: 'text-muted-foreground' };
    const jours = (Date.now() - new Date(derniere).getTime()) / 86_400_000;
    if (jours > 7) return { texte: t('Inactive · {quand}', { quand: ilYA(derniere) }), classe: 'text-amber-600 dark:text-amber-400' };
    return { texte: t('Active · {quand}', { quand: ilYA(derniere) }), classe: 'text-emerald-600 dark:text-emerald-400' };
}

interface ClasseCourte { id: number; name: string; level: string | null }

/** Confier une classe orpheline a quelqu'un de l'equipe, directement depuis l'alerte. */
function ConfierA({ classeId, equipe }: { classeId: number; equipe: { id: number; name: string }[] }) {
    const { t } = useT();
    const [choix, setChoix] = useState('');
    return (
        <div className="flex items-center gap-2 px-4 pb-3 sm:px-3">
            <label htmlFor={`confier-${classeId}`} className="sr-only">
                {t('Confier à')}
            </label>
            <select id={`confier-${classeId}`} value={choix} onChange={(e) => setChoix(e.target.value)} className={champ}>
                <option value="">{t('Confier à…')}</option>
                {equipe.map((m) => (
                    <option key={m.id} value={m.id}>
                        {m.name}
                    </option>
                ))}
            </select>
            <Button
                size="touch"
                variant="outline"
                disabled={!choix}
                onClick={() => router.post(route('center.equipe.classes.attacher', classeId), { user_id: Number(choix) }, { preserveScroll: true })}
            >
                {t('Confier')}
            </Button>
        </div>
    );
}

/**
 * L'equipe d'un centre, pour son responsable : qui enseigne, quelles classes,
 * combien d'eleves, et si ces classes travaillent. Un membre s'ouvre dans une
 * feuille : on lui attribue ou retire des classes d'un interrupteur.
 */
export default function Equipe({
    centre,
    equipe,
    classesSansEnseignant,
    invitations,
    toutesLesClasses = [],
}: {
    centre: { id: number; name: string };
    equipe: Membre[];
    toutesLesClasses?: ClasseCourte[];
    classesSansEnseignant: Classe[];
    invitations: Invitation[];
}) {
    const { t, locale } = useT();
    const [ouvertId, setOuvertId] = useState<number | null>(null);
    // Le membre ouvert est relu dans les props : apres un changement, la feuille suit.
    const ouvert = equipe.find((m) => m.id === ouvertId) ?? null;

    function basculer(m: Membre, classe: ClasseCourte, tenue: boolean) {
        if (tenue) {
            if (confirm(t('Retirer « {classe} » à {nom} ? Ses élèves restent dans la classe.', { classe: classe.name, nom: m.name }))) {
                router.delete(route('center.equipe.classes.retirer', classe.id), { data: { user_id: m.id }, preserveScroll: true });
            }
        } else {
            router.post(route('center.equipe.classes.attacher', classe.id), { user_id: m.id }, { preserveScroll: true });
        }
    }

    const ligneClasse = (k: Classe) => {
        const e = etat(k.derniere_activite, t);
        return (
            <Ligne
                key={k.id}
                href={route('center.classes.show', k.id)}
                titre={
                    <>
                        {k.name}
                        {k.level && <span className="font-normal text-muted-foreground"> · {k.level}</span>}
                    </>
                }
                meta={
                    <>
                        {k.eleves > 1 ? t('{n} élèves', { n: k.eleves }) : t('{n} élève', { n: k.eleves })} ·{' '}
                        <span className={e.classe} title={dateHeure(k.derniere_activite)}>
                            {e.texte}
                        </span>
                    </>
                }
            />
        );
    };

    return (
        <AppLayout>
            <Head title={t('Équipe — {nom}', { nom: centre.name })} />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
                <TitrePage titre={t('Équipe')} sousTitre={centre.name} />
                <Button asChild size="touch" className="w-full sm:w-auto">
                    <Link href={route('teach.invitations')}>
                        <UserPlus className="mr-1.5 h-4 w-4" /> {t('Inviter un enseignant')}
                    </Link>
                </Button>

                {classesSansEnseignant.length > 0 && (
                    <Section titre={t('Classes sans enseignant ({n})', { n: classesSansEnseignant.length })}>
                        <p className="text-[13px] text-muted-foreground">{t("Personne n'y est rattaché : leurs élèves ne sont suivis par aucun professeur.")}</p>
                        <Liste>
                            {classesSansEnseignant.map((k) => (
                                <li key={k.id}>
                                    <ul>{ligneClasse(k)}</ul>
                                    {equipe.length > 0 && <ConfierA classeId={k.id} equipe={equipe} />}
                                </li>
                            ))}
                        </Liste>
                    </Section>
                )}

                <Section titre={t('Membres ({n})', { n: equipe.length })}>
                    <Liste>
                        {equipe.map((m) => (
                            <Ligne
                                key={m.id}
                                onClick={() => setOuvertId(m.id)}
                                className="min-h-[4.5rem]"
                                debut={<AvatarInitiales nom={m.name} />}
                                titre={m.name}
                                meta={
                                    m.classes.length === 0
                                        ? t('Aucune classe')
                                        : `${m.classes.length > 1 ? t('{n} classes', { n: m.classes.length }) : t('{n} classe', { n: m.classes.length })} · ${m.classes.map((k) => k.name).join(', ')}`
                                }
                                fin={<Badge variant={m.role === 'center_admin' ? 'default' : 'secondary'}>{m.role === 'center_admin' ? t('Responsable') : t('Enseignant')}</Badge>}
                            />
                        ))}
                    </Liste>
                </Section>

                {invitations.length > 0 && (
                    <Section titre={t('Invitations en attente')}>
                        <Liste>
                            {invitations.map((i) => (
                                <Ligne
                                    key={i.id}
                                    debut={<AvatarInitiales nom={i.name} />}
                                    titre={i.name}
                                    meta={`${i.email} · ${t("Lien valable jusqu'au {date}", { date: i.expire ? new Date(i.expire).toLocaleDateString(locale, { day: 'numeric', month: 'long' }) : '—' })}`}
                                />
                            ))}
                        </Liste>
                    </Section>
                )}
            </div>

            <FeuilleBas
                ouverte={ouvert !== null}
                onOpenChange={(o) => !o && setOuvertId(null)}
                titre={ouvert?.name ?? ''}
                description={
                    ouvert
                        ? `${ouvert.email}${ouvert.depuis ? t(" · dans l'équipe depuis {date}", { date: new Date(ouvert.depuis).toLocaleDateString(locale, { month: 'long', year: 'numeric' }) }) : ''}`
                        : undefined
                }
            >
                {ouvert && (
                    <>
                        {ouvert.classes.length > 0 && (
                            <>
                                <TitreSection>{t('Ses classes')}</TitreSection>
                                <Liste>{ouvert.classes.map(ligneClasse)}</Liste>
                                {ouvert.classes.length > 1 && (
                                    <p className="text-[13px] text-muted-foreground">
                                        {t('{classes} classes · {eleves} élèves suivis', { classes: ouvert.classes.length, eleves: ouvert.classes.reduce((n, k) => n + k.eleves, 0) })}
                                    </p>
                                )}
                            </>
                        )}
                        {toutesLesClasses.length > 0 && (
                            <>
                                <TitreSection>{t('Attribuer des classes')}</TitreSection>
                                <div className="divide-y divide-border">
                                    {toutesLesClasses.map((k) => {
                                        const tenue = ouvert.classes.some((c) => c.id === k.id);
                                        return <LigneInterrupteur key={k.id} titre={k.name} aide={k.level ?? undefined} actif={tenue} onChange={() => basculer(ouvert, k, tenue)} />;
                                    })}
                                </div>
                            </>
                        )}
                    </>
                )}
            </FeuilleBas>
        </AppLayout>
    );
}
