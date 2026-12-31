<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;

beforeEach(function (): void {
    $this->travelTo(now()->setTime(12, 0));
});

it('keeps the time of a reminder in UTC whatever the offset it came with', function (): void {
    noteTaker();
    $id = saveNote('Call', now()->addHour()->setTimezone('Europe/Moscow')->format('Y-m-d\TH:i:sP'))->assertOk()->json('payload.note.id');

    expect(MascotNote::query()->findOrFail($id)->remind_at?->utc()->format('Y-m-d H:i:s'))->toBe(now()->addHour()->utc()->format('Y-m-d H:i:s'))
        ->and($this->getJson(NOTES_URL.'/index')->json('payload.notes.0.remind_at'))->toBe(noteTime('+1 hour'));
});

it('takes a reminder in the future up to 366 days ahead', function (): void {
    noteTaker();

    saveNote('Soon', noteTime('+1 second'))->assertOk();
    saveNote('Next year', noteTime('+366 days'))->assertOk();
});

it('refuses a reminder that is not in the future or too far ahead', function (string $modify, string $key): void {
    noteTaker();

    saveNote('Call', noteTime($modify))->assertStatus(422)->assertJsonPath('payload.errorKey', $key);
    expect(MascotNote::query()->count())->toBe(0);
})->with([
    'in the past' => ['-1 minute', 'remind_in_past'],
    'right now' => ['+0 seconds', 'remind_in_past'],
    'a year and two days ahead' => ['+367 days', 'remind_too_far'],
]);

it('refuses a time that is not an ISO 8601 moment with an offset', function (mixed $time): void {
    noteTaker();

    $this->postJson(NOTES_URL.'/store', ['text' => 'Call', 'remind_at' => $time])->assertStatus(422)->assertJsonPath('payload.errorKey', 'remind_invalid');
})->with([
    'a date' => ['2027-01-15'],
    'no offset' => ['2027-01-15T10:00:00'],
    'words' => ['tomorrow'],
    'a number' => [1_800_000_000],
    'a list' => [['2027-01-15T10:00:00Z']],
    'a month that is not' => ['2027-13-15T10:00:00Z'],
]);

it('takes the time away when it is cleared', function (): void {
    noteTaker();
    $id = saveNote('Call', noteTime('+1 hour'))->json('payload.note.id');

    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Call', 'remind_at' => null])->assertOk()->assertJsonPath('payload.note.remind_at', null);
    expect(MascotNote::query()->findOrFail($id)->remind_at)->toBeNull();
    $this->getJson(NOTES_URL.'/due')->assertJsonPath('payload.reminders', []);
});

it('starts the reminder afresh when the time changes, and not when it does not', function (): void {
    $me = noteTaker();
    $id = saveNote('Call', noteTime('+10 minutes'))->json('payload.note.id');
    $this->travel(11)->minutes();
    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertJsonCount(1, 'payload.claimed');
    $note = MascotNote::ownedBy($me, 'admin')->findOrFail($id);
    $time = $note->remind_at?->utc()->format('Y-m-d\TH:i:s\Z');

    // The same time, a new text: still handed over.
    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Call later', 'remind_at' => $time])->assertOk()->assertJsonPath('payload.note.reminded', true);
    // No time in the request: the time stays as it is.
    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Call much later'])->assertOk()->assertJsonPath('payload.note.reminded', true);
    expect(MascotNote::query()->findOrFail($id)->reminded_at)->not->toBeNull();

    // A new time: it works again.
    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Call later', 'remind_at' => noteTime('+1 hour')])
        ->assertOk()
        ->assertJsonPath('payload.note.reminded', false);
    expect(MascotNote::query()->findOrFail($id)->reminded_at)->toBeNull();
});

it('refuses a new time that is in the past when a note is changed, and keeps the old one', function (): void {
    noteTaker();
    $id = saveNote('Call', noteTime('+1 hour'))->json('payload.note.id');

    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Call', 'remind_at' => noteTime('-1 hour')])
        ->assertStatus(422)
        ->assertJsonPath('payload.errorKey', 'remind_in_past');
    expect(MascotNote::query()->findOrFail($id)->remind_at?->utc()->format('Y-m-d\TH:i:s\Z'))->toBe(noteTime('+1 hour'));
});

it('tells the times of the reminders that have not been handed over, the nearest first, and no text', function (): void {
    noteTaker();
    $late = saveNote('Late secret text', noteTime('+3 hours'))->json('payload.note.id');
    $soon = saveNote('Soon secret text', noteTime('+30 minutes'))->json('payload.note.id');
    saveNote('No reminder at all')->assertOk();

    $response = $this->getJson(NOTES_URL.'/due')->assertOk();
    expect($response->json('payload.now'))->toBe(noteTime('+0 seconds'))
        ->and($response->json('payload.reminders'))->toBe([['id' => $soon, 'at' => noteTime('+30 minutes')], ['id' => $late, 'at' => noteTime('+3 hours')]])
        ->and($response->getContent())->not->toContain('secret');
});

it('leaves out of the due list the reminders that were handed over', function (): void {
    noteTaker();
    $id = saveNote('Call', noteTime('+10 minutes'))->json('payload.note.id');
    $this->travel(11)->minutes();
    expect($this->getJson(NOTES_URL.'/due')->json('payload.reminders'))->toHaveCount(1);

    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertOk();
    expect($this->getJson(NOTES_URL.'/due')->json('payload.reminders'))->toBe([]);
});
