<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Switch
    |--------------------------------------------------------------------------
    | With false the plugin ships nothing to the browser: no script, no config.
    */
    'enabled' => (bool) env('ADMIN_MASCOT_ENABLED', true),

    /*
    |--------------------------------------------------------------------------
    | Where the character sits and how big it is
    |--------------------------------------------------------------------------
    | corner: bottom-right, bottom-left, top-right or top-left.
    | size: s, m or l.
    */
    'corner' => 'bottom-right',
    'size' => 'm',

    /*
    |--------------------------------------------------------------------------
    | The sign-in page and the quiet mode
    |--------------------------------------------------------------------------
    | show_on_login: whether the mascot is there before a person has signed in.
    | quiet: no bubbles with phrases for anyone; the character still reacts.
    */
    'show_on_login' => false,
    'quiet' => false,

    /*
    |--------------------------------------------------------------------------
    | Thresholds, in milliseconds
    |--------------------------------------------------------------------------
    */
    'thresholds' => [
        'thinking_ms' => 1200,
        'long_wait_ms' => 8000,
        'sleep_ms' => 300000,
    ],

    /*
    |--------------------------------------------------------------------------
    | Languages of the phrases sent to the browser
    |--------------------------------------------------------------------------
    | The browser picks by the panel's current language and falls back to en.
    */
    'locales' => ['en', 'ru'],
];
