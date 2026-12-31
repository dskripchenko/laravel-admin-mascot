<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Support;

/**
 * The one rule for an address the mascot is given by a project: an absolute path of the site or an http(s) address,
 * never a script, data or protocol-relative URL. A backslash is out everywhere, since a browser reads "/\host" as
 * "//host", and the end is \z, because "$" would let a trailing line break through.
 */
final class SafeUrl
{
    private const PATTERN = '~^(?:https?://[^\x00-\x20\x7F\\\\]+|/(?![/\\\\])[^\x00-\x20\x7F\\\\]*)\z~i';

    public static function isSafe(string $url): bool
    {
        return preg_match(self::PATTERN, $url) === 1;
    }

    /** A path of the site only: it starts with a single slash, and an address with a host is out. */
    public static function isSitePath(string $url): bool
    {
        return str_starts_with($url, '/') && self::isSafe($url);
    }

    /** An http(s) address only, no path of the site. */
    public static function isWebAddress(string $url): bool
    {
        return preg_match('~^https?://~i', $url) === 1 && self::isSafe($url);
    }
}
