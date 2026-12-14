import { router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/traduire';

/**
 * Demander son numéro à qui est entré par Google.
 *
 * Ce chemin ne demande qu'un clic : personne n'a saisi de numéro, et sans numéro on
 * ne peut joindre personne pour recueillir un retour. La question est posée une
 * seule fois — le serveur retient qu'elle l'a été, qu'on réponde ou qu'on décline —
 * et elle ne bloque rien : qui veut travailler ferme et travaille.
 */
export function PhonePrompt() {
    const { t } = useT();
    const needsPhone = usePage().props.needsPhone as boolean | undefined;
    // La question est marquee posee DES l'affichage. Sans cela, elle revenait a
    // chaque page tant qu'on n'avait ni repondu ni clique « Plus tard » : naviguer
    // n'est pas une reponse, et on se faisait demander son numero deux ou trois fois.
    const [visible, setVisible] = useState(needsPhone === true);
    const form = useForm({ phone: '' });

    useEffect(() => {
        if (needsPhone) {
            setVisible(true);
            router.post(route('phone.dismiss'), {}, { preserveState: true, preserveScroll: true });
        }
        // Volontairement au montage seulement : la fenetre ne doit s'annoncer qu'une fois.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!visible) return null;

    function submit(event: React.FormEvent) {
        event.preventDefault();
        form.post(route('phone.store'), { preserveScroll: true, onSuccess: () => setVisible(false) });
    }

    function later() {
        // La question est deja marquee posee a l'affichage : fermer suffit.
        setVisible(false);
    }

    // Rendue dans <body> : posee dans la page, la fenetre restait sous la barre
    // d'onglets du telephone, qui cachait « Plus tard » et « Enregistrer ».
    return createPortal(
        <div role="dialog" aria-modal="true" aria-labelledby="phone-prompt-title" className="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
            <div className="w-full max-w-sm rounded-t-2xl border border-border bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl">
                <h2 id="phone-prompt-title" className="text-base font-bold">{t('Ton numéro de téléphone')}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {t('Pour te joindre si ton compte a un souci, et te demander ton avis sur {marque}. Jamais partagé, et tu peux refuser.')}
                </p>

                <form onSubmit={submit} className="mt-4 space-y-3">
                    <input
                        autoFocus
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        aria-label={t('Numéro de téléphone')}
                        placeholder="+237 6 00 00 00 00"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        value={form.data.phone}
                        onChange={(event) => form.setData('phone', event.target.value)}
                        maxLength={32}
                    />
                    {form.errors.phone && <p className="text-xs text-rose-500">{form.errors.phone}</p>}

                    <div className="flex gap-2">
                        <Button type="button" variant="ghost" className="flex-1" onClick={later} disabled={form.processing}>
                            {t('Plus tard')}
                        </Button>
                        <Button type="submit" className="flex-1" disabled={form.processing || form.data.phone.trim().length < 6}>
                            {form.processing ? t('Envoi…') : t('Enregistrer')}
                        </Button>
                    </div>
                </form>
            </div>
        </div>,
        document.body,
    );
}
