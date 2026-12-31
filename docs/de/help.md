---
title: Hilfe
audience: developer
status: stable
locale: de
translated_from: en/help.md
translated_at: 2026-12-31
---

# Hilfe

Seit 1.4 beantwortet das Maskottchen zwei Fragen: „Was ist das für eine Seite?“ und „Wohin schreibe ich, wenn etwas
nicht funktioniert?“. Es tut das nur, wenn eine Person danach fragt. Von sich aus öffnet es nie eine Hilfe.

## Was eine Person sieht

Drei Einträge kommen ins Menü des Maskottchens. Sie stehen unter den Einträgen Ihres Projekts, hinter einer dünnen
Linie, über Pause und Ruhemodus:

| Eintrag | Sichtbar, wenn | Was ein Klick bewirkt |
| --- | --- | --- |
| Hinweis zu dieser Seite | Die Seite einen Hinweis hat, den die Person sehen darf | Öffnet eine Karte mit Titel, kurzem Text und, falls vorhanden, dem Link „Mehr“ |
| Suche | `help.search` an ist und das Panel seine Befehlspalette öffnen kann (Kern 1.86) | Öffnet die Befehlspalette des Panels, ⌘K (sonst Ctrl+K), der Cursor steht schon im Feld |
| Support kontaktieren | `help.support` gesetzt ist | Öffnet ein Fenster, das auflistet, was der Nachricht beiliegen kann, und führt zu Ihrem Support |

Die Karte ist kein modales Fenster. Die Seite dahinter bleibt bedienbar. Die Karte hat `role="dialog"` und
`aria-modal="false"`, ihr Name ist der Titel, beim Öffnen wandert der Fokus hinein, und Esc schließt sie und gibt den
Fokus an die Schaltfläche des Maskottchens zurück. Die Karte schließt sich auch, wenn die Person auf eine andere Seite
wechselt oder sich abmeldet, und ein Klick auf „Mehr“ schließt sie, nachdem der Link aufgerufen wurde.

Ein Hinweis kann auf ein Element der Seite zeigen. Dann zeichnet das Maskottchen einen Ring um das Element, und ein
Pack mit dem Zustand `point-at` zeigt die Figur, wie sie darauf zeigt (das eingebaute `ball` bleibt in `idle`). Der Ring
liegt in einer eigenen Ebene, ist vor Screenreadern verborgen und nimmt keine Klicks an. Bei
`prefers-reduced-motion: reduce` pulsiert er nicht. Der Ring verschwindet mit der Karte, bei Esc und beim Wechsel auf
eine andere Seite. Ist das Element nicht auf der Seite oder verborgen, erscheint die Karte ohne Ring, und es wird kein
Fehler gemeldet.

## Seitenschlüssel

Ein Hinweis gehört zu einem Schlüssel, der eine Seite benennt. Den Schlüssel leitet der Browser aus der Adresse der Seite
ab. Zuerst wird die Basis des Panels abgeschnitten (zum Beispiel `/admin`). Die ID eines Datensatzes und der Query-String
gehören nie zum Schlüssel, und nichts davon wird irgendwohin gesendet.

| Adresse der Seite | Schlüssel |
| --- | --- |
| `/` | `dashboard` |
| `/r/clients`, `/r/clients/create`, `/r/clients/42`, `/r/clients/42/edit` | `r/clients` (Liste, Formulare und Datensatzseite teilen sich einen Schlüssel) |
| `/screens/reports` | `screens/reports` |
| `/settings/billing` | `settings/billing` |

Andere Seiten haben keinen Schlüssel und keinen Hinweis: die Seiten für Anmeldung und Passwort, das Profil, die
Benachrichtigungen, ein Dashboard unter `/dashboard/{slug}`. Der Eintrag „Hinweis zu dieser Seite“ fehlt dort im Menü.
Ein Slug besteht aus Buchstaben, Ziffern, Punkt, Bindestrich und Unterstrich, höchstens 63 Zeichen.

## Hinweise im Code

Registrieren Sie die Hinweise einmal in der Methode `boot()` eines Service Providers, so wie die Einträge des Menüs:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;

