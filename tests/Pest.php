<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Tests\MultiPanelTestCase;
use Dskripchenko\LaravelAdminMascot\Tests\TestCase;

pest()->extend(TestCase::class)->in('Feature');
pest()->extend(MultiPanelTestCase::class)->in('Panels');

/**
 * What the settings page of the mascot saves, every field with its default; a test changes the keys it is about.
 *
 * @param  array<string, mixed>  $over
 * @return array<string, mixed>
 */
function settingsValues(array $over = []): array
{
    return [...[
        'enabled' => true,
        'show_on_login' => false,
        'corner' => 'bottom-right',
        'size' => 'm',
        'pack' => 'ball',
        'personality' => 'lively',
        'personality_max' => 'lively',
        'quiet' => false,
        'lock_user_prefs' => false,
        'thinking_ms' => 1200,
        'long_wait_ms' => 8000,
        'sleep_ms' => 300000,
        'disabled_reactions' => [],
    ], ...$over];
}
