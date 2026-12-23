import type { ExamRecord, SharedData, UserProfile } from '@/types';
import { usePage } from '@inertiajs/react';

const languages = { fr: 'french', en: 'english', de: 'german', zh: 'chinese', es: 'spanish', it: 'italian' };

export function useStudyCity() {
    const { profile, userProfile, languesInterface, exam: activeExam } = usePage<SharedData>().props;
    const exam = (activeExam as ExamRecord | undefined) ?? (profile as UserProfile | undefined)?.target_exam ?? userProfile?.target_exam;
    const language = languesInterface?.apprise;
    return studyCity(exam?.language?.slug ?? (language ? languages[language] : undefined), exam?.slug);
}

const cities: Record<string, string> = {
    french: 'Montréal',
    english: 'Londres',
    german: 'Berlin',
    chinese: 'Pékin',
    spanish: 'Madrid',
    italian: 'Rome',
};

export function studyCity(language?: string, exam?: string) {
    if (exam === 'delf-dalf') return 'Paris';
    return language && Object.hasOwn(cities, language) ? cities[language] : undefined;
}

export function CityLandmark({ city }: { city?: string }) {
    const stone = '#172f61';
    const light = '#ffce77';
    if (!city || city === 'Montréal') return null;
    const shape =
        city === 'Pékin' ? (
            <>
                {[0, 1, 2].map((i) => (
                    <g key={i} transform={`translate(0 ${i * 23}) scale(${0.74 + 0.13 * i} 1)`}>
                        <path d="M-28 9H28V36H-28Z" fill="#aa3943" />
                        <path d="M-22 14h44v11h-44Z" fill={light} />
                        <path d="M-14 13v14M0 13v14M14 13v14" stroke={stone} strokeWidth="4" />
                        <path d="M-49 3Q-34 10 0-9Q34 10 49 3L33 14H-33Z" stroke={light} strokeWidth="1.5" />
                    </g>
                ))}
                <path d="M-38 79H38L48 89H-48Z" />
                <circle cy="-10" r="4" fill={light} />
            </>
        ) : city === 'Berlin' ? (
            <>
                <path d="M-5 90-2 21H2L5 90Z" fill="#b0cff3" />
                <path d="M0 18V-16" stroke={light} strokeWidth="3" />
                <circle cy="22" r="15" fill="#a2beea" />
                <path d="M-16 20H16V26H-16Z" />
                <path d="M-13 21h26" stroke={light} strokeWidth="2" />
            </>
        ) : city === 'Londres' ? (
            <>
                <path d="M-14 90V19L0-13 14 19V90Z" />
                <circle cy="34" r="11" fill={light} />
                <path d="M0 26v8l6 4" fill="none" stroke={stone} strokeWidth="2" />
                <path d="M-8 52v25M0 52v25M8 52v25" stroke={light} strokeWidth="3" />
            </>
        ) : city === 'Paris' ? (
            <>
                <path d="M-37 90Q-8 62-3 0L0-12 3 0Q8 62 37 90H22Q0 52-22 90Z" />
                <path d="M-11 32h22M-20 61h40" stroke={light} strokeWidth="4" />
            </>
        ) : (
            <>
                <path d={city === 'Rome' ? 'M-52 91V27L54 51V91Z' : 'M-52 91V48H-19V34Q0 3 19 34V48H52V91Z'} />
                {[-40, -20, 0, 20, 40].map((x) => (
                    <path key={x} d={`M${x - 6} 84v-18a6 6 0 0 1 12 0v18Z`} fill={light} />
                ))}
            </>
        );
    return (
        <g transform="translate(275 162)" fill={stone}>
            {shape}
        </g>
    );
}
