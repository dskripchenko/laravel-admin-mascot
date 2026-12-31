<?php

declare(strict_types=1);

// The words of the notes card and of the reminders (ADR-010). They travel with the answers of the notes API in the
// language of the request, so no page carries them. The placeholders :n, :max and :time are filled in by the browser.

return [
    'title' => 'Notes',
    'new' => 'New note',
    'empty' => 'No notes yet',
    'nothing_found' => 'Nothing found',
    'filter' => 'Search the notes',
    'list' => 'Your notes',
    'text' => 'Note',
    'text_hint' => 'The first line is the title. Please do not keep passwords here.',
    'counter' => ':n of :max characters',
    'count' => ':n of :max notes',
    'remind' => 'Remind me',
    'remind_clear' => 'Clear the reminder',
    'remind_at' => 'Reminder: :time',
    'time_passed' => 'The time has passed',
    'save' => 'Save',
    'cancel' => 'Cancel',
    'delete' => 'Delete',
    'delete_confirm' => 'Delete this note?',
    'close' => 'Close',
    'unreadable' => 'This note cannot be read: the application key has changed.',
    'footer' => 'Reminders work while the panel is open.',
    'reminder' => [
        'title' => 'Reminder',
        'snooze_10' => 'In 10 minutes',
        'snooze_hour' => 'In an hour',
        'snooze_tomorrow' => 'Until tomorrow',
        'open' => 'Open the note',
        'close' => 'Close',
    ],
    'missed' => [
        'text' => 'Reminders missed: :n',
        'open' => 'Open the notes',
        'close' => 'Close',
    ],
    'error' => [
        'save' => 'Could not save the note.',
        'load' => 'Could not load the notes.',
        'throttle' => 'Too many requests, try again later.',
    ],
];
