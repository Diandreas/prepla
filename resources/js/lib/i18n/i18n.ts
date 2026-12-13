import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import deTranslation from '../../locales/de/translation.json';
import enTranslation from '../../locales/en/translation.json';
import frTranslation from '../../locales/fr/translation.json';

i18n.use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: enTranslation },
            fr: { translation: frTranslation },
            de: { translation: deTranslation },
        },
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false,
            // Le nom de l'instance ; lib/instance.ts le remplace au demarrage.
            defaultVariables: { marque: 'PrePla' },
        },
    });

export default i18n;
