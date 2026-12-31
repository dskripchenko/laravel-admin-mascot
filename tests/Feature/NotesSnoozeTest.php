<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;

beforeEach(function (): void {
    $this->travelTo(now()->setTime(12, 0));
});

/** A note whose reminder has been handed over. */
function handedOverNote(): int
{
    $id = saveNote('Standup', noteTime('+5 minutes'))->json('payload.note.id');
    test()->travel(6)->minutes();
    test()->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertJsonCount(1, 'payload.claimed');

    return $id;
}

it('puts the reminder off and lets it work again', function (): void {
    noteTaker();
    $id = handedOverNote();

    $this->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => noteTime('+10 minutes')])
        ->assertOk()
        ->assertJsonPath('payload.note.remind_at', noteTime('+10 minutes'))
        ->assertJsonPath('payload.note.reminded', false);
    expect(MascotNote::query()->findOrFail($id)->reminded_at)->toBeNull();
    $this->getJson(NOTES_URL.'/due')->assertJsonPath('payload.reminders', [['id' => $id, 'at' => noteTime('+10 minutes')]]);

    $this->travel(11)->minutes();
    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertJsonCount(1, 'payload.claimed');
});

it('takes a time up to three days ahead', function (): void {
    noteTaker();
    $id = handedOverNote();

    $this->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => noteTime('+3 days')])->assertOk();
});

it('refuses a time in the past or more than three days ahead, and keeps the reminder as it was', function (string $modify, string $key): void {
    noteTaker();
    $id = handedOverNote();

    $this->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => noteTime($modify)])->assertStatus(422)->assertJsonPath('payload.errorKey', $key);
    expect(MascotNote::query()->findOrFail($id)->reminded_at)->not->toBeNull();
})->with([
    'in the past' => ['-1 minute', 'remind_in_past'],
    'three days and a minute' => ['+3 days +1 minute', 'remind_too_far'],
    'a month' => ['+30 days', 'remind_too_far'],
]);

it('refuses a time that is missing or is not a moment', function (mixed $at): void {
    noteTaker();
    $id = handedOverNote();

    $this->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => $at])->assertStatus(422)->assertJsonPath('payload.errorKey', 'remind_invalid');
})->with(['missing' => [null], 'words' => ['tomorrow'], 'no offset' => ['2027-01-20T09:00:00']]);

it('answers 404 for a note that is not there', function (): void {
    noteTaker();

    $this->postJson(NOTES_URL.'/snooze', ['id' => 987654, 'at' => noteTime('+1 hour')])->assertNotFound();
    $this->postJson(NOTES_URL.'/snooze', ['at' => noteTime('+1 hour')])->assertNotFound();
});
