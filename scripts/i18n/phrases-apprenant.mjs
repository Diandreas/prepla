/**
 * Les phrases de l'interface de l'apprenant et leurs traductions.
 *
 * L'apprenant voit l'interface dans sa langue maternelle (francais ou anglais)
 * ou dans la langue qu'il apprend (allemand, espagnol, italien, chinois). Les
 * ecrans de `ecrans-apprenant.txt` ecrivent leurs phrases en francais, par
 * `t('phrase')` ; chaque langue a ses dictionnaires `locales/phrases/<langue>/`.
 *
 *   node scripts/i18n/phrases-apprenant.mjs            -> bilan des manques
 *   node scripts/i18n/phrases-apprenant.mjs --json F   -> toutes les phrases (fr -> en) dans F
 */
import { readdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const locales = join(racine, 'resources', 'js', 'locales');

export const LANGUES_APPRISES = ['de', 'es', 'it', 'zh'];

/** Les fichiers des ecrans de l'apprenant. */
export function ecransApprenant() {
    return readFileSync(join(racine, 'scripts', 'i18n', 'ecrans-apprenant.txt'), 'utf8')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
}

/** Un dossier de dictionnaires JSON plats, fusionnes. */
export function dictionnaire(...dossiers) {
    const tout = {};
    for (const dossier of dossiers) {
        const chemin = join(locales, ...dossier.split('/'));
        if (!existsSync(chemin)) continue;
        for (const f of readdirSync(chemin).filter((n) => n.endsWith('.json')).sort()) {
            Object.assign(tout, JSON.parse(readFileSync(join(chemin, f), 'utf8')));
        }
    }
    return tout;
}

/** Les cles techniques i18next (« sidebar.home ») ne sont pas des phrases. */
const cleTechnique = /^[a-z0-9_]+(\.[a-z0-9_]+)+$/i;

function deliteral(guillemet, brut) {
    if (guillemet === '`') return brut;
    return JSON.parse('"' + brut.replace(/\\'/g, "'").replace(/(?<!\\)"/g, '\\"') + '"');
}

/** Les phrases ecrites en dur dans les appels t('…') d'un fichier. */
export function phrasesDuFichier(source) {
    const phrases = new Set();
    const appel = /\b(?:t|tr|tt|traduire|traduireMaintenant)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1\s*[,)]/g;
    for (const m of source.matchAll(appel)) {
        if (m[1] === '`' && m[2].includes('${')) continue;
        let phrase;
        try {
            phrase = deliteral(m[1], m[2]);
        } catch {
            continue;
        }
        if (!phrase.trim() || cleTechnique.test(phrase)) continue;
        phrases.add(phrase);
    }
    return phrases;
}

/** Toutes les phrases de l'apprenant : celles du code et celles des dictionnaires anglais des ecrans. */
export function phrasesApprenant() {
    const phrases = new Set(Object.keys(dictionnaire('phrases/en')));
    for (const f of ecransApprenant()) {
        const chemin = join(racine, ...f.split('/'));
        if (!existsSync(chemin)) continue;
        for (const p of phrasesDuFichier(readFileSync(chemin, 'utf8'))) phrases.add(p);
    }
    return [...phrases];
}

// {marque} est fourni partout (le nom de la plateforme) : une traduction peut l'ajouter.
const variables = (texte) => [...String(texte).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((v) => v !== 'marque').sort().join(',');

/** Ce qui manque ou ne colle pas, par langue. */
export function bilan() {
    const phrases = phrasesApprenant();
    const resultat = {};
    for (const langue of ['en', ...LANGUES_APPRISES]) {
        const dico = langue === 'en' ? dictionnaire('en-centre', 'phrases/en') : dictionnaire(`phrases/${langue}`);
        const manquantes = phrases.filter((p) => typeof dico[p] !== 'string' || dico[p].trim() === '');
        const variablesFausses = phrases.filter((p) => typeof dico[p] === 'string' && variables(dico[p]) !== variables(p));
        resultat[langue] = { manquantes, variablesFausses };
    }
    return { total: phrases.length, langues: resultat };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const i = process.argv.indexOf('--json');
    if (i > 0) {
        const en = dictionnaire('en-centre', 'phrases/en');
        const sortie = Object.fromEntries(phrasesApprenant().map((p) => [p, en[p] ?? null]));
        writeFileSync(process.argv[i + 1], JSON.stringify(sortie, null, 2));
        console.log(`${Object.keys(sortie).length} phrases ecrites dans ${process.argv[i + 1]}`);
    } else {
        const b = bilan();
        console.log(`${b.total} phrases`);
        for (const [l, r] of Object.entries(b.langues)) {
            console.log(`${l} : ${r.manquantes.length} manquantes, ${r.variablesFausses.length} variables differentes`);
            for (const p of r.manquantes.slice(0, 5)) console.log(`   - ${p}`);
        }
    }
}
