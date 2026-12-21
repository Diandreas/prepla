import type { IconProps as GlyphProps } from '@/components/prepla-icons';
import type { ComponentType } from 'react';
import type { Language, Exam } from '@/data/languages';

export type { Language, Exam };

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: ComponentType<GlyphProps> | null;
    isActive?: boolean;
    // Lien hors application (WhatsApp, tel:, mailto:) — rendu en <a> et non en Link Inertia
    external?: boolean;
    // Autres adresses (et leurs sous-chemins) pour lesquelles l'entree est active
    aussiActifSur?: string[];
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    userProfile?: UserProfile | null;
    isPremium: boolean;
    onTrial: boolean;
    trialDaysLeft: number;
    /** Offre PrePla de l'apprenant gratuit (app/Services/Billing/OffrePrePla.php) ; null sinon. */
    offre?: OffreGratuite | null;
    freeExercisesUsedToday: number;
    freeExercisesLimit: number;
    marque?: Marque;
    instance?: Instance;
    menus?: MenusDisponibles;
    /** Les deux langues d'interface de l'apprenant ; null pour un visiteur. */
    languesInterface?: import('@/lib/i18n/langues').LanguesInterface | null;
    [key: string]: unknown;
}

/** Marque affichée : celle de PrePla, ou celle du centre (app/Services/Center/Marque.php). */
export interface Marque {
    nom: string;
    /** null : centre sans logo (le front montre ses initiales). */
    logo_url: string | null;
    couleurs: { primaire: string; accent: string };
    masquer_prepla: boolean;
    /** null : marque PrePla, app.css reste tel quel. */
    centre_id: number | null;
    /** Valeurs posées en variables CSS, texte lisible compris ; null pour PrePla. */
    theme: ThemeDeMarque | null;
}

/** Marque de l'instance (config/marque.php, app/Support/MarqueInstance.php). */
export interface Instance {
    nom: string;
    nom_court: string;
    slogan: string;
    logo: string;
    logo_carre: string;
    couleurs: { primaire: string; secondaire: string };
    email_contact: string;
    /** Numero du support, tel qu'affiche ; sert aussi a WhatsApp et aux appels. */
    telephone: string;
    site: string | null;
    /** [] : toutes les langues. */
    langues_interface: string[];
    langue_defaut: string | null;
    /** [] : tous les examens. */
    examens: string[];
    masquer_kids: boolean;
    masquer_prix_publics: boolean;
    mascotte: boolean;
    /** Vrai quand l'instance n'est pas PrePla. */
    personnalisee: boolean;
    /** « Suivre mes élèves » : un apprenant ouvre lui-même un espace enseignant. */
    ouverture_espaces: boolean;
}

export interface ThemeDeMarque {
    primaire: string;
    texte_sur_primaire: string;
    primaire_sombre: string;
    texte_sur_primaire_sombre: string;
    accent: string;
    accent_sombre: string;
}

/** Pages livrées par lots : vrai seulement si leur route existe côté serveur. */
export interface MenusDisponibles {
    personnalisation: boolean;
    acces: boolean;
    releves: boolean;
    parrainage?: boolean;
    /** L'accueil « Paramètres du centre » (center.parametres). */
    parametres?: boolean;
    /** Live class (Google Meet) : l'application OAuth Google est configuree. */
    live?: boolean;
    /** Le compte connecte est delegue : il a un code promo a suivre. */
    monCode?: boolean;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    profile?: UserProfile | null;
    [key: string]: unknown;
}

export interface UserProfile {
    id: number;
    user_id: number;
    target_exam_id: number | null;
    target_score: number | null;
    exam_date: string | null;
    current_level: string | null;
    xp_total: number;
    streak_current: number;
    /** La série réellement en cours : zéro si le dernier jour travaillé est antérieur à hier. */
    serie_effective?: number;
    serie_perdue?: boolean;
    streak_last_date: string | null;
    onboarding_completed_at: string | null;
    trial_ends_at: string | null;
    target_exam?: ExamWithLanguage | null;
}

