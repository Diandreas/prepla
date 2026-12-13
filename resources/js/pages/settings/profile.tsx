import { ChoixDate } from '@/components/choix-date';
import { ongletsPour } from '@/components/mobile-tab-bar';
import { avecMarque, instanceCourante } from '@/lib/instance';
import { liensApprenant, liensPiedApprenant } from '@/lib/menu-apprenant';
import { type BreadcrumbItem, type MenusDisponibles, type SharedData, type UserProfile } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import * as Flags from 'country-flag-icons/react/3x2';
import { FormEventHandler, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Une langue d'interface que l'instance propose (MARQUE_LANGUES_INTERFACE ; vide = toutes). */
const languesInterface = (code: string) => {
    const l = instanceCourante().langues_interface;
    return l.length === 0 || l.includes(code);
};

function flagEmojiToCode(flag: string): string {
    const points = [...flag].map((c) => c.codePointAt(0)! - 0x1f1e6);
    if (points.length === 2 && points[0] >= 0 && points[0] <= 25) {
        return String.fromCharCode(65 + points[0], 65 + points[1]);
    }
    return '';
}

function FlagImg({ flag, size = 18 }: { flag: string; size?: number }) {
    const code = flagEmojiToCode(flag);
    const FlagComponent = code ? (Flags as Record<string, React.ComponentType<{ style?: React.CSSProperties }>>)[code] : null;
    if (FlagComponent) return <FlagComponent style={{ width: size, borderRadius: 2, display: 'inline-block', verticalAlign: 'middle' }} />;
    return <span>{flag}</span>;
}

import DeleteUser from '@/components/delete-user';
import PushNotificationToggle from '@/components/push-notification-toggle';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { ChevronRight, LockKeyhole, LogOut, Moon, Star, User } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Mon Profil',
        href: '/settings/profile',
    },
];

interface Exam {
    id: number;
    name: string;
    slug?: string | null;
    max_score?: number | null;
    language: {
        name: string;
        flag: string;
    };
}

/** Le score enregistré s'il est un nombre, sinon vide (évite « NaN »). */
const scoreValide = (v: unknown): string => {
    if (v === null || v === undefined || v === '') return '';
    return Number.isFinite(Number(v)) ? String(v) : '';
};

/** « 6,5 » : un score à la française. */
const scoreFr = (n: number) => String(n).replace('.', ',');

/**
 * Les scores qu'on peut viser, selon l'échelle de l'examen : bandes IELTS de
 * 0,5 en 0,5, paliers TOEFL, niveaux TCF... Un champ « ex. 7 » ne disait pas
 * sur combien on comptait.
 */
function scoresPossibles(exam?: Exam): { valeur: string; libelle: string }[] {
    if (!exam) return [];
    const slug = exam.slug ?? '';
    const plage = (de: number, a: number, pas: number) =>
        Array.from({ length: Math.floor((a - de) / pas) + 1 }, (_, i) => Math.round((de + i * pas) * 10) / 10);
    let valeurs: number[];
    let sur: number | null = exam.max_score ?? null;
    const libelles: Record<number, string> = {};
    if (slug === 'ielts') {
        valeurs = plage(4, 9, 0.5);
        sur = 9;
    } else if (slug === 'toefl') {
        valeurs = plage(40, 120, 10);
    } else if (slug === 'tcf') {
        valeurs = [100, 200, 300, 400, 500, 600];
        ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].forEach((n, i) => (libelles[valeurs[i]] = n));
    } else if (slug === 'cambridge') {
        valeurs = plage(140, 230, 10);
        sur = null;
    } else if (slug === 'testdaf') {
        valeurs = [3, 4, 5];
        libelles[3] = 'TDN 3';
        libelles[4] = 'TDN 4';
        libelles[5] = 'TDN 5';
        sur = null;
    } else if (exam.max_score && exam.max_score > 0) {
        const pas = exam.max_score >= 500 ? 100 : exam.max_score >= 100 ? 10 : 1;
        valeurs = plage(pas, exam.max_score, pas);
    } else {
        // DELF, Goethe, ÖSD, DELE... : notes sur 100, réussite à 50 ou 60.
        valeurs = plage(50, 100, 10);
        sur = 100;
    }
    return valeurs.map((v) => ({
        valeur: String(v),
        libelle: `${scoreFr(v)}${sur ? ` / ${sur}` : ''}${libelles[v] ? ` (${libelles[v]})` : ''}`,
    }));
}

