import { usePushNotifications } from '@/hooks/use-push-notifications';
import { usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff } from '@/components/prepla-icons';
import { Button } from '@/components/ui/button';
import type { SharedData } from '@/types';

export default function PushNotificationToggle({ compact = false, ligne = false }: { compact?: boolean; ligne?: boolean }) {
    const { t } = useTranslation();
    const { auth, vapidPublicKey } = usePage<SharedData & { vapidPublicKey?: string }>().props;

    const { permission, isSubscribed, isLoading, isSupported, error, subscribe, unsubscribe } = usePushNotifications(auth.user?.id, vapidPublicKey);

    if (!isSupported || permission === 'denied') return null;

    // Une ligne de liste de 56 px (page Profil) : toute la ligne est l'interrupteur.
    if (ligne) {
        return (
            <div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={isSubscribed}
                    onClick={isSubscribed ? unsubscribe : subscribe}
                    disabled={isLoading}
                    className="hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:opacity-60"
                >
                    <Bell className="text-foreground size-5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                        <span className="text-foreground block text-[15px] font-medium">{t('profile.reminders_title', 'Rappels de pratique')}</span>
                        <span className="text-muted-foreground block text-[13px]">{t('profile.reminders_desc', 'Rappel du soir, correction prête, accès Plus activé : quelques notifications utiles, pas plus')}</span>
                    </span>
                    <span aria-hidden="true" className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${isSubscribed ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
                        <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${isSubscribed ? 'translate-x-6' : 'translate-x-1'}`} />
                    </span>
                </button>
                {error && <p role="alert" className="px-4 pb-2 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
            </div>
        );
    }

    if (compact) {
        return (
            <Button
                variant="ghost"
                size="sm"
                onClick={isSubscribed ? unsubscribe : subscribe}
                disabled={isLoading}
                className="gap-2"
            >
                {isSubscribed ? <BellOff size={16} /> : <Bell size={16} />}
                {isSubscribed ? t('profile.reminders_off', 'Désactiver les rappels') : t('profile.reminders_on', 'Activer les rappels')}
            </Button>
        );
    }

    return (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-3">
                <div className="rounded-xl bg-primary/10 p-2.5">
                    <Bell size={20} className="text-primary" />
                </div>
                <div>
                    <p className="font-semibold text-sm">{t('profile.reminders_title', 'Rappels de pratique')}</p>
                    <p className="text-xs text-muted-foreground">{t('profile.reminders_desc', 'Rappel du soir, correction prête, accès Plus activé : quelques notifications utiles, pas plus')}</p>
                </div>
            </div>
            <Button
                className="w-full"
                variant={isSubscribed ? 'outline' : 'default'}
                onClick={isSubscribed ? unsubscribe : subscribe}
                disabled={isLoading}
            >
                {isLoading && <span className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full inline-block" />}
                {isSubscribed ? t('profile.reminders_off', 'Désactiver les rappels') : t('profile.reminders_cta', 'Activer les rappels quotidiens')}
            </Button>
            {error && <p role="alert" className="text-center text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}
