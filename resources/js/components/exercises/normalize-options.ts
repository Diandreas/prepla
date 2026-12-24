import { optionList, optionText } from '@/lib/scoring';

// Le générateur IA renvoie parfois les options d'un exercice à choix sous une
// forme inattendue. Si on rend un objet directement comme enfant React, on
// déclenche "Minified React error #31" qui blanchit toute la page d'exercice.
// On normalise donc systématiquement en string[] avant tout rendu.
//
// Formes gérées :
//  - array de strings (cas normal)              ["...", "..."]
//  - objet associatif lettré                     { A: "...", B: "...", ... }
//  - array contenant un seul objet lettré        [{ A: "...", B: "...", ... }]
//  - array d'objets { text | label | value }     [{ text: "..." }, ...]
// Une seule regle de mise a plat, partagee avec les deux correcteurs : l'ecran
// montrait quatre fois le meme choix la ou la correction en attendait quatre
// differents.
export function normalizeOptions(raw: unknown): string[] {
    return optionList(raw);
}

// Comme pour les libellés, une carte { B: …, A: … } suit l'ordre des lettres.
// Ne jamais filtrer les trous : l'image C se retrouverait devant la réponse B.
export function imageOptionList(raw: unknown): string[] {
    if (!raw || typeof raw !== 'object') return [];
    if (Array.isArray(raw)) return Array.from(raw, (s) => typeof s === 'string' ? s.trim() : '');

    const map = raw as Record<string, unknown>;
    const keys = Object.keys(map).sort((a, b) => a.toUpperCase().localeCompare(b.toUpperCase()));
    if (!keys.every((key, i) => key.toUpperCase() === String.fromCharCode(65 + i))) return [];
    return imageOptionList(keys.map((key) => map[key]));
}

// Une seule regle de lecture, partagee avec les deux correcteurs : l'ecran
// affichait un choix que la correction ne savait pas lire, et inversement.
/**
 * Un contenu que l'on va parcourir (documents, textes, affirmations, points cles).
 * Le modele rend tantot une liste, tantot une carte numerotee : parcourir une carte
 * avec .map() levait une TypeError pendant le rendu, donc un ecran blanc.
 */
export function collection<T = unknown>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === 'object') return Object.values(raw as Record<string, T>);

    return [];
}

export function coerceOption(o: unknown): string {
    return optionText(o);
}
