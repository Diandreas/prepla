import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { traduireMaintenant } from '@/lib/i18n/traduire';

type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

// ready ne rejette jamais sa promesse si l'installation du service worker échoue.
async function readyWorker(): Promise<ServiceWorkerRegistration> {
    let timer: number | undefined;
    try {
        return await Promise.race([
            navigator.serviceWorker.ready,
            new Promise<never>((_, reject) => {
                timer = window.setTimeout(reject, 15000);
            }),
        ]);
    } finally {
        window.clearTimeout(timer);
    }
}

export function usePushNotifications(userId?: number, vapidKey?: string) {
    const [permission, setPermission] = useState<PermissionState>('default');
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const isSupported = typeof window !== 'undefined'
        && 'serviceWorker' in navigator
        && 'PushManager' in window
        && 'Notification' in window
        && Boolean(userId && vapidKey);

    useEffect(() => {
        setIsSubscribed(false);
        setError(null);
        setPermission(isSupported ? Notification.permission : 'unsupported');
        const check = isSupported && Notification.permission === 'granted';
        setIsLoading(check);
        if (!check) return;

        const controller = new AbortController();
        const { signal } = controller;
        async function checkSubscription() {
            try {
                const sub = await (await readyWorker()).pushManager.getSubscription();
                if (!sub || signal.aborted) return;
                const { data } = await axios.post(route('push.status'), sub.toJSON(), { signal, timeout: 15000 });
                if (typeof data?.subscribed !== 'boolean') throw new Error();
                if (!signal.aborted) setIsSubscribed(data.subscribed);
            } catch {
                if (!signal.aborted) setError(traduireMaintenant('Impossible de vérifier les notifications sur cet appareil.'));
            } finally {
                if (!signal.aborted) setIsLoading(false);
            }
        }
        void checkSubscription();
        return () => controller.abort();
    }, [isSupported, userId, vapidKey]);

    const subscribe = useCallback(async () => {
        if (!isSupported || !vapidKey) return;

        setIsLoading(true);
        setError(null);
        try {
            // Ask directly from the click gesture. Safari may reject permission
            // requests that happen after unrelated asynchronous work.
            const permission = await Notification.requestPermission();
            setPermission(permission as PermissionState);

            if (permission !== 'granted') return;

            const reg = await readyWorker();
            const sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidKey),
            });

            // Axios reprend le cookie XSRF courant, même après une connexion Inertia.
            const { data } = await axios.post(route('push.subscribe'), sub.toJSON(), { timeout: 15000 });
            if (data?.status !== 'subscribed') throw new Error();
            setIsSubscribed(true);
        } catch {
            setError(traduireMaintenant('Activation impossible pour le moment. Réessaie plus tard.'));
        } finally {
            setIsLoading(false);
        }
    }, [isSupported, vapidKey]);

    const unsubscribe = useCallback(async () => {
        if (!isSupported) return;

        setIsLoading(true);
        setError(null);
        try {
            const reg = await readyWorker();
            const sub = await reg.pushManager.getSubscription();
            if (sub) {
                const { data } = await axios.delete(route('push.unsubscribe'), { data: { endpoint: sub.endpoint }, timeout: 15000 });
                if (data?.status !== 'unsubscribed') throw new Error();
                // L'appareil peut avoir changé de compte dans un autre onglet.
                if (data.deleted) await sub.unsubscribe().catch(() => false);
            }
            setIsSubscribed(false);
        } catch {
            setError(traduireMaintenant('Désactivation impossible pour le moment. Réessaie plus tard.'));
        } finally {
            setIsLoading(false);
        }
    }, [isSupported]);

    return { permission, isSubscribed, isLoading, isSupported, error, subscribe, unsubscribe };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
