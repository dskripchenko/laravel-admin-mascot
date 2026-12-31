<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Support\PhraseBook;

/** @return list<string> */
function notesPlaceholdersOf(string $text): array
{
    preg_match_all('/:([a-z_]+)/i', $text, $found);
    sort($found[1]);

    return $found[1];
}

/** @return array<string, string> The words of the notes card in a language, flat. */
function notesWordsOf(string $locale): array
{
    /** @var array<string, string> $words */
    $words = PhraseBook::flatten(require dirname(__DIR__, 2)."/resources/lang/{$locale}/notes.php");

    return $words;
}

it('has the same words in every language', function (string $locale): void {
    expect(array_keys(notesWordsOf($locale)))->toEqualCanonicalizing(array_keys(notesWordsOf('en')));
})->with(['ru', 'de', 'zh']);

it('has no empty word, and the same placeholders as the English one', function (string $locale): void {
    foreach (notesWordsOf($locale) as $key => $text) {
        expect(trim($text))->not->toBe('', "{$locale}: {$key}");
        expect(notesPlaceholdersOf($text))->toBe(notesPlaceholdersOf(notesWordsOf('en')[$key]), "{$locale}: {$key}");
    }
})->with(['ru', 'de', 'zh']);

it('uses only the placeholders the card fills in', function (): void {
    foreach (notesWordsOf('en') as $key => $text) {
        expect(array_diff(notesPlaceholdersOf($text), ['n', 'max', 'time']))->toBe([], $key);
    }
});

it('gives every word of the card in the language of the request', function (string $locale): void {
    config(['admin.ui.available_locales' => ['ru', 'en', 'de', 'zh']]);
    noteTaker();

    $texts = $this->getJson(NOTES_URL.'/index', ['X-Admin-Locale' => $locale])->assertOk()->json('payload.texts');

    expect($texts)->toBe(notesWordsOf($locale));
})->with(['en', 'ru', 'de', 'zh']);

it('has the item of the menu in every language', function (string $locale): void {
    expect(PhraseBook::flatten(require dirname(__DIR__, 2)."/resources/lang/{$locale}/mascot.php"))->toHaveKeys(['menu.notes', 'menu.notes-unavailable']);
})->with(['en', 'ru', 'de', 'zh']);
