import { Liste, Tuile } from '@/components/admin/admin-ui';
import { AvatarInitiales, BadgeStatut, EtatVide } from '@/components/center/liste-centre';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Building2, ChevronRight, Plus } from '@/components/prepla-icons';

interface CenterRow {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    seats_limit: number;
    seats_used: number;
    classrooms_count: number;
    default_exam: string | null;
}

/** « DELF/DALF · 25/30 sièges · 3 classes » */
function detail(c: CenterRow): string {
    const parties = [c.default_exam, `${c.seats_used}/${c.seats_limit} sièges`, `${c.classrooms_count} classe${c.classrooms_count > 1 ? 's' : ''}`];
    return parties.filter(Boolean).join(' · ');
}

export default function CentersIndex({ centers }: { centers: CenterRow[] }) {
    const actifs = centers.filter((c) => c.is_active).length;
    const sieges = centers.reduce((s, c) => s + c.seats_used, 0);

    return (
        <AppLayout>
            <Head title="Centres de langue" />
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-3 pb-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Centres de langue</h1>
                        <p className="text-muted-foreground text-sm">Gérez les établissements partenaires.</p>
                    </div>
                    <Button asChild className="h-11 w-full sm:w-auto">
                        <Link href={route('admin.centers.create')}>
                            <Plus className="h-4 w-4" aria-hidden /> Nouveau centre
                        </Link>
                    </Button>
                </div>

                {centers.length === 0 ? (
                    <EtatVide icone={Building2} titre="Aucun centre pour l'instant." texte="Créez le premier centre partenaire." />
                ) : (
                    <>
                        <div className="grid grid-cols-3 gap-2">
                            <Tuile libelle={centers.length > 1 ? 'Centres' : 'Centre'} valeur={centers.length} />
                            <Tuile libelle={actifs > 1 ? 'Actifs' : 'Actif'} valeur={actifs} />
                            <Tuile libelle="Sièges utilisés" valeur={sieges} />
                        </div>
                        <Liste label="Centres">
                            {centers.map((c) => (
                                <li key={c.id}>
                                    <Link
                                        href={route('admin.centers.show', c.id)}
                                        className="hover:bg-muted/40 active:bg-muted/60 flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors"
                                    >
                                        <AvatarInitiales nom={c.name} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-base font-semibold">{c.name}</p>
                                            <p className="text-muted-foreground truncate text-[13px]">{detail(c)}</p>
                                        </div>
                                        <BadgeStatut libelle={c.is_active ? 'Actif' : 'Inactif'} ton={c.is_active ? 'succes' : 'neutre'} />
                                        <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                                    </Link>
                                </li>
                            ))}
                        </Liste>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
