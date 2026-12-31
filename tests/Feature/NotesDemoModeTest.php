<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;

/** One note with a reminder that is due, made before the demo went read-only. */
function noteBeforeTheDemo(): int
{
    $me = noteTaker();
    $id = MascotNote::query()->create([
        'owner_type' => $me->getMorphClass(), 'owner_id' => MascotNote::ownerKey($me), 'panel' => 'admin',
        'body' => 'Made before', 'remind_at' => now()->subMinute(),
    ])->id;
    config(['admin.demo.enabled' => true, 'admin.demo.readonly' => true]);

    return $id;
}

it('reads the notes in the read-only demo', function (): void {
    noteBeforeTheDemo();

    $this->getJson(NOTES_URL.'/index')->assertOk()->assertJsonPath('payload.notes.0.title', 'Made before');
});

it('refuses every write in the read-only demo, and changes nothing', function (): void {
    $id = noteBeforeTheDemo();

    $this->postJson(NOTES_URL.'/store', ['text' => 'New'])->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Changed'])->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
    $this->deleteJson(NOTES_URL.'/destroy', ['id' => $id])->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
    $this->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => noteTime('+1 hour')])->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');

    $note = MascotNote::query()->findOrFail($id);
    expect($note->body)->toBe('Made before')->and($note->reminded_at)->toBeNull()->and(MascotNote::query()->count())->toBe(1);
});

it('has no reminders in the read-only demo, because they cannot be handed over', function (): void {
    noteBeforeTheDemo();

    $this->getJson(NOTES_URL.'/due')->assertOk()->assertJsonPath('payload.reminders', []);
    expect(notesConfig()['pending'])->toBeFalse();
});

it('says in the language of the request that the demo takes no writes', function (): void {
    noteBeforeTheDemo();

    $this->postJson(NOTES_URL.'/store', ['text' => 'New'], ['X-Admin-Locale' => 'ru'])
        ->assertForbidden()
        ->assertJsonPath('payload.message', 'Демо-режим: это действие отключено.');
});
