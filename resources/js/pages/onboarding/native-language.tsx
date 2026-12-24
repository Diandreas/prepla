import { router } from '@inertiajs/react';
import OnboardingLayout, { choiceClass, OnboardingCta, OnboardingTitle } from '@/layouts/onboarding-layout';
import * as Flags from 'country-flag-icons/react/3x2';
import { useState } from 'react';
import { useT } from '@/lib/i18n/traduire';

interface Props {
    currentNativeLanguage: string | null;
    /** Renseignee quand la langue maternelle cochee est celle de l'examen choisi. */
    langueDeLExamen?: string | null;
}

// Deux langues maternelles : le francais ou l'anglais (le Cameroun, puis les
// pays francophones). L'interface se met dans cette langue ou dans la langue
// apprise, au choix (app/Support/LanguesInterface.php).
const NATIVE_LANGUAGES = [
    { code: 'fr', name: 'Français',   nativeName: 'Français',   flag: 'FR', value: 'Français' },
    { code: 'en', name: 'Anglais',    nativeName: 'English',    flag: 'GB', value: 'English' },
];

function FlagComponent({ code }: { code: string }) {
    const Flag = (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code];
    if (!Flag) return null;
    return <Flag style={{ width: 32, borderRadius: 4, display: 'block', boxShadow: '0 0 0 1px rgba(0,0,0,0.06)' }} />;
}

export default function NativeLanguage({ currentNativeLanguage, langueDeLExamen }: Props) {
    const [selected, setSelected] = useState<string | null>(currentNativeLanguage ?? null);
    const [submitting, setSubmitting] = useState(false);
    const { t } = useT();

    function handleSubmit() {
        if (!selected || submitting) return;
        setSubmitting(true);
        router.post(
            route('onboarding.native-language.store'),
            langueDeLExamen ? { native_language: selected, verifier: 1 } : { native_language: selected },
        );
    }

    return (
        <OnboardingLayout
            title={t('Ta langue maternelle')}
            step={1}
            progress={selected ? 0.8 : 0.3}
            footer={
                <OnboardingCta onClick={handleSubmit} disabled={!selected || submitting} loading={submitting}>
                    {t('Continuer')}
                </OnboardingCta>
            }
        >
            <OnboardingTitle
                page="words"
                mascotte="/illustrations/prepla-guide/welcome.webp"
                title={t('Quelle est ta langue maternelle ?')}
                hint={t('Tes leçons seront expliquées dans cette langue.')}
            />

            {langueDeLExamen && (
                <div role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                    {langueDeLExamen === 'English'
                        ? t("Tu as indiqué l'anglais comme langue maternelle, et ton examen est dans cette même langue. Vérifie ton choix : tes leçons seront expliquées et traduites dans ta langue maternelle.")
                        : langueDeLExamen === 'Allemand'
                          ? t("Tu as indiqué l'allemand comme langue maternelle, et ton examen est dans cette même langue. Vérifie ton choix : tes leçons seront expliquées et traduites dans ta langue maternelle.")
                          : t('Tu as indiqué le français comme langue maternelle, et ton examen est dans cette même langue. Vérifie ton choix : tes leçons seront expliquées et traduites dans ta langue maternelle.')}
                </div>
            )}

            <div className="grid gap-2.5" role="radiogroup" aria-label={t('Langue maternelle')}>
                {NATIVE_LANGUAGES.map((lang) => {
                    const isSelected = selected === lang.value;
                    return (
                        <button
                            key={lang.code}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => setSelected(lang.value)}
                            className={choiceClass(isSelected, 'flex min-h-14 items-center gap-3.5 px-4 py-2.5')}
                        >
                            <FlagComponent code={lang.flag} />
                            <span className="min-w-0 flex-1">
                                <span className="block text-base font-semibold">{lang.nativeName}</span>
                                {lang.nativeName !== t(lang.name) && <span className="block text-[13px] text-muted-foreground">{t(lang.name)}</span>}
                            </span>
                            <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                                    isSelected ? 'border-primary bg-primary' : 'border-border'
                                }`}
                                aria-hidden
                            >
                                {isSelected && <span className="h-2 w-2 rounded-full bg-primary-foreground" />}
                            </span>
                        </button>
                    );
                })}
            </div>
        </OnboardingLayout>
    );
}
