<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;

it('saves a note and gives it back with its title', function (): void {
    noteTaker();

    saveNote("Buy water\nthe big bottles")
        ->assertOk()
        ->assertJsonPath('payload.note.title', 'Buy water')
        ->assertJsonPath('payload.note.text', "Buy water\nthe big bottles")
        ->assertJsonPath('payload.note.remind_at', null)
        ->assertJsonPath('payload.note.reminded', false)
        ->assertJsonPath('payload.note.unreadable', false);

    $this->getJson(NOTES_URL.'/index')
        ->assertOk()
        ->assertJsonPath('payload.limit', 20)
        ->assertJsonPath('payload.title_max', 60)
        ->assertJsonPath('payload.text_max', 300)
        ->assertJsonCount(1, 'payload.notes');
});

it('takes the notes of the edges of the format and refuses the ones beyond', function (string $text, ?string $key): void {
    noteTaker();

    $response = saveNote($text);
    if ($key === null) {
        $response->assertOk();
        expect(MascotNote::query()->count())->toBe(1);
    } else {
        $response->assertStatus(422)->assertJsonPath('payload.errorKey', $key);
        expect(MascotNote::query()->count())->toBe(0);
    }
})->with([
    'a title of 60 characters' => [str_repeat('a', 60), null],
    'a title of 61 characters' => [str_repeat('a', 61), 'note_title_long'],
    'a note of 300 characters' => [str_repeat('a', 60)."\n".str_repeat('b', 239), null],
    'a note of 301 characters' => [str_repeat('a', 60)."\n".str_repeat('b', 240), 'note_too_long'],
    '60 emoji' => [str_repeat('😀', 60), null],
    'spaces only' => ['   ', 'note_title_empty'],
    'an empty first line' => ["\n\nlater", null],
]);

it('says in the language of the request what is wrong', function (): void {
    noteTaker();

    $this->postJson(NOTES_URL.'/store', ['text' => str_repeat('a', 61)], ['X-Admin-Locale' => 'ru'])
        ->assertStatus(422)
        ->assertJsonPath('payload.message', 'Заголовок (первая строка) длиннее 60 знаков.');
    $this->postJson(NOTES_URL.'/store', ['text' => str_repeat('a', 61)])
        ->assertStatus(422)
        ->assertJsonPath('payload.message', 'The title (the first line) is longer than 60 characters.');
    $this->postJson(NOTES_URL.'/store', ['text' => ' '], ['X-Admin-Locale' => 'ru'])
        ->assertStatus(422)
        ->assertJsonPath('payload.message', 'Первая строка заметки это её заголовок, он не может быть пустым.');
});

it('refuses a text that is not a text', function (mixed $body): void {
    noteTaker();

    $this->postJson(NOTES_URL.'/store', $body)->assertStatus(422)->assertJsonPath('payload.errorKey', 'note_text_invalid');
})->with(['a number' => [['text' => 5]], 'a list' => [['text' => ['a']]]]);

it('takes a missing text for an empty note', function (): void {
    noteTaker();

    $this->postJson(NOTES_URL.'/store', [])->assertStatus(422)->assertJsonPath('payload.errorKey', 'note_title_empty');
});

it('keeps at most 20 notes of a person', function (): void {
    noteTaker();
    foreach (range(1, 20) as $number) {
        saveNote("Note {$number}")->assertOk();
    }

    saveNote('One too many')->assertStatus(422)
        ->assertJsonPath('payload.errorKey', 'notes_limit')
        ->assertJsonPath('payload.message', 'You already have 20 notes. Delete one to add another.');
    expect(MascotNote::query()->count())->toBe(20);

    $first = $this->getJson(NOTES_URL.'/index')->json('payload.notes.0.id');
    $this->deleteJson(NOTES_URL.'/destroy', ['id' => $first])->assertOk();
    saveNote('Now there is room')->assertOk();
});

it('does not count another person\'s notes against the limit', function (): void {
    noteTaker();
    foreach (range(1, 20) as $number) {
        saveNote("Note {$number}")->assertOk();
    }

    anotherNoteTaker();
    saveNote('Mine')->assertOk();
});

it('lists the newest change first', function (): void {
    noteTaker();
    $this->travelTo(now()->setTime(9, 0));
    $first = saveNote('First')->json('payload.note.id');
    $this->travel(5)->minutes();
    $second = saveNote('Second')->json('payload.note.id');
    $this->travel(5)->minutes();
    $this->putJson(NOTES_URL.'/update', ['id' => $first, 'text' => 'First, changed'])->assertOk();

    expect(array_column($this->getJson(NOTES_URL.'/index')->json('payload.notes'), 'title'))->toBe(['First, changed', 'Second']);
    expect($second)->toBeInt();
});

it('changes a note and leaves it unchanged when the new text is not fine', function (): void {
    noteTaker();
    $id = saveNote('Before')->json('payload.note.id');

    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => "After\nmore"])
        ->assertOk()
        ->assertJsonPath('payload.note.title', 'After');
    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => str_repeat('a', 61)])
        ->assertStatus(422)
        ->assertJsonPath('payload.errorKey', 'note_title_long');

    expect(MascotNote::query()->findOrFail($id)->body)->toBe("After\nmore");
});

it('deletes a note', function (): void {
    noteTaker();
    $id = saveNote('Gone soon')->json('payload.note.id');

    $this->deleteJson(NOTES_URL.'/destroy', ['id' => $id])->assertOk()->assertJsonPath('payload.deleted', true);
    expect(MascotNote::query()->count())->toBe(0);
    $this->deleteJson(NOTES_URL.'/destroy', ['id' => $id])->assertNotFound();
});

it('answers 404 for an identifier that is not one', function (mixed $id): void {
    noteTaker();
    saveNote('Mine')->assertOk();

    $this->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'x'])->assertNotFound();
    $this->deleteJson(NOTES_URL.'/destroy', ['id' => $id])->assertNotFound();
    expect(MascotNote::query()->first()?->body)->toBe('Mine');
})->with(['missing' => [null], 'zero' => [0], 'negative' => [-1], 'text' => ['abc'], 'a list' => [[1]], 'unknown' => [987654]]);

it('gives the words of the card and of the reminders in the language of the request', function (): void {
    noteTaker();

    $this->getJson(NOTES_URL.'/index', ['X-Admin-Locale' => 'ru'])
        ->assertOk()
        ->assertJsonPath('payload.texts.title', 'Заметки')
        ->assertJsonPath('payload.texts.reminder.title', null)
        ->assertJsonPath('payload.texts', fn ($texts) => ($texts['reminder.title'] ?? null) === 'Напоминание');
    $this->getJson(NOTES_URL.'/due')->assertOk()->assertJsonPath('payload.texts', fn ($texts) => ($texts['missed.text'] ?? null) === 'Reminders missed: :n');
});
