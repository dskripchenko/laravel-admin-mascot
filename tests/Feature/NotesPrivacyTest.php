<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Dskripchenko\Llm\Facades\Llm;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Monolog\Handler\TestHandler;
use Monolog\Logger;

const NOTE_SECRET = 'secret-7391';

/** Runs the whole life of a note: write, remind, snooze, change, delete. Returns what the database was asked. */
function noteLifeQueries(): array
{
    DB::enableQueryLog();
    $id = saveNote('Call about '.NOTE_SECRET."\nbring the papers", noteTime('+5 minutes'))->assertOk()->json('payload.note.id');
    test()->getJson(NOTES_URL.'/index')->assertOk();
    test()->travel(6)->minutes();
    test()->getJson(NOTES_URL.'/due')->assertOk();
    test()->postJson(NOTES_URL.'/claim', ['ids' => [$id]])->assertOk();
    test()->postJson(NOTES_URL.'/snooze', ['id' => $id, 'at' => noteTime('+10 minutes')])->assertOk();
    test()->putJson(NOTES_URL.'/update', ['id' => $id, 'text' => 'Changed '.NOTE_SECRET])->assertOk();
    test()->deleteJson(NOTES_URL.'/destroy', ['id' => $id])->assertOk();

    return DB::getQueryLog();
}

it('writes the text of a note nowhere but into the encrypted column', function (): void {
    noteTaker();

    $bindings = json_encode(array_column(noteLifeQueries(), 'bindings'));

    expect($bindings)->not->toContain(NOTE_SECRET);
});

it('does not put the text into the application log, not even when a request fails', function (): void {
    $handler = new TestHandler;
    // Laravel 11 and 12 bind the creator to the log manager, which a static closure refuses.
    Log::extend('probe', fn (): Logger => new Logger('probe', [$handler]));
    config(['logging.default' => 'probe', 'logging.channels.probe' => ['driver' => 'probe']]);
    noteTaker();

    noteLifeQueries();
    saveNote(str_repeat('a', 400).NOTE_SECRET)->assertStatus(422);

    expect(json_encode(array_map(static fn ($record): array => $record->toArray(), $handler->getRecords())))->not->toContain(NOTE_SECRET);
});

it('keeps the text out of the page, the address of every request and the answer about due reminders', function (): void {
    noteTaker();
    $id = saveNote('Call about '.NOTE_SECRET, noteTime('+5 minutes'))->assertOk()->json('payload.note.id');

    expect(json_encode($this->getJson('/api/admin/system/bootstrap')->json('payload.extensions.mascot')))->not->toContain(NOTE_SECRET);
    expect($this->getJson(NOTES_URL.'/due')->getContent())->not->toContain(NOTE_SECRET);

    $routes = collect(app('router')->getRoutes()->getRoutes())->map(fn ($route): string => $route->uri())->filter(fn (string $uri): bool => str_contains($uri, 'mascot_notes'));
    expect($routes->filter(fn (string $uri): bool => str_contains($uri, '{')))->toBeEmpty();
    expect($id)->toBeInt();
});

it('does not read the notes for the answers of the help or for the sources of the project', function (): void {
    faqSource();
    $fake = Llm::fake(['mascot.help' => 'Within five days.']);
    personWhoAsks();
    saveNote('Call about '.NOTE_SECRET)->assertOk();

    DB::enableQueryLog();
    askQuestion()->assertOk();
    $this->getJson('/api/admin/mascot_help/hint?key=r/clients');

    expect(implode("\n", array_column(DB::getQueryLog(), 'query')))->not->toContain('admin_mascot_notes');
    $fake->assertSentCount(1);
});

it('leaves a note alone in the models of the package apart from its own table', function (): void {
    noteTaker();
    saveNote('Call about '.NOTE_SECRET)->assertOk();

    expect(MascotNote::query()->count())->toBe(1)
        ->and((string) DB::table('admin_mascot_preferences')->count())->toBe('0');
});
