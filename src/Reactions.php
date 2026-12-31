<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

/**
 * The reactions a person or an administrator can switch off, and the hints a
 * person can have seen. The same ids live in resources/ts/reactions.ts; a test
 * keeps the two lists equal.
 */
final class Reactions
{
    /** @var list<string> */
    public const ALL = [
        'welcome',
        'thinking',
        'long-wait',
        'search',
        'shrug',
        'success',
        'error',
        'danger',
        'privacy',
        'blocked',
        'lost',
        'offline',
        'notifications',
        'concern',
        'lens',
        'life',
        'grumble',
        'poke',
        'seasons',
        'notes',
    ];

    /** @var list<string> */
    public const HINTS = ['search'];

    /**
     * The id and the label of every reaction, as source strings: the panel
     * translates them when it serializes a form.
     *
     * @return array<string, string>
     */
    public static function options(): array
    {
        return [
            'welcome' => 'Greeting after the sign-in',
            'thinking' => 'Thinking during a wait',
            'long-wait' => 'A long wait',
            'search' => 'Search is open',
            'shrug' => 'Nothing found',
            'success' => 'Success',
            'error' => 'Error',
            'danger' => 'A dangerous action to confirm',
            'privacy' => 'A secret field',
            'blocked' => 'No access',
            'lost' => 'Page not found',
            'offline' => 'No connection',
            'notifications' => 'A new notification',
            'concern' => 'A warning in the top bar',
            'lens' => 'Remarks about slow requests',
            'life' => 'Idle life: looks around, stretches',
            'grumble' => 'Remarks while waiting, on waking and in quiet mode',
            'poke' => 'Replies to clicks on the character',
            'seasons' => 'Seasonal looks and holiday remarks',
            'notes' => 'Personal notes and their reminders',
        ];
    }

    /**
     * Keeps the known ids, once each, in the order of ALL.
     *
     * @param  list<string>  $known
     * @return list<string>
     */
    public static function only(mixed $ids, array $known): array
    {
        if (! is_array($ids)) {
            return [];
        }

        return array_values(array_filter($known, static fn (string $id): bool => in_array($id, $ids, true)));
    }
}
