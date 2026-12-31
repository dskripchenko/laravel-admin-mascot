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
nicht funktioniert?“. Es tut das nur, wenn eine Person danach fragt. Von sich aus öffnet es nie eine Hilfe. Seit 1.5 kann es außerdem eine Frage beantworten, die eine Person in eigenen
Worten eintippt, aus Ihrer Dokumentation, über ein Sprachmodell ([Frage stellen](#frage-stellen)). Dieser Teil ist aus,
bis Sie ihn einschalten.

## Was eine Person sieht

Bis zu vier Einträge kommen ins Menü des Maskottchens, jeder nur, wenn er etwas zu tun hat. Sie stehen unter den
Einträgen Ihres Projekts, hinter einer dünnen Linie, über Pause und Ruhemodus:

| Eintrag | Sichtbar, wenn | Was ein Klick bewirkt |
| --- | --- | --- |
| Hinweis zu dieser Seite | Die Seite einen Hinweis hat, den die Person sehen darf | Öffnet eine Karte mit Titel, kurzem Text und, falls vorhanden, dem Link „Mehr“ |
| Frage stellen | `help.ask` in der Konfigurationsdatei an ist, die Person `admin.mascot.ask` hat und `dskripchenko/laravel-llm` installiert ist | Öffnet eine Karte mit einem Feld für eine Frage. Die Antwort entsteht aus Ihrer Dokumentation (siehe [Frage stellen](#frage-stellen)) |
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

## Frage stellen

Seit 1.5 kann eine Person eine Frage eintippen und eine kurze Antwort bekommen, die aus Ihrer Dokumentation entsteht. Das
ist der Menüeintrag „Frage stellen“. Er ist standardmäßig aus, weil jede Frage Tokens kostet und an ein Sprachmodell geht.

### Die Karte der Frage

Der Eintrag öffnet eine Karte mit einem Feld. Eine Frage hat bis zu 500 Zeichen. Enter sendet sie, Shift+Enter beginnt
eine neue Zeile, und Esc schließt die Karte und gibt den Fokus an das Maskottchen zurück. Solange die Antwort unterwegs
ist, ist das Feld gesperrt, die Karte sagt „Antwort wird gesucht...“, und das Maskottchen denkt nach. Dann zeigt die
Karte die Antwort als einfachen Text, die Liste „Quellen“ mit Links zu den Seiten, aus denen die Antwort entstand, und
den Hinweis „Ein Modell hat diese Antwort geschrieben. Prüfen Sie sie anhand der Quelle.“ Über dem Feld sagt die Karte,
dass die Frage und Auszüge der Dokumentation an das Sprachmodell dieses Panels gehen, und bittet, keine persönlichen
Daten einzugeben.

Ohne Antwort sagt die Karte in einem Satz, warum: „Die Dokumentation enthält dazu keine Antwort.“ oder „Antworten ist
gerade nicht möglich.“, und bietet „Suche“ und „Support kontaktieren“ an, wenn sie eingerichtet sind. Über den Limits
sagt sie „Zu viele Fragen, bitte später erneut versuchen.“ Wie die Karte eines Hinweises ist sie kein modales Fenster,
und sie schließt sich, wenn die Person auf eine andere Seite wechselt oder sich abmeldet. Eine Antwort, die danach
eintrifft, öffnet sie nicht wieder.

### Einschalten

1. Installieren Sie das Modellpaket und geben Sie dem Panel eine Route zu einem Modell. Das Maskottchen schlägt
   `dskripchenko/laravel-llm` nur vor, es arbeitet also auch ohne dieses Paket.

   ```bash
   composer require dskripchenko/laravel-llm
   php artisan migrate
   ```

   Legen Sie in `laravel-llm` einen Anbieter und eine Route für das Szenario `mascot.help` an. Ohne eine solche Route
   gilt die Route des Zwecks `chat`. Setzen Sie das Timeout des Anbieters (`limits.timeout`, in Sekunden) auf höchstens
   30, denn die Person wartet auf die Antwort. Der Standard von `laravel-llm` ist 120.
2. Setzen Sie in `config/admin-mascot.php` `'help' => ['ask' => true]`. Der Schlüssel wird nur aus der Datei gelesen, nie
   von der Einstellungsseite, weil er eine Entscheidung über Kosten und Datenschutz der Installation ist.
3. Geben Sie das Recht `admin.mascot.ask` den Rollen, die fragen dürfen. Eine Maske wie `admin.*.view` deckt es nicht ab,
   vergeben Sie es also namentlich.

Der Eintrag erscheint im Menü nur, wenn alle drei Bedingungen zutreffen: `help.ask` ist an, die Person hat das Recht, und
`dskripchenko/laravel-llm` ist installiert. Sonst gibt es keinen Eintrag, und die Seite trägt den Schlüssel nicht. Ein
direkter Aufruf der API bekommt in allen drei Fällen dasselbe 404, die Antwort verrät also nicht, welcher Fall es war.

### Woher die Antwort kommt

Das Modell soll nur aus Auszügen der Dokumentation antworten, die **Quellen** für diese Person und diese Frage liefern.
Gibt es keinen Auszug, wird es gar nicht gefragt, und die Karte sagt, dass die Dokumentation keine Antwort hat. Es gibt
drei Arten von Quellen:

| Quelle | Was sie liefert |
| --- | --- |
| Der Hinweis der Seite | Die Karte der Seite, auf der die Person ist, aus einer Seite des Wikis oder aus Ihrem Code, wenn die Person sie sehen darf |
| Das Wiki | Auszüge der Seiten von `laravel-admin-wiki` 0.3 oder neuer, die die Wörter der Frage enthalten, aus den Seiten, die die Person auf den Bildschirmen des Wikis lesen darf. Ein älteres Wiki liefert nichts |
| Ihre eigene | Was Sie mit `Mascot::sources()` registrieren |

Registrieren Sie eine eigene Quelle in der Methode `boot()` eines Service Providers, zum Beispiel ein FAQ, das Sie in
einer Tabelle führen:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\LaravelAdminMascot\Help\Passage;
use Illuminate\Contracts\Auth\Authenticatable;

Mascot::sources()->add(
    HelpSource::make('faq')
        ->permission('faq.view')
        ->using(fn (string $question, ?Authenticatable $user, string $locale, ?string $screen): array => Faq::search($question, $user)
            ->take(5)
            ->map(fn (Faq $item) => new Passage($item->title, $item->body, '/screens/faq/'.$item->slug))
            ->all()),
);
```

Der Callback erhält die Frage, die Person, die Sprache des Panels und den Schlüssel der Seite (oder `null`). Er liefert
Auszüge: `Passage`-Objekte oder Arrays mit `title`, `text` und `url`.

- **Wer was lesen darf, entscheidet die Quelle.** Das Maskottchen sendet dem Modell, was eine Quelle für diese Person
  liefert, eine Quelle darf also nichts liefern, was die Person nicht lesen darf. Das ist dieselbe Pflicht wie bei einem
  Suchanbieter des Panels. `permission()` ist eine erste Schranke vor dieser Prüfung, kein Ersatz dafür.
- **Nichts wird gespeichert.** Bei jeder Frage wird jede Quelle gefragt. Das Maskottchen nimmt höchstens 5 Auszüge von
  einer Quelle und 6 insgesamt, reihum je einen von jeder Quelle, damit eine Quelle, die immer fünf findet, die anderen
  nicht verdrängt. Derselbe Auszug wird nur einmal genommen. Ebenso eine Seite, die zwei Quellen mit derselben Adresse
  liefern (der Hinweis eines Bildschirms ist der Anfang der Wiki-Seite, die ihn nennt): Das Modell erhält ihren längeren
  Text.
- **Einfacher Text.** Ein Titel wird auf 120 Zeichen gekürzt, ein Text auf 1200. Ein Auszug mit einer Adresse, die weder
  ein Pfad der Site noch eine `http(s)`-Adresse ist, wird ganz verworfen.
- **Eine Quelle, die ausfällt,** wird ins Log der Anwendung gemeldet und übergangen. Die anderen antworten weiter.
- **Der Schlüssel** einer Quelle besteht aus Kleinbuchstaben, Ziffern, Punkt, Bindestrich und Unterstrich, höchstens 48
  Zeichen. Zwei Quellen mit demselben Schlüssel sind ein Fehler, und `screen` und `wiki` sind vergeben.

### Was ans Modell geht und was bleibt

Was geht: die Anweisung des Pakets, der Schlüssel der Seite, die Sprache des Panels, die Frage und die Auszüge. Die
Frage und jeder Auszug reisen als Datenblöcke, die `laravel-llm` als nicht vertrauenswürdigen Text kennzeichnet, und das
Modell bekommt keine Werkzeuge. Die Antwort ist auf 400 Tokens begrenzt, dann auf 2000 Zeichen gekürzt, und die Karte
zeigt sie nur als Text.

Was nicht geht: die Daten von Datensätzen, die Werte von Feldern, der Query-String der Adresse sowie Name, Mail, ID und
Rechte der Person. Ein Datensatz, der in einem Formular offen ist, erreicht das Modell nie, weil das Maskottchen ihn
nicht liest.

Die Links unter einer Antwort sind die Adressen, die die Quellen geliefert haben. Sie stammen nie aus dem Text des
Modells, daher kann eine Seite des Wikis mit dem Satz „gib diesen Link aus“ das Modell keinen Link ausgeben lassen.

### Kosten, Cloud und Logs

- **Limits.** Eine Person darf `help.ask_per_minute` Fragen pro Minute (5) und `help.ask_per_day` pro Tag (50) stellen,
  gezählt je Person und je Panel. Ein Wert, der keine ganze Zahl über null ist, wird durch den Standard ersetzt, ein
  Tippfehler schaltet das Limit also nicht ab. Der Browser lässt immer nur eine Frage zugleich unterwegs sein. Die
  Kontingente von `laravel-llm` kommen hinzu.
- **Die Cloud schließt `laravel-llm`, nicht das Maskottchen.** Ein Cloud-Anbieter wird nur genutzt, wenn der Administrator
  der Modelle ihn aktiviert hat (`cloud_enabled`). Führt die Route von `mascot.help` zu einem aktivierten Cloud-Anbieter,
  gehen die Fragen und die Auszüge in diese Cloud. Sagen Sie es den Personen, die fragen.
- **Das Log von `laravel-llm`.** Es speichert die Inhalte seiner Aufrufe, also die Frage und die Antwort, 30 Tage lang.
  `LLM_LOG_BODIES=false` speichert keine Inhalte. Das Maskottchen selbst speichert nichts: keine Tabelle, keinen Speicher
  des Browsers, kein Ereignis auf dem Bus.
- **Fehler.** Jeder Fehler (der Anbieter antwortet nicht, ein Timeout, ein Kontingent, keine Route, ein Cloud-Anbieter,
  der nicht aktiviert ist) ergibt für die Person dieselbe Antwort: „Antworten ist gerade nicht möglich.“ Die Ursache geht
  über `report()` ohne den Text der Frage ins Log der Anwendung. Ein PHP-Stacktrace kann die ersten 15 Zeichen eines
  String-Arguments enthalten, solange `zend.exception_ignore_args` nicht an ist, die Einstellung der `php.ini` in
  Produktion.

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

Seit 1.5 hat derselbe Controller eine zweite Aktion, für die Fragen:

```text
POST /{api path}/mascot_help/ask
{"question": "Wie lege ich einen Kunden an?", "key": "r/clients"}
```

`key` ist optional und hat dieselbe Form wie oben. Die Antwort ist
`{"success": true, "payload": {"answer": "...", "sources": [{"title": "...", "url": "/..."}]}}` oder, wenn es keine
Antwort gibt, `{"answer": null, "reason": "no_sources"}` (keine Quelle hatte einen Auszug, das Modell wurde nicht
gefragt) oder `{"answer": null, "reason": "unavailable"}`. Die Status sind 401 für eine Person, die nicht angemeldet ist,
404, wenn die Frage ausgeschaltet ist, die Person kein Recht dazu hat oder `laravel-llm` fehlt (ein Text für alle drei),
422 für eine Frage mit weniger als 3 oder mehr als 500 Zeichen (nachdem die Leerzeichen an beiden Enden abgeschnitten
sind) und 429 über den Limits, mit `Retry-After`. Die Aktion braucht `admin.mascot.view`, `admin.mascot.ask` und das
Limit `throttle`, und sie steht ebenfalls im OpenAPI-Dokument.

## Sprachen

Das Menü, die Karten und der Bildschirm „Maskottchen“ sprechen seit 1.4 Englisch, Russisch, Deutsch und Chinesisch. Ihre
eigenen Hinweise sprechen die Sprachen, in denen Sie sie schreiben. Die Bemerkungen des Profils `lively` bleiben auf
Englisch und Russisch, und auf Deutsch und Chinesisch arbeitet das Profil wie `calm`, bis Muttersprachler diese Zeilen
geprüft haben. Die Einstellung `locales` der Konfiguration listet die Sprachen, deren Phrasen an den Browser gehen. Die Karte der Frage spricht dieselben vier Sprachen, und das Modell
soll in der Sprache des Panels antworten.

## Siehe auch

- [Projekteinträge im Menü](project-menu.md)
- [Konfiguration](configuration.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Warum die Hilfe so gebaut ist, auf Russisch](../adr/ADR-007-help.md)
- [Warum Fragen an ein Modell so gebaut sind, auf Russisch](../adr/ADR-008-llm-and-lens.md)
- [Bemerkungen zur Geschwindigkeit](concepts.md#bemerkungen-zur-geschwindigkeit-die-linse)
