<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Dskripchenko\LaravelAdminMascot\Permissions;

it('answers a guest with 401', function (): void {
    $this->getJson(NOTES_URL.'/index')->assertUnauthorized();
    $this->postJson(NOTES_URL.'/store', ['text' => 'x'])->assertUnauthorized();
});

it('refuses a person without the permission to see the mascot', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

    $this->getJson(NOTES_URL.'/index')->assertForbidden();
    expect(notesConfig())->toBeNull();
});

it('tells the page where the notes are, and nothing of them', function (): void {
    $me = noteTaker();

    expect(notesConfig())->toBe(['api' => '/api/admin/mascot_notes', 'pending' => false]);

    saveNote('Call the bank', noteTime('+10 days'))->assertOk();
    expect(notesConfig())->toBe(['api' => '/api/admin/mascot_notes', 'pending' => true]);
    expect(json_encode(test()->getJson('/api/admin/system/bootstrap')->json('payload.extensions.mascot')))->not->toContain('Call the bank');
    unset($me);
});

it('does not say a reminder waits when the reminder was handed over', function (): void {
    noteTaker();
    $note = MascotNote::query()->create([
        'owner_type' => auth('admin')->user()->getMorphClass(), 'owner_id' => (string) auth('admin')->id(), 'panel' => 'admin',
        'body' => 'Done', 'remind_at' => now()->subMinute(), 'reminded_at' => now(),
    ]);

    expect($note->exists)->toBeTrue()->and(notesConfig()['pending'])->toBeFalse();
});

it('answers the same 404 whatever the reason the notes are off', function (Closure $setUp): void {
    $setUp();

    expect(notesConfig())->toBeNull();
    $this->getJson(NOTES_URL.'/index')->assertNotFound()->assertExactJson(notesNotFound());
    $this->getJson(NOTES_URL.'/due')->assertNotFound()->assertExactJson(notesNotFound());
    $this->postJson(NOTES_URL.'/store', ['text' => 'x'])->assertNotFound()->assertExactJson(notesNotFound());
    $this->postJson(NOTES_URL.'/claim', ['ids' => [1]])->assertNotFound()->assertExactJson(notesNotFound());
    expect(MascotNote::query()->count())->toBe(0);
})->with([
    'switched off in the config' => [function (): void {
        config(['admin-mascot.notes' => false]);
        noteTaker();
    }],
    'switched off for the panel' => [function (): void {
        config(['admin-mascot.panels.admin.notes' => false]);
        noteTaker();
    }],
    'the reaction is off for everyone' => [function (): void {
        app(SettingsStorage::class)->save('mascot', ['disabled_reactions' => ['notes']]);
        noteTaker();
    }],
    'the person switched the reaction off' => [function (): void {
        noteTaker();
        test()->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => ['notes']])->assertOk();
    }],
    'the mascot is off' => [function (): void {
        app(SettingsStorage::class)->save('mascot', ['enabled' => false]);
        noteTaker();
    }],
]);

it('keeps the notes when they are switched off, and gives them back when they are on again', function (): void {
    noteTaker();
    saveNote('Keep me')->assertOk();

    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => ['notes']])->assertOk();
    $this->getJson(NOTES_URL.'/index')->assertNotFound();
    expect(MascotNote::query()->count())->toBe(1);

    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => []])->assertOk();
    $this->getJson(NOTES_URL.'/index')->assertOk()->assertJsonPath('payload.notes.0.title', 'Keep me');
});

it('lists the reaction among those a person can switch off', function (): void {
    noteTaker();

    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => ['notes', 'poke']])
        ->assertOk()
        ->assertJsonPath('payload.prefs.disabled_reactions', ['poke', 'notes']);
});

it('lets the person\'s own switch be locked by the administrator like any other reaction', function (): void {
    noteTaker();
    app(SettingsStorage::class)->save('mascot', ['lock_user_prefs' => true]);

    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => ['notes']])->assertStatus(403);
    $this->getJson(NOTES_URL.'/index')->assertOk();
});
