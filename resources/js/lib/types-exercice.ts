/**
 * Le nom des types d'exercice, en francais simple.
 *
 * La base garde le nom officiel de l'examen (souvent en anglais : « Matching
 * Headings », « True/False/Not Given ») ou un slug brut (« mcq », « gap-fill »).
 * L'apprenant, lui, doit lire ce qu'il va faire. On traduit par slug ; un type
 * inconnu garde son nom, mis en forme s'il ressemble a un slug.
 */

const LIBELLES: Record<string, string> = {
    mcq: 'Questions à choix multiple',
    'mcq-cloze': 'Texte à trous (choix multiple)',
    'grammar-mcq': 'Grammaire : choix multiple',
    'picture-mcq': 'Choisir la bonne image',
    matching: 'Associer',
    'multiple-matching': 'Associer les informations',
    'matching-headings': 'Associer les titres',
    'matching-information': 'Retrouver les informations',
    'matching-features': 'Associer les éléments',
    'matching-sentence-endings': 'Compléter les fins de phrases',
    'plan-map-diagram-labeling': 'Légender un plan ou un schéma',
    'diagram-labeling': 'Légender un schéma',
    'form-completion': 'Compléter un formulaire',
    'note-completion': 'Compléter des notes',
    'table-completion': 'Compléter un tableau',
    'flow-chart-completion': 'Compléter un organigramme',
    'summary-completion': 'Compléter un résumé',
    'sentence-completion': 'Compléter les phrases',
    'true-false-not-given': 'Vrai, faux ou non mentionné',
    'yes-no-not-given': 'Oui, non ou non mentionné',
    'true-false': 'Vrai ou faux',
    'short-answer': 'Réponses courtes',
    'graph-description': 'Décrire un graphique',
    essay: 'Rédiger un essai',
    'speaking-response': 'Répondre à l’examinateur',
    'speaking-long-turn': 'Exposé oral',
    'speaking-discussion': 'Discussion argumentée',
    'read-daily-life': 'Lecture du quotidien',
    'complete-the-words': 'Compléter les mots',
    'insert-text': 'Insérer une phrase',
    'prose-summary': 'Résumer le texte',
    'listen-choose-response': 'Écouter et répondre',
    'integrated-speaking': 'Oral à partir de documents',
    'listen-repeat': 'Écouter et répéter',
    'build-a-sentence': 'Construire la phrase',
    'integrated-writing': 'Écrit à partir de documents',
    'academic-discussion': 'Participer à une discussion',
    'letter-email-writing': 'Écrire une lettre ou un e-mail',
    'letter-writing': 'Écrire une lettre',
    'open-cloze': 'Texte à trous (libre)',
    'short-writing': 'Écrit court',
    'gapped-text': 'Replacer les paragraphes',
    'article-writing': 'Écrire un article',
    'story-writing': 'Écrire une histoire',
    negotiation: 'Négocier, se mettre d’accord',
    'word-formation': 'Former les mots',
    'key-word-transformation': 'Reformuler avec un mot imposé',
    'review-writing': 'Écrire une critique',
    'report-writing': 'Écrire un rapport',
    'proposal-writing': 'Écrire une proposition',
    'synthesis-essay': 'Synthèse et essai',
    synthesis: 'Synthèse de documents',
    'role-play': 'Jeu de rôle',
    'text-continuation': 'Continuer le texte',
    'speaking-elicitation': 'Poser des questions',
    'oral-debate': 'Débat argumenté',
    'gap-fill': 'Texte à trous',
    'guided-rewrite': 'Réécriture guidée',
    'summary-writing': 'Écrire un résumé',
    'picture-description': 'Décrire une image',
    ordering: 'Remettre dans l’ordre',
    dictation: 'Dictée',
};

/** Le nom a montrer a l'apprenant pour un type d'exercice. */
export function nomDuType(type: { slug?: string | null; name?: string | null } | null | undefined): string {
    if (!type) return 'Exercice';
    if (type.slug && LIBELLES[type.slug]) return LIBELLES[type.slug];
    const nom = (type.name ?? '').trim();
    if (!nom) return 'Exercice';
    // « gap-fill », « sentence_completion » : un slug tombe dans le nom.
    if (/^[a-z0-9]+([-_][a-z0-9]+)*$/.test(nom)) {
        const lisible = nom.replace(/[-_]/g, ' ');
        return lisible.charAt(0).toUpperCase() + lisible.slice(1);
    }
    return nom;
}

/** Le nom d'une langue d'explication : le profil garde parfois le code (« fr »). */
const LANGUES: Record<string, string> = {
    fr: 'Français',
    en: 'Anglais',
    de: 'Allemand',
    es: 'Espagnol',
    it: 'Italien',
    pt: 'Portugais',
    ar: 'Arabe',
    zh: 'Chinois',
    ja: 'Japonais',
    ru: 'Russe',
    nl: 'Néerlandais',
    tr: 'Turc',
};

export function nomDeLangue(valeur: string | null | undefined): string {
    if (!valeur) return 'Français';
    const code = valeur.trim().toLowerCase().split(/[-_]/)[0];
    return valeur.trim().length <= 5 && LANGUES[code] ? LANGUES[code] : valeur;
}

/** Les langues de la table `languages`, enregistrées en anglais (« English »). */
const LANGUES_PAR_NOM: Record<string, string> = {
    english: 'Anglais',
    french: 'Français',
    german: 'Allemand',
    spanish: 'Espagnol',
    italian: 'Italien',
    portuguese: 'Portugais',
    chinese: 'Chinois',
    arabic: 'Arabe',
    japanese: 'Japonais',
    russian: 'Russe',
    dutch: 'Néerlandais',
    turkish: 'Turc',
};

/** « English » ou « english » → « Anglais » ; un nom déjà français reste tel quel. */
export function langueEnFrancais(valeur: string | null | undefined): string {
    if (!valeur) return '';
    const cle = valeur.trim().toLowerCase();
    return LANGUES_PAR_NOM[cle] ?? (cle.length <= 5 ? nomDeLangue(valeur) : valeur);
}