Mascot::hints()->add(
    MascotHint::make('r/clients', 'Kunden', 'Hier liegen die Karten der Kunden. Eine archivierte Karte verschwindet aus der Liste.')
        ->url('/docs/clients')
        ->point('topbar-search')
        ->permission('clients.view'),
    MascotHint::make('dashboard', ['en' => 'The main page', 'ru' => 'Главная страница'], 'app.help.dashboard'),
);
```

`make()` nimmt den Schlüssel, den Titel und den Text. Titel und Text sind ein einfacher Text, ein Übersetzungsschlüssel
oder eine Zuordnung von Sprache zu Text, wie die Beschriftung eines Menüeintrags. Einen falschen Wert weist das Paket bei
der Registrierung mit einer `InvalidArgumentException` zurück, ein Fehler fällt also beim ersten Start auf und nicht einer
Person.

| Teil | Regel |
| --- | --- |
| Schlüssel | `dashboard`, `r/{slug}`, `screens/{key}` oder `settings/{slug}`. Zwei Hinweise für einen Schlüssel sind ein Fehler |
| Titel | Bis zu 80 Zeichen |
| Text | Bis zu 280 Zeichen. Wird als Text angezeigt, nie als HTML |
| `url()` | Ein Pfad ab der Wurzel der Site (`/docs/clients`) oder eine `http(s)`-Adresse. Das ist der Link „Mehr“. Alles andere wird abgelehnt |
| `point()` | Der Wert eines `data-testid`-Attributs eines Elements der Seite: 1 bis 64 Zeichen aus `a-z`, `0-9`, Punkt, Doppelpunkt, Bindestrich und Unterstrich. Ein Selektor anderer Form wird abgelehnt, ein Hinweis kann den Browser also nicht nach einem beliebigen Element suchen lassen |
| `permission()` | Der Hinweis gilt für Personen, die mindestens eines der Rechte haben, nach der Regel des Menüs |
| `visible()` | Eine zusätzliche Regel, eine Closure, die die Anfrage erhält. Der Hinweis erscheint, wenn sie `true` liefert. Eine Closure, die eine Ausnahme wirft, verbirgt den Hinweis und wird gemeldet |

Die IDs der Elemente des Panels, etwa `topbar-search`, sind die `data-testid`-Werte des Kerns. Verwenden Sie die IDs
Ihrer eigenen Seiten genauso.

## Hinweise aus dem Wiki

Ist `dskripchenko/laravel-admin-wiki` 0.2 oder neuer installiert, kann eine Seite des Wikis eine Panel-Seite erklären. Wer
bearbeitet, öffnet die Seite, wählt **Mehr → Hilfe für einen Bildschirm** und gibt den Schlüssel der Seite ein. Der
Schlüssel steht in der Spalte `help_key` der Seite: Das Wiki akzeptiert nur Schlüssel der oben genannten Formen und gibt
einen Schlüssel nur einer Seite. Für die Spalte ist einmal `php artisan migrate` nötig.

- Die Karte zeigt den Titel der Seite, den ersten Absatz ihrer veröffentlichten Version ohne Auszeichnung und die Adresse
  der Seite für „Mehr“. Der Text wird bei 280 Zeichen gekürzt.
- Eine Seite des Wikis hat für denselben Schlüssel Vorrang vor einem Hinweis aus dem Code. Der Hinweis aus dem Code ist
  der Ersatz.
- Das Wiki prüft den Zugriff der Person bei jeder Anfrage (Bereich und Einschränkungen der Seite), nichts wird
  zwischengespeichert, daher sieht eine Person nur eine Karte, die sie lesen darf.
- Eine Seite des Wikis kann nicht auf ein Element zeigen. Das kann nur ein im Code geschriebener Hinweis.
- Das Wiki ist nicht erforderlich. Ohne es, oder solange seine Migration nicht gelaufen ist, arbeiten die Hinweise aus dem
  Code allein.

## Suche

„Suche“ sucht nicht selbst. Der Eintrag bittet das Panel, seine eigene Befehlspalette zu öffnen, dieselbe, die ⌘K öffnet.
Die Ergebnisse liefern die Suchanbieter des Panels: die Seiten des Wikis (`laravel-admin-wiki` 0.2) und jeder Anbieter
Ihres Projekts, auch einer auf `laravel-hybrid-search`. Das Maskottchen sieht nicht, was die Person eintippt, und zeigt
keine eigenen Ergebnisse (siehe [Datenschutz und Sicherheit](privacy.md)).

Mit `'help' => ['search' => false]` entfernen Sie den Eintrag.

## Support kontaktieren

Wo der Support sitzt, legen Sie in `config/admin-mascot.php` fest:

```php
'help' => [
    'support' => [
        'type' => 'mail',                      // 'link' oder 'mail'
        'target' => 'support@example.com',
        'label' => ['en' => 'Write to us', 'ru' => 'Написать нам'],   // optional
    ],
],
```

| Schlüssel | Bedeutung |
| --- | --- |
| `type` | `link`: `target` ist eine `http(s)`-Adresse. `mail`: `target` ist die Adresse eines Postfachs |
| `target` | Wohin der Eintrag führt. In einem `link` werden die Stellen `{screen}`, `{locale}` und `{version}` durch den Schlüssel der Seite, die Sprache und die Version des Panels ersetzt, kodiert |
| `label` | Der Text des Eintrags: ein Übersetzungsschlüssel, ein einfacher Text oder eine Zuordnung von Sprache zu Text. Leer: „Support kontaktieren“ in der Sprache des Panels |

Ein Klick verlässt das Panel nicht sofort. Ein kleines Fenster listet auf, was der Nachricht beiliegen kann, die Seite, die
Sprache und die Version des Panels, und bietet zwei Schaltflächen:

- **Anhängen und weiter.** Bei einem `link` werden die Stellen in `target` mit diesen Werten gefüllt. Bei einem `mail`
  öffnet sich das Mailprogramm mit einem Betreff und denselben drei Zeilen im Text.
- **Ohne Angaben.** Die Stellen eines `link` bleiben leer. Ein `mail` bekommt nur den Betreff.

Bevor die Person wählt, wird nichts gesendet, und an einen Server des Pakets geht überhaupt nichts: Der Browser baut die
Adresse und öffnet sie. Das Paket hat deshalb keine Route für den Support, kein Geheimnis und keine Anfrage, die sich in
Richtung einer internen Adresse fälschen ließe. Ein `link` öffnet sich in einem neuen Tab. Sind `type` oder `target`
falsch, fehlt der Eintrag im Menü, und ins Log der Anwendung kommt eine Zeile, nicht eine pro Seitenaufruf. Einen Webhook
gibt es in 1.4 nicht.

## Die API dahinter

Eine Karte fragt der Browser mit der eigenen Sitzung des Panels ab, über den Controller `mascot_help` der API des Panels.
Seine Aktion steht im OpenAPI-Dokument des Panels (`/api/doc`) und besteht `api:lint`:

```text
GET /{api path}/mascot_help/hint?key=r/clients
```

Die Antwort lautet `{"success": true, "payload": {"title": "...", "text": "...", "url": null, "point": null}}`. Nötig sind
das Recht `admin.mascot.view` und das Limit `throttle`. Ein Schlüssel ohne Karte und ein Schlüssel, den die Person nicht
sehen darf, bekommen dieselbe Antwort, den Status 404, an der Antwort lässt sich also nicht erkennen, welche Seiten Hilfe
haben. Wer nicht angemeldet ist, bekommt keine Karte.

Die Seite selbst trägt nur die Liste der Schlüssel, für die es für diese Person eine Karte gibt (höchstens 200), und keine
Texte. Der Text wird abgefragt, wenn die Person „Hinweis zu dieser Seite“ wählt.

## Sprachen

Das Menü, die Karten und der Bildschirm „Maskottchen“ sprechen seit 1.4 Englisch, Russisch, Deutsch und Chinesisch. Ihre
eigenen Hinweise sprechen die Sprachen, in denen Sie sie schreiben. Die Bemerkungen des Profils `lively` bleiben auf
Englisch und Russisch, und auf Deutsch und Chinesisch arbeitet das Profil wie `calm`, bis Muttersprachler diese Zeilen
geprüft haben. Die Einstellung `locales` der Konfiguration listet die Sprachen, deren Phrasen an den Browser gehen.

## Siehe auch

- [Projekteinträge im Menü](project-menu.md)
- [Konfiguration](configuration.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Warum die Hilfe so gebaut ist, auf Russisch](../adr/ADR-007-help.md)
