<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * L'enseignant coche une seance « faite en classe ». Le responsable du centre
 * suit ainsi, enseignant par enseignant, les cours faits et non faits du parcours.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('course_sessions', function (Blueprint $table) {
            $table->dateTime('faite_at')->nullable()->after('limite_at');
            $table->foreignId('faite_par')->nullable()->after('faite_at')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('course_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('faite_par');
            $table->dropColumn('faite_at');
        });
    }
};
