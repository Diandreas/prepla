import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n/traduire';
import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Circle } from 'lucide-react';

interface Seance {
    id: number;
    parcours: string;
    titre: string;
    prevue: string | null;
    faite_le: string | null;
    faite_par: string | null;
    en_retard: boolean;
}
interface Classe {
    classe: string;
    enseignants: string[];
    total: number;
    faites: number;
    en_retard: number;
    derniere: string | null;
    seances: Seance[];
}

/**
 * Suivi des enseignants, pour le responsable du centre : classe par classe, les
 * séances du parcours faites en classe, celles qui restent, et celles en retard
 * (date prévue passée, pas encore cochées par l'enseignant).
 */
export default function SuiviEnseignants({ classes }: { classes: Classe[] }) {
    const { t, locale } = useT();
    const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '–');

    return (
        <AppLayout>
            <Head title={t('Suivi des enseignants')} />
            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
                <div>
                    <Link href="/center/cours" className="text-muted-foreground hover:text-foreground text-sm">
                        ← {t('Parcours')}
                    </Link>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight">{t('Suivi des enseignants')}</h1>
                    <p className="text-muted-foreground text-sm">
                        {t(
                            'Chaque enseignant coche « Faite en classe » dans le suivi de son parcours. Une séance est en retard quand sa date prévue est passée sans être cochée.',
                        )}
                    </p>
                </div>

                {classes.length === 0 && <p className="text-muted-foreground text-sm">{t('Aucune classe pour le moment.')}</p>}

                {classes.map((c) => (
                    <section key={c.classe} className="bg-card space-y-3 rounded-xl border p-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                                <h2 className="text-lg font-semibold">{c.classe}</h2>
                                <p className="text-muted-foreground text-sm">
                                    {c.enseignants.length > 0 ? c.enseignants.join(', ') : t('Aucun enseignant')}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                <Badge variant="secondary">{t('{f} / {n} séances faites', { f: c.faites, n: c.total })}</Badge>
                                {c.en_retard > 0 && <Badge variant="destructive">{t('{n} en retard', { n: c.en_retard })}</Badge>}
                                <span className="text-muted-foreground">{t('Dernière : {d}', { d: date(c.derniere) })}</span>
                            </div>
                        </div>
                        {c.total === 0 ? (
                            <p className="text-muted-foreground text-sm">{t('Aucun parcours rattaché à cette classe.')}</p>
                        ) : (
                            <ul className="divide-y text-sm">
                                {c.seances.map((s) => (
                                    <li key={s.id} className="flex flex-wrap items-center gap-2 py-2">
                                        {s.faite_le ? (
                                            <CheckCircle2 className="size-4 text-emerald-600" aria-label={t('Faite')} />
                                        ) : s.en_retard ? (
                                            <AlertTriangle className="size-4 text-red-600" aria-label={t('En retard')} />
                                        ) : (
                                            <Circle className="text-muted-foreground size-4" aria-label={t('À faire')} />
                                        )}
                                        <span className="font-medium">{s.titre}</span>
                                        <span className="text-muted-foreground">· {s.parcours}</span>
                                        <span className="text-muted-foreground ml-auto">
                                            {s.faite_le
                                                ? t('Faite le {d}{par}', { d: date(s.faite_le), par: s.faite_par ? ` (${s.faite_par})` : '' })
                                                : s.prevue
                                                  ? t('Prévue le {d}', { d: date(s.prevue) })
                                                  : t('Pas de date prévue')}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                ))}
            </div>
        </AppLayout>
    );
}
