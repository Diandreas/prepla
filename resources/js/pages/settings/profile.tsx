import { ArtIcon } from '@/components/art-icon';
import { avecMarque, instanceCourante } from '@/lib/instance';
import { type BreadcrumbItem, type SharedData, type UserProfile } from '@/types';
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
import { ChevronRight, LockKeyhole } from 'lucide-react';

// Custom icon component using icons from /public/icons
function CustomIcon({ name, className, style }: { name: string; className?: string; style?: React.CSSProperties }) {
    return <img src={`/icons/${name}.png`} alt={name} className={className || 'h-5 w-5'} style={{ objectFit: 'contain', ...style }} />;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Mon Profil',
        href: '/settings/profile',
    },
];

interface Exam {
    id: number;
    name: string;
    language: {
        name: string;
        flag: string;
    };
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

    // Profile Info Form
    const infoForm = useForm({
        name: auth.user.name,
        email: auth.user.email,
    });

    // Learning Settings Form
    const learningForm = useForm({
        target_exam_id: profile?.target_exam_id?.toString() ?? '',
        target_score: profile?.target_score ?? '',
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

    const sectionTitleStyle = 'text-xs font-bold uppercase tracking-wide text-muted-foreground mb-1.5 px-1';
    const itemStyle = 'flex min-h-14 items-center justify-between w-full px-3.5 py-2 text-left transition-colors active:bg-muted/50 group';
    const itemIconBg = 'profile-icon-surface flex h-9 w-9 items-center justify-center rounded-xl mr-3';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('profile.title', 'Profil')} />

            <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4 pb-6 md:py-8">
                {/* 1. En-tete : une ligne (l'XP et la serie sont deja dans la barre du haut). */}
                <div className="flex items-center gap-3 px-1">
                    <Avatar className="h-12 w-12 shrink-0">
                        <AvatarImage src={auth.user.avatar} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-base font-bold">
                            {getInitials(auth.user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold tracking-tight">{auth.user.name}</h2>
                        <p className="text-muted-foreground truncate text-[13px]">{auth.user.email}</p>
                    </div>
                </div>

                {/* 2. Subscription — compact row */}
                {!offrePrePlaMasquee && (
                    <Link
                        href={route('subscription.index')}
                        className="flex min-h-14 items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-white"
                        style={{ background: 'linear-gradient(135deg, #1A2B48, #2a3f6a)' }}
                    >
                        <div className="flex min-w-0 items-center gap-2.5">
                            <ArtIcon name="credit-card" size={36} tone="amber" />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-black">{isPremium ? avecMarque('PrePla Plus') : avecMarque('PrePla Standard')}</p>
                                <p className="text-[13px] font-semibold text-white/80">
                                    {onTrial
                                        ? `Essai gratuit · il te reste ${trialDaysLeft ?? 0} jour${(trialDaysLeft ?? 0) > 1 ? 's' : ''}`
                                        : isPremium
                                          ? t('profile.premium_active', 'Premium actif')
                                          : t('profile.go_premium', 'Passe au Premium')}
                                </p>
                            </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-white/15 px-3 py-1.5 text-[13px] font-bold">
                            {isPremium && !onTrial ? t('profile.manage', 'Gérer') : "S'abonner"}
                        </span>
                    </Link>
                )}

                {/* 3. Learning Settings */}
                <div>
                    <h3 className={sectionTitleStyle}>{t('profile.study_settings', "Paramètres d'étude")}</h3>
                    <div className="bg-card divide-y overflow-hidden rounded-2xl border shadow-sm">
                        {/* Target Exam */}
                        <div className="space-y-2 p-3">
                            <div className="flex items-center">
                                <div className={itemIconBg + ' bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300'}>
                                    <CustomIcon name="book" className="h-4 w-4" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold">{t('profile.prepared_exam', 'Examen préparé')}</p>
                                    <p className="text-muted-foreground text-xs">{t('profile.select_goal', 'Sélectionne ton objectif')}</p>
                                </div>
                            </div>
                            <Select value={learningForm.data.target_exam_id} onValueChange={handleExamChange}>
                                <SelectTrigger className="bg-muted/30 h-11 w-full border-none font-bold">
                                    <SelectValue placeholder={t('profile.choose_exam', 'Choisir un examen')} />
                                </SelectTrigger>
                                <SelectContent>
                                    {exams.map((exam) => (
                                        <SelectItem key={exam.id} value={exam.id.toString()}>
                                            <span className="inline-flex items-center gap-1.5">
                                                <FlagImg flag={exam.language.flag} size={16} /> {exam.name}
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Level & Goal */}
                        <div className="grid grid-cols-2 gap-3 p-3">
                            <div className="space-y-1.5">
                                <Label className="text-muted-foreground ml-1 text-xs font-bold tracking-wide uppercase">
                                    {t('profile.current_level', 'Niveau actuel')}
                                </Label>
                                {/* Niveau en lecture seule : défini par le test de placement,
                                    non modifiable ici. */}
                                <div className="bg-muted/30 flex h-11 items-center justify-between rounded-md px-3">
                                    {/* Le niveau mene a la fiche CECRL, ouverte sur ce niveau. */}
                                    <Link
                                        href={`${route('niveaux')}#${learningForm.data.current_level}`}
                                        className="-ml-1 inline-flex min-h-11 items-center px-1 text-base font-black underline-offset-2 hover:underline"
                                        title="Ce que veut dire ce niveau"
                                    >
                                        {learningForm.data.current_level}
                                    </Link>
                                    <Link
                                        href={route('onboarding.placement')}
                                        className="text-primary-texte -mr-2 inline-flex min-h-11 items-center px-2 text-[13px] font-semibold hover:underline"
                                    >
                                        {t('profile.retake_test', 'Repasser le test')}
                                    </Link>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-muted-foreground ml-1 text-xs font-bold tracking-wide uppercase">
                                    {t('profile.target_score', 'Score visé')}
                                </Label>
                                <Input
                                    type="number"
                                    step="0.1"
                                    inputMode="decimal"
                                    placeholder="ex. 7"
                                    aria-label={t('profile.target_score', 'Score visé')}
                                    className="bg-muted/30 h-11 border-none text-center text-base font-bold"
                                    value={learningForm.data.target_score}
                                    onChange={(e) => learningForm.setData('target_score', e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Exam Date */}
                        <div className="flex items-center justify-between gap-2 p-3">
                            <div className="flex min-w-0 items-center">
                                <div className={itemIconBg + ' bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300'}>
                                    <CustomIcon name="calendar" className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold">{t('profile.exam_date', "Date de l'examen")}</p>
                                    <p className="text-muted-foreground text-xs">{t('profile.exam_day', 'Jour J')}</p>
                                </div>
                            </div>
                            <Input
                                type="date"
                                className="bg-muted/30 h-11 w-auto border-none text-base font-bold"
                                value={learningForm.data.exam_date}
                                onChange={(e) => learningForm.setData('exam_date', e.target.value)}
                            />
                        </div>

                        {/* Interface Language */}
                        <div className="flex items-center justify-between gap-2 p-3">
                            <div className="flex min-w-0 items-center">
                                <div className={itemIconBg + ' bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300'}>
                                    <CustomIcon name="languages" className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold">{t('profile.interface_language', "Langue de l'interface")}</p>
                                    <p className="text-muted-foreground text-xs">{t('profile.menu_instructions', 'Menu et consignes')}</p>
                                </div>
                            </div>
                            <Select
                                value={learningForm.data.interface_language}
                                onValueChange={(val) => learningForm.setData('interface_language', val)}
                            >
                                <SelectTrigger className="bg-muted/30 h-11 w-auto min-w-[120px] border-none font-bold">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {languesInterface('fr') && <SelectItem value="fr">🇫🇷 Français</SelectItem>}
                                    {languesInterface('en') && <SelectItem value="en">🇬🇧 English</SelectItem>}
                                    {languesInterface('de') && <SelectItem value="de">🇩🇪 Deutsch</SelectItem>}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="p-3">
                            <Button onClick={submitLearning} disabled={learningForm.processing} size="touch" className="w-full rounded-xl font-bold">
                                {learningForm.recentlySuccessful
                                    ? t('common.saved', 'Enregistré !')
                                    : t('profile.save_settings', 'Sauvegarder les paramètres')}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* 4. Personal Information */}
                <div>
                    <h3 className={sectionTitleStyle}>{t('profile.personal_info', 'Informations Personnelles')}</h3>
                    <div className="bg-card divide-y overflow-hidden rounded-2xl border shadow-sm">
                        <button onClick={() => setIsEditingInfo(!isEditingInfo)} className={itemStyle}>
                            <div className="flex items-center">
                                <div className={itemIconBg + ' bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'}>
                                    <CustomIcon name="user" className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold">{auth.user.name}</p>
                                    <p className="text-muted-foreground text-xs">{t('profile.full_name', 'Nom complet')}</p>
                                </div>
                            </div>
                            <ChevronRight className="text-muted-foreground h-4 w-4" aria-hidden="true" />
                        </button>

                        {isEditingInfo && (
                            <form onSubmit={submitInfo} className="bg-muted/5 animate-in slide-in-from-top-1 space-y-4 p-4 duration-200">
                                <div className="grid gap-2">
                                    <Label htmlFor="name">{t('profile.name', 'Nom')}</Label>
                                    <Input id="name" value={infoForm.data.name} onChange={(e) => infoForm.setData('name', e.target.value)} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="email">{t('profile.email', 'Email')}</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={infoForm.data.email}
                                        onChange={(e) => infoForm.setData('email', e.target.value)}
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditingInfo(false)}>
                                        {t('common.cancel', 'Annuler')}
                                    </Button>
                                    <Button type="submit" size="sm" disabled={infoForm.processing}>
                                        {t('common.save', 'Enregistrer')}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>

                {/* 5. App Settings */}
                <div>
                    <h3 className={sectionTitleStyle}>{t('profile.app_settings', 'Application')}</h3>
                    <div className="bg-card divide-y overflow-hidden rounded-2xl border shadow-sm">
                        <Link href={route('appearance')} className={itemStyle}>
                            <div className="flex items-center">
                                <div className={itemIconBg + ' bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'}>
                                    <CustomIcon name="moon" className="h-4 w-4" />
                                </div>
                                <p className="text-sm font-bold">{t('profile.appearance', 'Apparence')}</p>
                            </div>
                            <ChevronRight className="text-muted-foreground h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link href={route('password.edit')} className={itemStyle}>
                            <div className="flex items-center">
                                <div className={itemIconBg + ' bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'}>
                                    <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <p className="text-sm font-bold">{t('profile.security_password', 'Sécurité & Mot de passe')}</p>
                            </div>
                            <ChevronRight className="text-muted-foreground h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link href={route('logout')} method="post" as="button" className={itemStyle}>
                            <div className="flex items-center text-red-600">
                                <div className={itemIconBg + ' bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300'}>
                                    <CustomIcon name="log-out" className="h-4 w-4" />
                                </div>
                                <p className="text-sm font-bold">{t('profile.logout', 'Déconnexion')}</p>
                            </div>
                        </Link>
                    </div>
                </div>

                {/* 6. Notifications */}
                <div>
                    <PushNotificationToggle />
                </div>

                {/* 7. Supprimer le compte : discret, l'action reste derriere une confirmation. */}
                <div>
                    <DeleteUser />
                </div>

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
