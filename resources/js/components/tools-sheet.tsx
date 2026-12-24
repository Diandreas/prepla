import { ArtIcon } from '@/components/art-icon';
import { defaultSky } from '@/components/montreal-banner';
import { MontrealSky } from '@/components/montreal-sky';
import { useInstance } from '@/lib/instance';
import type { ReactNode } from 'react';

interface ToolsSheetProps {
    city?: string;
    heading: ReactNode;
    guide?: ReactNode;
    children: ReactNode;
    className?: string;
}

/** Un seul panneau pour le décor et les contrôles, sous la barre de navigation fixe. */
export function ToolsSheet({ city, heading, guide, children, className = '' }: ToolsSheetProps) {
    const { personnalisee } = useInstance();
    return (
        <div className={`bg-card ring-border overflow-hidden rounded-2xl shadow-sm ring-1 ${className}`}>
            {personnalisee ? (
                <div className="bg-primary/10 text-foreground flex items-center gap-3 px-3 py-2">
                    {guide}
                    <div className="min-w-0 flex-1">{heading}</div>
                </div>
            ) : (
                <div className="montreal study-heading shrink-0 rounded-b-none!" data-page="tools" data-sky={defaultSky.tools}>
                    <MontrealSky page="tools" city={city} panorama />
                    {guide && <div className="study-guide">{guide}</div>}
                    <div className="mt-copy">{heading}</div>
                </div>
            )}
            {children}
        </div>
    );
}

const skills: Record<string, { name: string; tone: 'blue' | 'mint' | 'amber' | 'rose' }> = {
    reading: { name: 'book', tone: 'blue' },
    listening: { name: 'listening', tone: 'mint' },
    writing: { name: 'writing', tone: 'rose' },
    speaking: { name: 'speaking', tone: 'amber' },
    grammar: { name: 'tasks', tone: 'blue' },
    vocabulary: { name: 'vocabulary', tone: 'mint' },
};

export function ToolSkillIcon({ skill, size = 40 }: { skill: string; size?: number }) {
    const icon = skills[skill] ?? { name: 'puzzle', tone: 'blue' };
    return <ArtIcon {...icon} size={size} className="shrink-0" />;
}
