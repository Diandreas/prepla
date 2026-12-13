import { PhoneGlyph, WhatsAppGlyph } from '@/components/support-fab';
import { supportEmailUrl, supportTelUrl, supportTelephone, supportWhatsappUrl } from '@/lib/contact';
import { Link } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useTokens } from './landing-theme';

export function LandingFooter({ nombreDExamens }: { nombreDExamens: number }) {
    // Les liens « # » (Discord, X) ne menaient nulle part : seuls restent les vrais.
    const socialLinks = [{ icon: '✉', href: supportEmailUrl(), label: 'E-mail' }];
    const T = useTokens();
    const { t } = useTranslation();

    const footerLinks = {
        [t('landing.footer_col_product')]: [
            { label: t('landing.footer_link_essayer'), href: '/essayer' },
            { label: t('landing.nav_etapes'), href: '#etapes' },
            { label: t('landing.nav_examens'), href: '#essayer' },
            { label: t('landing.nav_tarifs'), href: '#tarifs' },
        ],
        [t('landing.footer_col_ressources')]: [
            { label: t('landing.footer_link_structures'), href: '/structures' },
            { label: t('landing.nav_centres'), href: '#centres' },
            { label: t('landing.footer_link_blog'), href: '/blog' },
            { label: t('landing.footer_link_contact'), href: supportEmailUrl() },
        ],
        [t('landing.footer_col_legal')]: [
            { label: t('landing.footer_link_privacy'), href: '/privacy' },
            { label: t('landing.footer_link_terms'), href: '/terms' },
            { label: t('landing.footer_link_suppression'), href: '/account-deletion' },
        ],
    };

    return (
        <footer
            style={{
                position: 'relative',
                background: T.theme === 'dark' ? '#070b14' : T.bgAlt,
                borderTop: `1px solid ${T.border}`,
                overflow: 'hidden',
            }}
        >
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 1,
                    background: `linear-gradient(90deg, transparent, ${T.sky}33, ${T.gold}33, transparent)`,
                }}
            />

            <div style={{ maxWidth: '72rem', margin: '0 auto', padding: '4rem 1.5rem 2rem' }}>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
                        gap: '2.5rem',
                        marginBottom: '3.5rem',
                    }}
                >
                    {/* Brand column */}
                    <div>
                        <Link
                            href="/"
                            style={{ display: 'inline-flex', alignItems: 'baseline', gap: '0.1rem', textDecoration: 'none', marginBottom: '1rem' }}
                        >
                            <span
                                style={{
                                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                                    fontSize: '1.5rem',
                                    fontWeight: 700,
                                    fontStyle: 'italic',
                                    color: T.text,
                                    lineHeight: 1,
                                    letterSpacing: '-0.02em',
                                }}
                            >
                                Pre
                            </span>
                            <span
                                style={{
                                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                                    fontSize: '1.5rem',
                                    fontWeight: 700,
                                    fontStyle: 'italic',
                                    color: T.gold,
                                    lineHeight: 1,
                                    letterSpacing: '-0.02em',
                                }}
                            >
                                Pla
                            </span>
                            <span
                                style={{
                                    marginLeft: '0.35rem',
                                    padding: '0.15rem 0.4rem',
                                    borderRadius: '0.25rem',
                                    fontSize: '0.55rem',
                                    fontWeight: 700,
                                    letterSpacing: '0.1em',
                                    textTransform: 'uppercase',
                                    background: `${T.gold}15`,
                                    color: T.gold,
                                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                                }}
                            >
                                IA
                            </span>
                        </Link>

                        <p
                            style={{
                                fontFamily: '"Plus Jakarta Sans", sans-serif',
                                fontSize: '0.8rem',
                                color: T.textMid,
                                lineHeight: 1.7,
                                maxWidth: '18rem',
                                margin: '0 0 1.25rem',
                            }}
                        >
                            {t('landing.footer_tagline', { nombre: nombreDExamens })}
                        </p>

                        {/* Support joignable directement : même numéro pour WhatsApp et les appels */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                            {[
                                {
                                    href: supportWhatsappUrl(),
                                    label: t('landing.footer_contact_whatsapp'),
                                    glyph: <WhatsAppGlyph size={15} />,
                                    color: '#25D366',
                                    external: true,
                                },
                                {
                                    href: supportTelUrl(),
                                    label: t('landing.footer_contact_call'),
                                    glyph: <PhoneGlyph size={14} />,
                                    color: T.sky,
                                    external: false,
                                },
                            ].map((c) => (
                                <a
                                    key={c.href}
                                    href={c.href}
                                    {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.55rem',
                                        fontFamily: '"Plus Jakarta Sans", sans-serif',
                                        fontSize: '0.85rem',
                                        color: T.textMid,
                                        textDecoration: 'none',
                                        transition: 'color 0.2s ease',
                                    }}
                                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = T.text)}
                                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = T.textMid)}
                                >
                                    <span
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            width: 26,
                                            height: 26,
                                            borderRadius: '0.45rem',
                                            background: `${c.color}1f`,
                                            color: c.color,
                                            flexShrink: 0,
                                        }}
                                    >
                                        {c.glyph}
                                    </span>
                                    <span>
                                        <span style={{ fontWeight: 600 }}>{c.label}</span>
                                        <span style={{ opacity: 0.75 }}> · {supportTelephone()}</span>
                                    </span>
                                </a>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '0.6rem' }}>
                            {socialLinks.map((s) => (
                                <a
                                    key={s.label}
                                    href={s.href}
                                    aria-label={s.label}
                                    style={{
                                        width: 34,
                                        height: 34,
                                        borderRadius: '0.5rem',
                                        border: `1px solid ${T.border}`,
                                        background: T.bgCard,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        transition: 'all 0.25s ease',
                                        fontSize: '0.9rem',
                                        color: T.textMid,
                                        textDecoration: 'none',
                                    }}
                                    onMouseEnter={(e) => {
                                        (e.currentTarget as HTMLElement).style.borderColor = `${T.sky}44`;
                                        (e.currentTarget as HTMLElement).style.color = T.sky;
                                    }}
                                    onMouseLeave={(e) => {
                                        (e.currentTarget as HTMLElement).style.borderColor = T.border;
                                        (e.currentTarget as HTMLElement).style.color = T.textMid;
                                    }}
                                >
                                    {s.icon}
                                </a>
                            ))}
                        </div>
                    </div>

                    {Object.entries(footerLinks).map(([category, links]) => (
                        <div key={category}>
                            <h4
                                style={{
                                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    letterSpacing: '0.12em',
                                    textTransform: 'uppercase',
                                    color: T.textDim,
                                    marginBottom: '1.25rem',
                                }}
                            >
                                {category}
                            </h4>
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {links.map((link) => (
                                    <li key={link.label}>
                                        <a
                                            href={link.href}
                                            style={{
                                                fontFamily: '"Plus Jakarta Sans", sans-serif',
                                                fontSize: '0.85rem',
                                                color: T.textMid,
                                                textDecoration: 'none',
                                                transition: 'color 0.2s ease',
                                            }}
                                            onMouseEnter={(e) => ((e.target as HTMLElement).style.color = T.text)}
                                            onMouseLeave={(e) => ((e.target as HTMLElement).style.color = T.textMid)}
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div style={{ height: '1px', background: T.border, marginBottom: '1.75rem' }} />

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                    <p style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '0.75rem', color: T.textDim }}>
                        {t('landing.footer_copyright', { year: new Date().getFullYear() })}
                    </p>
                    <p style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '0.7rem', color: T.textDim, maxWidth: '36rem' }}>
                        {t('landing.footer_independance')}
                    </p>
                </div>
            </div>
        </footer>
    );
}
