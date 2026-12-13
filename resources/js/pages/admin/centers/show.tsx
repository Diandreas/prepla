import { champ, ChoixEnLignes, erreur, libelle, LienRetour, LigneInterrupteur, LigneVide, Liste, Section } from '@/components/admin/admin-ui';
import { AvatarInitiales, BadgeStatut } from '@/components/center/liste-centre';
import DomainesDuCentre, { type DomaineDuCentre, type ReglagesDomaines } from '@/components/domaines-du-centre';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm, usePage } from '@inertiajs/react';

interface Center {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    seats_limit: number;
    seats_used: number;
    default_exam_id: number | null;
    default_exam: string | null;
    owner_email: string | null;
    formule: 'paliers' | 'revente' | 'libre_service';
    prix_acces: number | null;
    duree_acces_jours: number | null;
}

const FORMULES: { valeur: Center['formule']; titre: string; aide: string }[] = [
    { valeur: 'paliers', titre: 'Paliers', aide: 'Le centre paie selon ses élèves actifs ; ses élèves sont illimités.' },
    {
        valeur: 'revente',
        titre: 'Revente',
        aide: 'Ses élèves suivent la limite gratuite, sauf ceux à qui le centre ouvre un accès (30 % pour PrePla).',
    },
    { valeur: 'libre_service', titre: 'Libre-service', aide: 'Espace ouvert seul sur /enseigner : son personnel garde la limite gratuite.' },
];

interface Staff {
    id: number;
    name: string;
    email: string;
    role: string | null;
}
interface Classroom {
    id: number;
    name: string;
    invite_code: string;
}
interface Exam {
    id: number;
    name: string;
}

