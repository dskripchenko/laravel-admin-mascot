<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A person's own notes in one panel (NTE-04, ADR-010): the text of the note, encrypted with the application key, and
 * the time of an optional reminder. One row per note. Only the author reads a note; the time of the reminder is kept
 * in the clear (UTC) because the reminders are picked by it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_mascot_notes', function (Blueprint $table): void {
            $table->comment('Personal notes of a panel user with an optional reminder: one row per note');

            $table->id();

            // Whose note this is: usually an AdminUser.
            $table->string('owner_type')->comment('Morph class of the owner, the panel user');
            $table->string('owner_id')->comment('Identifier of the owner');

            $table->string('panel', 64)->default('admin')->comment('Panel (Panels) the note belongs to');

            $table->text('body')->comment('Text of the note, encrypted with the application key; its first line is the title');
            $table->timestampTz('remind_at')->nullable()->comment('When to remind, UTC; null means no reminder');
            $table->timestampTz('reminded_at')->nullable()->comment('When the reminder was handed to the person; null means not yet');

            $table->timestamps();

            $table->index(['owner_type', 'owner_id', 'panel'], 'admin_mascot_notes_owner_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_mascot_notes');
    }
};
