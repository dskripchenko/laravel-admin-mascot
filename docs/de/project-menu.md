---
title: Projekteinträge im Menü
audience: developer
status: stable
locale: de
translated_from: en/project-menu.md
translated_at: 2026-12-31
---

# Projekteinträge im Menü

Ein Klick auf das Maskottchen öffnet ein kleines Menü. Ihr Projekt kann ihm eigene Einträge hinzufügen: einen Link zum
Helpdesk, eine Abkürzung zu einem Bericht, einen Button, der einen Dialog Ihrer Anwendung öffnet. Sie registrieren die
Einträge in PHP, so wie Sie die Menüknoten des Panels registrieren, und jede Person sieht nur die Einträge, die sie
nutzen darf.

## Einen Eintrag hinzufügen

Registrieren Sie die Einträge einmal in der Methode `boot()` eines Service Providers Ihrer Anwendung:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Illuminate\Http\Request;

Mascot::menu()->add(
    MascotItem::make('docs', 'app.mascot.docs')
        ->url('https://docs.example.com', newTab: true)
        ->order(10),
    MascotItem::make('report', ['en' => 'Report a problem', 'ru' => 'Сообщить о проблеме'])
        ->permission('tickets.create')
        ->visible(fn (?Request $request): bool => config('app.reports_enabled'))
        ->order(20),
);
```

Ein Eintrag ist von einer von zwei Arten:

| Art | Wie Sie ihn erstellen | Was ein Klick bewirkt |
| --- | --- | --- |
| Link | `->url('/reports')` oder `->url('https://example.com', newTab: true)` | Öffnet die Adresse. Mit `newTab: true` öffnet sie sich in einem neuen Tab mit `rel="noopener noreferrer"` |
| Ereignis | Kein `url()` oder `->event()` | Schließt das Menü, gibt den Fokus an den Button des Maskottchens zurück und sendet ein `CustomEvent` namens `admin-mascot:select` auf `window` |

Hören Sie das Ereignis in einem beliebigen Skript Ihrer Seite ab:

```js
window.addEventListener('admin-mascot:select', (event) => {
  if (event.detail.id === 'report') {
    openReportDialog()
  }
})
```

Das Ereignis trägt die ID des Eintrags und nichts weiter. Das Maskottchen sieht nicht, was Ihre Seite enthält, und Ihr
Skript entscheidet, was zu tun ist ([Datenschutz und Sicherheit](privacy.md)).

## Die Beschriftung

Die Beschriftung kann in drei Formen angegeben werden:

- **Ein Übersetzungsschlüssel**, etwa `'app.mascot.docs'`. Der Server schlägt den Schlüssel in jeder Sprache nach, die in
  `locales` der Konfiguration steht, und sendet alle, sodass der Eintrag der Sprache des Panels ohne Anfrage folgt.
- **Ein einfacher Text**, etwa `'Documentation'`. Er wird in jeder Sprache unverändert verwendet, wenn es dafür keine
  Übersetzung gibt.
- **Eine Zuordnung** von Sprache zu Text, etwa `['en' => 'Documentation', 'ru' => 'Документация']`.

Der Browser nimmt die Beschriftung der aktuellen Sprache des Panels, dann seiner Basissprache, dann die englische, dann
irgendeine vorhandene. Eine Beschriftung wird als Text angezeigt: Markup darin wird nicht interpretiert.

## Wer einen Eintrag sieht

- `->permission('reports.view')` oder eine Liste von Berechtigungen zeigt den Eintrag Personen, die mindestens eine davon
  haben. Es ist die Regel des Seitenmenüs des Panels.
- `->visible(fn (?Request $request) => ...)` fügt eine eigene Regel hinzu. Sie läuft bei jedem Laden der Seite. Eine
  Closure, die eine Exception wirft, blendet den Eintrag aus, und der Fehler wird gemeldet.
- Sind beide gesetzt, müssen beide erfüllt sein.
- Der Server entscheidet. Ein Eintrag, den eine Person nicht sehen darf, steht nicht in der Antwort und wird deshalb auch
  nicht mit CSS versteckt.
- Wer nicht angemeldet ist, bekommt keine Einträge. Der Quelltext der Anmeldeseite darf die internen Links Ihres Projekts
  nicht zeigen.

Das Menü blendet nur den Eintrag aus. Die Seite hinter einem Link muss die Berechtigung selbst prüfen.

## Reihenfolge und Limit

- `->order(10)`: Kleinere Zahlen kommen zuerst. Der Standard ist `0`, und Einträge mit derselben Zahl behalten die
  Reihenfolge der Registrierung.
- Ihre Einträge kommen zuerst, dann ein Trenner, dann die passenden Einträge der [Hilfe](help.md) (Hinweis zu dieser
  Seite, Frage stellen, Suche, Support kontaktieren), dann ein Trenner, dann die eingebauten: Pause, Ruhemodus, Nicht stören (eine
  Stunde, bis zum Ende des Tages), Einstellungen, Ausblenden. Ohne Ihre Einträge gibt es den ersten Trenner nicht, und
  ohne Einträge der Hilfe gibt es den zweiten nicht. Die Einträge der Hilfe zählen nicht zu `menu.max_items`.
- Eine Person sieht höchstens `menu.max_items` Ihrer Einträge (standardmäßig 6, bis zu 12, und `0` schaltet sie ab). Die
  übrigen entfallen, und die Konsole des Browsers sagt, wie viele. Siehe [Konfiguration](configuration.md).
- Verbietet der Administrator die persönlichen Einstellungen (`lock_user_prefs`), bleiben Ihre Einträge.

## Was der Server prüft

| Teil | Regel |
| --- | --- |
| `id` | 1 bis 48 Zeichen aus `a-z`, `0-9`, Punkt, Bindestrich und Unterstrich, beginnend mit einem Buchstaben oder einer Ziffer. Eindeutig. Sie reist im Ereignis und in der Test-ID `mascot-menu-item-<id>` |
| `url` | Ein absoluter Pfad, der mit genau einem `/` beginnt, oder eine Adresse mit `http://` oder `https://`. `javascript:`, `data:`, `//host` und relative Pfade werden abgelehnt |
| Beschriftung | In mindestens einer Sprache nicht leer |