export interface LanguageWithExams {
    id: number;
    slug: string;
    name: string;
    native_name: string;
    flag: string;
    is_active: boolean;
    exams: ExamRecord[];
}

export interface ExamRecord {
    id: number;
    language_id: number;
    slug: string;
    name: string;
    max_score: number | null;
    scoring_type: string;
    levels: string[] | null;
    language?: LanguageWithExams;
    sections?: ExamSection[];
}

export interface ExamWithLanguage extends ExamRecord {
    language: LanguageWithExams;
}

export interface ExamSection {
    id: number;
    exam_id: number;
    slug: string;
    name: string;
    skill_type: 'reading' | 'listening' | 'writing' | 'speaking';
    time_limit: number | null;
    sort_order: number;
    exercise_types?: ExerciseTypeRecord[];
}

export interface ExerciseTypeRecord {
    id: number;
    section_id: number;
    slug: string;
    name: string;
    skill_type: 'reading' | 'listening' | 'writing' | 'speaking';
    component_key: string;
}

export interface ExerciseRecord {
    id: number;
    exercise_type_id: number;
    exam_id: number;
    content: Record<string, unknown>;
    questions: QuestionItem[];
    difficulty: string;
    xp_reward: number;
    is_ai_generated: boolean;
    exercise_type?: ExerciseTypeRecord;
    exam?: ExamRecord;
}

export interface QuestionItem {
    id: string;
    type: string;
    text: string;
    options?: string[];
    correct_answer: string | string[];
    explanation?: string;
    audio_url?: string | null;
    audio_text?: string | null;
    passage?: string | null;
    [key: string]: unknown;
}

export interface ExerciseAttempt {
    id: number;
    user_id: number;
    exercise_id: number;
    answers: Record<string, unknown>;
    score: number | null;
    accuracy_percent: number | null;
    time_spent: number | null;
    xp_earned: number;
    feedback: Record<string, unknown> | null;
    created_at: string;
    exercise?: ExerciseRecord;
}

export interface DailyTask {
    id: string;
    title: string;
    type: string;
    completed: boolean;
    xp_reward: number;
}

export interface LeaderboardEntry {
    id: number;
    user_id: number;
    period_type: string;
    period_key: string;
    xp: number;
    rank: number | null;
    user?: User;
}

export interface AchievementRecord {
    id: number;
    slug: string;
    name: string;
    description: string;
    icon: string | null;
    xp_reward: number;
    condition_type: string;
    condition_value: Record<string, unknown>;
    pivot?: { earned_at: string };
}

export interface LearningPathNode {
    id: number;
    exam_id: number;
    sort_order: number;
    title: string;
    node_type: 'lesson' | 'practice' | 'boss';
    exercise_ids: number[] | null;
    progress?: UserLearningProgress;
}

export interface UserLearningProgress {
    status: 'locked' | 'available' | 'in_progress' | 'completed';
}

/** Un niveau de la fiche CECRL de reference (config/cecrl.php). */
export interface NiveauCecrl {
    code: string;
    groupe: 'A' | 'B' | 'C';
    nom: string;
    profil: string;
    comprendre: string;
    parler: string;
    ecrire: string;
    heures?: string;
}

export interface FicheCecrl {
    source: string;
    lien_officiel: string;
    groupes: Record<'A' | 'B' | 'C', { nom: string; couleur: string }>;
    niveaux: NiveauCecrl[];
    A0: { nom: string; profil: string };
    reperes: string;
}

/** Ce qu'il reste a un apprenant gratuit de PrePla (OffrePrePla::pourFront). */
export interface OffreGratuite {
    exercicesParJour: number;
    exercicesRestants: number;
    epreuvesRestantes: number;
    correctionsRestantes: number;
    outilsRestants: number;
}
