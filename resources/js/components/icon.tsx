import { cn } from '@/lib/utils';
import { type IconProps as GlyphProps } from '@/components/prepla-icons';

interface IconProps extends Omit<GlyphProps, 'ref'> {
    iconNode: React.ComponentType<GlyphProps>;
}

export function Icon({ iconNode: IconComponent, className, ...props }: IconProps) {
    return <IconComponent className={cn('h-4 w-4', className)} {...props} />;
}
