<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Dskripchenko\LaravelAdminMascot\Support\SafeUrl;

/**
 * An excerpt of the documentation that a source gives for a question: where it comes from (a title and, if it has
 * one, an address) and the text the language model may answer from.
 *
 * The title and the text are plain text. They are cut to a length the model and the card can carry, and control
 * characters are dropped. An excerpt with an address that is not a path of the site or an http(s) address (SafeUrl)
 * is not used at all: a source that hands out such an address is not trusted with the rest of the excerpt either.
 */
final readonly class Passage
{
    public const TITLE_MAX = 120;

    public const TEXT_MAX = 1200;

    public string $title;

    public string $text;

    public ?string $url;

    public function __construct(string $title, string $text, ?string $url = null)
    {
        $this->title = self::clip(self::line($title), self::TITLE_MAX);
        $this->text = self::clip(self::clean($text), self::TEXT_MAX);
        $this->url = $url === null || $url === '' ? null : $url;
    }

    /**
     * What a source returned as an excerpt: a Passage, or an array with `title`, `text` and optionally `url`. Null for
     * anything else, for an excerpt without a title or a text, and for an address the mascot would not follow.
     */
    public static function from(mixed $item): ?self
    {
        if (is_array($item)) {
            $title = $item['title'] ?? null;
            $text = $item['text'] ?? null;
            $url = $item['url'] ?? null;
            if (! is_string($title) || ! is_string($text) || ($url !== null && ! is_string($url))) {
                return null;
            }
            $item = new self($title, $text, $url);
        }

        if (! $item instanceof self || $item->title === '' || $item->text === '') {
            return null;
        }

        return $item->url === null || SafeUrl::isSafe($item->url) ? $item : null;
    }

    /** Text with its line breaks, without control characters. */
    public static function clean(string $text): string
    {
        $text = str_replace(["\r\n", "\r"], "\n", mb_scrub($text));
        $text = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text);

        return trim((string) preg_replace("/\n{3,}/", "\n\n", $text));
    }

    public static function clip(string $text, int $max): string
    {
        return mb_strlen($text) > $max ? rtrim(mb_substr($text, 0, $max - 1)).'…' : $text;
    }

    private static function line(string $text): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', self::clean($text)));
    }
}
