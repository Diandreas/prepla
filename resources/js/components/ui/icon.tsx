import type { IconComponent as IconComponentType } from '@/components/prepla-icons';

interface IconProps {
    iconNode?: IconComponentType | null;
    className?: string;
}

export function Icon({ iconNode: IconComponent, className }: IconProps) {
    if (!IconComponent) {
        return null;
    }

    return <IconComponent className={className} />;
}
