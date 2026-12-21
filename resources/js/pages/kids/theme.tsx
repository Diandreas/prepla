import { Link } from '@inertiajs/react';
import { ChevronRight, Star } from '@/components/prepla-icons';
import KidsLayout, { type ProfilEnfant, TXT, Visuel } from '@/layouts/kids-layout';

interface Activite { slug: string; nom: string; icone: string; etoiles: number }
interface Mot { image: string; fichier?: string | null; mot: string; pinyin?: string | null; aide: string | null }

/** Un theme : ses jeux et leurs etoiles, puis les mots a decouvrir. */
export default function Theme({ enfant, theme, activites, mots }: {
    enfant: ProfilEnfant; theme: { slug: string; nom: string; icone: string; illustration?: string | null; couleur: string }; activites: Activite[]; mots: Mot[];
}) {
    const t = TXT[enfant.aide];

    return (
        <KidsLayout titre={theme.nom} enfant={enfant} retour={route('kids.carte')}>
            <div className="space-y-4">
                {/* La couleur du theme melangee a du blanc (teinte claire opaque) : le titre reste en noir, lisible. */}
                <div className="flex h-[72px] items-center gap-3 rounded-2xl border-2 px-3" style={{ background: `color-mix(in srgb, ${theme.couleur} 18%, white)`, borderColor: theme.couleur }}>
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full" style={{ background: theme.couleur }}>
                        <Visuel image={theme.icone} fichier={theme.illustration} className="h-12 w-12" texte="text-4xl" />
                    </span>
                    <h1 className="text-2xl font-black tracking-tight text-slate-900">{theme.nom}</h1>
                </div>

                <section className="space-y-2">
                    <h2 className="text-base font-black text-slate-700">{t.choisis}</h2>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {activites.map((a) => (
                            <Link
                                key={a.slug}
                                href={route('kids.jeu', [theme.slug, a.slug])}
                                className="flex h-[72px] items-center gap-3 rounded-2xl bg-white px-3 shadow-[0_3px_0_0_rgba(0,0,0,0.08)] ring-1 ring-sky-100 transition active:translate-y-0.5 active:shadow-none"
                            >
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-3xl">{a.icone}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-lg font-black leading-tight">{a.nom}</span>
                                    <span className="mt-0.5 flex gap-0.5" aria-label={`${a.etoiles}/3 ${t.etoiles}`}>
                                        {[0, 1, 2].map((i) => (
                                            <Star key={i} className={`h-5 w-5 ${i < a.etoiles ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} aria-hidden="true" />
                                        ))}
                                    </span>
                                </span>
                                <ChevronRight className="h-6 w-6 shrink-0 text-slate-500" aria-hidden="true" />
                            </Link>
                        ))}
                    </div>
                </section>

                <section className="space-y-2">
                    <h2 className="text-base font-black text-slate-700">{t.mots}</h2>
                    <div className="flex flex-wrap gap-2">
                        {mots.map((m) => (
                            <span key={m.mot} className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-1.5 text-base font-bold ring-1 ring-sky-100">
                                <Visuel image={m.image} fichier={m.fichier} className="h-8 w-8" texte="text-2xl" /> {m.mot}
                                {m.pinyin && <span className="text-sm font-semibold text-sky-700">{m.pinyin}</span>}
                            </span>
                        ))}
                    </div>
                </section>
            </div>
        </KidsLayout>
    );
}
