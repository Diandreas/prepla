import { usePushNotifications } from '@/hooks/use-push-notifications';
import { usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SharedData } from '@/types';

export default function PushNotificationToggle({ compact = false }: { compact?: boolean }) {
    const { t } = useTranslation();
    const { vapidPublicKey } = usePage<SharedData & { vapidPublicKey?: string }>().props;

    const { permission, isSubscribed, isLoading, isSupported, error, subscribe, unsubscribe } = usePushNotifications(vapidPublicKey);

    if (!isSupported || permission === 'denied') return null;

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
