import { supportWhatsappUrl } from '@/lib/contact';

/**
 * Les destinations d'un apprenant (solo ou eleve d'un centre).
 * Une seule liste pour le menu lateral (ordinateur) et la section « Plus » du
 * profil (telephone, ou il n'y a plus de menu burger) : les deux ne peuvent
 * pas se contredire.
 */
export interface LienApprenant {
    titre: string;
    url: string;
    /** Nom d'une icone de /public/icons. */
    icone: string;
    externe?: boolean;
}

interface Contexte {
    t: (cle: string, defaut: string) => string;
    eleveDeCentre?: { contenu: 'libre' | 'centre' } | null;
    nomInstance: string;
    masquerKids: boolean;
    monCode: boolean;
}

/** Le menu principal de l'apprenant, dans l'ordre du menu lateral. */
export function liensApprenant({ t, eleveDeCentre, nomInstance, masquerKids, monCode }: Contexte): LienApprenant[] {
    const libre = eleveDeCentre?.contenu !== 'centre';
    return [
        { titre: t('sidebar.home', 'Accueil'), url: '/dashboard', icone: 'home' },
        ...(eleveDeCentre ? [{ titre: t('sidebar.my_assignments', 'Mes devoirs'), url: '/devoirs', icone: 'tasks' }] : []),
        // Les cours publies par le centre (parcours modules / seances / blocs).
        ...(eleveDeCentre ? [{ titre: t('sidebar.my_courses', 'Mes cours'), url: '/mes-cours', icone: 'courses' }] : []),
        ...(eleveDeCentre && !libre ? [{ titre: t('sidebar.my_path', 'Mon parcours'), url: '/mon-parcours', icone: 'route' }] : []),
        ...(libre
            ? [
                  { titre: t('sidebar.guide', 'Comment apprendre'), url: '/guide', icone: 'guide' },
                  { titre: t('sidebar.practice', 'Pratiquer'), url: '/practice', icone: 'puzzle' },
              ]
            : []),
        { titre: t('sidebar.my_words', 'Mes mots'), url: '/dictionary', icone: 'book' },
        ...(libre ? [{ titre: t('sidebar.ai_tools', 'Outils IA'), url: '/ai-tools', icone: 'sparkles' }] : []),
        { titre: t('sidebar.results', 'Résultats'), url: '/results', icone: 'statistics' },
        { titre: t('sidebar.leaderboard', 'Classement'), url: '/leaderboard', icone: 'trophy' },
        // Rejoindre la classe de son professeur avec un code.
        { titre: t('sidebar.join_class', 'Rejoindre une classe'), url: '/join', icone: 'layout-grid' },
        // Kids : un parent fait jouer ses enfants (6-12 ans). Masquable en marque blanche.
        ...(!eleveDeCentre && !masquerKids ? [{ titre: `${nomInstance} Kids`, url: '/kids', icone: 'star' }] : []),
        // Un delegue suit ici ses inscrits et ses gains.
        ...(monCode ? [{ titre: 'Mon code promo', url: '/mon-code', icone: 'share' }] : []),
    ];
}

/** Les liens du bas du menu, pour un apprenant (hors « Parametres », qui est le profil lui-meme). */
export function liensPiedApprenant({ t, ouvertureEspaces }: { t: Contexte['t']; ouvertureEspaces: boolean }): LienApprenant[] {
    return [
        ...(ouvertureEspaces ? [{ titre: t('sidebar.teach', 'Suivre mes élèves'), url: '/enseigner', icone: 'profile' }] : []),
        { titre: t('sidebar.support', 'Aide & support'), url: supportWhatsappUrl(), icone: 'help', externe: true },
    ];
}
