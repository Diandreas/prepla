<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Ce qu'un apprenant gratuit a deja utilise de ses essais offerts
 * (epreuve blanche, outils IA) : une ligne par utilisation.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usages_offerts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('fonction', 40);
            $table->timestamp('created_at')->nullable();
            $table->index(['user_id', 'fonction']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usages_offerts');
    }
};
