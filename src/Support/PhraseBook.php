<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Support;

/**
 * The phrases of a language file as the browser reads them: a flat map from a
 * dotted key to one text or to a list of variants (`welcome`, `grumble.wait`).
 * A list of texts is one phrase with variants, not a group of keys.
 */
final class PhraseBook
{
    /**
     * @param  array<array-key, mixed>  $group
     * @return array<string, string|list<string>>
     */
    public static function flatten(array $group, string $prefix = ''): array
    {
        $out = [];

        foreach ($group as $key => $value) {
            $path = $prefix.$key;

            if (is_string($value)) {
                $out[$path] = $value;
            } elseif (is_array($value) && self::isVariants($value)) {
                $out[$path] = $value;
            } elseif (is_array($value)) {
                $out = [...$out, ...self::flatten($value, $path.'.')];
            }
        }

        return $out;
    }

    /**
     * @param  array<array-key, mixed>  $value
     *
     * @phpstan-assert-if-true list<string> $value
     */
    private static function isVariants(array $value): bool
    {
        if ($value === [] || ! array_is_list($value)) {
            return false;
        }

        foreach ($value as $text) {
            if (! is_string($text)) {
                return false;
            }
        }

        return true;
    }
}
