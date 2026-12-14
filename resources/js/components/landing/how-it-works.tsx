import { useTranslation } from 'react-i18next';
import type { VideoAccueil } from '@/data/languages';
import { useVideoAccueil } from './video-accueil';

/**
 * Ce que raconte la video, en clair, pour qui ne la lance pas — et un bouton
 * pour en voir le passage. Les etapes disent ce que l'application fait
 * vraiment : plus de « inscrivez-vous en 30 secondes » ni de « score qui grimpe ».
 */
const ETAPES = [
    { cle: 'etape_1', depuis: 5, image: 'etape_1' },
    { cle: 'etape_2', depuis: 7.5, image: 'etape_2' },
    { cle: 'etape_3', depuis: 11, image: 'etape_3' },
] as const;

export function HowItWorks({ video }: { video: VideoAccueil | null }) {
    const { t } = useTranslation();
    const { jouer } = useVideoAccueil();

    return (
        <section id="etapes" className="accueil-section" aria-labelledby="etapes-titre" style={{ background: 'var(--fond-alt)' }}>
            <div className="accueil-section-interieur">
                <h2 id="etapes-titre">
                    {t('landing.etapes_titre')} <em>{t('landing.etapes_titre_accent')}</em>
                </h2>
                {/* Sans video (marque blanche), la phrase n'annonce pas ce qu'elle raconte. */}
                {video && <p className="accueil-section-chapo">{t('landing.etapes_chapo')}</p>}

                {/* Telephone : une ligne par etape (vignette, titre, texte) ; ecran
                    large : trois cartes. */}
                <ol className="accueil-grille trois lignes">
                    {ETAPES.map((etape, i) => (
                        <li key={etape.cle} className="accueil-carte overflow-hidden">
                            {/* La vignette lance le passage de la video (sur telephone, le
                                lien texte disparait : la vignette suffit). */}
                            {video && (
                                <button
                                    type="button"
                                    className="accueil-vignette relative block w-full overflow-hidden"
                                    aria-label={t('landing.etape_voir_aria', { secondes: etape.depuis })}
                                    onClick={() => jouer(etape.depuis)}
                                >
                                    <img
                                        src={video.sources[etape.image]}
                                        alt=""
                                        width={400}
                                        height={225}
                                        loading="lazy"
                                        decoding="async"
                                        className="aspect-video w-full object-cover"
                                    />
                                    <span aria-hidden="true" className="absolute inset-0 grid place-items-center sm:hidden">
                                        <span className="grid size-8 place-items-center rounded-full bg-black/60 text-sm text-white">▶</span>
                                    </span>
                                </button>
                            )}
                            <div className="p-5">
                                <p className="text-[13px] font-bold" style={{ color: 'var(--accent)' }}>
                                    {t('landing.etape_numero', { numero: i + 1 })}
                                </p>
                                <h3 className="mt-0.5 text-base font-bold sm:mt-1.5 sm:text-lg" style={{ color: 'var(--texte)' }}>
                                    {t(`landing.${etape.cle}_titre`)}
                                </h3>
                                <p className="mt-1 text-[15px] leading-snug sm:mt-2 sm:leading-relaxed" style={{ color: 'var(--texte-moyen)' }}>
                                    {t(`landing.${etape.cle}_texte`)}
                                </p>
                                {video && (
                                    <div className="hidden sm:block">
                                    <button
                                        type="button"
                                        className="accueil-lien accueil-lien-zone mt-2 text-[15px] font-semibold"
                                        aria-label={t('landing.etape_voir_aria', { secondes: etape.depuis })}
                                        onClick={() => jouer(etape.depuis)}
                                    >
                                        ▶ {t('landing.etape_voir')}
                                    </button>
                                    </div>
                                )}
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
