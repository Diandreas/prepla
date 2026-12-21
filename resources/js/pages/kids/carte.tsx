import { instanceCourante } from '@/lib/instance';
import { Link } from '@inertiajs/react';
import { Lock, Star } from '@/components/prepla-icons';
import { useState } from 'react';
import KidsLayout, { Drapeau, type ProfilEnfant, Renard, TXT, Visuel } from '@/layouts/kids-layout';

interface Theme { slug: string; nom: string; icone: string; illustration?: string | null; couleur: string; etoiles: number; max: number; ouvert: boolean; verrou: 'etoiles' | 'plus' | null }

/** Le decalage du chemin qui serpente (les themes ouverts, en grand). */
const DECALAGES = ['translate-x-0', 'translate-x-8 sm:translate-x-16', 'translate-x-14 sm:translate-x-24', 'translate-x-8 sm:translate-x-16', 'translate-x-0', 'translate-x-0 sm:-translate-x-12'];

/**
 * La carte : les douze themes sur un chemin qui serpente. Le renard attend sur
 * le premier theme ouvert qui n'est pas encore reussi. Les themes fermes sont
 * petits et discrets : seul ce qui se joue tout de suite est en grand.
 */
export default function Carte({ enfant, themes }: { enfant: ProfilEnfant; themes: Theme[] }) {
    const t = TXT[enfant.aide];
    const [bulle, setBulle] = useState<string | null>(null);
    const ici = themes.findIndex((th) => th.ouvert && th.etoiles < 4);
    const position = ici === -1 ? themes.filter((th) => th.ouvert).length - 1 : ici;
    const mascotte = instanceCourante().mascotte;

    return (
        <KidsLayout titre={t.carte} enfant={enfant}>
            <div className="mb-4">
                <h1 className="flex items-center gap-2 text-2xl font-black">
                    {t.bonjour} {enfant.prenom} ! <Drapeau langue={enfant.langue} className="h-5 w-7" />
                </h1>
                <p role="status" className={`mt-1 min-h-6 text-base font-semibold ${bulle ? 'text-slate-800' : 'text-slate-600'}`}>
                    {bulle ?? t.choisisTheme}
                </p>
            </div>

            <ol className="relative mx-auto max-w-md space-y-2 pb-6">
                {themes.map((th, i) => {
                    const etoiles = Math.min(3, Math.floor(th.etoiles / 4));
                    if (!th.ouvert) {
                        return (
                            <li key={th.slug}>
                                <button
                                    type="button"
                                    className="flex min-h-16 w-full items-center gap-3 rounded-2xl px-1 text-left focus-visible:outline-4 focus-visible:outline-sky-400"
                                    onClick={() => setBulle(th.verrou === 'plus' ? t.verrouPlus : t.verrouEtoiles)}
                                >
                                    <span className="flex w-24 shrink-0 justify-center">
                                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/70 text-slate-500 ring-2 ring-slate-200">
                                            <Lock className="h-6 w-6" aria-hidden="true" />
                                        </span>
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-base font-bold leading-tight text-slate-700">{th.nom}</span>
                                        <span className="text-sm font-semibold text-slate-600">{th.etoiles}/{th.max}</span>
                                    </span>
                                </button>
                            </li>
                        );
                    }
                    return (
                        <li key={th.slug}>
                            <Link href={route('kids.theme', th.slug)} className="block rounded-3xl p-1 focus-visible:outline-4 focus-visible:outline-sky-400">
                                <span className={`flex items-center gap-3 ${DECALAGES[i % 6]}`}>
                                    <span
                                        className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full shadow-[0_5px_0_0_rgba(0,0,0,0.15)]"
                                        style={{ background: th.couleur }}
                                    >
                                        <Visuel image={th.icone} fichier={th.illustration} className="h-20 w-20" texte="text-5xl" />
                                        {i === position && mascotte && (
                                            <Renard pose="carte" className="pointer-events-none absolute -right-5 -top-7 h-14 w-auto object-contain" />
                                        )}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-lg font-black leading-tight">{th.nom}</span>
                                        <span className="flex items-center gap-1 text-sm font-bold text-slate-700" aria-label={`${th.etoiles}/${th.max} ${t.etoiles}`}>
                                            {[0, 1, 2].map((k) => (
                                                <Star key={k} className={`h-4 w-4 ${k < etoiles ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} aria-hidden="true" />
                                            ))}
                                            <span className="ml-1">{th.etoiles}/{th.max}</span>
                                        </span>
                                    </span>
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </KidsLayout>
    );
}
