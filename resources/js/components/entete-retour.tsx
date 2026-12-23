import { ArrowLeft } from '@/components/prepla-icons';
import { StudyHeading, type StudySection } from '@/components/study-heading';
import { useT } from '@/lib/i18n/traduire';
import { Link } from '@inertiajs/react';

/**
 * En-tête de page avec retour : une flèche de 44 px puis le titre (20 px).
 * Remplace les petits liens « ← Retour » de 20 px de haut. Sur ordinateur, la
 * barre latérale suffit : la flèche peut y être masquée (`flecheMobileSeule`).
 */
export function EnTeteRetour({
    href,
    page,
    titre,
    sousTitre,
    libelleRetour,
    flecheMobileSeule = false,
    fin,
}: {
    href: string;
    page?: StudySection;
    titre: React.ReactNode;
    sousTitre?: React.ReactNode;
    libelleRetour?: string;
    flecheMobileSeule?: boolean;
    fin?: React.ReactNode;
}) {
    const { t } = useT();
    return (
        <div className="-ml-2 flex items-start gap-1">
            <Link
                href={href}
                aria-label={libelleRetour ?? t('Retour')}
                className={`text-foreground hover:bg-muted focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none ${flecheMobileSeule ? 'md:hidden' : ''}`}
            >
                <ArrowLeft className="size-5" aria-hidden="true" />
            </Link>
            {page ? (
                <StudyHeading page={page} title={titre} subtitle={sousTitre} />
            ) : (
                <div className={`min-w-0 flex-1 pt-1.5 ${flecheMobileSeule ? 'md:pl-2' : ''}`}>
                    <h1 className="text-foreground text-xl leading-tight font-black tracking-tight sm:text-2xl">{titre}</h1>
                    {sousTitre && <p className="text-muted-foreground mt-0.5 text-sm">{sousTitre}</p>}
                </div>
            )}
            {fin && <div className="flex shrink-0 items-center">{fin}</div>}
        </div>
    );
}
