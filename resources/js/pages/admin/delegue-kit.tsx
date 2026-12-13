import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Copy, Download, Film, Image as ImageIcon } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';

interface Kit {
    nom: string;
    code: string;
    lien: string;
    lien_qr: string;
    marque: string;
    reduction: number;
    prix_normal: number;
    prix_reduit: number;
    message: string;
}

/** Format d'un statut WhatsApp, vertical. */
const L = 1080;
const H = 1920;
const DUREE = 15;
const IPS = 30;
const NUIT = '#0B2D63';
const OR = '#FFC83D';

const fcfa = (n: number) => `${n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} FCFA`;
/** 0 avant debut, 1 apres debut + duree, une courbe douce entre les deux. */
const entree = (t: number, debut: number, duree = 0.6) => {
    const x = Math.min(1, Math.max(0, (t - debut) / duree));
    return 1 - Math.pow(1 - x, 3);
};

function charger(src: string): Promise<HTMLImageElement | null> {
    return new Promise((ok) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => ok(null);
        img.src = src;
    });
}

function arrondi(ctx: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, l, h, r);
}

function texte(ctx: CanvasRenderingContext2D, s: string, y: number, taille: number, couleur: string, poids = 800, alpha = 1, dy = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = couleur;
    ctx.font = `${poids} ${taille}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, L / 2, y + dy);
    ctx.restore();
}

function fond(ctx: CanvasRenderingContext2D, t: number) {
    const g = ctx.createLinearGradient(0, 0, L, H);
    g.addColorStop(0, NUIT);
    g.addColorStop(1, '#123F86');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L, H);
    // Deux halos qui bougent doucement.
    for (const [cx, cy, r, c] of [
        [200 + Math.sin(t * 0.6) * 60, 260, 520, 'rgba(74,144,226,0.35)'],
        [880 + Math.cos(t * 0.5) * 60, 1650, 600, 'rgba(255,200,61,0.16)'],
    ] as const) {
        const h = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        h.addColorStop(0, c);
        h.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = h;
        ctx.fillRect(0, 0, L, H);
    }
}

function entete(ctx: CanvasRenderingContext2D, kit: Kit, logo: HTMLImageElement | null, a: number) {
    ctx.save();
    ctx.globalAlpha = a;
    if (logo) {
        arrondi(ctx, L / 2 - 80, 120, 160, 160, 36);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.drawImage(logo, L / 2 - 80, 120, 160, 160);
        ctx.restore();
    }
    ctx.restore();
    texte(ctx, kit.marque, 340, 64, '#fff', 800, a);
}

function codeEtPrix(ctx: CanvasRenderingContext2D, kit: Kit, y: number, a: number) {
    const remise = kit.prix_reduit < kit.prix_normal;
    if (remise && kit.reduction > 0) texte(ctx, `-${kit.reduction} %`, y, 150, OR, 900, a);
    texte(ctx, 'avec le code', y + 130, 54, '#fff', 600, a);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '900 140px Inter, "Segoe UI", Arial, sans-serif';
    const l = Math.max(420, ctx.measureText(kit.code).width + 140);
    arrondi(ctx, L / 2 - l / 2, y + 190, l, 190, 40);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    texte(ctx, kit.code, y + 290, 140, NUIT, 900, a);
    if (remise) {
        texte(ctx, `${fcfa(kit.prix_reduit)} / mois`, y + 470, 68, '#fff', 800, a);
        const barre = `au lieu de ${fcfa(kit.prix_normal)}`;
        texte(ctx, barre, y + 550, 46, 'rgba(255,255,255,0.75)', 600, a);
        ctx.save();
        ctx.globalAlpha = a * 0.75;
        ctx.font = '600 46px Inter, "Segoe UI", Arial, sans-serif';
        const fin = L / 2 + ctx.measureText(barre).width / 2;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(fin - ctx.measureText(fcfa(kit.prix_normal)).width, y + 552);
        ctx.lineTo(fin, y + 552);
        ctx.stroke();
        ctx.restore();
    }
}

function qrEtLien(ctx: CanvasRenderingContext2D, kit: Kit, qr: HTMLImageElement | null, y: number, a: number, echelle = 1) {
    const c = 460 * echelle;
    ctx.save();
    ctx.globalAlpha = a;
    arrondi(ctx, L / 2 - c / 2 - 30, y - 30, c + 60, c + 60, 40);
    ctx.fillStyle = '#fff';
    ctx.fill();
    if (qr) ctx.drawImage(qr, L / 2 - c / 2, y, c, c);
    ctx.restore();
    texte(ctx, 'Scanne ou clique sur le lien', y + c + 90, 44, '#fff', 600, a);
    texte(ctx, kit.lien.replace(/^https?:\/\//, ''), y + c + 150, 44, OR, 800, a);
}

/** L'image de statut : tout en meme temps. */
function dessinerImage(ctx: CanvasRenderingContext2D, kit: Kit, logo: HTMLImageElement | null, qr: HTMLImageElement | null) {
    fond(ctx, 0);
    entete(ctx, kit, logo, 1);
    texte(ctx, 'Prépare ton examen', 450, 78, '#fff', 900);
    texte(ctx, 'de langue', 540, 78, '#fff', 900);
    codeEtPrix(ctx, kit, 720, 1);
    qrEtLien(ctx, kit, qr, kit.prix_reduit < kit.prix_normal ? 1330 : 1180, 1, 0.75);
}

/** Une image de la video, au temps t (secondes). */
function dessinerVideo(ctx: CanvasRenderingContext2D, t: number, kit: Kit, logo: HTMLImageElement | null, qr: HTMLImageElement | null) {
    fond(ctx, t);
    entete(ctx, kit, logo, entree(t, 0));

    // 0-4 s : l'accroche.
    if (t < 4.4) {
        const a = entree(t, 0.4) * (1 - entree(t, 3.8));
        texte(ctx, 'Ton examen de langue', 820, 82, '#fff', 900, a, (1 - entree(t, 0.4)) * 40);
        texte(ctx, 'approche ?', 920, 82, '#fff', 900, a, (1 - entree(t, 0.4)) * 40);
        texte(ctx, 'TCF · DELF · IELTS · TOEFL · Goethe', 1060, 46, OR, 700, entree(t, 1.2) * (1 - entree(t, 3.8)));
    }
    // 4-8 s : ce qu'on trouve.
    if (t >= 4 && t < 8.4) {
        const sortie = 1 - entree(t, 7.8);
        texte(ctx, `Sur ${kit.marque}`, 640, 64, OR, 800, entree(t, 4) * sortie);
        ['Exercices corrigés', 'Examens blancs chronométrés', 'Suivi de ta progression'].forEach((s, i) => {
            const a = entree(t, 4.5 + i * 0.7) * sortie;
            ctx.save();
            ctx.globalAlpha = a;
            arrondi(ctx, 130, 760 + i * 200 - 70, L - 260, 140, 34);
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fill();
            ctx.restore();
            texte(ctx, `✓  ${s}`, 760 + i * 200, 54, '#fff', 700, a, (1 - a) * 30);
        });
    }
    // 8-11.5 s : le code.
    if (t >= 8 && t < 11.9) {
        codeEtPrix(ctx, kit, 640, entree(t, 8.2) * (1 - entree(t, 11.3)));
    }
    // 11.5-15 s : le QR code et le lien.
    if (t >= 11.5) {
        const a = entree(t, 11.6);
        texte(ctx, `Code ${kit.code}`, 560, 90, '#fff', 900, a);
        qrEtLien(ctx, kit, qr, 720, a, 0.85 + 0.15 * a);
        texte(ctx, 'Inscris-toi maintenant', 1560, 60, OR, 900, entree(t, 12.6));
    }
}

function telecharger(url: string, nom: string) {
    const a = document.createElement('a');
    a.href = url;
    a.download = nom;
    a.click();
}

export default function DelegueKit({ kit, logo }: { kit: Kit; logo: string | null }) {
    const image = useRef<HTMLCanvasElement>(null);
    const video = useRef<HTMLCanvasElement>(null);
    const [medias, setMedias] = useState<{ logo: HTMLImageElement | null; qr: HTMLImageElement | null } | null>(null);
    const [enCours, setEnCours] = useState(false);
    const [copie, setCopie] = useState('');

    useEffect(() => {
        (async () => {
            const qrUrl = await QRCode.toDataURL(kit.lien_qr, { width: 600, margin: 0, color: { dark: NUIT, light: '#ffffff' } });
            setMedias({ logo: logo ? await charger(logo) : null, qr: await charger(qrUrl) });
        })();
    }, [kit.lien_qr, logo]);

    useEffect(() => {
        if (!medias) return;
        const ci = image.current?.getContext('2d');
        if (ci) dessinerImage(ci, kit, medias.logo, medias.qr);
        const cv = video.current?.getContext('2d');
        if (cv && !enCours) dessinerVideo(cv, 13, kit, medias.logo, medias.qr);
    }, [medias, kit, enCours]);

    const copier = (s: string) => {
        navigator.clipboard?.writeText(s);
        setCopie(s);
    };

    function enregistrerVideo() {
        const canvas = video.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx || !medias) return;
        const types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
        const type = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
        const flux = canvas.captureStream(IPS);
        const rec = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 8_000_000 });
        const morceaux: Blob[] = [];
        rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
        rec.onstop = () => {
            const blob = new Blob(morceaux, { type: type.split(';')[0] || 'video/webm' });
            telecharger(URL.createObjectURL(blob), `video-statut-${kit.code}.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`);
            setEnCours(false);
        };
        setEnCours(true);
        rec.start();
        const debut = performance.now();
        const image = () => {
            const t = (performance.now() - debut) / 1000;
            dessinerVideo(ctx, Math.min(t, DUREE), kit, medias.logo, medias.qr);
            if (t < DUREE) requestAnimationFrame(image);
            else rec.stop();
        };
        requestAnimationFrame(image);
    }

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Délégués', href: route('admin.delegues.index') },
                { title: `Kit ${kit.code}`, href: '#' },
            ]}
        >
            <Head title={`Kit du délégué ${kit.code}`} />
            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Kit de {kit.nom}</h1>
                        <p className="text-muted-foreground text-sm">Code {kit.code}, à envoyer au délégué pour son statut WhatsApp.</p>
                    </div>
                    <Link href={route('admin.delegues.index')} className="text-primary inline-flex items-center gap-1 text-sm hover:underline">
                        <ArrowLeft className="h-4 w-4" /> Délégués
                    </Link>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Lien et message</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <code className="bg-muted rounded px-2 py-1 text-sm">{kit.lien}</code>
                            <Button size="sm" variant="outline" onClick={() => copier(kit.lien)}>
                                <Copy className="mr-1 h-4 w-4" />
                                {copie === kit.lien ? 'Copié' : 'Copier le lien'}
                            </Button>
                        </div>
                        <pre className="bg-muted rounded-lg p-3 text-sm whitespace-pre-wrap">{kit.message}</pre>
                        <Button size="sm" variant="outline" onClick={() => copier(kit.message)}>
                            <Copy className="mr-1 h-4 w-4" />
                            {copie === kit.message ? 'Copié' : 'Copier le message'}
                        </Button>
                    </CardContent>
                </Card>

                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ImageIcon className="h-4 w-4" /> Image de statut
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <canvas ref={image} width={L} height={H} className="w-full rounded-xl border" />
                            <Button
                                className="w-full"
                                disabled={!medias}
                                onClick={() => telecharger(image.current!.toDataURL('image/png'), `statut-${kit.code}.png`)}
                            >
                                <Download className="mr-1 h-4 w-4" /> Télécharger l'image
                            </Button>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Film className="h-4 w-4" /> Vidéo de 15 secondes
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <canvas ref={video} width={L} height={H} className="w-full rounded-xl border" />
                            <Button className="w-full" disabled={!medias || enCours} onClick={enregistrerVideo}>
                                <Download className="mr-1 h-4 w-4" />{' '}
                                {enCours ? 'Enregistrement… 15 s, garde cet onglet ouvert' : 'Fabriquer et télécharger la vidéo'}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
