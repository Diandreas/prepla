import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from '../../locales/en/translation.json';
import frTranslation from '../../locales/fr/translation.json';
import deTranslation from '../../locales/de/translation.json';
import { langueDeSecours } from './langues';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      fr: { translation: frTranslation },
      de: { translation: deTranslation },
    },
    // Une cle absente s'affiche dans la langue maternelle de l'apprenant (francais
    // ou anglais) ; l'espagnol, l'italien et le chinois arrivent a la demande
    // (lib/i18n/traduire.ts, chargerLangue).
    fallbackLng: () => [langueDeSecours(), 'en'],
    interpolation: {
      escapeValue: false,
      // Le nom de l'instance ; lib/instance.ts le remplace au demarrage.
      defaultVariables: { marque: 'PrePla' },
    }
  });

// La langue declaree de la page suit l'interface (lecteurs d'ecran, traduction du navigateur).
i18n.on('languageChanged', (langue) => {
  if (typeof document !== 'undefined') document.documentElement.lang = langue.slice(0, 2);
});

export default i18n;
