import { useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';
import { useTranslation } from 'react-i18next';

// Components...
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

/** `ligne` : déclencheur en ligne de liste discrète (texte gris), pour la page Profil. */
export default function DeleteUser({ ligne = false }: { ligne?: boolean }) {
    const { t } = useTranslation();
    const passwordInput = useRef<HTMLInputElement>(null);
    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({ password: '' });

    const deleteUser: FormEventHandler = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        clearErrors();
        reset();
    };

    return (
        <div className={ligne ? '' : 'text-center'}>
            <Dialog>
                <DialogTrigger asChild>
                    {ligne ? (
                        <button
                            type="button"
                            className="text-muted-foreground hover:bg-muted/50 hover:text-foreground focus-visible:ring-ring flex min-h-14 w-full items-center px-4 text-left text-[15px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                        >
                            {t('profile.delete_account', 'Supprimer mon compte')}
                        </button>
                    ) : (
                    <Button
                        variant="ghost"
                        size="touch"
                        className="font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                        {t('profile.delete_account', 'Supprimer mon compte')}
                    </Button>
                    )}
                </DialogTrigger>
                <DialogContent>
                    <DialogTitle>{t('profile.delete_confirm_title', 'Tu veux vraiment supprimer ton compte ?')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'profile.delete_confirm_desc',
                            'Cette action est définitive. Toutes tes données de progression, XP et accomplissements seront supprimés à jamais.',
                        )}
                    </DialogDescription>
                    <form className="space-y-6" onSubmit={deleteUser}>
                        <div className="grid gap-2">
                            <Label htmlFor="password">{t('profile.password', 'Mot de passe')}</Label>

                            <Input
                                id="password"
                                type="password"
                                name="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder={t('profile.password_placeholder', 'Confirme avec ton mot de passe')}
                                autoComplete="current-password"
                            />

                            <InputError message={errors.password} />
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <DialogClose asChild>
                                <Button variant="secondary" onClick={closeModal} className="font-bold">
                                    {t('common.cancel', 'Annuler')}
                                </Button>
                            </DialogClose>

                            <Button variant="destructive" disabled={processing} type="submit" className="font-bold">
                                {t('profile.delete_permanently', 'Supprimer définitivement')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
