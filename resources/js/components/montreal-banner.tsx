import { Moon, Snowflake, Sunset } from '@/components/prepla-icons';
import { useT } from '@/lib/i18n/traduire';
import { useInstance } from '@/lib/instance';
import type { UserProfile } from '@/types';
import { usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import '../../css/montreal.css';
import { CanadaStamp, MontrealSky } from './montreal-sky';
import { Renard, type PoseRenard } from './renard';
import { studyCity } from './study-city';

const weather = { sunset: Sunset, snow: Snowflake, night: Moon };
type Weather = keyof typeof weather;
export type MontrealPage = 'home' | 'practice' | 'tools' | 'words' | 'results';
const defaults: Record<MontrealPage, Weather> = { home: 'sunset', practice: 'snow', tools: 'night', words: 'sunset', results: 'sunset' };

interface Props {
    page: MontrealPage;
    children: ReactNode;
    pose?: PoseRenard;
    levelLink?: ReactNode;
    guide?: ReactNode;
}

export function MontrealBanner({ page, children, pose, levelLink, guide }: Props) {
    const { t } = useT();
    const brand = useInstance();
    const exam = (usePage().props.profile as UserProfile | undefined)?.target_exam;
    const city = studyCity(exam?.language?.slug, exam?.slug);
    const [sky, setSky] = useState<Weather>(defaults[page]);
    const nextWeather: Record<Weather, Weather> = { sunset: 'snow', snow: 'night', night: 'sunset' };
    const WeatherIcon = weather[sky];
    const home = page === 'home';
    const labels = { sunset: t('Coucher de soleil'), snow: t('Neige'), night: t('Nuit') };
    const scene = home && !pose ? { sunset: 'lecture', snow: 'ecoute', night: 'ecrit' }[sky] : page === 'words' ? 'ecrit' : null;
    if (brand.personnalisee)
        return (
            <header className="bg-primary/10 text-foreground flex items-center gap-3 rounded-2xl p-4">
                <div className="min-w-0 flex-1">
                    {children}
                    {levelLink}
                </div>
                {guide ?? <Renard pose={pose ?? 'welcome'} size={76} decoratif />}
            </header>
        );
    return (
        <header className="montreal" data-page={page} data-sky={sky}>
            <MontrealSky city={city} page={page} panorama={!!guide} />
            <div className="mt-copy">
                {children}
                {home && (
                    <div className="mt-settings">
                        <button
                            type="button"
                            className="mt-weather"
                            aria-label={(city ? t(city) + ' · ' : '') + t('Changer le décor') + ' · ' + labels[nextWeather[sky]]}
                            title={labels[nextWeather[sky]]}
                            onClick={() => setSky(nextWeather[sky])}
                        >
                            <WeatherIcon size={16} aria-hidden />
                            {city ? t(city) : t('Changer le décor')}
                        </button>
                        {levelLink}
                    </div>
                )}
            </div>
            {guide ?? (home && city === 'Montréal' && <CanadaStamp />)}
            {!guide && brand.mascotte && (
                <div className="mt-fox" aria-hidden="true">
                    {scene ? (
                        <img key={scene} src={`/illustrations/competences/${scene}.webp`} alt="" className="renard-entree" />
                    ) : (
                        <Renard pose={pose ?? 'welcome'} size={220} decoratif />
                    )}
                </div>
            )}
        </header>
    );
}
