import { Illustration } from '@/components/illustration';
import { avecMarque, instanceCourante } from '@/lib/instance';
import { Link, router } from '@inertiajs/react';
import { Headphones, Plus, Users } from '@/components/prepla-icons';
import KidsLayout, { Drapeau, RENARD } from '@/layouts/kids-layout';

interface Enfant { id: number; prenom: string; avatar: string; langue: string; etoiles: number }
interface Langue { nom: string; drapeau: string }

/** Les trois promesses de Kids, chacune avec une illustration maison. */
const ATOUTS = [
    { image: '/illustrations/competences/ecoute.webp', renard: true, titre: 'Écouter et répéter', texte: 'Une vraie voix prononce chaque mot.' },
    { image: '/illustrations/prepla-kids/themes/animaux.webp', renard: false, titre: 'Des jeux, pas des leçons', texte: '12 thèmes, de la famille aux transports.' },
    { image: '/illustrations/prepla-kids/themes/famille.webp', renard: false, titre: 'Les parents suivent', texte: 'Mots appris, temps de jeu, mots à revoir.' },
];

/**
 * /kids : pour un visiteur, la presentation de PrePla Kids ; pour un parent
 * connecte, « Qui joue ? ».
 */
export default function Accueil({ connecte, enfants, langues }: { connecte: boolean; enfants: Enfant[]; langues: Record<string, Langue> }) {
    const mascotte = instanceCourante().mascotte;

    if (connecte && enfants.length > 0) {
        return (
            <KidsLayout titre="Qui joue ?">
                <div className="mx-auto max-w-md space-y-5 text-center">
                    <div className="flex items-center justify-center gap-3">
                        <Illustration src={RENARD} alt="" size={72} className="mx-0 h-[72px] w-auto" />
                        <h1 className="text-3xl font-black tracking-tight">Qui joue ?</h1>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                        {enfants.map((e) => (
                            <button
                                key={e.id}
                                type="button"
                                onClick={() => router.post(route('kids.jouer', e.id))}
                                className="flex w-[calc(50%-0.375rem)] flex-col items-center gap-1 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-sky-100 transition hover:ring-4 hover:ring-amber-300 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none active:scale-95"
                            >
                                <span className="text-6xl leading-none">{e.avatar}</span>
                                <span className="text-xl font-black">{e.prenom}</span>
                                <span className="text-base font-bold text-slate-600"><Drapeau langue={e.langue} /> ⭐ {e.etoiles}</span>
                            </button>
                        ))}
                    </div>
                    <Link href={route('kids.parents')} className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-base font-bold text-slate-700 ring-1 ring-slate-300 hover:bg-white">
                        <Users className="h-5 w-5" aria-hidden="true" /> Espace parent
                    </Link>
                </div>
            </KidsLayout>
        );
    }

    return (
        <KidsLayout titre="Apprendre les langues en jouant">
            <div className="mx-auto max-w-md space-y-6 md:max-w-2xl">
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        {mascotte && <img src={RENARD} alt={avecMarque('Le renard de PrePla, un livre sous le bras')} className="h-24 w-24 shrink-0 object-contain" />}
                        <div>
                            <h1 className="text-[28px] font-black leading-tight tracking-tight sm:text-4xl">
                                Les langues <span className="text-amber-600">en jouant</span>
                            </h1>
                            <p className="mt-1 text-base font-medium text-slate-700">
                                Pour les 6 à 12 ans : des mots qui parlent, des jeux et des étoiles à gagner.
                            </p>
                        </div>
                    </div>

                    <ul className="grid grid-cols-3 gap-2" aria-label="Langues proposées">
                        {Object.entries(langues).map(([cle, l]) => (
                            <li key={cle} className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white/80 px-1 text-sm font-bold text-slate-800 ring-1 ring-sky-100 sm:text-base">
                                <Drapeau langue={cle} className="h-3.5 w-5" /> {l.nom}
                            </li>
                        ))}
                    </ul>

                    <div className="space-y-2">
                        <Link href={route('kids.inscription')} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 text-base font-black text-amber-950 transition hover:bg-amber-300 active:scale-[0.98]">
                            {connecte ? <><Plus className="h-5 w-5" aria-hidden="true" /> Ajouter mon enfant</> : 'Créer mon compte parent'}
                        </Link>
                        {!connecte && (
                            <Link href={route('kids.parents')} className="flex h-12 w-full items-center justify-center rounded-2xl border-2 border-slate-300 bg-white/60 px-6 text-base font-bold text-slate-800 hover:bg-white">
                                J'ai déjà un compte
                            </Link>
                        )}
                    </div>
                    <p className="text-center text-sm text-slate-600">Les 3 premiers thèmes sont gratuits. L'enfant joue sans e-mail ni mot de passe.</p>
                </section>

                <section aria-label="Ce que propose Kids">
                    <ul className="divide-y divide-sky-100 overflow-hidden rounded-2xl bg-white ring-1 ring-sky-100">
                        {ATOUTS.map((a) => (
                            <li key={a.titre} className="flex min-h-16 items-center gap-3 px-3 py-2">
                                {a.renard && !mascotte ? (
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><Headphones className="h-6 w-6" aria-hidden="true" /></span>
                                ) : (
                                    <img src={a.image} alt="" loading="lazy" className="h-12 w-12 shrink-0 object-contain" />
                                )}
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-base font-black leading-tight">{a.titre}</h2>
                                    <p className="text-sm text-slate-600">{a.texte}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </KidsLayout>
    );
}
