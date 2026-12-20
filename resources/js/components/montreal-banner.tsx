import { useT } from '@/lib/i18n/traduire';
import { useInstance } from '@/lib/instance';
import { Moon, Snowflake, Sunset } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import '../../css/montreal.css';
import { CanadaStamp, MontrealSky } from './montreal-sky';
import { Renard, type PoseRenard } from './renard';

const weather = { sunset: Sunset, snow: Snowflake, night: Moon };
type Weather = keyof typeof weather;
type Page = 'home' | 'practice' | 'tools' | 'words' | 'results';
const defaults: Record<Page, Weather> = { home: 'sunset', practice: 'snow', tools: 'night', words: 'snow', results: 'sunset' };

interface Props {
    page: Page;
    children: ReactNode;
    pose?: PoseRenard;
}

export function MontrealBanner({ page, children, pose }: Props) {
    const { t } = useT();
    const brand = useInstance();
    const [sky, setSky] = useState<Weather>(defaults[page]);
    const home = page === 'home';
    const labels = { sunset: t('Coucher de soleil'), snow: t('Neige'), night: t('Nuit') };
    const scene = home && !pose ? { sunset: 'lecture', snow: 'ecoute', night: 'ecrit' }[sky] : page === 'words' ? 'ecrit' : null;
    if (brand.personnalisee)
        return (
            <header className="bg-primary/10 text-foreground flex items-center gap-3 rounded-2xl p-4">
                <div className="min-w-0 flex-1">{children}</div>
                <Renard pose={pose ?? 'welcome'} size={76} decoratif />
            </header>
        );
    return (
        <header className="montreal" data-page={page} data-sky={sky}>
            <MontrealSky />
            <div className="mt-copy">
                {children}
                {home && <div className="mt-city">Montréal</div>}
            </div>
            {home && (
                <>
                    <CanadaStamp />
                    <div className="mt-weather">
                        {(Object.keys(weather) as Weather[]).map((key) => {
                            const Icon = weather[key];
                            return (
                                <button
                                    type="button"
                                    key={key}
                                    aria-label={labels[key]}
                                    title={labels[key]}
                                    aria-pressed={key === sky}
                                    onClick={() => setSky(key)}
                                >
                                    <Icon size={18} aria-hidden />
                                </button>
                            );
                        })}
                    </div>
                </>
            )}
            {brand.mascotte && (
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
