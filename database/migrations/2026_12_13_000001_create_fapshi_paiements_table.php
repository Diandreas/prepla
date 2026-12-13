<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Un paiement PrePla Plus par Fapshi (Orange Money ou MTN MoMo).
 * Une ligne = une tentative : son external_id est cree AVANT l'appel a Fapshi,
 * ce qui permet de retrouver la transaction si la reponse se perd.
 * activation_manuelle_id est unique : une activation ne sert qu'a un paiement.
 * Ce n'est pas lui qui empeche d'activer deux fois le meme paiement : c'est
 * l'UPDATE conditionnel de PaiementsFapshi::activer() (SUCCESSFUL -> ACTIVATION).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fapshi_paiements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('external_id', 100)->unique();
            $table->string('trans_id', 50)->nullable()->unique();
            $table->string('formule', 20); // mensuel | annuel
            $table->unsignedInteger('montant'); // XAF attendus, calcules par le serveur
            // en_cours, puis CREATED | PENDING | SUCCESSFUL | FAILED | EXPIRED, ou ERREUR
            // (ACTIVATION n'existe que le temps de la transaction qui ouvre l'acces)
            $table->string('statut', 20)->default('en_cours');
            $table->string('lien', 500)->nullable();
            $table->string('medium', 20)->nullable(); // "orange money" | "mobile money"
            $table->unsignedInteger('revenu')->nullable(); // montant - frais Fapshi (3 %)
            $table->string('financial_trans_id', 100)->nullable();
            // Rempli quand le paiement est reussi mais ne correspond pas : l'equipe tranche.
            $table->string('note', 255)->nullable();
            $table->json('payload')->nullable();
            $table->foreignId('activation_manuelle_id')->nullable()->unique()
                ->constrained('activations_manuelles')->nullOnDelete();
            $table->timestamp('verifie_le')->nullable();
            $table->timestamp('expire_le');
            $table->timestamps();

            $table->index(['user_id', 'statut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fapshi_paiements');
    }
};