interface ProfileProps {
    mustVerifyEmail: boolean;
    status?: string;
    profile: (UserProfile & { interface_language?: string | null }) | null;
    exams: Exam[];
    /** Centre en marque blanche : pas d'offre PrePla Plus (Marque::offrePrePlaMasquee). */
    offrePrePlaMasquee?: boolean;
}

export default function Profile({ profile, exams, offrePrePlaMasquee = false }: ProfileProps) {
    // isPremium comes from the shared Inertia prop (User::hasPremiumAccess(), the
    // real Cashier-backed source of truth) — NOT profile.plan, which is a
    // separate DB column nobody ever writes to and stays 'free' forever, even
    // for a paying subscriber. Using profile.plan here made this card show
    // "Passe au Premium" while /settings/subscription correctly showed "Actif".
    const { auth, isPremium, onTrial, trialDaysLeft } = usePage<SharedData & { onTrial?: boolean; trialDaysLeft?: number }>().props;
    const getInitials = useInitials();
    const [isEditingInfo, setIsEditingInfo] = useState(false);
    const [showExamChangeDialog, setShowExamChangeDialog] = useState(false);
    const pendingExamId = useRef<string | null>(null);
    const { t, i18n } = useTranslation();
    const pageProps = usePage().props as {
        auth?: { role?: string; center?: { role?: string } | null };
        eleveDeCentre?: { contenu: 'libre' | 'centre' } | null;
        menus?: MenusDisponibles;
    };
    // Telephone : l'apprenant n'a plus de menu burger. Ce que la barre du bas ne
    // tient pas (Kids, classement, rejoindre une classe, aide...) est ici.
    const roleCompte = pageProps.auth?.role;
    const roleCentre = pageProps.auth?.center?.role;
    const estApprenant = roleCompte !== 'super_admin' && roleCentre !== 'center_admin' && roleCentre !== 'teacher';
    const dansLaBarre = new Set(ongletsPour(roleCompte, roleCentre, pageProps.eleveDeCentre).map((o) => o.href));
    const liensPlus = estApprenant
        ? [
              ...liensApprenant({
                  t,
                  eleveDeCentre: pageProps.eleveDeCentre,
                  nomInstance: instanceCourante().nom,
                  masquerKids: Boolean(instanceCourante().masquer_kids),
                  monCode: Boolean(pageProps.menus?.monCode),
              }).filter((l) => !dansLaBarre.has(l.url)),
              ...liensPiedApprenant({ t, ouvertureEspaces: !roleCentre && Boolean(instanceCourante().ouverture_espaces) }),
          ]
        : [];

    // Profile Info Form
    const infoForm = useForm({
        name: auth.user.name,
        email: auth.user.email,
    });

    // Learning Settings Form
    const learningForm = useForm({
        target_exam_id: profile?.target_exam_id?.toString() ?? '',
        // Un ancien score non numérique (« B1 ») ne passerait pas la validation.
        target_score: scoreValide(profile?.target_score),
        exam_date: profile?.exam_date ? new Date(profile.exam_date).toISOString().split('T')[0] : '',
        current_level: profile?.current_level ?? 'A1',
        interface_language: profile?.interface_language ?? 'fr',
    });

    const submitInfo: FormEventHandler = (e) => {
        e.preventDefault();
        infoForm.patch(route('profile.update'), {
            onSuccess: () => setIsEditingInfo(false),
        });
    };

    const submitLearning = () => {
        learningForm.patch(route('profile.update_learning'), {
            onSuccess: () => {
                i18n.changeLanguage(learningForm.data.interface_language);
            },
        });
    };

    const handleExamChange = (val: string) => {
        const currentExamId = profile?.target_exam_id?.toString() ?? '';
        if (currentExamId && val !== currentExamId) {
            pendingExamId.current = val;
            setShowExamChangeDialog(true);
        } else {
            learningForm.setData('target_exam_id', val);
        }
    };

    const confirmExamChange = () => {
        if (pendingExamId.current) {
            learningForm.setData('target_exam_id', pendingExamId.current);
            pendingExamId.current = null;
        }
        setShowExamChangeDialog(false);
    };

    const cancelExamChange = () => {
        pendingExamId.current = null;
        setShowExamChangeDialog(false);
    };

    const examChoisi = exams.find((e) => e.id.toString() === learningForm.data.target_exam_id);
    const scores = scoresPossibles(examChoisi);
    const scoreActuel = scoreValide(learningForm.data.target_score);
    // Un score enregistré hors des paliers proposés reste affiché tel quel.
    if (scoreActuel && !scores.some((c) => Number(c.valeur) === Number(scoreActuel))) {
        scores.unshift({ valeur: scoreActuel, libelle: scoreFr(Number(scoreActuel)) });
    }

    const titreSection = 'text-muted-foreground mb-2 px-1 text-xs font-bold tracking-wider uppercase';
    const groupe = 'border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border';
    const ligne =
        'hover:bg-muted/50 focus-visible:ring-ring flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset';
    const declencheur = 'border-muted-foreground/40 bg-background h-12 w-full rounded-xl border text-base font-semibold';
    const libelleChamp = 'text-foreground mb-1 block text-[15px] font-semibold';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('profile.title', 'Profil')} />

            <div className="mx-auto max-w-2xl space-y-5 px-4 pt-4 pb-6 md:py-8">
                {/* 1. En-tête : une ligne (l'XP et la série sont déjà dans la barre du haut). */}
                <div className="flex items-center gap-3 px-1">
                    <Avatar className="h-12 w-12 shrink-0">
                        <AvatarImage src={auth.user.avatar} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-base font-bold">
                            {getInitials(auth.user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <h1 className="truncate text-xl font-black tracking-tight">{auth.user.name}</h1>
                        <p className="text-muted-foreground truncate text-sm">{auth.user.email}</p>
                    </div>
                </div>

                {/* 2. Paramètres d'étude : des champs nets de 48 px, libellé au-dessus. */}
                <section aria-labelledby="titre-etude">
                    <h2 id="titre-etude" className={titreSection}>
                        {t('profile.study_settings', "Paramètres d'étude")}
                    </h2>
                    <div className="border-border bg-card space-y-3 rounded-2xl border p-4">
                        <div>
                            <span id="libelle-examen" className={libelleChamp}>
                                {t('profile.prepared_exam', 'Examen préparé')}
                            </span>
                            <Select value={learningForm.data.target_exam_id} onValueChange={handleExamChange}>
                                <SelectTrigger aria-labelledby="libelle-examen" className={declencheur}>
                                    <SelectValue placeholder={t('profile.choose_exam', 'Choisir un examen')} />
                                </SelectTrigger>
                                <SelectContent>
                                    {exams.map((exam) => (
                                        <SelectItem key={exam.id} value={exam.id.toString()} className="min-h-11 text-base">
                                            <span className="inline-flex items-center gap-1.5">
                                                <FlagImg flag={exam.language.flag} size={16} /> {exam.name}
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 items-end gap-3">
                            <div>
                                <span className={libelleChamp}>{t('profile.current_level', 'Niveau actuel')}</span>
                                {/* Niveau en lecture seule, fixé par le test de placement : il mène à la fiche CECRL. */}
                                <Link
                                    href={`${route('niveaux')}#${learningForm.data.current_level}`}
                                    title="Ce que veut dire ce niveau"
                                    className="border-border bg-muted/40 text-foreground hover:bg-muted flex h-12 items-center justify-between rounded-xl border px-3 text-base font-black"
                                >
                                    {learningForm.data.current_level}
                                    <ChevronRight className="text-muted-foreground size-4" aria-hidden="true" />
                                </Link>
                            </div>
                            <div>
                                <span id="libelle-score" className={libelleChamp}>
                                    {t('profile.target_score', 'Score visé')}
                                </span>
                                <Select
                                    value={scoreActuel || 'aucun'}
                                    onValueChange={(v) => learningForm.setData('target_score', v === 'aucun' ? '' : v)}
                                    disabled={!examChoisi}
                                >
                                    <SelectTrigger aria-labelledby="libelle-score" className={declencheur}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="aucun" className="min-h-11 text-base">
                                            Pas d’objectif
                                        </SelectItem>
                                        {scores.map((c) => (
                                            <SelectItem key={c.valeur} value={c.valeur} className="min-h-11 text-base">
                                                {c.libelle}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 items-end gap-3">
                            <div>
                                <span id="libelle-date" className={libelleChamp}>
                                    {t('profile.exam_date', "Date de l'examen")}
                                </span>
                                <ChoixDate
                                    labelledBy="libelle-date"
                                    value={learningForm.data.exam_date}
                                    onChange={(v) => learningForm.setData('exam_date', v)}
                                    className={declencheur}
                                />
                            </div>

                            <div>
                                <span id="libelle-langue" className={libelleChamp}>
                                    {t('profile.interface_language', "Langue de l'interface")}
                                </span>
                                <Select
                                    value={learningForm.data.interface_language}
                                    onValueChange={(val) => learningForm.setData('interface_language', val)}
                                >
                                    <SelectTrigger aria-labelledby="libelle-langue" className={declencheur}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {languesInterface('fr') && (
                                            <SelectItem value="fr" className="min-h-11 text-base">
                                                🇫🇷 Français
                                            </SelectItem>
                                        )}
                                        {languesInterface('en') && (
                                            <SelectItem value="en" className="min-h-11 text-base">
                                                🇬🇧 English
                                            </SelectItem>
                                        )}
                                        {languesInterface('de') && (
                                            <SelectItem value="de" className="min-h-11 text-base">
                                                🇩🇪 Deutsch
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={submitLearning}
                            disabled={learningForm.processing}
                            className="bg-primary text-primary-foreground focus-visible:ring-ring flex h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                        >
                            {learningForm.recentlySuccessful
                                ? t('common.saved', 'Enregistré !')
                                : t('profile.save_settings', 'Sauvegarder les paramètres')}
                        </button>
                    </div>
                    <Link
                        href={route('onboarding.placement')}
                        className="text-primary-texte mt-1 inline-flex min-h-11 items-center px-1 text-[15px] font-semibold hover:underline"
                    >
                        {t('profile.retake_test_level', 'Repasser le test de niveau')}
                    </Link>
                </section>

                {/* 3. Compte : abonnement et nom, en lignes de liste. */}
                <section aria-labelledby="titre-compte">
                    <h2 id="titre-compte" className={titreSection}>
                        Compte
                    </h2>
                    <div className={groupe}>
                        {!offrePrePlaMasquee && (
                            <Link href={route('subscription.index')} className={ligne}>
                                <Star className="size-5 shrink-0 text-amber-500" aria-hidden="true" />
                                <span className="min-w-0 flex-1">
                                    <span className="text-foreground block text-[15px] font-medium">Abonnement</span>
                                    <span className="text-muted-foreground block truncate text-[13px]">
                                        {onTrial
                                            ? `Essai gratuit · il te reste ${trialDaysLeft ?? 0} jour${(trialDaysLeft ?? 0) > 1 ? 's' : ''}`
                                            : isPremium
                                              ? avecMarque('PrePla Plus')
                                              : `${avecMarque('PrePla Standard')} · ${t('profile.go_premium', 'Passe au Premium')}`}
                                    </span>
                                </span>
                                <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                            </Link>
                        )}
                        <button type="button" onClick={() => setIsEditingInfo(!isEditingInfo)} aria-expanded={isEditingInfo} className={ligne}>
                            <User className="text-foreground size-5 shrink-0" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                                <span className="text-foreground block truncate text-[15px] font-medium">{auth.user.name}</span>
                                <span className="text-muted-foreground block text-[13px]">{t('profile.full_name', 'Nom complet')} et e-mail</span>
                            </span>
                            <ChevronRight
                                className={`text-muted-foreground size-4 shrink-0 transition-transform ${isEditingInfo ? 'rotate-90' : ''}`}
                                aria-hidden="true"
                            />
                        </button>

                        {isEditingInfo && (
                            <form onSubmit={submitInfo} className="space-y-4 p-4">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="name" className="text-[15px]">
                                        {t('profile.name', 'Nom')}
                                    </Label>
                                    <Input
                                        id="name"
                                        className="h-12 text-base"
                                        value={infoForm.data.name}
                                        onChange={(e) => infoForm.setData('name', e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="email" className="text-[15px]">
                                        {t('profile.email', 'Email')}
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        className="h-12 text-base"
                                        value={infoForm.data.email}
                                        onChange={(e) => infoForm.setData('email', e.target.value)}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-12 flex-1 text-[15px]"
                                        onClick={() => setIsEditingInfo(false)}
                                    >
                                        {t('common.cancel', 'Annuler')}
                                    </Button>
                                    <Button type="submit" className="h-12 flex-1 text-[15px] font-bold" disabled={infoForm.processing}>
                                        {t('common.save', 'Enregistrer')}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                </section>

                {/* 3 bis. Plus : sur telephone seulement, ce que le menu lateral offrait. */}
                {liensPlus.length > 0 && (
                    <section aria-labelledby="titre-plus" className="md:hidden">
                        <h2 id="titre-plus" className={titreSection}>
                            Plus
                        </h2>
                        <div className={groupe}>
                            {liensPlus.map((l) => {
                                const contenu = (
                                    <>
                                        <img
                                            src={`/icons/${l.icone}.png`}
                                            alt=""
                                            width={22}
                                            height={22}
                                            className="size-[22px] shrink-0 object-contain"
                                        />
                                        <span className="text-foreground min-w-0 flex-1 text-[15px] font-medium">{l.titre}</span>
                                        <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                                    </>
                                );
                                return l.externe ? (
                                    <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className={ligne}>
                                        {contenu}
                                    </a>
                                ) : (
                                    <Link key={l.url} href={l.url} className={ligne}>
                                        {contenu}
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* 4. Application : réglages, déconnexion, et en dernier, discrète, la suppression. */}
                <section aria-labelledby="titre-application">
                    <h2 id="titre-application" className={titreSection}>
                        {t('profile.app_settings', 'Application')}
                    </h2>
                    <div className={groupe}>
                        <Link href={route('appearance')} className={ligne}>
                            <Moon className="text-foreground size-5 shrink-0" aria-hidden="true" />
                            <span className="text-foreground min-w-0 flex-1 text-[15px] font-medium">{t('profile.appearance', 'Apparence')}</span>
                            <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                        </Link>
                        <Link href={route('password.edit')} className={ligne}>
                            <LockKeyhole className="text-foreground size-5 shrink-0" aria-hidden="true" />
                            <span className="text-foreground min-w-0 flex-1 text-[15px] font-medium">Mot de passe</span>
                            <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                        </Link>
                        <PushNotificationToggle ligne />
                        <Link href={route('logout')} method="post" as="button" className={ligne}>
                            <LogOut className="size-5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
                            <span className="min-w-0 flex-1 text-[15px] font-semibold text-red-700 dark:text-red-300">
                                {t('profile.logout', 'Déconnexion')}
                            </span>
                        </Link>
                        <DeleteUser ligne />
                    </div>
                </section>

                <p className="text-muted-foreground text-center text-xs">{instanceCourante().nom} v1.2.0</p>
            </div>

            <AlertDialog open={showExamChangeDialog} onOpenChange={setShowExamChangeDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl font-black">Changer d'examen ?</AlertDialogTitle>
                        <AlertDialogDescription className="space-y-3 text-sm leading-relaxed">
                            <span className="block">
                                Changer d'examen va <strong>effacer toute ta progression actuelle</strong> (parcours, nœuds complétés, leçons
                                générées) et créer un tout nouveau programme adapté au nouvel examen.
                            </span>
                            <span className="text-muted-foreground block">Tes XP, ta série et ton historique d'exercices seront conservés.</span>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={cancelExamChange}>Annuler</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmExamChange} className="bg-red-600 font-bold text-white hover:bg-red-700">
                            Oui, changer et recommencer
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    );
}
