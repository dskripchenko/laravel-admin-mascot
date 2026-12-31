---
title: Erste Schritte
audience: developer
status: stable
locale: de
translated_from: en/getting-started.md
translated_at: 2026-12-31
---

# Erste Schritte

`laravel-admin-mascot` setzt ein kleines animiertes Maskottchen in eine Ecke Ihres Panels. Es bemerkt, was im Panel
passiert, reagiert darauf und bleibt dabei im Hintergrund. Im Paket ist eine Figur enthalten.

## Voraussetzungen

- PHP 8.2 bis 8.5
- Laravel 11, 12 oder 13
- `dskripchenko/laravel-admin` ^1.87, das Release mit der Frontend-Erweiterungs-API, die das Paket braucht, mit der
  funktionierenden Seite einer Einstellungsgruppe, auf der die Panel-Einstellungen des Maskottchens bearbeitet werden,
  mit API-Controllern für Plugins, über die die persönlichen Einstellungen laufen, mit der Suche, die ein Plugin
  öffnen kann, für den Menüeintrag „Suche“, und mit der Zeit der Anfragen, die die Linse liest (siehe
  [Roadmap](roadmap.md))
- PostgreSQL für die Tabelle der persönlichen Einstellungen, wie sie auch das Panel selbst verwendet

## Installation

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

Der Service Provider registriert sich selbst und fügt das Plugin dem Panel hinzu. `migrate` legt die Tabelle der
persönlichen Einstellungen (`admin_mascot_preferences`) und die der Notizen (`admin_mascot_notes`) an. `admin:publish`
kopiert drei Dateien, `mascot.js`, `mascot-notes.js` und
`mascot-runtime.js`, nach `public/vendor/admin-mascot`, neben das Bundle des Panels. Einen eigenen Frontend-Build
brauchen Sie nicht: Das Maskottchen funktioniert mit dem vorgebauten Bundle des Panels und auch mit einem eigenen
Build.

Führen Sie `php artisan admin:publish` nach jedem Update des Pakets erneut aus, damit alle drei Dateien gemeinsam ersetzt
werden.

Um die Standardwerte zu ändern, veröffentlichen Sie die Konfiguration:

```bash
php artisan vendor:publish --tag=admin-mascot-config
```

## Berechtigungen

Geben Sie die Berechtigung `admin.mascot.view` den Rollen, die das Maskottchen sehen sollen, und
`admin.mascot.settings.view` und `admin.mascot.settings.update` den Rollen, die die Einstellungen des Panels öffnen und
ändern dürfen. Sie stehen in der Gruppe „Mascot“ des Rollen-Screens. Siehe
[Konfiguration](configuration.md#berechtigungen).

Wer `admin.mascot.view` nicht hat, bekommt kein Maskottchen, keinen Menüeintrag und kein Skript.

## Was Sie sehen

- Eine kleine Figur in einer Ecke des Fensters, im Panel und, wenn `show_on_login` aktiv ist, auch auf der
  Anmeldeseite. Auf Bildschirmen, die schmaler als 768 px sind, und beim Drucken ist sie ausgeblendet.
- Ein Klick öffnet ein kleines Menü: Pause, Ruhemodus, „Nicht stören“ für eine Stunde oder bis zum Ende des Tages, die
  Einstellungen, Ausblenden. Ihr Projekt kann darüber eigene Einträge hinzufügen
  ([Projekteinträge im Menü](project-menu.md)).
- Wo das Projekt oder sein Wiki eine Hilfe hat, bietet das Menü außerdem „Hinweis zu dieser Seite“, „Suche“ und „Support
  kontaktieren“ und, wenn Sie es einschalten, „Frage stellen“. Sie antworten nur auf Nachfrage ([Hilfe](help.md)).
- Man kann es in eine andere Ecke ziehen. Es setzt sich in die nächste, und die Wahl gilt nur für Sie
  ([Das Maskottchen ziehen](configuration.md#das-maskottchen-ziehen)).
- Eine Begrüßung auf der ersten Seite nach der Anmeldung und ein einmaliger Hinweis auf die Suche mit ⌘K (anderswo
  Strg+K).
- Reaktionen auf die Ereignisse aus [Konzepte](concepts.md#worauf-es-reagiert).
- Kleine Bewegungen im Ruhezustand und hin und wieder eine kurze Bemerkung in einem ruhigen Moment (beim Warten, beim
  Aufwachen, bei Klicks). Das ist das Standardprofil `lively`, siehe [Konzepte](concepts.md#charakter). Sonst nichts.
- Ein Eintrag „Mascot“ in der Seitennavigation: die persönlichen Einstellungen
  ([Konfiguration](configuration.md#persönliche-einstellungen)).
- Ein Menüeintrag „Notizen“ (1.7): kurze Notizen, die nur ihre Autorin oder ihr Autor lesen kann, mit Erinnerungen, die
  kommen, solange das Panel geöffnet ist ([Persönliche Notizen](notes.md)).

## Ausschalten

- **Eine Person:** das Menü, dann Ausblenden. In der Ecke bleibt ein kleiner Button, der das Maskottchen zurückholt.
  Nach einem Neuladen holt eine Person, die es auf dem Server ausgeblendet hat, es auf dem Screen „Mascot“ zurück. Ein
  ausgeblendetes Maskottchen lädt nur den kleinen Loader.
- **Ein Administrator:** `'enabled' => false` in `config/admin-mascot.php` für alle, die Einstellung „Maskottchen
  anzeigen“ auf der Einstellungsseite des Panels oder `panels.<id>.enabled` für ein einzelnes Panel. Ein `false` in
  der Konfigurationsdatei lässt sich auf der Einstellungsseite nicht wieder einschalten.
- **Nur die Bemerkungen und die Bewegungen:** das Profil. `'personality' => 'plain'` in `config/admin-mascot.php` gibt die
  Ruhe von 1.0 zurück, `calm` behält die Bewegungen und lässt die Bemerkungen weg. Siehe
  [Konfiguration](configuration.md#charakter).

## Weiter

- [Konzepte](concepts.md): worauf es reagiert und was es nie tut
- [Konfiguration](configuration.md): die Ebenen der Einstellungen, die Schlüssel, die Berechtigungen, mehrere Panels
- [Projekteinträge im Menü](project-menu.md): eigene Links und Aktionen im Menü des Maskottchens
- [Hilfe](help.md): Hinweise für Seiten, die Suche und der Weg zu Ihrem Support
- [Persönliche Notizen](notes.md): Notizen mit Erinnerungen, der Schlüssel der Anwendung und Ihre Protokolle
- [Datenschutz und Sicherheit](privacy.md): was das Maskottchen sehen kann und was nicht
- [Eine eigene Figur](packs.md): ein Pack aus SVG- und CSS-Dateien und wie man es prüft
