import { useT } from '@/lib/i18n/traduire';
import { Link } from '@inertiajs/react';
import { PreplaIcon } from './prepla-icons';

export function StudyShortcuts({ words, errors, oral, writing }: { words: number; errors: number; oral?: string; writing?: string }) {
    const { t } = useT();
    const items = [
        { label: t('Oral'), icon: 'mic', href: oral },
        { label: t('Écrit'), icon: 'writing', href: writing },
        {
            label: words ? t('Réviser mes mots') : t('Mes mots'),
            icon: 'vocabulary',
            href: route(words ? 'dictionary.review_page' : 'dictionary.index'),
            count: words,
        },
        { label: t('Mes erreurs'), icon: 'review', href: route('errors.index'), count: errors },
    ];
    return (
        <div className="study-shortcuts">
            {items.map(
                ({ href, icon, label, count }) =>
                    href && (
                        <Link key={icon} href={href} className="study-key">
                            <span className="relative">
                                <PreplaIcon name={icon} size={25} />
                                {!!count && <span className="study-count">{count > 99 ? '99+' : count}</span>}
                            </span>
                            <span>{label}</span>
                        </Link>
                    ),
            )}
        </div>
    );
}
