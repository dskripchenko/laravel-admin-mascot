<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Notes\NoteText;

it('counts the characters of a text, not its bytes', function (): void {
    expect(NoteText::problem(str_repeat('😀', 60)))->toBeNull()
        ->and(NoteText::problem(str_repeat('😀', 61)))->toBe('note_title_long')
        ->and(NoteText::problem(str_repeat('я', 60)."\n".str_repeat('ж', 239)))->toBeNull()
        ->and(NoteText::problem(str_repeat('я', 60)."\n".str_repeat('ж', 240)))->toBe('note_too_long');
});

it('takes the first line as the title and limits it to 60 characters', function (): void {
    expect(NoteText::title("Buy water\nthe big bottles"))->toBe('Buy water')
        ->and(NoteText::problem(str_repeat('a', 60)))->toBeNull()
        ->and(NoteText::problem(str_repeat('a', 61)))->toBe('note_title_long')
        ->and(NoteText::problem(str_repeat('a', 60)."\nmore"))->toBeNull();
});

it('limits the whole note to 300 characters, a line break counting as one', function (): void {
    expect(NoteText::problem('t'."\n".str_repeat('a', 298)))->toBeNull()
        ->and(NoteText::problem('t'."\n".str_repeat('a', 299)))->toBe('note_too_long');
});

it('refuses a note without a title', function (?string $text): void {
    expect(NoteText::problem(NoteText::normalize($text)))->toBe('note_title_empty');
})->with(['null' => [null], 'empty' => [''], 'spaces' => ['   '], 'line breaks' => ["\n\n"], 'tabs' => ["\t \t"]]);

it('refuses what is not a text', function (mixed $value): void {
    expect(NoteText::problem(NoteText::normalize($value)))->toBe('note_text_invalid');
})->with(['a number' => [12], 'an array' => [['a']], 'broken UTF-8' => ["caf\xE9"]]);

it('brings the line breaks to one form, trims the edges and drops control characters', function (): void {
    expect(NoteText::normalize("  one\r\ntwo\rthree  "))->toBe("one\ntwo\nthree")
        ->and(NoteText::normalize("a\x00b\x07c\td"))->toBe("abc\td");
});
