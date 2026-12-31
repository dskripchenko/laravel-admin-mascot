<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Illuminate\Database\Eloquent\Model;

beforeEach(function (): void {
    $this->travelTo(now()->setTime(12, 0));
});

/** A note of the person that is due (or will be, `$seconds` from now), written straight to the table. */
function dueNote(Model $me, string $text, int $seconds = -60, bool $handedOver = false): int
{
    return MascotNote::query()->create([
        'owner_type' => $me->getMorphClass(), 'owner_id' => MascotNote::ownerKey($me), 'panel' => 'admin', 'body' => $text,
        'remind_at' => now()->addSeconds($seconds), 'reminded_at' => $handedOver ? now() : null,
    ])->id;
}

it('hands a due reminder over once, with its title', function (): void {
    $me = noteTaker();
    $id = dueNote($me, "Standup\nroom 4");

    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertOk()->assertExactJson([
        'success' => true, 'payload' => ['claimed' => [['id' => $id, 'title' => 'Standup']]],
    ]);
    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertOk()->assertJsonPath('payload.claimed', []);
    expect(MascotNote::query()->findOrFail($id)->reminded_at)->not->toBeNull();
});

it('hands over only the reminders that are due, the person\'s own and not handed over yet', function (): void {
    $me = noteTaker();
    $due = dueNote($me, 'Due');
    $early = dueNote($me, 'In the future', 3600);
    $done = dueNote($me, 'Done', -120, true);
    $plain = MascotNote::query()->create(['owner_type' => $me->getMorphClass(), 'owner_id' => MascotNote::ownerKey($me), 'panel' => 'admin', 'body' => 'None'])->id;

    $this->postJson(NOTES_URL.'/claim', ['ids' => [$due, $early, $done, $plain, 987654]])
        ->assertOk()
        ->assertJsonPath('payload.claimed', [['id' => $due, 'title' => 'Due']]);
    expect(MascotNote::query()->findOrFail($early)->reminded_at)->toBeNull()
        ->and(MascotNote::query()->findOrFail($plain)->reminded_at)->toBeNull();
});

it('allows a moment before the time, for a clock that runs a little ahead, and no more', function (): void {
    $me = noteTaker();
    $near = dueNote($me, 'Two seconds', 2);
    $far = dueNote($me, 'Three seconds', 3);

    $this->postJson(NOTES_URL.'/claim', ['ids' => [$near, $far]])->assertOk()->assertJsonPath('payload.claimed', [['id' => $near, 'title' => 'Two seconds']]);
});

it('hands several reminders over at once, the oldest first', function (): void {
    $me = noteTaker();
    $second = dueNote($me, 'Second', -60);
    $first = dueNote($me, 'First', -600);

    $this->postJson(NOTES_URL.'/claim', ['ids' => [$second, $first]])->assertOk()->assertJsonPath('payload.claimed', [
        ['id' => $first, 'title' => 'First'], ['id' => $second, 'title' => 'Second'],
    ]);
});

it('gives each reminder to the first of two requests and nothing to the second', function (): void {
    $me = noteTaker();
    $ids = [dueNote($me, 'One'), dueNote($me, 'Two')];

    $first = $this->postJson(NOTES_URL.'/claim', ['ids' => $ids])->json('payload.claimed');
    $second = $this->postJson(NOTES_URL.'/claim', ['ids' => $ids])->json('payload.claimed');

    expect($first)->toHaveCount(2)->and($second)->toBe([]);
});

it('refuses a list of identifiers that is empty, too long or not a list', function (mixed $ids): void {
    noteTaker();

    $this->postJson(NOTES_URL.'/claim', ['ids' => $ids])->assertStatus(422)->assertJsonPath('payload.errorKey', 'invalid');
})->with([
    'missing' => [null],
    'empty' => [[]],
    'not numbers' => [['a', 'b']],
    'a number' => [5],
    'twenty-one' => [range(1, 21)],
]);

it('shows the handed-over reminders in the list as reminded', function (): void {
    $me = noteTaker();
    $id = dueNote($me, 'Past', -60, true);

    $this->getJson(NOTES_URL.'/index')->assertJsonPath('payload.notes.0.id', $id)->assertJsonPath('payload.notes.0.reminded', true);
});
