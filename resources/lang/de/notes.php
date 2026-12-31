<?php

declare(strict_types=1);

// The words of the notes card and of the reminders (ADR-010). They travel with the answers of the notes API in the
// language of the request, so no page carries them. The placeholders :n, :max and :time are filled in by the browser.

return [
    'title' => 'Notizen',
    'new' => 'Neue Notiz',
    'empty' => 'Noch keine Notizen',
    'nothing_found' => 'Nichts gefunden',
    'filter' => 'Notizen durchsuchen',
    'list' => 'Ihre Notizen',
    'text' => 'Notiz',
    'text_hint' => 'Die erste Zeile ist der Titel. Bitte keine Passwörter hier speichern.',
    'counter' => ':n von :max Zeichen',
    'count' => ':n von :max Notizen',
    'remind' => 'Erinnern',
    'remind_clear' => 'Erinnerung entfernen',
    'remind_at' => 'Erinnerung: :time',
    'time_passed' => 'Die Zeit ist vorbei',
    'save' => 'Speichern',
    'cancel' => 'Abbrechen',
    'delete' => 'Löschen',
    'delete_confirm' => 'Diese Notiz löschen?',
    'close' => 'Schließen',
    'unreadable' => 'Diese Notiz lässt sich nicht lesen: Der Anwendungsschlüssel hat sich geändert.',
    'footer' => 'Erinnerungen funktionieren, solange das Panel geöffnet ist.',
    'reminder' => [
        'title' => 'Erinnerung',
        'snooze_10' => 'In 10 Minuten',
        'snooze_hour' => 'In einer Stunde',
        'snooze_tomorrow' => 'Bis morgen',
        'open' => 'Notiz öffnen',
        'close' => 'Schließen',
    ],
    'missed' => [
        'text' => 'Verpasste Erinnerungen: :n',
        'open' => 'Notizen öffnen',
        'close' => 'Schließen',
    ],
    'error' => [
        'save' => 'Die Notiz konnte nicht gespeichert werden.',
        'load' => 'Die Notizen konnten nicht geladen werden.',
        'throttle' => 'Zu viele Anfragen, bitte später erneut versuchen.',
    ],
];
