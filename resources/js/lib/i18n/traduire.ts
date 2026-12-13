import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { avecMarque, instanceCourante } from '../instance';
import i18n from './i18n';
import { langueDeSecours, langueUI, LOCALES, type LangueUI } from './langues';

/**
 * Traduction des ecrans ecrits en francais.
 *
 * La CLE est la phrase francaise elle-meme : `t('Tableau de bord')`. Dans une
 * autre langue, on cherche la phrase dans ses dictionnaires :
 *   - anglais : `locales/en-centre/*.json` (espace centre) et `locales/phrases/en/*.json` ;
 *   - allemand, espagnol, italien, chinois : `locales/phrases/<langue>/*.json`.
 * Absente, elle s'affiche dans la langue maternelle de l'apprenant (anglais ou
 * francais) : jamais de cle technique a l'ecran. Chaque ecran a son propre
 * dictionnaire : plusieurs ecrans se traduisent sans conflit.
 *
 * Variables : `t('{n} élèves', { n: 3 })`. Les libelles fixes envoyes par le
 * serveur se traduisent de la meme facon : `t(eleve.statut)`.
 *
 * Un meme mot francais qui se traduit autrement selon l'ecran porte un contexte
 * apres « @@ » : `t('Enregistrer@@audio')` s'affiche « Enregistrer » en francais,
 * « Record » en anglais (et non « Save »).
 */
type Dictionnaire = Record<string, string>;
type Module = { default: Dictionnaire };

// L'anglais est charge d'office (le site public et l'espace centre le proposent a tous).
// L'espace centre passe en dernier : ses traductions, deja relues, ne changent pas.
const anglais = {
    ...import.meta.glob<Module>('../../locales/phrases/en/*.json', { eager: true }),
    ...import.meta.glob<Module>('../../locales/en-centre/*.json', { eager: true }),
};
// Les autres langues ne se telechargent que pour qui les affiche.
const phrasesALaDemande = import.meta.glob<Module>('../../locales/phrases/{de,es,it,zh}/*.json');
const clesALaDemande = import.meta.glob<Module>('../../locales/{es,it,zh}/translation.json');

const DICTIONNAIRES: Partial<Record<LangueUI, Dictionnaire>> = {
    en: Object.assign({}, ...Object.values(anglais).map((f) => f.default)),
};
const enCours: Partial<Record<LangueUI, Promise<void>>> = {};

/**
 * Telecharge les phrases d'une langue avant de l'afficher. Sans attente pour le
 * francais et l'anglais, deja la.
 */
export function chargerLangue(langue: string): Promise<void> {
    const l = langueUI(langue);
    if (l === 'fr' || DICTIONNAIRES[l]) return Promise.resolve();
    enCours[l] ??= (async () => {
        const fichiers = Object.entries(phrasesALaDemande).filter(([chemin]) => chemin.includes(`/phrases/${l}/`));
        const morceaux = await Promise.all(fichiers.map(([, charger]) => charger()));
        const cles = Object.entries(clesALaDemande).find(([chemin]) => chemin.includes(`/locales/${l}/`));
        if (cles) {
            const module = await cles[1]();
            i18n.addResourceBundle(l, 'translation', module.default, true, true);
        }
        DICTIONNAIRES[l] = Object.assign({}, ...morceaux.map((m) => m.default));
    })().catch(() => {
        // Hors ligne : la langue maternelle s'affiche, on reessaiera au prochain choix.
        delete enCours[l];
    });

    return enCours[l]!;
}

export type Vars = Record<string, string | number | null | undefined>;

function remplir(texte: string, vars?: Vars): string {
    if (!vars) return texte;
    return texte.replace(/\{(\w+)\}/g, (m, cle) => (vars[cle] === undefined || vars[cle] === null ? m : String(vars[cle])));
}

/** La langue de l'interface : l'une des six langues, le francais par defaut. */
export function langueInterface(langue: string | undefined | null): LangueUI {
    return langueUI(langue);
}

/** La phrase dans la langue demandee, sinon dans la langue de secours, sinon en francais. */
function chercher(cle: string, langue: LangueUI): string {
    const fr = cle.split('@@')[0];
    if (langue === 'fr') return fr;
    const dans = (l: LangueUI) => DICTIONNAIRES[l]?.[cle] ?? DICTIONNAIRES[l]?.[fr];
    const trouvee = dans(langue);
    if (trouvee !== undefined) return trouvee;

    return langueDeSecours() === 'en' ? (dans('en') ?? fr) : fr;
}

/** Traduit hors d'un composant (libelles construits dans une fonction). */
export function traduire(fr: string, langue: string, vars?: Vars): string {
    // Le nom de l'instance remplace PrePla, dans la phrase francaise comme dans sa traduction.
    return avecMarque(remplir(chercher(fr, langueInterface(langue)), { marque: instanceCourante().nom, ...vars }));
}

/** Traduit dans la langue affichee en ce moment (hors composant, ex. un message d'erreur). */
export function traduireMaintenant(fr: string, vars?: Vars): string {
    return traduire(fr, i18n.language, vars);
}

/**
 * Dans un composant : `const { t, langue, locale } = useT();`
 * `locale` sert aux dates et aux nombres : `toLocaleDateString(locale, ...)`.
 */
export function useT() {
    // useTranslation : le composant se redessine quand la langue change.
    const { i18n: instance } = useTranslation();
    const langue = langueInterface(instance.language);
    const t = useCallback((fr: string, vars?: Vars) => traduire(fr, langue, vars), [langue]);

    return { t, langue, locale: LOCALES[langue] };
}