export default function CenterShow({
    center,
    staff,
    classrooms,
    exams,
    domaines = [],
    domainesReglages,
}: {
    center: Center;
    staff: Staff[];
    classrooms: Classroom[];
    exams: Exam[];
    domaines?: DomaineDuCentre[];
    domainesReglages?: ReglagesDomaines;
}) {
    const { flash } = usePage().props as { flash?: { success?: string } };

    const form = useForm({
        name: center.name,
        seats_limit: center.seats_limit,
        default_exam_id: center.default_exam_id ?? '',
        is_active: center.is_active,
    });

    function save(e: React.FormEvent) {
        e.preventDefault();
        form.patch(route('admin.centers.update', center.id), { preserveScroll: true });
    }

    const formule = useForm({
        formule: center.formule,
        prix_acces: center.prix_acces ?? '',
        duree_acces_jours: center.duree_acces_jours ?? '',
    });

    function saveFormule(e: React.FormEvent) {
        e.preventDefault();
        formule.patch(route('admin.centers.formule', center.id), { preserveScroll: true });
    }

    const enregistrer = 'h-11 w-full sm:w-auto';

    return (
        <AppLayout>
            <Head title={center.name} />
            <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-1 pb-4 md:p-6">
                <div>
                    <LienRetour href={route('admin.centers.index')}>Centres</LienRetour>
                    <div className="flex items-center gap-2">
                        <h1 className="min-w-0 truncate text-xl font-bold tracking-tight sm:text-2xl">{center.name}</h1>
                        <BadgeStatut libelle={center.is_active ? 'Actif' : 'Inactif'} ton={center.is_active ? 'succes' : 'neutre'} />
                    </div>
                    <p className="text-muted-foreground text-sm">
                        {center.seats_used} / {center.seats_limit} sièges utilisés
                        {center.default_exam && <> · {center.default_exam}</>}
                    </p>
                </div>

                {flash?.success && (
                    <p
                        role="status"
                        className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[15px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                    >
                        {flash.success}
                    </p>
                )}

                <Section titre="Paramètres">
                    <form onSubmit={save} className="space-y-3">
                        <label className="block">
                            <span className={libelle}>Nom</span>
                            <input id="centre-nom" className={champ} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                            {form.errors.name && <span className={erreur}>{form.errors.name}</span>}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block">
                                <span className={libelle}>Sièges</span>
                                <input
                                    id="centre-sieges"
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
                                <span className={libelle}>Examen par défaut</span>
                                <select
                                    id="centre-examen"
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
                        <LigneInterrupteur titre="Centre actif" actif={form.data.is_active} onChange={(v) => form.setData('is_active', v)} />
                        <Button type="submit" disabled={form.processing} className={enregistrer}>
                            {form.processing ? 'Enregistrement…' : 'Enregistrer'}
                        </Button>
                    </form>
                </Section>

                <Section titre="Formule">
                    <form onSubmit={saveFormule} className="space-y-3">
                        <ChoixEnLignes
                            nom="formule"
                            options={FORMULES.map((f) => ({ valeur: f.valeur, titre: f.titre, aide: f.aide }))}
                            valeur={formule.data.formule}
                            onChange={(v) => formule.setData('formule', v)}
                        />
                        {formule.errors.formule && <span className={erreur}>{formule.errors.formule}</span>}
                        {formule.data.formule === 'revente' && (
                            <div className="grid grid-cols-2 gap-3">
                                <label className="block">
                                    <span className={libelle}>Prix d'un accès (FCFA)</span>
                                    <input
                                        id="prix-acces"
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        step={1}
                                        className={champ}
                                        value={formule.data.prix_acces}
                                        onChange={(e) => formule.setData('prix_acces', e.target.value === '' ? '' : Number(e.target.value))}
                                    />
                                    {formule.errors.prix_acces && <span className={erreur}>{formule.errors.prix_acces}</span>}
                                </label>
                                <label className="block">
                                    <span className={libelle}>Durée d'un accès (jours)</span>
                                    <input
                                        id="duree-acces"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={366}
                                        className={champ}
                                        value={formule.data.duree_acces_jours}
                                        placeholder="30"
                                        onChange={(e) => formule.setData('duree_acces_jours', e.target.value === '' ? '' : Number(e.target.value))}
                                    />
                                    {formule.errors.duree_acces_jours && <span className={erreur}>{formule.errors.duree_acces_jours}</span>}
                                </label>
                            </div>
                        )}
                        <Button type="submit" variant="outline" disabled={formule.processing} className={enregistrer}>
                            {formule.processing ? 'Enregistrement…' : 'Enregistrer la formule'}
                        </Button>
                    </form>
                </Section>

                {domainesReglages && (
                    <Section titre="Adresses du centre">
                        <DomainesDuCentre centreId={center.id} domaines={domaines} reglages={domainesReglages} />
                    </Section>
                )}

                <Section titre={`Administrateurs et enseignants (${staff.length})`}>
                    {staff.length === 0 ? (
                        <LigneVide>Aucun membre du personnel.</LigneVide>
                    ) : (
                        <Liste label="Personnel du centre">
                            {staff.map((s) => (
                                <li key={s.id} className="flex min-h-16 items-center gap-3 px-4 py-2.5">
                                    <AvatarInitiales nom={s.name} />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-base font-medium">{s.name}</p>
                                        <p className="text-muted-foreground truncate text-[13px]">{s.email}</p>
                                    </div>
                                    <BadgeStatut
                                        libelle={s.role === 'center_admin' ? 'Admin' : 'Enseignant'}
                                        ton={s.role === 'center_admin' ? 'primaire' : 'neutre'}
                                    />
                                </li>
                            ))}
                        </Liste>
                    )}
                </Section>

                <Section titre={`Classes (${classrooms.length})`}>
                    {classrooms.length === 0 ? (
                        <LigneVide>Aucune classe encore créée par le centre.</LigneVide>
                    ) : (
                        <Liste label="Classes du centre">
                            {classrooms.map((c) => (
                                <li key={c.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
                                    <span className="min-w-0 truncate text-base font-medium">{c.name}</span>
                                    <code className="bg-muted shrink-0 rounded px-2 py-0.5 text-sm">{c.invite_code}</code>
                                </li>
                            ))}
                        </Liste>
                    )}
                </Section>
            </div>
        </AppLayout>
    );
}
