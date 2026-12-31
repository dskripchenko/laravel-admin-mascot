<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\DB;

afterEach(function (): void {
    Model::encryptUsing(null);
});

/** The key the application runs with, as the bytes the encrypter wants. */
function applicationKey(): string
{
    return base64_decode(substr((string) config('app.key'), 7), true) ?: '';
}

it('keeps the text encrypted and the time open', function (): void {
    noteTaker();
    saveNote('Call the bank about the card', '2027-03-01T15:30:00Z')->assertOk();

    $row = DB::table('admin_mascot_notes')->first();
    expect($row->body)->not->toContain('bank')->and($row->body)->not->toBe('Call the bank about the card');
    expect(str_replace(' ', 'T', substr((string) $row->remind_at, 0, 19)))->toBe('2027-03-01T15:30:00');
    expect(MascotNote::query()->first()?->body)->toBe('Call the bank about the card');
});

it('lists a note that cannot be read as unreadable, and lets it be deleted', function (): void {
    noteTaker();
    $broken = saveNote('Will be lost')->json('payload.note.id');
    Model::encryptUsing(new Encrypter(random_bytes(32), (string) config('app.cipher')));
    // Written with the new key, the other way round: this one reads fine, the first one does not.
    $fine = saveNote('Still here')->json('payload.note.id');

    $notes = collect($this->getJson(NOTES_URL.'/index')->assertOk()->json('payload.notes'))->keyBy('id');
    expect($notes[$broken])->toMatchArray(['title' => null, 'text' => null, 'unreadable' => true])
        ->and($notes[$fine])->toMatchArray(['title' => 'Still here', 'unreadable' => false]);

    $this->deleteJson(NOTES_URL.'/destroy', ['id' => $broken])->assertOk();
    expect(MascotNote::query()->count())->toBe(1);
});

it('reads the note again when the old key is among the previous keys', function (): void {
    noteTaker();
    $id = saveNote('Back again')->json('payload.note.id');

    $encrypter = new Encrypter(random_bytes(32), (string) config('app.cipher'));
    Model::encryptUsing($encrypter);
    $this->getJson(NOTES_URL.'/index')->assertJsonPath('payload.notes.0.unreadable', true);

    $encrypter->previousKeys([applicationKey()]);
    $this->getJson(NOTES_URL.'/index')
        ->assertJsonPath('payload.notes.0.id', $id)
        ->assertJsonPath('payload.notes.0.title', 'Back again')
        ->assertJsonPath('payload.notes.0.unreadable', false);
});

it('hands over a reminder whose text cannot be read with no title', function (): void {
    noteTaker();
    $this->travelTo(now()->startOfMinute());
    $id = saveNote('Unreadable soon', noteTime('+5 minutes'))->json('payload.note.id');
    Model::encryptUsing(new Encrypter(random_bytes(32), (string) config('app.cipher')));
    $this->travel(6)->minutes();

    $this->postJson(NOTES_URL.'/claim', ['ids' => [$id]])
        ->assertOk()
        ->assertJsonPath('payload.claimed', [['id' => $id, 'title' => null]]);
});
