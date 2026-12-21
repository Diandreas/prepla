import { useInstance } from '@/lib/instance';
import type { SVGAttributes } from 'react';

/** Le PNG officiel a une marge transparente autour du P (171 × 256). */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    const instance = useInstance();
    return (
        <svg aria-hidden="true" viewBox={instance.personnalisee ? '0 0 100 100' : '31 69 108 108'} {...props}>
            {instance.personnalisee ? (
                <image href={instance.logo_carre ?? instance.logo ?? undefined} width="100" height="100" />
            ) : (
                <image href="/icons/logo.png?v=4" width="171" height="256" />
            )}
        </svg>
    );
}
