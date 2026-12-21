import { forwardRef, type ReactNode, type SVGProps } from 'react';
import './icons.css';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
    size?: number | string;
    variant?: 'brand' | 'ink';
}

/** Toutes les formes sont dessinées sur une grille de 24. Les contrôles
 * reprennent la couleur de leur texte, les repères gardent leurs facettes. */
export function defineIcon(name: string, shapes: ReactNode) {
    const Icon = forwardRef<SVGSVGElement, IconProps>(function PreplaGlyph({ size = 24, className = '', variant = 'ink', children, ...props }, ref) {
        return (
            <svg
                ref={ref}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width={size}
                height={size}
                fill="var(--pp-blue)"
                stroke="none"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                role={props['aria-label'] || props['aria-labelledby'] ? 'img' : undefined}
                aria-hidden={props['aria-label'] || props['aria-labelledby'] ? undefined : true}
                focusable="false"
                className={`pp-icon pp-icon--${variant} ${className}`}
                data-icon={name}
                {...props}
            >
                {shapes}
                {children}
            </svg>
        );
    });
    Icon.displayName = name;
    return Icon;
}

export type IconComponent = ReturnType<typeof defineIcon>;
