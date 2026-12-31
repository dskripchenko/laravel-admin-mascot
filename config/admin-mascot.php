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
    | Character
    |--------------------------------------------------------------------------
    | personality: the profile people get unless they choose their own.
    |   plain  - as in 1.0: no idle life, one phrase per case, no remarks.
    |   calm   - plain, plus idle life (glances, sways, stretches) and varied phrases.
    |   lively - calm, plus remarks while waiting, on waking, on clicks and when quiet mode is switched on.
    | personality_max: the liveliest profile anyone may have. A higher default or a higher personal choice is lowered to it.
    */
    'personality' => 'lively',
    'personality_max' => 'lively',

    /*
    |--------------------------------------------------------------------------
    | Lines about the signals of other packages
    |--------------------------------------------------------------------------
    | signal_phrases: whether the mascot says a line when a notification of the
    | level "warning" arrives ("New notification") and when an indicator of the
    | top bar turns to "error" ("There is a warning in the top bar"). Off by
    | default: the picture reacts, the mascot stays quiet. Quiet mode and the
    | reactions "notifications" and "concern" switch the lines off as well.
    */
    'signal_phrases' => false,

    /*
    |--------------------------------------------------------------------------
    | Remarks about slow requests
    |--------------------------------------------------------------------------
    | lens: the mascot says how long a request took (3 seconds or more) and, when the server tells it in the
    | Server-Timing header, where the time went. Off by default. It is said only to people who have the permission
    | "admin.mascot.lens" and have not switched the reaction "lens" off, and the administrator's settings page can
    | change it.
    */
    'lens' => false,

    /*
    |--------------------------------------------------------------------------
    | Personal notes
    |--------------------------------------------------------------------------
    | notes: the menu has an item "Notes": short notes only their author can read, each with an optional reminder.
    | The text is encrypted with the application key (change APP_KEY without APP_PREVIOUS_KEYS and the notes cannot be
    | read any more) and is never written to a log. Reminders come only while the panel is open. The table is made by
    | the migration of the package: run "php artisan migrate" after an update. A person can switch the notes off for
    | themselves with the reaction "notes" on the "Mascot" screen, and the reaction can be switched off for everyone in
    | "disabled_reactions". With false here the notes are gone for the whole panel; what was written stays in the table.
    */
    'notes' => true,

    /*
    |--------------------------------------------------------------------------
    | The character's look: packs
    |--------------------------------------------------------------------------
    | pack: the id of the pack the panel draws; "ball" is the one that ships with
    | the package. The administrator's settings page can change it.
    | packs: folders of your own packs. A path is one pack (it holds mascot.json)
    | or a folder of packs; a relative path starts at base_path(). Packs that
    | come in Composer packages are found by "extra": {"admin-mascot": {"packs": [...]}}
    | in their composer.json. Check a pack with: php artisan mascot:validate path/to/pack
    |
    |   'packs' => [resource_path('mascot')],
    */
    'pack' => 'ball',
    'packs' => [],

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
    | Personal settings
    |--------------------------------------------------------------------------
    | lock_user_prefs: people cannot change the mascot for themselves. Pause and
    | Hide still work, in their own browser only.
    | disabled_reactions: reactions switched off for everyone (see
    | Dskripchenko\LaravelAdminMascot\Reactions::ALL).
    | throttle: the request limit of a person's calls to the mascot's API, as
    | "attempts,minutes". It is counted apart from the panel's own limit.
    */
    'lock_user_prefs' => false,
    'disabled_reactions' => [],
    'throttle' => '60,1',

    /*
    |--------------------------------------------------------------------------
    | Per-panel overrides
    |--------------------------------------------------------------------------
    | The keys above, set for one panel by its id. The administrator's settings
    | page and a person's own settings come on top of them. "enabled" => false
    | here switches the mascot off for that panel for good.
    |
    |   'panels' => ['client' => ['enabled' => false, 'corner' => 'top-left']],
    */
    'panels' => [],

    /*
    |--------------------------------------------------------------------------
    | The project's items in the mascot's menu
    |--------------------------------------------------------------------------
    | The items themselves are added in code, with Mascot::menu()->add(...).
    | max_items: how many of them a person sees, from 0 (none) to 12. The rest
    | are dropped and the browser's console says how many.
    */
    'menu' => [
        'max_items' => 6,
    ],

    /*
    |--------------------------------------------------------------------------
    | Help
    |--------------------------------------------------------------------------
    | The hints themselves are added in code, with Mascot::hints()->add(...), or written as pages of
    | laravel-admin-wiki that name their screen (a page of the wiki is shown before a hint of the code).
    | search: the menu has an item "Search" that opens the command palette of the panel (Ctrl+K). The item is not
    | there on a panel that cannot open it.
    | support: the item "Contact support". It is a link or a mail address of your own, and nothing goes through a
    | server of the package.
    |   type:   "link" (target is an http(s) address) or "mail" (target is an address of a mailbox).
    |   target: where it leads. {screen}, {locale} and {version} in it are replaced, encoded, with the screen, the
    |           language and the version of the panel, but only when the person agrees to send them.
    |   label:  the text of the item: a translation key, a plain text or a map of language to text. Empty: "Contact support".
    |
    |   'support' => ['type' => 'mail', 'target' => 'support@example.com'],
    |
    | ask: the item "Ask" puts a question to a language model through dskripchenko/laravel-llm, which is a suggested
    | package: install it and give the scenario "mascot.help" a route (without one the route of the purpose "chat"
    | works). The model answers from excerpts that the sources of documentation give for this person (the hint of the
    | screen, the pages of laravel-admin-wiki 0.3.0 and later, what you add with Mascot::sources()) and from nothing
    | else; with no excerpt it is not asked. Off by default and read from this file only. It needs the permission
    | "admin.mascot.ask". The question and the excerpts go to the model of your panel, which may be a cloud one if the
    | administrator of laravel-llm has enabled it, and laravel-llm keeps the bodies of its calls in its log (30 days,
    | or not at all with LLM_LOG_BODIES=false).
    | ask_per_minute, ask_per_day: the questions one person may ask. A value that is not a whole number above zero is
    | the default (5 and 50).
    */
    'help' => [
        'search' => true,
        'ask' => false,
        'ask_per_minute' => 5,
        'ask_per_day' => 50,
        'support' => [
            'type' => null,
            'target' => null,
            'label' => null,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Languages of the phrases sent to the browser
    |--------------------------------------------------------------------------
    | The browser picks by the panel's current language and falls back to en.
    */
    'locales' => ['en', 'ru', 'de', 'zh'],
];
