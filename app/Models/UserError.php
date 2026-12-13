<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserError extends Model
{
    protected $fillable = [
        'user_id', 'exercise_id', 'question_id', 'question_text',
        'user_answer', 'correct_answer', 'explanation', 'skill_type', 'exercise_type_slug',
        'error_category', 'subcategory', 'reviewed_count', 'last_reviewed_at', 'mastered',
        'ease_factor', 'interval_days', 'next_review_at',
    ];

    protected function casts(): array
    {
        return [
            'mastered' => 'boolean',
            'last_reviewed_at' => 'datetime',
            'next_review_at' => 'datetime',
            'ease_factor' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class);
    }

    public function markReviewed(bool $correct): void
    {
        $this->reviewed_count++;
        $this->last_reviewed_at = now();
        if ($correct && $this->reviewed_count >= 3) {
            $this->mastered = true;
        }
        $this->save();
    }

    public function scopeUnmastered($query, $userId)
    {
        return $query->where('user_id', $userId)->where('mastered', false)->orderByDesc('created_at');
    }

    /**
     * Exercise types whose mistakes are CONCEPTUAL — they can be usefully re-tested
     * with a freshly generated question on the same concept (grammar, vocabulary,
     * word formation, writing, etc.). Comprehension mistakes (reading/listening on
     * a one-off passage) are NOT here: re-showing them only makes the learner
     * memorise that passage, which doesn't build the underlying skill.
     */
    public const CONCEPT_SLUGS = [
        'gap-fill', 'sentence-completion', 'word-formation', 'open-cloze',
        'mcq-cloze', 'key-word-transformation', 'grammar-mcq',
        'vocabulary-card', 'essay', 'essay-editor', 'short-writing',
        'letter-writing', 'letter-email-writing',
        // Les fautes relevees dans une redaction ou une prise de parole corrigee :
        // elles se revisent en corrigeant la phrase (App\Services\RevisionDEcrit).
        // Sans elles, une faute d'oral transcrit n'etait jamais revisable.
        'writing-corrector', 'speaking-evaluation',
    ];

    /**
     * Decide the pedagogical family of an error from its exercise type / skill.
     * Returns 'concept' (re-practisable) or 'comprehension' (diagnostic only).
     */
    public static function classifyFamily(?string $exerciseTypeSlug, ?string $skillType): string
    {
        // Reading/listening errors depend on a specific passage the learner no longer
        // has — they can NEVER be re-posed (you'd just memorise that text). The skill
        // wins over the component slug here: a gap-fill *about a reading text*
        // ("Emma lives in a ___ town") is comprehension, not a grammar concept.
        if (in_array($skillType, ['reading', 'listening'], true)) {
            return 'comprehension';
        }
        // Genuine concept skills, or concept-style components (grammar/vocab/writing).
        if (in_array($skillType, ['grammar', 'vocabulary', 'use-of-english', 'writing'], true)) {
            return 'concept';
        }
        if ($exerciseTypeSlug && in_array($exerciseTypeSlug, self::CONCEPT_SLUGS, true)) {
            return 'concept';
        }
        return 'comprehension';
    }

    public function isConcept(): bool
    {
        return self::classifyFamily($this->exercise_type_slug, $this->skill_type) === 'concept';
    }

    /**
     * Derive a pedagogical category + subcategory for the diagnostic, from the
     * lesson concept (e.g. "grammar.tense.past_simple" → ['grammar','tense']) or,
     * failing that, from the skill / component. Returns [category, subcategory].
     */
    public static function deriveCategory(?string $lessonConcept, ?string $skillType, ?string $componentSlug): array
    {
        if ($lessonConcept) {
            $parts = explode('.', strtolower(trim($lessonConcept)));
            $category = $parts[0] ?? null;
            $sub = $parts[1] ?? null;
            // Keep only recognised top-level families.
            if (in_array($category, ['grammar', 'vocabulary', 'spelling', 'punctuation', 'coherence', 'writing', 'listening', 'reading', 'speaking'], true)) {
                return [$category, $sub];
            }
        }

        // Fallbacks by component, then skill.
        $byComponent = [
            'word-formation' => ['vocabulary', 'word-formation'],
            'open-cloze' => ['grammar', 'cloze'],
            'mcq-cloze' => ['vocabulary', 'cloze'],
            'key-word-transformation' => ['grammar', 'transformation'],
            'vocabulary-card' => ['vocabulary', 'lexical'],
        ];
        if ($componentSlug && isset($byComponent[$componentSlug])) {
            return $byComponent[$componentSlug];
        }

        $skill = in_array($skillType, ['grammar', 'vocabulary', 'writing', 'reading', 'listening', 'speaking'], true)
            ? $skillType : 'grammar';
        return [$skill, null];
    }

    public function scopeConcept($query, $userId, bool $avecMaitrisees = false)
    {
        // Exclude reading/listening (comprehension of a one-off passage) — those
        // can't be re-posed. Keep genuine concept skills or concept-style components.
        return $query->where('user_id', $userId)
            ->when(!$avecMaitrisees, fn ($q) => $q->where('mastered', false))
            ->whereNotIn('skill_type', ['reading', 'listening'])
            ->where(function ($q) {
                $q->whereIn('exercise_type_slug', self::CONCEPT_SLUGS)
                  ->orWhereIn('skill_type', ['grammar', 'vocabulary', 'use-of-english', 'writing']);
            });
    }

    /**
     * Les erreurs vraiment rejouables en rappel actif : un concept, due au sens
     * SM-2, et dont la reponse attendue est connue.
     *
     * Sans le dernier filtre, une erreur d'expression ecrite — corrigee par l'IA,
     * donc sans reponse attendue — etait comparee a une chaine vide : comptee fausse
     * a chaque revision, pour toujours, et son intervalle SM-2 ne montait jamais.
     * Elle reste comptee dans le bilan par competence et par categorie, elle cesse
     * seulement d'etre proposee au rappel.
     */
    public function scopeConceptDue($query, $userId)
    {
        // Construit SUR scopeConcept : recopier son predicat laissait les deux
        // perimetres diverger, et c'est de la que venaient les compteurs qui
        // promettaient des revisions inexistantes.
        return $query->concept($userId)
            ->whereNotNull('next_review_at')
            ->where('next_review_at', '<=', now())
            ->whereNotNull('correct_answer')
            ->where('correct_answer', '!=', '')
            ->orderBy('next_review_at');
    }

    /**
     * Les fautes d'une production libre (redaction, oral transcrit), par
     * opposition aux questions fermees (QCM, phrase a trou). Meme critere que
     * App\Services\RevisionDEcrit::estProduction.
     */
    public function scopeProduction($query, bool $oui = true)
    {
        $critere = function ($q) {
            $q->whereIn('exercise_type_slug', \App\Services\RevisionDEcrit::SLUGS_PRODUCTION)
                ->orWhere(fn ($q) => $q->whereNull('exercise_id')
                    ->where(fn ($q) => $q->where('question_id', 'like', 'redaction-%')->orWhere('question_id', 'like', 'oral-%')));
        };

        return $oui ? $query->where($critere) : $query->whereNot($critere);
    }

    /**
     * Scope: errors due for SM-2 review.
     */
    public function scopeDueForReview($query, $userId)
    {
        return $query->where('user_id', $userId)
            ->where('mastered', false)
            ->whereNotNull('next_review_at')
            ->where('next_review_at', '<=', now())
            ->orderBy('next_review_at');
    }

    /**
     * Scope: errors by category for diagnostics.
     */
    public function scopeByCategory($query, $userId, ?string $category = null)
    {
        $query = $query->where('user_id', $userId)->where('mastered', false);
        if ($category) {
            $query->where('error_category', $category);
        }
        return $query;
    }

    /**
     * Get error category stats for a user (for diagnosis dashboard).
     */
    public static function categoryStats(int $userId): array
    {
        return static::where('user_id', $userId)
            ->where('mastered', false)
            ->whereNotNull('error_category')
            ->where('error_category', '!=', 'session_mistake')
            ->selectRaw('error_category, subcategory, count(*) as count')
            ->groupBy('error_category', 'subcategory')
            ->orderByDesc('count')
            ->get()
            ->toArray();
    }
}