Ein falscher Eintrag wirft beim Registrieren eine `InvalidArgumentException`. Der Browser prüft noch einmal und
verwirft, was dann noch falsch ist.

In 1.0 gibt es keine Icons, keine Untermenüs und keine Bestätigungsdialoge. Eine Bestätigung gehört in Ihren Handler des
Ereignisses.

## Einträge aus einem anderen Paket

Ein eigenes Paket, das neben dem Panel arbeitet, etwa eine Zustandsprüfung oder ein Monitor für Warteschlangen, kann
eine Verknüpfung in das Menü des Maskottchens legen. Das Paket darf das Maskottchen nicht voraussetzen: Nicht jeder,
der Ihr Paket installiert, hat es. Registrieren Sie den Eintrag nur, wenn das Maskottchen da ist:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Illuminate\Support\ServiceProvider;

class HealthServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (! class_exists(Mascot::class)) {
            return;
        }

        // Das Präfix des Panels selbst: ein anderes oder keines, wenn es im Wurzelverzeichnis liegt.
        $path = trim((string) config('admin.path', 'admin'), '/');

        Mascot::menu()->add(
            MascotItem::make('health.status', 'health::mascot.status')
                ->url(($path === '' ? '' : '/'.$path).'/r/system-health-results')
                ->permission('admin.health.view')
                ->order(30),
        );
    }
}
```

In der `composer.json` des Pakets steht das Maskottchen als Vorschlag, nicht als Anforderung:

```json
{
    "suggest": {
        "dskripchenko/laravel-admin-mascot": "Adds a shortcut to the system status in the menu of the mascot"
    }
}
```

Die Regeln:

- Fragen Sie `class_exists(Mascot::class)` ab. Die `use`-Zeilen sind ohne Maskottchen harmlos, denn PHP lädt eine
  Klasse erst, wenn der Code sie berührt. Greifen Sie auf die Klassen des Maskottchens nur hinter dieser Prüfung zu,
  und tragen Sie es nicht in `require` ein.
- Registrieren Sie in `boot()`, nicht in `register()`. Dann sind alle Provider schon registriert, und das Menü des
  Maskottchens existiert bei jeder Reihenfolge der Provider.
- Beginnen Sie die ID mit dem Namen Ihres Pakets (`health.status`). Eine ID ist im ganzen Projekt eindeutig, andere
  Pakete eingeschlossen, und ein zweiter Eintrag mit derselben ID wirft bei der Registrierung eine Ausnahme.
- Liefern Sie die Beschriftung mit dem Paket aus: ein Übersetzungsschlüssel aus dem eigenen Namensraum
  (`health::mascot.status`, die Übersetzungen lädt `loadTranslationsFrom`) oder eine Sprachkarte. Ein Schlüssel, den
  der Server nicht findet, wird unverändert angezeigt.
- Verwenden Sie das Recht des Pakets selbst (`->permission('admin.health.view')`), damit nur Personen den Eintrag
  sehen, die die Seite dahinter öffnen dürfen.
- Bauen Sie die Adresse aus dem Pfad des Panels, `config('admin.path')`, wie im Beispiel, nicht von Hand. Das Panel kann
  unter einem anderen Präfix oder im Wurzelverzeichnis liegen, wo das Präfix leer ist. `url()` nimmt nur einen
  absoluten Pfad oder eine http(s)-Adresse an, daher löst `//r/...` (ein leeres Präfix, an einen Schrägstrich geklebt)
  eine Exception aus und verhindert, dass die Anwendung startet.
