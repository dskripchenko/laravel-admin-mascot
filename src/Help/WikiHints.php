<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Dskripchenko\LaravelAdminMascot\Support\SafeUrl;
use Dskripchenko\LaravelAdminWiki\Services\PageHelp;
use Illuminate\Contracts\Auth\Authenticatable;
use Throwable;

/**
 * The help written in the wiki (laravel-admin-wiki, `PageHelp`): a page names the screen it explains by its help key.
 * The wiki is not required. Without its service every answer is empty, and the hints of the code work alone. The wiki
 * checks the access of the person (the space and the restrictions of the page) on every call, and so does nothing here
 * keep an answer.
 */
final class WikiHints
{
    /**
     * @param  class-string  $service  The service of the wiki; another class only in a test.
     */
    public function __construct(private readonly string $service = PageHelp::class) {}

    public function available(): bool
    {
        return class_exists($this->service);
    }

    /**
     * The keys the person has a page for. A wiki that fails (the migration of the help key not run yet) is a wiki
     * without help: the panel keeps working.
     *
     * @return list<string>
     */
    public function keys(?Authenticatable $user): array
    {
        if ($user === null || ! $this->available()) {
            return [];
        }

        try {
            $keys = $this->wiki()->keys($user, HintResolver::MAX_KEYS);
        } catch (Throwable $e) {
            report($e);

            return [];
        }

        return array_values(array_filter($keys, MascotHint::isKey(...)));
    }

    /**
     * The card of a page, or null for no page, a page the person may not read, and a wiki that is not there.
     *
     * @return array{title: string, text: string, url: string|null}|null
     */
    public function hint(string $key, ?Authenticatable $user): ?array
    {
        if ($user === null || ! $this->available() || ! MascotHint::isKey($key)) {
            return null;
        }

        try {
            $card = $this->wiki()->hint($key, $user);
        } catch (Throwable $e) {
            report($e);

            return null;
        }

        if ($card === null || trim($card['title']) === '') {
            return null;
        }

        return [
            'title' => self::clip($card['title'], MascotHint::TITLE_MAX),
            'text' => self::clip($card['text'], MascotHint::TEXT_MAX),
            // The same rule as for a link of the code: a card never carries an address the browser must not follow.
            'url' => SafeUrl::isSafe($card['url']) ? $card['url'] : null,
        ];
    }

    /**
     * @return PageHelp
     */
    private function wiki(): object
    {
        // Not a native `PageHelp` type: a test stands another class in for the service (see `$service`).
        /** @var PageHelp $wiki */
        $wiki = app($this->service);

        return $wiki;
    }

    private static function clip(string $text, int $max): string
    {
        $text = trim($text);

        return mb_strlen($text) > $max ? rtrim(mb_substr($text, 0, $max - 1)).'…' : $text;
    }
}
