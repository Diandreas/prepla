import { router, useForm, usePage } from '@inertiajs/react';

import { champ, erreur, Liste, MenuActions, type ActionMenu } from '@/components/admin/admin-ui';
import { BadgeStatut } from '@/components/center/liste-centre';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/traduire';

export interface DomaineDuCentre {
    id: number;
    host: string;
    type: 'subdomain' | 'custom';
    verifie: boolean;
    verifie_le: string | null;
    principal: boolean;
    txt_nom: string;
    txt_valeur: string;
}

export interface ReglagesDomaines {
    racine: string;
    cible_cname: string;
}

/**
 * Sous-domaines et domaines propres d'un centre (lot B), sur la page du super
 * administrateur. Un domaine propre n'est actif qu'après vérification DNS ; le
 * certificat et nginx restent à faire sur le serveur (docs/domaines-centres.md).
 */
export default function DomainesDuCentre({
    centreId,
    domaines,
    reglages,
}: {
    centreId: number;
    domaines: DomaineDuCentre[];
    reglages: ReglagesDomaines;
}) {
    const { t } = useT();
    const { flash } = usePage().props as { flash?: { error?: string | null } };
    const form = useForm({ host: '' });

    function ajouter(e: React.FormEvent) {
        e.preventDefault();
        form.post(route('admin.centers.domaines.store', centreId), {
            preserveScroll: true,
            onSuccess: () => form.reset('host'),
        });
    }

    const options = { preserveScroll: true };

    function verifier(d: DomaineDuCentre) {
        router.post(route('admin.centers.domaines.verifier', [centreId, d.id]), {}, options);
    }

    function rendrePrincipal(d: DomaineDuCentre) {
        router.patch(route('admin.centers.domaines.principal', [centreId, d.id]), {}, options);
    }

    function retirer(d: DomaineDuCentre) {
        if (!confirm(t('Retirer « {adresse} » ? Cette adresse ne mènera plus au centre.', { adresse: d.host }))) return;
        router.delete(route('admin.centers.domaines.destroy', [centreId, d.id]), options);
    }

    return (
        <div className="space-y-3">
            <p className="text-muted-foreground text-sm">
                {t("Un mot seul crée un sous-domaine (« ecole » donne ecole.{racine}), actif tout de suite. Un domaine propre (prepa.ecole.cm) n'est actif qu'après vérification DNS.", { racine: reglages.racine })}
            </p>

            {flash?.error && (
                <p
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 p-3 text-[15px] text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
                >
                    {flash.error}
                </p>
            )}

            {domaines.length === 0 ? (
                <p className="text-muted-foreground py-1 text-[15px]">{t("Aucune adresse : le centre s'ouvre sur l'adresse principale.")}</p>
            ) : (
                <Liste label={t('Adresses du centre')}>
                    {domaines.map((d) => {
                        const actions: ActionMenu[] = [];
                        if (d.verifie && !d.principal) actions.push({ libelle: t('Rendre principale'), onSelect: () => rendrePrincipal(d) });
                        actions.push({ libelle: t('Retirer'), onSelect: () => retirer(d), danger: true });
                        return (
                            <li key={d.id} className="px-4 py-2.5">
                                <div className="flex min-h-12 items-center gap-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-base font-medium break-all">{d.host}</p>
                                        <p className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px]">
                                            {d.type === 'subdomain' ? t('Sous-domaine') : t('Domaine propre')}
                                            {d.principal && <> · {t('principale')}</>}
                                        </p>
                                    </div>
                                    <BadgeStatut libelle={d.verifie ? t('Vérifié') : t('À vérifier')} ton={d.verifie ? 'succes' : 'alerte'} />
                                    <MenuActions libelle={t('Actions pour {adresse}', { adresse: d.host })} actions={actions} />
                                </div>

                                {!d.verifie && (
                                    <div className="mt-2 space-y-2">
                                        <div className="bg-muted space-y-1 rounded-lg p-3 text-sm">
                                            <p>{t("Demandez au centre de créer chez son hébergeur DNS l'un des deux enregistrements :")}</p>
                                            <p>
                                                TXT <code className="break-all">{d.txt_nom}</code> = <code className="break-all">{d.txt_valeur}</code>
                                            </p>
                                            <p>
                                                {t('ou')} CNAME <code className="break-all">{d.host}</code> → <code>{reglages.cible_cname}</code>
                                            </p>
                                        </div>
                                        <Button type="button" className="h-11 w-full sm:w-auto" onClick={() => verifier(d)}>
                                            {t('Vérifier')}
                                        </Button>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </Liste>
            )}

            <form onSubmit={ajouter} className="flex gap-2">
                <div className="min-w-0 flex-1">
                    <input
                        className={champ}
                        value={form.data.host}
                        placeholder={t('ecole ou prepa.ecole.cm')}
                        aria-label={t('Nouvelle adresse')}
                        autoCapitalize="none"
                        onChange={(e) => form.setData('host', e.target.value)}
                    />
                    {form.errors.host && <span className={erreur}>{form.errors.host}</span>}
                </div>
                <Button type="submit" variant="outline" className="h-11 shrink-0" disabled={form.processing || form.data.host.trim() === ''}>
                    {form.processing ? t('Ajout…') : t('Ajouter')}
                </Button>
            </form>
        </div>
    );
}
