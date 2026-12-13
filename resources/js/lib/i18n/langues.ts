/**
 * Les langues de l'interface.
 *
 * Chaque apprenant en a deux : sa langue maternelle (francais ou anglais) et la
 * langue qu'il apprend (app/Support/LanguesInterface.php). Le serveur dit
 * lesquelles dans `languesInterface` ; un visiteur garde le choix FR / EN du site.
 */
export const LANGUES_UI = ['fr', 'en', 'de', 'es', 'it', 'zh'] as const;
export type LangueUI = (typeof LANGUES_UI)[number];

/** Le nom de chaque langue, ecrit dans cette langue. */
export const NOMS_LANGUES: Record<LangueUI, string> = {
    fr: 'Français',
    en: 'English',
    de: 'Deutsch',
    es: 'Español',
    it: 'Italiano',
    zh: '中文',
};

/** L'etiquette courte du selecteur de l'en-tete. */
export const ETIQUETTES_LANGUES: Record<LangueUI, string> = {
    fr: 'FR',
    en: 'EN',
    de: 'DE',
    es: 'ES',
    it: 'IT',
    zh: '中文',
};

/** Pour les dates et les nombres : `toLocaleDateString(LOCALES[langue])`. */
export const LOCALES: Record<LangueUI, string> = {
    fr: 'fr-FR',
    en: 'en-GB',
    de: 'de-DE',
    es: 'es-ES',
    it: 'it-IT',
    zh: 'zh-CN',
};

/** Ce que le serveur envoie (null pour un visiteur). */
export interface LanguesInterface {
    maternelle: LangueUI;
    apprise: LangueUI | null;
    proposees: LangueUI[];
    active: LangueUI;
}

/** Une langue d'interface connue ; tout le reste reste en francais. */
export function langueUI(langue: string | undefined | null): LangueUI {
    const code = (langue ?? '').toLowerCase().slice(0, 2);

    return (LANGUES_UI as readonly string[]).includes(code) ? (code as LangueUI) : 'fr';
}

/**
 * La langue de secours : celle ou l'on retombe quand une phrase manque dans la
 * langue affichee. La langue maternelle, que l'apprenant lit a coup sur.
 */
let secours: 'fr' | 'en' = 'fr';

export function definirLangueDeSecours(maternelle: string | null | undefined): void {
    secours = langueUI(maternelle) === 'en' ? 'en' : 'fr';
}

export function langueDeSecours(): 'fr' | 'en' {
    return secours;
}
