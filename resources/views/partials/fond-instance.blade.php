{{--
    Fond d'une instance en marque blanche. Les fonds de PrePla sont bleu marine
    (sombre) et gris-bleu (clair), assortis a son logo ; sur une autre marque ils
    juraient avec ses couleurs (retour du centre FSZ : rouge, or et noir). On
    passe donc a des fonds neutres : blanc casse et noir doux. Les couleurs de la
    marque (boutons, liens) restent posees par marque-centre.blade.php.
--}}
@if (\App\Support\MarqueInstance::personnalisee())
<style id="fond-instance">
html:root{--background:#f7f6f4;--foreground:#1a1a1a;--card:#ffffff;--card-foreground:#1a1a1a;--popover:#ffffff;--popover-foreground:#1a1a1a;--secondary:#efedea;--secondary-foreground:#1a1a1a;--muted:#ecebe8;--muted-foreground:#5c5a57;--border:#e0deda;--input:#e3e1dd;--accent:{{ \App\Support\MarqueInstance::couleurSecondaire() }};--accent-foreground:#1a1a1a;--sidebar-background:#ffffff;--sidebar-foreground:#1a1a1a;--sidebar-accent:#f3f2ef;--sidebar-accent-foreground:#1a1a1a;--sidebar-border:#e0deda}
html.dark{--background:#121212;--foreground:#f2f1ef;--card:#1c1c1c;--card-foreground:#f2f1ef;--popover:#1c1c1c;--popover-foreground:#f2f1ef;--secondary:#262626;--secondary-foreground:#ecebe8;--muted:#242424;--muted-foreground:#a3a19d;--border:#2e2e2e;--input:#2e2e2e;--accent:{{ \App\Support\MarqueInstance::couleurSecondaire() }};--accent-foreground:#121212;--sidebar-background:#171717;--sidebar-foreground:#f2f1ef;--sidebar-accent:#242424;--sidebar-accent-foreground:#f2f1ef;--sidebar-border:#2a2a2a}
</style>
@endif
