<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The character the person chose for the mascot: plain, calm or lively. A null
 * column means "no choice of my own": the administrator's profile applies.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin_mascot_preferences', function (Blueprint $table): void {
            $table->string('personality', 16)->nullable()->after('size')->comment('Character profile: plain, calm or lively; null follows the administrator');
        });
    }

    public function down(): void
    {
        Schema::table('admin_mascot_preferences', function (Blueprint $table): void {
            $table->dropColumn('personality');
        });
    }
};
