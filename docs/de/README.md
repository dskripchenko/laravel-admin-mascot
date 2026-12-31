# dskripchenko/laravel-admin-mascot

> 🌐 [English](../../README.md) · [Русский](../ru/README.md) · **Deutsch** · [中文](../zh/README.md)

Ein animiertes Maskottchen für Panels auf Basis von [`dskripchenko/laravel-admin`](https://github.com/dskripchenko/laravel-admin):
eine kleine Figur, die auf das reagiert, was Personen im Panel tun, nicht im Weg steht und sich vom Administrator und von
jeder Person einstellen lässt.

[![CI](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml/badge.svg)](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml)
[![Packagist](https://img.shields.io/packagist/v/dskripchenko/laravel-admin-mascot)](https://packagist.org/packages/dskripchenko/laravel-admin-mascot)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)

## Installation

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

Geben Sie dann die Berechtigung `admin.mascot.view` den Rollen, die das Maskottchen sehen sollen. Das Paket braucht
`dskripchenko/laravel-admin` ^1.87, das Release mit der Frontend-Erweiterungs-API, API-Controllern für Plugins, einer funktionierenden Seite für
Einstellungsgruppen, einer Suche, die ein Plugin öffnen kann, und der Zeit der Anfragen, die die Linse liest. Mehr dazu: [Erste Schritte](getting-started.md).

## Was es tut

- **Reaktionen.** Es denkt bei langen Anfragen nach, schaut auf die Suchpalette, wird ernst vor einer destruktiven
  Aktion, schließt die Augen, solange ein Geheimnis getippt wird, reagiert auf Erfolg und auf Fehler und schläft ein,
  wenn niemand da ist. Außerdem
  reagiert es auf eine neue Benachrichtigung und trägt ein kleines Abzeichen, solange ein Statusindikator der oberen Leiste eine Warnung oder einen Fehler zeigt.
- **Charakter.** Kleine Bewegungen im Ruhezustand (ein Blick, ein Wiegen, ein Strecken) und kurzes Brummen in ruhigen
  Momenten: beim Warten, beim Aufwachen, bei Klicks. Drei Profile, `plain`, `calm` und `lively`, mit einer Obergrenze
  des Administrators. Standard ist `lively`, und `plain` gibt die Ruhe von 1.0 zurück.
- **Saisonale Looks.** Sechs Looks des eingebauten Balls in der Nähe eines Feiertags (Neujahr, Tag des Programmierers,
  Halloween, 8. März, 23. Februar, 14. Februar) und eine Gratulation am Tag selbst. Nur `lively` zeigt sie, und die
  Reaktion `seasons` schaltet sie ab ([Konzepte](concepts.md#saisonale-looks-und-bemerkungen-an-feiertagen)).
- **Eine eigene Figur.** Ein Pack aus einer SVG- und einer CSS-Datei, geprüft auf dem Server und im Browser, mit
  `php artisan mascot:validate`. Ein anderer Renderer, etwa für Lottie, kommt mit einem Adapter-Paket, für Lottie ist das
  [`laravel-admin-mascot-lottie`](https://github.com/dskripchenko/laravel-admin-mascot-lottie)
  ([Eine eigene Figur](packs.md)).
- **Wo Sie es wollen.** Das Maskottchen lässt sich in jede der vier Ecken ziehen. Die Wahl gilt nur für Sie und folgt
  Ihnen in einen anderen Browser.
- **Standardmäßig leise.** Kein Ton, nimmt nie den Fokus, spricht selten und nie zweimal hintereinander. Jede Person hat
  Pause, Ruhemodus und „Nicht stören“, Administratoren haben eine Richtlinie.
- **Ihre Einträge in seinem Menü.** Ein Projekt fügt dem Menü des Maskottchens in PHP Links und Aktionen hinzu, mit
  Berechtigungen ([Projekteinträge im Menü](project-menu.md)).
- **Hilfe auf Anfrage.** Ein Hinweis zur Seite, auf der die Person gerade ist, die Suche des Panels und ein Weg zu Ihrem
  Support, nur wenn die Person danach fragt. Hinweise werden in PHP geschrieben oder stammen aus Seiten von
  [`laravel-admin-wiki`](https://github.com/dskripchenko/laravel-admin-wiki) ([Hilfe](help.md)).
- **Antworten eines Sprachmodells.** Eine Person tippt eine Frage und erhält eine kurze Antwort aus Ihrer Dokumentation
  und dem Wiki, mit Links zu den Quellen. Aus, bis Sie es einschalten. Es braucht `laravel-llm` und die Berechtigung
  `admin.mascot.ask` und hat Grenzen pro Minute und pro Tag ([Hilfe](help.md#frage-stellen)).
- **Bemerkungen zur Geschwindigkeit.** Nach einer langsamen Anfrage kann das Maskottchen sagen, wie lange sie dauerte
  und wo der Server die Zeit verbracht hat. Standardmäßig aus, zu hören nur für Personen mit der Berechtigung
  `admin.mascot.lens` ([Konzepte](concepts.md#bemerkungen-zur-geschwindigkeit-die-linse)).
- **Persönliche Notizen.** Ein Menüeintrag „Notizen“: kurze Notizen, die nur ihre Autorin oder ihr Autor lesen kann,
  mit dem Schlüssel der Anwendung verschlüsselt, mit einer optionalen Erinnerung, die kommt, solange das Panel geöffnet
  ist. Standardmäßig für alle an, die das Maskottchen sehen, und eine Person oder der Administrator kann sie ausschalten
  ([Persönliche Notizen](notes.md)).
- **Einstellungen auf drei Ebenen.** Die Konfigurationsdatei, die Einstellungsseite des Panels für Administratoren und
  ein Screen „Mascot“ für jede Person. Die persönlichen Einstellungen liegen auf dem Server und folgen der Person in
  einen anderen Browser.
- **Datenschutz von Grund auf.** Die Reaktionen erhalten nur Ereignistypen, nie getippten Text, Suchanfragen,
  Datensätze oder Nachrichten. Keine Telemetrie, keine eigene Anfrage an Dritte. Die Ausnahme ist eine Frage,
  die eine Person in der Karte „Frage stellen“ abschickt: Sie geht an das Modell, zu dem `laravel-llm` sie leitet
  ([Datenschutz](privacy.md#fragen-an-ein-sprachmodell-15)). Der Text einer Notiz geht nur an den Server des Panels
  ([Datenschutz](privacy.md#persönliche-notizen-17)). Die geschlossenen Augen am Passwortfeld sind Dekoration,
  kein Schutz.
- **Barrierefrei.** Beachtet `prefers-reduced-motion`, lässt sich anhalten, ist für Screenreader dekorativ und auf
  schmalen Bildschirmen und beim Drucken ausgeblendet.
- **Leicht.** Ein Loader von 1,5 KB (gzip) entscheidet, ob der Rest gebraucht wird. Die Runtime von 37 KB wird nur für
  eine Person geladen, die das Maskottchen sehen soll, und das Notizen-Modul von 5 KB nur, wenn eine Person die Notizen
  öffnet oder eine Erinnerung wartet. CSS und Web Animations, kein WASM, keine Inline-Skripte.
- **Pro Panel.** Ein eigenes Panel bekommt eigene Einstellungen ([Konfiguration](configuration.md#panels)).
- **Lokalisiert.** Die Oberfläche auf Englisch, Russisch, Deutsch und Chinesisch, die Bemerkungen der Figur auf Englisch und Russisch.

## Geplant

- **1.7.** Persönliche Notizen mit Erinnerungen.
- **Später.** Eine Vorschau eines Packs auf der Einstellungsseite. Sie braucht ein Feld im Kern, das eine Zeichnung zeigt.

Die eingebaute Figur „Ball“ (`ball`) ist in 1.0 Teil des Bundles. Siehe die [Roadmap](roadmap.md).

## Dokumentation

- [Erste Schritte](getting-started.md)
- [Konzepte](concepts.md)
- [Konfiguration](configuration.md)
- [Projekteinträge im Menü](project-menu.md)
- [Hilfe](help.md)
- [Persönliche Notizen](notes.md)
- [Eine eigene Figur](packs.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Roadmap](roadmap.md)
- [Glossar](glossary.md)

Die Arbeitsdokumente sind interne Notizen und auf Russisch geschrieben:

- [Index der Entwurfsdokumente](../internal/README.md)
- [Anforderungen](../internal/requirements.md)
- [Architektur](../internal/architecture.md)
- [Entscheidungen (ADR)](../adr)

Wie die Dokumentation aufgebaut ist: [docs/README.md](../README.md).

## Entwicklung

```bash
composer install
vendor/bin/pint --test && vendor/bin/phpstan analyse --memory-limit=1G && vendor/bin/pest   # PostgreSQL 18, siehe phpunit.xml.dist
npm ci
npm run typecheck && npm run lint && npm run coverage
npm run build && npm run check:size                                       # baut public/ neu, das im Repository liegt
```

Die gebauten Dateien in `public/` liegen im Repository, weil das Paket ohne Frontend-Build installiert wird. Sind sie
veraltet, schlägt die CI fehl.

## Anforderungen

PHP 8.2 bis 8.5, Laravel 11, 12 oder 13 und `dskripchenko/laravel-admin` ^1.87.

## Sicherheit

Bitte melden Sie Schwachstellen vertraulich, siehe [SECURITY.md](../../SECURITY.md) (auf Englisch).

## Lizenz

[MIT](../../LICENSE) © Denis Skripchenko
