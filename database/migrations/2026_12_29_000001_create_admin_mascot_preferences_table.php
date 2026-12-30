<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A person's own mascot settings in one panel: on or off, quiet mode, pause,
 * "do not disturb", the corner, the size, the reactions they switched off and
 * the hints they have already seen. One row per person and panel; kept on the
 * server so that the settings follow the person to another browser.
 *
 * A null column means "no choice of my own": the administrator's value applies.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_mascot_preferences', function (Blueprint $table): void {
            $table->comment('Personal mascot settings of a panel user: one row per user and panel');

            $table->id();

            // Whose settings these are: usually an AdminUser.
            $table->string('owner_type')->comment('Morph class of the owner, the panel user');
            $table->string('owner_id')->comment('Identifier of the owner');

            $table->string('panel', 64)->default('admin')->comment('Panel (Panels) the settings belong to');

            $table->boolean('enabled')->nullable()->comment('Own on/off switch of the mascot; null follows the administrator');
            $table->boolean('quiet')->nullable()->comment('Quiet mode (no phrases); null follows the administrator');
            $table->boolean('paused')->nullable()->comment('Animation paused by the person; null means not paused');
            $table->timestampTz('dnd_until')->nullable()->comment('Do not disturb: the mascot is hidden until this moment');
            $table->string('corner', 16)->nullable()->comment('Corner of the window: bottom-right, bottom-left, top-right, top-left; null follows the administrator');
            $table->string('size', 4)->nullable()->comment('Size: s, m or l; null follows the administrator');
            $table->json('disabled_reactions')->nullable()->comment('Reactions the person switched off: a list of reaction ids');
            $table->json('seen')->nullable()->comment('Hints the person has already seen: a list of hint ids');

            $table->timestamps();

            $table->unique(['owner_type', 'owner_id', 'panel'], 'admin_mascot_preferences_owner_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_mascot_preferences');
    }
};
