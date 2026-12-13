import { BarreActionBas, champ, erreur, libelle, LienRetour, Section } from '@/components/admin/admin-ui';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm } from '@inertiajs/react';

interface Exam {
    id: number;
    name: string;
}

export default function CenterCreate({ exams }: { exams: Exam[] }) {
    const form = useForm({
        name: '',
        seats_limit: 50,
        default_exam_id: '' as string | number,
        admin_name: '',
        admin_email: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('admin.centers.store'));
    }

    return (
        <AppLayout>
            <Head title="Nouveau centre" />
            <div className="mx-auto w-full max-w-2xl px-4 pt-1 pb-4 md:p-6">
                <LienRetour href={route('admin.centers.index')}>Centres</LienRetour>
                <h1 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">Nouveau centre de langue</h1>

                <form onSubmit={submit} className="space-y-5">
                    <Section titre="Centre">
                        <label className="block">
                            <span className={libelle}>Nom du centre</span>
                            <input id="name" className={champ} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                            {form.errors.name && <span className={erreur}>{form.errors.name}</span>}
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="block">
                                <span className={libelle}>Nombre de sièges (licences élèves)</span>
                                <input
                                    id="seats_limit"
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    className={champ}
                                    value={form.data.seats_limit}
                                    onChange={(e) => form.setData('seats_limit', Number(e.target.value))}
                                />
                                {form.errors.seats_limit && <span className={erreur}>{form.errors.seats_limit}</span>}
                            </label>
                            <label className="block">
                                <span className={libelle}>Examen par défaut (facultatif)</span>
                                <select
                                    id="default_exam_id"
                                    className={champ}
                                    value={form.data.default_exam_id}
                                    onChange={(e) => form.setData('default_exam_id', e.target.value)}
                                >
                                    <option value="">— Aucun —</option>
                                    {exams.map((ex) => (
                                        <option key={ex.id} value={ex.id}>
                                            {ex.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </Section>

                    <Section titre="Administrateur du centre">
                        <p className="text-muted-foreground text-sm">
                            Ce compte gérera le centre (classes, élèves, contenu). S'il existe déjà, il sera rattaché ; sinon un mot de passe
                            provisoire sera généré.
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="block">
                                <span className={libelle}>Nom</span>
                                <input
                                    id="admin_name"
                                    autoComplete="off"
                                    className={champ}
                                    value={form.data.admin_name}
                                    onChange={(e) => form.setData('admin_name', e.target.value)}
                                />
                                {form.errors.admin_name && <span className={erreur}>{form.errors.admin_name}</span>}
                            </label>
                            <label className="block">
                                <span className={libelle}>E-mail</span>
                                <input
                                    id="admin_email"
                                    type="email"
                                    inputMode="email"
                                    autoComplete="off"
                                    className={champ}
                                    value={form.data.admin_email}
                                    onChange={(e) => form.setData('admin_email', e.target.value)}
                                />
                                {form.errors.admin_email && <span className={erreur}>{form.errors.admin_email}</span>}
                            </label>
                        </div>
                    </Section>

                    <BarreActionBas>
                        <Button type="submit" disabled={form.processing} className="h-12 w-full text-base font-semibold md:w-auto md:px-8">
                            {form.processing ? 'Création…' : 'Créer le centre'}
                        </Button>
                    </BarreActionBas>
                </form>
            </div>
        </AppLayout>
    );
}
