<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

/**
 * The character profiles of the mascot, from the quietest to the liveliest:
 * `plain` behaves as 1.0 did, `calm` adds the idle life and the variants of
 * the phrases, `lively` adds the remarks. The same ids live in
 * resources/ts/Director.ts; a test keeps the two lists equal.
 */
final class Personality
{
    /** @var list<string> */
    public const ALL = ['plain', 'calm', 'lively'];

    public const DEFAULT = 'lively';

    /**
     * The id and the label of every profile, as source strings: the panel
     * translates them when it serializes a form.
     *
     * @return array<string, string>
     */
    public static function options(): array
    {
        return [
            'plain' => 'Plain: as before, no idle life and no remarks',
            'calm' => 'Calm: idle life and varied phrases',
            'lively' => 'Lively: also remarks while waiting, on waking and on clicks',
        ];
    }

    /**
     * The profile as a known id, or the default when it is none.
     */
    public static function normalize(mixed $value): string
    {
        return is_string($value) && in_array($value, self::ALL, true) ? $value : self::DEFAULT;
    }

    /**
     * The profile, no livelier than the ceiling.
     */
    public static function cap(mixed $value, string $ceiling): string
    {
        $profile = self::normalize($value);

        return self::rank($profile) > self::rank($ceiling) ? $ceiling : $profile;
    }

    /**
     * The profiles up to and including the ceiling.
     *
     * @return list<string>
     */
    public static function upTo(string $ceiling): array
    {
        return array_values(array_filter(
            self::ALL,
            static fn (string $id): bool => self::rank($id) <= self::rank($ceiling),
        ));
    }

    private static function rank(string $profile): int
    {
        $rank = array_search($profile, self::ALL, true);

        return $rank === false ? count(self::ALL) - 1 : $rank;
    }
}
