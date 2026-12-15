<x-mail::message>
# Bienvenue sur {{ config('marque.nom') }}, {{ $userName }} !

@if ($trialDays)
Votre compte est actif et votre **essai gratuit de {{ $trialDays }} jours** commence dès maintenant.

Pendant votre essai, vous avez accès à toutes les fonctionnalités Premium :

- Exercices illimités chaque jour
- Correction IA instantanée pour rédactions et oraux
- Épreuves blanches complètes
- Expliqueur d'erreurs sur chaque exercice
@else
Votre compte est actif. Deux formules s'offrent à vous :

- **Premium — {{ number_format($prix['mensuel'], 0, ',', ' ') }} FCFA par mois** (ou {{ number_format($prix['annuel'], 0, ',', ' ') }} FCFA par an) : exercices illimités, épreuves blanches complètes, correction IA de vos rédactions et de votre oral, outils IA. Paiement par Orange Money ou MTN MoMo.
- **Gratuit** : 3 exercices par jour, et quelques essais des fonctions Premium.
@endif

<x-mail::button :url="$trialDays ? $dashboardUrl : $formuleUrl" color="primary">
{{ $trialDays ? 'Commencer ma préparation' : 'Choisir ma formule' }}
</x-mail::button>

**Astuce :** Pratiquez au moins 15 minutes par jour pour progresser rapidement. {{ config('marque.nom') }} vous enverra des rappels pour maintenir votre rythme.

Bonne préparation,

L'équipe {{ config('marque.nom') }}

---

<small>Si vous n'avez pas créé ce compte, ignorez cet email.</small>
</x-mail::message>
