<?php

namespace App\Console\Commands;

use App\Models\Exercise;
use App\Services\TTS\DeepgramTtsService;
use App\Services\TTS\RepartitionDesVoix;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Refait le son des ecoutes a plusieurs personnages, une voix par personne.
 *
 * prepla:fabriquer-medias ne touche jamais une question qui a deja un son : les
 * dialogues lus d'une seule voix, etiquettes comprises, y restaient pour toujours.
 * Un enregistrement depose par un centre n'est jamais remplace, seulement nos
 * propres fichiers de synthese. Les anciennes adresses sont sauvegardees.
 */
class RefaireDialogues extends Command
{
    protected $signature = 'prepla:refaire-dialogues
        {--sec : annoncer ce qui serait fait, sans rien ecrire ni synthetiser}
        {--fichiers : fabriquer seulement les sons, sans toucher aux exercices}
        {--tranche= : « 2/6 » pour ne traiter que la deuxieme part sur six}';

    protected $description = 'Refait les ecoutes a plusieurs personnages avec une voix par personne';

    public function handle(DeepgramTtsService $tts, RepartitionDesVoix $repartition): int
    {
        [$part, $parts] = array_map('intval', explode('/', (string) ($this->option('tranche') ?: '1/1')) + [1 => 1]);
        $adresses = [];
        $sauvegarde = [];
        $questionsRefaites = 0;
        $echecs = [];

        foreach (Exercise::withoutGlobalScopes()->with('exerciseType', 'exam.language')->orderBy('id')->lazyById(200) as $exercice) {
            if (! $exercice->estUneEcoute()) {
                continue;
            }
            $langue = DeepgramTtsService::langueCourte($exercice->exam?->language?->slug ?? 'english');
            $avant = ['questions' => $exercice->questions, 'content' => $exercice->content];
            $questions = is_array($exercice->questions) ? $exercice->questions : [];
            $contenu = is_array($exercice->content) ? $exercice->content : [];

            foreach ($questions as $i => $question) {
                if (! is_array($question) || ! $this->estANous($question['audio_url'] ?? null)) {
                    continue;
                }
                $url = $this->son($tts, $repartition, $exercice->texteParle($question), $langue, $part, $parts, $adresses, $echecs, $exercice->id);
                if ($url !== null && $url !== ($question['audio_url'] ?? null)) {
                    $questions[$i]['audio_url'] = $url;
                    $questionsRefaites++;
                }
            }
            if (! empty($contenu['audio_url']) && $this->estANous($contenu['audio_url'])) {
                $url = $this->son($tts, $repartition, $exercice->texteParle(), $langue, $part, $parts, $adresses, $echecs, $exercice->id);
                if ($url !== null) {
                    $contenu['audio_url'] = $url;
                }
            }

            if ($this->option('sec') || $this->option('fichiers') || ($questions === $avant['questions'] && $contenu === ($avant['content'] ?? []))) {
                continue;
            }
            $sauvegarde[$exercice->id] = $avant;
            $exercice->questions = $questions;
            $exercice->content = $contenu;
            $exercice->saveQuietly();
        }

        if ($sauvegarde !== []) {
            $fichier = 'sauvegardes/dialogues-'.now()->format('Ymd-His').'-'.$part.'.json';
            Storage::disk('local')->put($fichier, (string) json_encode($sauvegarde, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
            $this->line('Anciennes adresses : '.Storage::disk('local')->path($fichier));
        }
        $this->info(count(array_filter($adresses)).' texte(s) a plusieurs voix, '.$questionsRefaites.' question(s), '.count($sauvegarde).' exercice(s) ecrits');
        foreach ($echecs as $texte => $id) {
            $this->warn('  echec #'.$id.' : '.$texte);
        }

        return $echecs === [] ? self::SUCCESS : self::FAILURE;
    }

    /** Pas de son, ou un son fabrique par nous : jamais le fichier d'un centre. */
    private function estANous(mixed $url): bool
    {
        return ! is_string($url) || $url === ''
            || str_contains($url, '/storage/tts/') || str_contains($url, '/storage/exercise-audio/');
    }

    private function son(DeepgramTtsService $tts, RepartitionDesVoix $repartition, string $texte, string $langue, int $part, int $parts, array &$adresses, array &$echecs, int $id): ?string
    {
        $cle = md5($texte.$langue);
        if (array_key_exists($cle, $adresses)) {
            return $adresses[$cle];
        }
        if ($texte === '' || hexdec(substr($cle, 0, 6)) % max(1, $parts) !== $part - 1) {
            return $adresses[$cle] = null;
        }
        $repliques = $repartition->repartir($texte, $langue);
        if ($repliques === null) {
            return $adresses[$cle] = null;
        }
        if ($this->option('sec')) {
            $this->line(sprintf('  #%d %s %d voix : %s', $id, $langue, count(array_unique(array_column($repliques, 'voix'))), mb_substr($texte, 0, 70)));

            return $adresses[$cle] = 'a-faire';
        }
        $url = $tts->parlerDialogue($texte, $langue);
        if ($url === null) {
            $echecs[mb_substr($texte, 0, 60)] = $id;
        }

        return $adresses[$cle] = $url;
    }
}
