import { LogoDeCentre } from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import type { Marque } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';

export default function Join({
    alreadyInCenter,
    currentCenter,
    code = null,
    centreInvitant = null,
}: {
    alreadyInCenter: boolean;
    currentCenter?: string | null;
    /** Code d'un lien « /join?code=… » partagé par le centre, déjà vérifié. */
    code?: string | null;
    centreInvitant?: { nom: string; classe: string } | null;
}) {
    const form = useForm({ code: code ?? '' });
    // Venu par le lien d'un centre : la page porte sa marque (JoinCenterController::show).
    const marque = (usePage().props as { marque?: Marque }).marque;

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('center.join.store'));
    }

    return (
        <AppLayout>
            <Head title="Rejoindre un centre" />
            <div className="mx-auto w-full max-w-md space-y-5 p-4 md:p-6">
                {centreInvitant && marque && marque.centre_id != null && (
                    <div className="flex items-center rounded-xl border p-3">
                        <LogoDeCentre nom={marque.nom} logoUrl={marque.logo_url} masquerPrepla={marque.masquer_prepla} />
                    </div>
                )}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        {centreInvitant ? `Rejoindre « ${centreInvitant.nom} »` : 'Rejoindre ton centre'}
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        {centreInvitant
                            ? `Classe « ${centreInvitant.classe} » : vérifie le code, puis rejoins-la.`
                            : currentCenter && !alreadyInCenter
                              ? `Tu es inscrit à « ${currentCenter} ». Saisis le code d'une autre classe de ton établissement pour la rejoindre.`
                              : "Saisis le code d'invitation fourni par ton établissement."}
                    </p>
                </div>

                {alreadyInCenter ? (
                    <Card>
                        <CardContent className="text-muted-foreground p-4 text-sm">
                            Vous encadrez déjà un espace : ce code est réservé aux élèves.
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Code d'invitation</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="space-y-4">
                                <input
                                    autoFocus
                                    className="border-border bg-background focus:border-primary focus:ring-primary w-full rounded-lg border px-3 py-2.5 text-center text-lg font-bold tracking-widest uppercase focus:ring-1 focus:outline-none"
                                    placeholder="ABC12345"
                                    value={form.data.code}
                                    onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                                    maxLength={12}
                                />
                                {form.errors.code && <p className="text-xs text-rose-500">{form.errors.code}</p>}
                                <Button type="submit" disabled={form.processing || !form.data.code.trim()} className="w-full">
                                    {form.processing ? 'Vérification…' : 'Rejoindre'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
