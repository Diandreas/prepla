<?php

namespace App\Console\Commands;

use App\Models\Exam;
use App\Models\Exercise;
use Illuminate\Console\Command;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Applique un controle relu a la main, le meme sur chaque site.
 *
 * Les corrections sont ecrites dans database/data/controles/<nom>.json :
 *   corrections : { "<id>": [ {chemin, avant (md5 du JSON), apres, force?} ] }
 *   retraits    : { "<id>": "raison" }
 *   nouveaux    : [ {cle, exam, type, difficulty, content, questions} ]
 *
 * Une valeur qui n'est plus celle qu'on a relue n'est jamais ecrasee, sauf
 * « force » (une image fausse remplacee par la bonne). Un exercice appartenant
 * a un centre n'est jamais touche. Relancer la commande ne change plus rien.
 */
class AppliquerControle extends Command
{
    protected $signature = 'prepla:appliquer-controle {nom} {--sec : annoncer sans rien ecrire}';

    protected $description = 'Applique les corrections d un controle des epreuves';

    public static function empreinte(mixed $valeur): string
    {
        return md5((string) json_encode($valeur, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }

    public function handle(): int
    {
        $fichier = database_path('data/controles/'.basename((string) $this->argument('nom')).'.json');
        $plan = is_file($fichier) ? json_decode((string) file_get_contents($fichier), true) : null;
        if (! is_array($plan)) {
            $this->error('Controle introuvable ou illisible : '.$fichier);

            return self::FAILURE;
        }

        $sec = (bool) $this->option('sec');
        $sauvegarde = [];
        $faits = $deja = $ecartes = $retires = $crees = 0;

        $ids = array_map('intval', array_unique([...array_keys($plan['corrections'] ?? []), ...array_keys($plan['retraits'] ?? [])]));

        DB::transaction(function () use ($plan, $sec, $ids, &$sauvegarde, &$faits, &$deja, &$ecartes, &$retires, &$crees) {
            foreach (array_chunk($ids, 300) as $lot) {
                foreach (Exercise::whereIn('id', $lot)->whereNull('center_id')->get() as $exercice) {
                    $etat = ['content' => $exercice->content ?? [], 'questions' => $exercice->questions ?? []];
                    $origine = $etat;

                    foreach ($plan['corrections'][$exercice->id] ?? [] as $c) {
                        $actuel = Arr::get($etat, $c['chemin']);
                        if (self::empreinte($actuel) === self::empreinte($c['apres'])) {
                            $deja++;
                        } elseif (self::empreinte($actuel) === $c['avant'] || ($c['force'] ?? false) && Arr::has($etat, implode('.', array_slice(explode('.', $c['chemin']), 0, 2)))) {
                            if ($c['apres'] === null) {
                                Arr::forget($etat, $c['chemin']);
                            } else {
                                Arr::set($etat, $c['chemin'], $c['apres']);
                            }
                            $faits++;
                        } else {
                            $ecartes++;
                            $this->line("  <fg=yellow>?</> #{$exercice->id} {$c['chemin']} : le texte n'est plus celui qui a ete relu");
                        }
                    }

                    if (isset($plan['retraits'][$exercice->id]) && empty($etat['content'][Exercise::CLE_RETRAIT])) {
                        $etat['content'][Exercise::CLE_RETRAIT] = [
                            'etape' => 'controle-'.basename((string) $this->argument('nom')),
                            'raison' => $plan['retraits'][$exercice->id],
                            'le' => now()->toDateString(),
                        ];
                        $retires++;
                    }

                    if ($etat !== $origine) {
                        $sauvegarde[$exercice->id] = $origine;
                        if (! $sec) {
                            $exercice->content = $etat['content'];
                            $exercice->questions = $etat['questions'];
                            $exercice->saveQuietly();
                        }
                    }
                }
            }

            foreach ($plan['nouveaux'] ?? [] as $n) {
                $exam = Exam::where('slug', $n['exam'])->first();
                if (! $exam) {
                    continue;
                }
                // Le type est celui des exercices freres du meme examen et du meme niveau.
                $freres = Exercise::where('exam_id', $exam->id)->whereNull('center_id')
                    ->whereHas('exerciseType', fn ($q) => $q->where('component_key', $n['component_key'])->where('skill_type', $n['skill_type']));
                $type = ((clone $freres)->where('difficulty', $n['difficulty'])->first() ?? $freres->first())?->exerciseType;
                if (! $type || Exercise::where('content', 'like', '%"cle_controle":"'.$n['cle'].'"%')->exists()) {
                    continue;
                }
                $crees++;
                if (! $sec) {
                    Exercise::create([
                        'exercise_type_id' => $type->id, 'exam_id' => $exam->id, 'difficulty' => $n['difficulty'],
                        'content' => $n['content'] + ['cle_controle' => $n['cle']], 'questions' => $n['questions'],
                        'xp_reward' => 10, 'is_ai_generated' => false,
                    ]);
                }
            }
        });

        if ($sauvegarde !== [] && ! $sec) {
            Storage::disk('local')->put('sauvegardes/controle-'.basename((string) $this->argument('nom')).'-'.now()->format('Ymd-His').'.json',
                (string) json_encode($sauvegarde, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        }

        $this->info(($sec ? 'A faire : ' : '')."{$faits} correction(s), {$retires} retrait(s), {$crees} nouveau(x) ; {$deja} deja en place, {$ecartes} ecartee(s)");

        return self::SUCCESS;
    }
}
