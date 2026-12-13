import { Button } from '@/components/ui/button';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import type { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Bell, BellOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function PushNotificationToggle({ compact = false }: { compact?: boolean }) {
    const { t } = useTranslation();
    const { vapidPublicKey } = usePage<SharedData & { vapidPublicKey?: string }>().props;

    const { permission, isSubscribed, isLoading, isSupported, error, subscribe, unsubscribe } = usePushNotifications(vapidPublicKey);

    if (!isSupported || permission === 'denied') return null;

    if (compact) {
        return (
            <Button variant="ghost" size="sm" onClick={isSubscribed ? unsubscribe : subscribe} disabled={isLoading} className="gap-2">
                {isSubscribed ? <BellOff size={16} /> : <Bell size={16} />}
                {isSubscribed ? t('profile.reminders_off', 'Désactiver les rappels') : t('profile.reminders_on', 'Activer les rappels')}
            </Button>
        );
    }

    return (
        <div className="border-border bg-card space-y-3 rounded-2xl border p-4">
            <div className="flex items-center gap-3">
                <div className="bg-primary/10 rounded-xl p-2.5">
                    <Bell size={20} className="text-primary" />
                </div>
                <div>
                    <p className="text-sm font-semibold">{t('profile.reminders_title', 'Rappels de pratique')}</p>
                    <p className="text-muted-foreground text-xs">
                        {t('profile.reminders_desc', 'Reçois une notification quotidienne pour maintenir ton rythme')}
                    </p>
                </div>
            </div>
            <Button
                className="w-full"
                variant={isSubscribed ? 'outline' : 'default'}
                onClick={isSubscribed ? unsubscribe : subscribe}
                disabled={isLoading}
            >
                {isLoading && <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
                {isSubscribed ? t('profile.reminders_off', 'Désactiver les rappels') : t('profile.reminders_cta', 'Activer les rappels quotidiens')}
            </Button>
            {error && (
                <p role="alert" className="text-center text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}
