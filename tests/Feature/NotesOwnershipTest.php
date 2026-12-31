<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Dskripchenko\LaravelAdminMascot\Permissions;

/** A person's two notes, one of them with a reminder that is due, and the id of the note without one. */
function firstPersonsNotes(): array
{
    $me = noteTaker();
    test()->travelTo(now()->startOfMinute());
    $plain = saveNote('Plain note')->json('payload.note.id');
    $due = saveNote('Due note', noteTime('+10 minutes'))->json('payload.note.id');
    test()->travel(11)->minutes();

    return [$me, $plain, $due];
}

it('shows nothing of the first person\'s notes to anybody else', function (array $permissions): void {
    [, $plain, $due] = firstPersonsNotes();
    test()->flushSession();
    $this->actingAsAdmin(permissions: $permissions);

    $this->getJson(NOTES_URL.'/index')->assertOk()->assertJsonPath('payload.notes', []);
    $this->getJson(NOTES_URL.'/due')->assertOk()->assertJsonPath('payload.reminders', []);
    foreach ([$plain, $due] as $id) {
        $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Taken over'])->assertNotFound();
        $this->deleteJson(NOTES_URL.'/destroy', ['id' => $id])->assertNotFound();
        $this->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => noteTime('+1 hour')])->assertNotFound();
    }
    $this->postJson(NOTES_URL.'/claim', ['ids' => [$plain, $due]])->assertOk()->assertJsonPath('payload.claimed', []);

    expect(MascotNote::query()->orderBy('id')->get()->map(fn (MascotNote $note): array => [$note->body, $note->reminded_at])->all())
        ->toBe([['Plain note', null], ['Due note', null]]);
})->with([
    'a person who may see the mascot' => [[Permissions::VIEW]],
    'an administrator of the settings' => [[Permissions::VIEW, Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]],
    'a super administrator' => [['*']],
]);

it('has no way to read another person\'s notes: nothing in the request names the person', function (): void {
    [$me] = firstPersonsNotes();
    $other = anotherNoteTaker();

    $this->getJson(NOTES_URL.'/index?owner_id='.$me->getKey().'&owner_type='.$me->getMorphClass())->assertOk()->assertJsonPath('payload.notes', []);
    $this->postJson(NOTES_URL.'/store', ['text' => 'Mine', 'owner_id' => $me->getKey()])->assertOk();

    expect(MascotNote::query()->where('owner_id', (string) $other->getKey())->count())->toBe(1);
    expect(MascotNote::query()->where('owner_id', (string) $me->getKey())->count())->toBe(2);
});
