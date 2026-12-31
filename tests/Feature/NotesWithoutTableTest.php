<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Schema;

/** A project that has updated the package and not yet run the migration (SCN-159). */
beforeEach(function (): void {
    Schema::drop('admin_mascot_notes');
});

it('goes on without the table: no item, no address, the same 404', function (): void {
    noteTaker();

    expect(notesConfig())->toBeNull();
    $this->getJson(NOTES_URL.'/index')->assertNotFound()->assertExactJson(notesNotFound());
    $this->postJson(NOTES_URL.'/store', ['text' => 'x'])->assertNotFound();
});

it('keeps the rest of the mascot working without the table', function (): void {
    noteTaker();

    $this->getJson('/api/admin/mascot_prefs/show')->assertOk();
    $this->getJson('/api/admin/system/bootstrap')->assertOk()->assertJsonPath('payload.extensions.mascot.enabled', true);
});

it('offers the item as soon as the table is there', function (): void {
    noteTaker();
    expect(notesConfig())->toBeNull();

    Schema::create('admin_mascot_notes', function ($table): void {
        $table->id();
        $table->string('owner_type');
        $table->string('owner_id');
        $table->string('panel');
        $table->text('body');
        $table->timestampTz('remind_at')->nullable();
        $table->timestampTz('reminded_at')->nullable();
        $table->timestamps();
    });

    expect(notesConfig())->toBe(['api' => '/api/admin/mascot_notes', 'pending' => false]);
});