- Fügen Sie einen Eintrag hinzu, nicht mehrere. Eine Person sieht höchstens `menu.max_items` Einträge (standardmäßig
  6), und Ihr Eintrag teilt sich den Platz mit den Einträgen des Projekts und anderer Pakete.
- Ohne Maskottchen arbeitet das Paket wie vorher: kein Eintrag, kein Fehler. Prüfen Sie beide Fälle, mit und ohne
  Maskottchen.
## Nach einer Anmeldung

Eine Seite, die auf dem Anmeldeformular geöffnet wurde, enthält die Einstellungen eines Gastes. Nach einer Anmeldung
ohne Neuladen liest das Panel die Einstellungen des Plugins erneut, und das Maskottchen übernimmt Ihre Einträge sofort.
Nach einer Abmeldung verschwinden die Einträge, und die nächste Person sieht die Einträge der vorherigen nicht.

## Test-IDs

| `data-testid` | Was es ist |
| --- | --- |
| `mascot-menu-item-<id>` | Ein Eintrag Ihres Projekts: ein Link oder ein Button |
| `mascot-menu-separator` | Der Trenner unter Ihren Einträgen |
| `mascot-menu-hint`, `mascot-menu-ask`, `mascot-menu-search`, `mascot-menu-support` | Die Einträge der [Hilfe](help.md) |
| `mascot-menu-separator-help` | Der Trenner unter den Einträgen der Hilfe |

Die eingebauten Einträge haben die IDs `mascot-menu-pause`, `mascot-menu-quiet`, `mascot-menu-dnd-hour`,
`mascot-menu-dnd-day`, `mascot-menu-settings` und `mascot-menu-hide`. Der Button, der ein ausgeblendetes Maskottchen
zurückholt, ist `mascot-restore`.

## Siehe auch

- [Konfiguration](configuration.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Konzepte](concepts.md)
