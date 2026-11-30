/**
 * Rend les enregistrements d'écoute plus forts et plus réguliers.
 *
 * Retour des centres : certaines voix de synthèse « parlent bas, très bas », au
 * point qu'on n'entendait pas ce qui était dit. On fait passer le son par un
 * compresseur puis un gain : les passages faibles remontent, les forts ne
 * saturent pas.
 *
 * Seulement pour un son servi par le site lui-même : un son d'un autre domaine
 * sans en-têtes CORS ressortirait MUET de la chaîne Web Audio.
 */
const GAIN = 2.2;

let contexte: AudioContext | null = null;
const branches = new WeakSet<HTMLMediaElement>();

function leContexte(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    contexte ??= new Ctx();
    return contexte;
}

/** Vrai pour une adresse du site lui-même (ou un son en ligne data:/blob:). */
export function memeOrigine(url: string | undefined | null): boolean {
    if (!url) return false;
    if (url.startsWith('data:') || url.startsWith('blob:')) return true;
    try {
        return new URL(url, window.location.href).origin === window.location.origin;
    } catch {
        return false;
    }
}

/**
 * Branche l'élément audio sur le compresseur et le gain (une seule fois par
 * élément). À appeler dans le geste de l'utilisateur, qui débloque le son.
 * Ne fait rien si Web Audio manque : le son reste joué tel quel.
 */
export function amplifier(audio: HTMLMediaElement): void {
    const ctx = leContexte();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (branches.has(audio)) return;
    try {
        const source = ctx.createMediaElementSource(audio);
        const compresseur = ctx.createDynamicsCompressor();
        compresseur.threshold.value = -30;
        compresseur.knee.value = 20;
        compresseur.ratio.value = 4;
        compresseur.attack.value = 0.005;
        compresseur.release.value = 0.2;
        const gain = ctx.createGain();
        gain.gain.value = GAIN;
        source.connect(compresseur).connect(gain).connect(ctx.destination);
        branches.add(audio);
    } catch {
        // Déjà branché ailleurs, ou refusé par le navigateur : le son reste tel quel.
    }
}
