<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Support;

/**
 * A text a project gives the mascot in one of three shapes: a translation key, a plain text, or a map of locale to
 * text. The menu items and the hints read it the same way.
 */
final class LocalizedText
{
    /**
     * The usable entries of a map: a locale as the key, a text that is not blank as the value.
     *
     * @param  array<mixed>  $value
     * @return array<string, string>
     */
    public static function map(array $value): array
    {
        $out = [];
        foreach ($value as $locale => $text) {
            if (is_string($locale) && is_string($text) && trim($text) !== '') {
                $out[$locale] = $text;
            }
        }

        return $out;
    }

    /**
     * The text for every language the browser may ask for.
     *
     * @param  string|array<mixed>  $label
     * @param  list<string>  $locales
     * @return array<string, string>
     */
    public static function forLocales(string|array $label, array $locales): array
    {
        if (is_array($label)) {
            return self::map($label);
        }

        $out = [];
        foreach ($locales as $locale) {
            // A missing translation returns the key itself, so a plain text works as it is.
            $text = trans($label, [], $locale);
            if (is_string($text) && $text !== '') {
                $out[$locale] = $text;
            }
        }

        return $out !== [] ? $out : ['en' => $label];
    }

    /**
     * The text of one language: the locale itself, its language without the region, English, then whatever there is.
     *
     * @param  array<string, string>  $texts
     */
    public static function pick(array $texts, string $locale): string
    {
        $language = explode('-', str_replace('_', '-', $locale))[0];

        return $texts[$locale] ?? $texts[$language] ?? $texts['en'] ?? (array_values($texts)[0] ?? '');
    }
}
