<?php

declare(strict_types=1);

// The remarks of the character (grumble.*) are not here yet: they come after a native speaker has read them, and until then the lively profile works as the calm one.
return [
    'welcome' => [
        'Hallo, :name',
        'Willkommen zurück, :name',
        'Schön, Sie zu sehen, :name',
    ],
    'long-wait' => [
        'Ich arbeite noch daran',
        'Noch einen Moment',
        'Einen Augenblick, es läuft noch',
    ],
    'error' => 'Etwas ist schiefgegangen',
    'danger' => 'Bitte vor dem Bestätigen noch einmal prüfen',
    'hint' => [
        'search' => 'Mit :key suchen. Klicken Sie mich für das Menü',
    ],
    'notification' => 'Neue Benachrichtigung',
    'concern' => 'In der oberen Leiste gibt es eine Warnung',
    'menu' => [
        'open' => 'Menü des Maskottchens',
        'pause' => 'Animation pausieren',
        'quiet' => 'Ruhemodus',
        'dnd-hour' => 'Eine Stunde nicht stören',
        'dnd-day' => 'Bis zum Tagesende nicht stören',
        'hide' => 'Ausblenden',
        'show' => 'Maskottchen anzeigen',
        'settings' => 'Einstellungen',
        'hint' => 'Hinweis zu dieser Seite',
        'ask' => 'Frage stellen',
        'search' => 'Suche',
        'support' => 'Support kontaktieren',
    ],
    'help' => [
        'more' => 'Mehr',
        'close' => 'Schließen',
        'none' => 'Für diese Seite gibt es keinen Hinweis',
        'support-title' => 'Support kontaktieren',
        'support-text' => 'Diese Angaben können Ihrer Nachricht beiliegen:',
        'screen' => 'Seite',
        'language' => 'Sprache',
        'version' => 'Panel-Version',
        'attach' => 'Anhängen und weiter',
        'plain' => 'Ohne Angaben',
        'subject' => 'Frage zum Admin-Panel',
    ],
    'ask' => [
        'title' => 'Frage stellen',
        'label' => 'Ihre Frage',
        'placeholder' => 'Zum Beispiel: Wie lege ich einen Kunden an?',
        'send' => 'Senden',
        'sending' => 'Antwort wird gesucht...',
        'privacy' => 'Ihre Frage und Auszüge der Dokumentation gehen an das Sprachmodell dieses Panels. Geben Sie keine persönlichen Daten ein.',
        'note' => 'Ein Modell hat diese Antwort geschrieben. Prüfen Sie sie anhand der Quelle.',
        'sources' => 'Quellen',
        'none' => 'Die Dokumentation enthält dazu keine Antwort.',
        'unavailable' => 'Antworten ist gerade nicht möglich.',
        'limit' => 'Zu viele Fragen, bitte später erneut versuchen.',
    ],
    'lens' => [
        'line' => 'Das hat :total gedauert. Der Server antwortete in :server: :parts',
        'short' => 'Das hat :total gedauert, der Server antwortete in :server',
        'db' => 'Datenbank :time',
        'db-count' => 'Datenbank :time, Abfragen: :count',
        'http' => 'ausgehende Aufrufe :time',
        'seconds' => ':n s',
        'millis' => ':n ms',
    ],
];
