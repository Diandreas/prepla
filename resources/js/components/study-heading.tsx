import { defaultSky, type MontrealPage } from '@/components/montreal-banner';
import { MontrealSky } from '@/components/montreal-sky';
import { useStudyCity } from '@/components/study-city';
import { useT } from '@/lib/i18n/traduire';
import { useInstance } from '@/lib/instance';
import type { ReactNode } from 'react';

export type StudySection = Exclude<MontrealPage, 'home'>;

interface Props {
    page: StudySection;
    city?: string;
    title: ReactNode;
    subtitle?: ReactNode;
    guide?: ReactNode;
    className?: string;
}

export function StudyHeading({ page, city: selectedCity, title, subtitle, guide, className = '' }: Props) {
    const profileCity = useStudyCity();
    const city = selectedCity ?? profileCity;
    const { t } = useT();
    const brand = useInstance();

    if (brand.personnalisee) {
        return (
            <div className={`flex min-w-0 flex-1 items-center gap-3 ${className}`}>
                {guide}
                <div className="min-w-0">
                    <h1 className="text-foreground text-xl leading-tight font-extrabold tracking-tight sm:text-2xl">{title}</h1>
                    {subtitle && <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>}
                </div>
            </div>
        );
    }
    return (
        <div className={`montreal study-heading min-w-0 ${className}`} data-page={page} data-sky={defaultSky[page]}>
            <MontrealSky page="home" city={city} panorama />
            {guide && <div className="study-guide">{guide}</div>}
            <div className="mt-copy">
                {city && !subtitle && (
                    <span className="study-city" aria-hidden="true">
                        {t(city)}
                    </span>
                )}
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
        </div>
    );
}
