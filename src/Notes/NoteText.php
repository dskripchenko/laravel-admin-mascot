<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Notes;

/**
 * What a note may say (NTE-02): one text, its first line is the title (not empty, up to 60 characters), the whole
 * note is up to 300 characters, and a person keeps at most 20 notes in a panel. A character is a Unicode code point;
 * a line break counts as one.
 */
final class NoteText
{
    public const TITLE_MAX = 60;

    public const TEXT_MAX = 300;

    public const LIMIT = 20;

    /**
     * The text as it is kept: line breaks are `\n`, control characters (but not the tab and the line break) are
     * gone, the edges are trimmed. Null for something that is not a text in UTF-8.
     */
    public static function normalize(mixed $text): ?string
    {
        // The framework turns a blank field into null before the controller sees it: that is an empty note.
        if ($text === null) {
            return '';
        }
        if (! is_string($text) || ! mb_check_encoding($text, 'UTF-8')) {
            return null;
        }

        $text = preg_replace('/[^\P{Cc}\n\t]/u', '', str_replace(["\r\n", "\r"], "\n", $text));

        return $text === null ? null : trim($text);
    }

    /** The first line of a text that is already normalized. */
    public static function title(string $text): string
    {
        $newline = strpos($text, "\n");

        return trim($newline === false ? $text : substr($text, 0, $newline));
    }

    /**
     * The key of what is wrong with a normalized text, or null when it is fine.
     */
    public static function problem(?string $text): ?string
    {
        if ($text === null) {
            return 'note_text_invalid';
        }

        $title = self::title($text);
        if ($title === '') {
            return 'note_title_empty';
        }
        if (mb_strlen($title) > self::TITLE_MAX) {
            return 'note_title_long';
        }

        return mb_strlen($text) > self::TEXT_MAX ? 'note_too_long' : null;
    }
}
