import { BarreActionBas, champ, libelle, Ligne, Liste, Section, TitrePage } from '@/components/center/mobile-ui';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Check, Copy } from '@/components/prepla-icons';
import { useState } from 'react';

interface InvitationRow {
    id: number;
    name: string;
    email: string;
    space: string | null;
    accepted_at: string | null;
    expires_at: string;
    usable: boolean;
}

interface ExamOption {
    id: number;
    name: string;
    language?: string | null;
}

const NIVEAUX = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** Champs de 48 px en 16 px (l'iPhone ne zoome pas). */
const champHaut = champ.replace('h-11', 'h-12');

/**
 * Inviter un enseignant. Le lien généré est affiché une seule fois : la base n'en
 * garde qu'une empreinte, on ne peut donc pas le retrouver ensuite.
 *
 * Mobile d'abord : les champs sont posés sur la page (pas de carte), le bouton
 * « Créer le lien d'invitation » est collé en bas, et les invitations déjà
 * envoyées suivent en lignes de 56 px.
 */
export default function Invitations({
    invitations,
    ownCenter,
    exams,
}: {
    invitations: InvitationRow[];
    ownCenter?: { id: number; name: string } | null;
    exams: ExamOption[];
}) {
    const flash = usePage().props.flash as { invitationLink?: string } | undefined;
    const [copied, setCopied] = useState(false);
    const form = useForm({ name: '', email: '', exam_id: '', space_name: '', classroom_name: 'Première classe', level: '' });

    function submit(event: React.FormEvent) {
        event.preventDefault();
        form.post(route('teach.invitations.store'), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('name', 'email');
                setCopied(false);
            },
        });
    }

    async function copy(link: string) {
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    }

    return (
        <AppLayout>
            <Head title="Inviter un enseignant" />
            <div className="mx-auto w-full max-w-2xl space-y-5 p-4 md:p-6">
                <TitrePage
                    titre="Inviter un enseignant"
                    sousTitre={
                        <>
                            {ownCenter
                                ? `Il rejoindra ${ownCenter.name} comme professeur.`
                                : 'Son espace et sa première classe seront créés à son arrivée.'}{' '}
                            Il choisira son mot de passe lui-même.
                        </>
                    }
                />

                {flash?.invitationLink && (
                    <section
                        aria-label="Lien à transmettre"
                        className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50/60 p-4 dark:border-emerald-800 dark:bg-emerald-950/30"
                    >
                        <p className="text-[15px] font-semibold">Lien à transmettre</p>
                        <p className="bg-background rounded-lg p-3 font-mono text-sm break-all">{flash.invitationLink}</p>
                        <Button type="button" size="touch" className="w-full sm:w-auto" onClick={() => copy(flash.invitationLink!)}>
                            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                            {copied ? 'Copié' : 'Copier le lien'}
                        </Button>
                        <p className="text-muted-foreground text-sm">
                            Valable 14 jours, utilisable une seule fois. Notez-le maintenant : il ne sera plus affiché.
                        </p>
                    </section>
                )}

                <form id="form-invitation" onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block">
                            <span className={libelle}>Nom de l'enseignant</span>
                            <input
                                id="inv-name"
                                required
                                autoComplete="off"
                                className={champHaut}
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                disabled={form.processing}
                                placeholder="Zidane Mbarga"
                            />
                        </label>
                        <InputError message={form.errors.name} className="mt-1" />
                    </div>

                    <div>
                        <label className="block">
                            <span className={libelle}>Son adresse e-mail</span>
                            <input
                                id="inv-email"
                                type="email"
                                required
                                autoComplete="off"
                                inputMode="email"
                                className={champHaut}
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value.toLowerCase())}
                                disabled={form.processing}
                                placeholder="prof@exemple.com"
                            />
                        </label>
                        <InputError message={form.errors.email} className="mt-1" />
                    </div>

                    <div>
                        <label className="block">
                            <span className={libelle}>Examen préparé</span>
                            <select
                                id="inv-exam"
                                className={champHaut}
                                value={form.data.exam_id}
                                onChange={(e) => form.setData('exam_id', e.target.value)}
                                disabled={form.processing}
                            >
                                <option value="">Il choisira lui-même</option>
                                {exams.map((exam) => (
                                    <option key={exam.id} value={exam.id}>
                                        {exam.language ? `${exam.language} — ${exam.name}` : exam.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <InputError message={form.errors.exam_id} className="mt-1" />
                    </div>

                    {!ownCenter && (
                        <div>
                            <label className="block">
                                <span className={libelle}>Nom de son espace</span>
                                <input
                                    id="inv-space"
                                    className={champHaut}
                                    value={form.data.space_name}
                                    onChange={(e) => form.setData('space_name', e.target.value)}
                                    disabled={form.processing}
                                    placeholder="Vide : son nom + « cours de langue »"
                                />
                            </label>
                            <InputError message={form.errors.space_name} className="mt-1" />
                        </div>
                    )}

                    <div className="grid grid-cols-[1fr_6.5rem] gap-3">
                        <div className="min-w-0">
                            <label className="block">
                                <span className={libelle}>Sa première classe</span>
                                <input
                                    id="inv-class"
                                    required
                                    className={champHaut}
                                    value={form.data.classroom_name}
                                    onChange={(e) => form.setData('classroom_name', e.target.value)}
                                    disabled={form.processing}
                                />
                            </label>
                        </div>
                        <div>
                            <label className="block">
                                <span className={libelle}>Niveau</span>
                                <select
                                    id="inv-level"
                                    className={champHaut}
                                    value={form.data.level}
                                    onChange={(e) => form.setData('level', e.target.value)}
                                    disabled={form.processing}
                                >
                                    <option value="">—</option>
                                    {/* Une ancienne valeur libre reste affichable. */}
                                    {form.data.level && !NIVEAUX.includes(form.data.level) && (
                                        <option value={form.data.level}>{form.data.level}</option>
                                    )}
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
                            disabled={form.processing}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 w-full rounded-xl px-6 text-base font-bold transition-colors disabled:opacity-60 md:w-auto"
                        >
                            {form.processing ? 'Création…' : "Créer le lien d'invitation"}
                        </button>
                    </BarreActionBas>
                </form>

                {invitations.length > 0 && (
                    <Section titre="Invitations envoyées">
                        <Liste label="Invitations envoyées">
                            {invitations.map((invitation) => (
                                <Ligne
                                    key={invitation.id}
                                    titre={invitation.name}
                                    meta={`${invitation.email}${invitation.space ? ` · ${invitation.space}` : ''}`}
                                    fin={<Etat invitation={invitation} />}
                                />
                            ))}
                        </Liste>
                    </Section>
                )}
            </div>
        </AppLayout>
    );
}

function Etat({ invitation }: { invitation: InvitationRow }) {
    const [texte, couleurs] = invitation.accepted_at
        ? [`Entré le ${invitation.accepted_at}`, 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300']
        : invitation.usable
          ? [`Jusqu'au ${invitation.expires_at}`, 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300']
          : ['Expirée', 'bg-muted text-muted-foreground'];
    return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${couleurs}`}>{texte}</span>;
}
