import { BarreActionBas, champ, libelle, TitrePage } from '@/components/center/mobile-ui';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { avecMarque } from '@/lib/instance';
import { Head, Link, useForm } from '@inertiajs/react';

interface ExamOption {
    id: number;
    name: string;
    language?: string | null;
}

const NIVEAUX = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** Champs de 48 px en 16 px (l'iPhone ne zoome pas). */
const champHaut = champ.replace('h-11', 'h-12');

/** Les trois gestes qui suivent, en lignes courtes sous le titre. */
const GESTES: React.ReactNode[] = [
    <>
        Vos élèves entrent avec le <strong className="text-foreground font-semibold">code</strong> de votre classe.
    </>,
    <>Vous suivez leur précision, leurs séries et leurs erreurs.</>,
    <>Vous leur envoyez un devoir : ils sont prévenus.</>,
];

/**
 * Ouvrir son espace d'enseignant. Les classes, les codes d'invitation et le suivi
 * des élèves existaient déjà, mais seul un super-administrateur pouvait créer
 * l'espace qui les porte : un professeur devait écrire et attendre.
 *
 * Mobile d'abord : un écran de tâche, sans scroll. Les trois gestes en lignes
 * courtes sous le titre, les champs posés sur la page (pas de carte), et
 * « Ouvrir mon espace » collé en bas.
 */
export default function OpenTeacherSpace({
    existing,
    role,
    peutOuvrirUnAutre,
    exams,
    suggestedName,
}: {
    existing?: { id: number; name: string } | null;
    role?: string | null;
    peutOuvrirUnAutre?: boolean;
    exams: ExamOption[];
    suggestedName: string;
}) {
    const form = useForm({
        name: suggestedName,
        exam_id: '' as string,
        classroom_name: 'Ma première classe',
        level: '',
    });

    function submit(event: React.FormEvent) {
        event.preventDefault();
        form.post(route('teach.open.store'));
    }

    const peutOuvrir = !existing || peutOuvrirUnAutre;

    return (
        <AppLayout>
            <Head title={avecMarque('Enseigner avec PrePla')} />
            <div className="mx-auto w-full max-w-xl space-y-4 p-4 md:p-6">
                <TitrePage titre="Suivre mes élèves" sousTitre="Voyez ce que vos élèves réussissent et ratent." />

                {existing && (
                    <div className="border-border space-y-3 rounded-xl border px-4 py-3">
                        <p className="text-[15px]">
                            {/* Le personnel est vouvoyé ; l'élève de centre, tutoyé. */}
                            {role === 'student' ? 'Tu fais' : 'Vous faites'} déjà partie de l'espace <strong>{existing.name}</strong>
                            {role === 'student' ? ' en tant qu’élève.' : '.'}
                        </p>
                        {role !== 'student' && (
                            <Button asChild size="touch" variant={peutOuvrirUnAutre ? 'outline' : 'default'} className="w-full">
                                <Link href={route('center.dashboard')}>Aller à mon espace</Link>
                            </Button>
                        )}
                    </div>
                )}

                {/* Un responsable peut ouvrir un AUTRE espace — un second etablissement,
                    une autre ville. Un eleve non : il suit ses cours dans le sien. */}
                {peutOuvrir && (
                    <>
                        {existing && (
                            <p className="text-muted-foreground text-sm">
                                Vous gérez un autre établissement ? Ouvrez-lui son propre espace : vous passerez de l'un à l'autre depuis le menu.
                            </p>
                        )}
                        <ol aria-label="Ensuite, en trois gestes" className="space-y-1.5">
                            {GESTES.map((geste, i) => (
                                <li key={i} className="text-muted-foreground flex items-start gap-3 text-sm leading-5">
                                    <span
                                        aria-hidden
                                        className="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-bold"
                                    >
                                        {i + 1}
                                    </span>
                                    <span className="pt-0.5">{geste}</span>
                                </li>
                            ))}
                        </ol>

                        <form id="form-espace" onSubmit={submit} className="border-border space-y-4 border-t pt-4">
                            <div>
                                <label className="block">
                                    <span className={libelle}>Nom de l'espace</span>
                                    <input
                                        id="space-name"
                                        required
                                        className={champHaut}
                                        value={form.data.name}
                                        onChange={(event) => form.setData('name', event.target.value)}
                                        maxLength={120}
                                        aria-describedby="space-name-aide"
                                    />
                                </label>
                                <p id="space-name-aide" className="text-muted-foreground mt-1 text-sm">
                                    Ce que vos élèves verront : votre nom, votre cours.
                                </p>
                                <InputError message={form.errors.name} className="mt-1" />
                            </div>

                            <div>
                                <label className="block">
                                    <span className={libelle}>Examen préparé</span>
                                    <select
                                        id="space-exam"
                                        className={champHaut}
                                        value={form.data.exam_id}
                                        onChange={(event) => form.setData('exam_id', event.target.value)}
                                    >
                                        <option value="">Je choisirai plus tard</option>
                                        {exams.map((exam) => (
                                            <option key={exam.id} value={exam.id}>
                                                {exam.language ? `${exam.language} — ${exam.name}` : exam.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <InputError message={form.errors.exam_id} className="mt-1" />
                            </div>

                            <div className="grid grid-cols-[1fr_6.5rem] gap-3">
                                <div className="min-w-0">
                                    <label className="block">
                                        <span className={libelle}>Première classe</span>
                                        <input
                                            id="class-name"
                                            required
                                            className={champHaut}
                                            value={form.data.classroom_name}
                                            onChange={(event) => form.setData('classroom_name', event.target.value)}
                                            maxLength={120}
                                        />
                                    </label>
                                </div>
                                <div>
                                    <label className="block">
                                        <span className={libelle}>Niveau</span>
                                        <select
                                            id="class-level"
                                            className={champHaut}
                                            value={form.data.level}
                                            onChange={(event) => form.setData('level', event.target.value)}
                                        >
                                            <option value="">—</option>
                                            {NIVEAUX.map((n) => (
                                                <option key={n} value={n}>
                                                    {n}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                </div>
                            </div>
                            <InputError message={form.errors.classroom_name || form.errors.level} />

                            <BarreActionBas>
                                <button
                                    type="submit"
                                    disabled={form.processing || !form.data.name.trim() || !form.data.classroom_name.trim()}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 w-full rounded-xl px-6 text-base font-bold transition-colors disabled:opacity-60 md:w-auto"
                                >
                                    {form.processing ? 'Ouverture…' : 'Ouvrir mon espace'}
                                </button>
                            </BarreActionBas>
                        </form>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
