import { usePwaInstall } from '@/hooks/use-pwa-install';
import { avecMarque, instanceCourante } from '@/lib/instance';
import { Download, Share, X } from 'lucide-react';

export function PwaInstallPrompt() {
    const { shouldShow, showIosPrompt, install, dismiss } = usePwaInstall();

    if (!shouldShow && !showIosPrompt) return null;

    return (
        <aside
            className="fixed right-4 bottom-[calc(var(--app-tabbar-total)+0.75rem)] left-4 z-50 md:right-6 md:bottom-6 md:left-auto md:w-80"
            role="dialog"
            aria-label={avecMarque('Installer PrePla')}
        >
            <div className="border-border bg-background overflow-hidden rounded-2xl border shadow-2xl">
                <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/10 to-transparent px-4 py-3">
                    <img src={instanceCourante().logo_carre} alt="" width={40} height={40} className="rounded-xl" />
                    <div className="min-w-0 flex-1">
                        <p className="text-sm leading-tight font-bold">Installer {instanceCourante().nom}</p>
                        <p className="text-muted-foreground text-xs">Plein écran, accès rapide et rappels de pratique</p>
                    </div>
                    <button
                        type="button"
                        onClick={dismiss}
                        className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-lg p-1 transition-colors"
                        aria-label="Fermer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-2 px-4 py-3">
                    {showIosPrompt ? (
                        <div className="text-muted-foreground space-y-1 text-xs">
                            <p>Pour installer sur iOS :</p>
                            <ol className="list-inside list-decimal space-y-1">
                                <li>
                                    Appuie sur <span className="font-semibold">Partager</span> <Share className="inline h-3.5 w-3.5" /> dans Safari
                                </li>
                                <li>
                                    Choisis <span className="font-semibold">"Sur l'écran d'accueil"</span>
                                </li>
                            </ol>
                        </div>
                    ) : (
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={dismiss}
                                className="border-border text-muted-foreground hover:bg-muted flex-1 rounded-xl border py-2 text-sm font-medium transition-colors"
                            >
                                Plus tard
                            </button>
                            <button
                                type="button"
                                onClick={install}
                                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-sm font-bold text-amber-950 transition-colors hover:bg-amber-500"
                            >
                                <Download className="h-4 w-4" />
                                Installer
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );
}
