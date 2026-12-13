import { Head, Link } from '@inertiajs/react';

import { Renard } from '@/components/renard';
import AuthLayout from '@/layouts/auth-layout';

const PRINCIPAL =
    'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-12 w-full items-center justify-center rounded-xl px-4 text-base font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none';
const SECONDAIRE =
    'border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex h-12 w-full items-center justify-center rounded-xl border px-4 text-base font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none';

/**
 * Sur l'adresse d'un centre, un compte connecté qui suit un autre établissement
 * (EnsureMembreDuCentreDeLHote l'envoie ici). Rien du centre de l'adresse n'est
 * montré au-delà de son nom.
 */
export default function CentreAutreEtablissement({ centreIci, sesCentres }: { centreIci: string; sesCentres: { nom: string; url: string }[] }) {
    return (
        <AuthLayout title="Ce compte suit un autre établissement" description={`Tu es sur l'adresse de « ${centreIci} », mais ce compte n'en fait pas partie.`}>
            <Head title="Autre établissement" />

            <Renard pose="reflechit" size={112} decoratif className="-mt-2 h-28 w-28" />

            <div className="flex flex-col gap-3">
                {sesCentres.map((c) => (
                    <a key={c.url} href={c.url} className={PRINCIPAL}>
                        Aller chez « {c.nom} »
                    </a>
                ))}

                <p className="text-muted-foreground pt-1 text-center text-[15px]">Tu as reçu un code de classe de « {centreIci} » ?</p>
                <Link href={route('center.join')} className={sesCentres.length > 0 ? SECONDAIRE : PRINCIPAL} data-cta>
                    J'ai un code de classe
                </Link>
                <Link href={route('logout')} method="post" as="button" className={SECONDAIRE}>
                    Changer de compte
                </Link>
            </div>
        </AuthLayout>
    );
}
