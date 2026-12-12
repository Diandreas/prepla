import { instanceCourante } from '@/lib/instance';
import { Link } from '@inertiajs/react';

interface AuthLayoutProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
}

/*
 * Ecrans de connexion : fond blanc uni, sans grille ni halo. Sur telephone le
 * formulaire est pose directement sur la page (pas de carte), en haut, pour que
 * le bouton reste visible au-dessus du clavier. Sur grand ecran, une carte
 * legere centree.
 */
export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    const instance = instanceCourante();

    return (
        <div className="flex min-h-[100svh] flex-col bg-white text-foreground dark:bg-background sm:items-center sm:justify-center sm:bg-muted/40 sm:py-10 dark:sm:bg-background">
            <div className="mx-auto flex w-full max-w-md flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:border sm:border-border sm:bg-white sm:px-8 sm:py-8 sm:shadow-sm dark:sm:bg-card">
                <Link href={route('home')} className="mb-5 inline-flex h-11 items-center gap-2 self-start" aria-label={instance.nom}>
                    <img src={instance.logo} alt="" width={28} height={28} className="object-contain" />
                    {instance.personnalisee ? (
                        <span className="text-lg font-bold">{instance.nom_court}</span>
                    ) : (
                        <span className="text-lg font-bold tracking-tight">
                            Pre<span className="text-primary">Pla</span>
                        </span>
                    )}
                </Link>

                {title && <h1 className="text-[24px] leading-tight font-bold tracking-tight">{title}</h1>}
                {description && <p className="mt-1.5 text-[15px] leading-snug text-muted-foreground">{description}</p>}

                <div className="mt-5 flex flex-col gap-4">{children}</div>
            </div>
        </div>
    );
}
