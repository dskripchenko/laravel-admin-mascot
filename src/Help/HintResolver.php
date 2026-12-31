<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Request;

/**
 * Puts the two sources of help together: a page of the wiki wins, a hint of the code stays as the fallback. Both are
 * asked for every request, and nothing is cached: the wiki changes between page loads, and the access is checked on
 * the server each time, not on what the browser remembers.
 */
final class HintResolver
{
    /** The most keys the browser is told about. */
    public const MAX_KEYS = 200;

    public function __construct(
        private readonly HintRegistry $registry,
        private readonly WikiHints $wiki,
    ) {}

    /**
     * The keys that have a card for the person. Nobody signed in gets none.
     *
     * @return list<string>
     */
    public function keys(?Request $request, ?Authenticatable $user): array
    {
        if ($user === null) {
            return [];
        }

        $keys = array_values(array_unique([
            ...$this->registry->visibleKeys($request),
            ...$this->wiki->keys($user),
        ]));
        sort($keys);

        return array_slice($keys, 0, self::MAX_KEYS);
    }

    /**
     * The card of a key, or null when there is none for this person. "No card" and "not for you" are the same answer.
     *
     * @return array{title: string, text: string, url: string|null, point: string|null}|null
     */
    public function card(string $key, ?Request $request, ?Authenticatable $user): ?array
    {
        if ($user === null || ! MascotHint::isKey($key)) {
            return null;
        }

        $page = $this->wiki->hint($key, $user);
        if ($page !== null) {
            // The wiki gives a text and a link, never an element to point at.
            return [...$page, 'point' => null];
        }

        return $this->registry->visible($key, $request)?->card();
    }
}
