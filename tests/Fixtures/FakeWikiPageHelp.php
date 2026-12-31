<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Fixtures;

use Closure;
use Illuminate\Contracts\Auth\Authenticatable;
use RuntimeException;

/**
 * Stands in for `PageHelp` of dskripchenko/laravel-admin-wiki, so that the help of the wiki can be tested without the
 * wiki as a dependency. It answers the way the service does: the keys and the card of the pages a person may read.
 */
final class FakeWikiPageHelp
{
    /** @var array<string, array{title: string, text: string, url: string, allow?: Closure(Authenticatable): bool}> */
    public static array $pages = [];

    /** @var list<array{title: string, text: string, url: string}> What passages() finds for any question. */
    public static array $passages = [];

    /** @var list<array{question: string, limit: int, user: int|string|null}> */
    public static array $asked = [];

    public static bool $fails = false;

    public static function reset(): void
    {
        self::$pages = [];
        self::$passages = [];
        self::$asked = [];
        self::$fails = false;
    }

    /**
     * @return list<array{title: string, text: string, url: string}>
     */
    public function passages(string $question, ?Authenticatable $user, int $limit = 5): array
    {
        self::guard();
        $id = $user?->getAuthIdentifier();
        self::$asked[] = ['question' => $question, 'limit' => $limit, 'user' => is_int($id) || is_string($id) ? $id : null];

        return $user === null ? [] : array_slice(self::$passages, 0, $limit);
    }

    /**
     * @return list<string>
     */
    public function keys(?Authenticatable $user, int $limit = 200): array
    {
        self::guard();

        $keys = [];
        foreach (self::$pages as $key => $page) {
            if ($user !== null && (! isset($page['allow']) || $page['allow']($user))) {
                $keys[] = $key;
            }
        }
        sort($keys);

        return array_slice($keys, 0, $limit);
    }

    /**
     * @return array{title: string, text: string, url: string}|null
     */
    public function hint(string $key, ?Authenticatable $user): ?array
    {
        self::guard();

        $page = self::$pages[$key] ?? null;
        if ($user === null || $page === null || (isset($page['allow']) && ! $page['allow']($user))) {
            return null;
        }

        return ['title' => $page['title'], 'text' => $page['text'], 'url' => $page['url']];
    }

    private static function guard(): void
    {
        if (self::$fails) {
            throw new RuntimeException('The table of the wiki is missing the help key.');
        }
    }
}
