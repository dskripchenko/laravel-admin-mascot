---
title: Konfiguration
audience: developer
status: stable
locale: de
translated_from: en/configuration.md
translated_at: 2026-12-31
---

# Konfiguration

Das Maskottchen wird auf drei Ebenen eingestellt. Jede folgende überschreibt die vorherige:

1. **Die Konfigurationsdatei** `config/admin-mascot.php`, gesetzt von Entwicklern, und darin `panels.<id>` für ein
   einzelnes Panel.
2. **Die Einstellungsseite des Panels**, gesetzt von Administratoren. Die Werte liegen in `admin_settings`, in der
   Gruppe `mascot` (ein Panel außer dem ersten hat eine eigene Gruppe).
3. **Die persönlichen Einstellungen**, gesetzt von jeder Person auf dem Screen „Mascot“ oder im Menü des Maskottchens.
   Sie liegen auf dem Server und folgen der Person deshalb von einem Gerät zum anderen.

`enabled` ist die Ausnahme. Ein `false` in der Konfigurationsdatei, oben oder unter `panels.<id>`, ist ein Schalter, den
die Einstellungsseite nicht wieder einschalten kann. Die eigenen Einstellungen einer Person zählen nur, solange der
Administrator sie nicht gesperrt hat.

Ein Administrator kann die persönliche Ebene mit `lock_user_prefs` verbieten. Dann bleiben Pause und Ausblenden
erhalten, weil sich eine wiederholte Animation anhalten lassen muss (WCAG 2.2.2), und sie werden nur im Browser
gespeichert. Alles andere ist nicht verfügbar: Ruhemodus, „Nicht stören“, das Ziehen des Maskottchens, die Einstellungen und
alles, was den Server braucht. Die Einträge, die Ihr Projekt dem Menü hinzugefügt hat, bleiben.

## config/admin-mascot.php

| Schlüssel | Standard | Bedeutung |
| --- | --- | --- |
| `enabled` | `true` (`ADMIN_MASCOT_ENABLED`) | Der globale Schalter. Ist er aus, liefert das Plugin nichts an den Browser |
| `corner` | `bottom-right` | `bottom-right`, `bottom-left`, `top-right` oder `top-left` |
| `size` | `m` | `s` (56 px), `m` (72 px) oder `l` (96 px) |
| `show_on_login` | `false` | Das Maskottchen auf der Anmeldeseite zeigen, bevor sich jemand angemeldet hat |
| `quiet` | `false` | Keine Sprechblasen mit Phrasen für niemanden. Die Figur reagiert weiter, und eine Person kann die Phrasen nicht einschalten |
| `personality` | `lively` | Der Charakter, den die Leute bekommen, solange sie keinen eigenen wählen: `plain`, `calm` oder `lively`, siehe [Charakter](#charakter) |
| `personality_max` | `lively` | Der lebendigste Charakter, den jemand wählen darf. Ein höheres `personality` oder eine höhere persönliche Wahl wird auf ihn gesenkt |
| `signal_phrases` | `false` | Phrasen zu den Signalen anderer Pakete: „New notification“ bei einer Benachrichtigung der Stufe `warning` und eine Phrase, wenn ein Indikator der oberen Leiste auf `error` springt. Standardmäßig aus: das Bild reagiert, das Maskottchen schweigt. Ruhemodus und die Reaktionen `notifications` und `concern` schalten die Phrasen ebenfalls ab. Nur in der Konfiguration einstellbar, nicht auf der Einstellungsseite |
| `lens` | `false` | Bemerkungen zu langsamen Anfragen: wie lange eine Anfrage gedauert hat und wo der Server die Zeit verbracht hat (3 s oder länger). Braucht den Kern 1.87 und das Recht `admin.mascot.lens`. Auch auf der Einstellungsseite. Siehe [Konzepte](concepts.md#bemerkungen-zur-geschwindigkeit-die-linse) |
| `notes` | `true` | Der Menüeintrag „Notizen“: kurze persönliche Notizen mit Erinnerungen (1.7). Wird nur aus der Konfigurationsdatei gelesen, auch je Panel. Braucht die Tabelle, die `php artisan migrate` anlegt. Auch die Reaktion `notes` lässt sich von einer Person oder vom Administrator ausschalten. Siehe [Persönliche Notizen](notes.md) |
| `pack` | `ball` | Die ID des Packs, das die Figur zeichnet. `ball` gehört zum Paket. Ein Pack, das nicht gefunden wird oder die Prüfungen nicht besteht, wird durch `ball` ersetzt. Siehe [Eine eigene Figur](packs.md) |
| `packs` | `[]` | Ordner mit eigenen Packs: ein Pfad zu einem Pack (dem Ordner mit `mascot.json`) oder zu einem Ordner voller Packs. Ein relativer Pfad beginnt bei `base_path()`. Packs in Composer-Paketen werden über `extra.admin-mascot.packs` gefunden. Nicht pro Panel einstellbar |
| `thresholds.thinking_ms` | `1200` | So lange läuft eine Anfrage, bevor das Maskottchen nachdenkt (100 bis 60000) |
| `thresholds.long_wait_ms` | `8000` | So lange läuft eine Anfrage, bevor die lange Wartezeit beginnt (1000 bis 600000) |
| `thresholds.sleep_ms` | `300000` | So lange keine Eingabe, dann schläft das Maskottchen (10000 bis 86400000) |
| `lock_user_prefs` | `false` | Die persönlichen Einstellungen verbieten |
| `disabled_reactions` | `[]` | Für alle abgeschaltete Reaktionen (siehe unten) |
| `throttle` | `'60,1'` | Das Anfragelimit der eigenen API des Maskottchens, `Versuche,Minuten`, getrennt vom Limit des Panels gezählt (das allgemeine Limit des Panels zählt diese Aufrufe ebenfalls) |
| `panels` | `[]` | Die obigen Schlüssel für ein Panel, nach seiner ID: `'panels' => ['client' => ['enabled' => false]]` |
| `menu.max_items` | `6` | Wie viele Projekteinträge das Menü zeigt, von 0 (keine) bis 12. Die Einträge werden im Code hinzugefügt, siehe [Projekteinträge im Menü](project-menu.md) |
| `help.search` | `true` | Der Menüeintrag „Suche“, der die Befehlspalette des Panels öffnet. Siehe [Hilfe](help.md#suche) |
| `help.ask` | `false` | Der Menüeintrag „Frage stellen“: eine Frage an ein Sprachmodell über `laravel-llm`, beantwortet aus Ihrer Dokumentation. Wird nur aus der Konfigurationsdatei gelesen. Braucht das Recht `admin.mascot.ask`. Siehe [Hilfe](help.md#frage-stellen) |
| `help.ask_per_minute` | `5` | Wie viele Fragen eine Person pro Minute stellen darf. Ein Wert, der keine ganze Zahl über null ist, wird durch den Standard ersetzt |
| `help.ask_per_day` | `50` | Wie viele Fragen eine Person pro Tag stellen darf. Dieselbe Regel |
| `help.support` | nicht gesetzt | Der Menüeintrag „Support kontaktieren“: `type` (`link` oder `mail`), `target` und `label`. Nicht gesetzt, kein Eintrag. Siehe [Hilfe](help.md#support-kontaktieren) |
| `locales` | `['en', 'ru', 'de', 'zh']` | Die Sprachen der Phrasen, die an den Browser gesendet werden |

Umgebungsvariablen werden nur innerhalb der Konfigurationsdatei gelesen. Ein Wert außerhalb seines Bereichs wird in den
Bereich zurückgeholt.

## Abschaltbare Reaktionen

`blocked`, `concern`, `danger`, `error`, `grumble`, `lens`, `life`, `long-wait`, `lost`, `notes`, `notifications`, `offline`, `poke`,
`privacy`, `search`, `seasons`, `shrug`, `success`, `thinking` und `welcome`. Die Liste ist die Konstante `Dskripchenko\LaravelAdminMascot\Reactions::ALL`. Eine
abgeschaltete Reaktion verändert die Figur nicht und sagt nichts. Ein Administrator schaltet sie für alle ab, eine
Person für sich selbst. Fünf davon betreffen die Figur selbst und ihre Bemerkungen:

| Reaktion | Was sie abschaltet |
| --- | --- |
| `life` | Das Leben im Ruhezustand (Umsehen, Wiegen, Strecken, Schütteln) sowie das Gähnen und das Strecken der Posen |
| `grumble` | Die Bemerkungen beim Warten, beim Aufwachen und beim Einschalten des Ruhemodus |
| `poke` | Die Antworten auf Klicks auf die Figur |
| `lens` | Die Bemerkungen zu langsamen Anfragen (1.5) |
| `seasons` | Die saisonalen Looks der Figur und die Bemerkungen an Feiertagen (1.6). Nur das Profil `lively` zeigt sie |

Zwei weitere antworten auf die Signale anderer Pakete, sie brauchen den Kern 1.85:

| Reaktion | Was sie abschaltet |
| --- | --- |
| `notifications` | Die Reaktion auf eine neue Benachrichtigung: `success` und `error` nach ihrer Stufe und die Phrase für `warning` |
| `concern` | Das Abzeichen an der Figur, solange ein Indikator der oberen Leiste auf `warning` oder `error` steht, und die Phrase dazu |

Eine weitere ist keine Reaktion auf etwas, das das Maskottchen sieht. Sie schaltet eine Funktion ab:

| Reaktion | Was sie abschaltet |
| --- | --- |
| `notes` | Die persönlichen Notizen und ihre Erinnerungen (1.7): kein Menüeintrag, keine Timer, und die API antwortet 404. Die Notizen bleiben in der Tabelle. Siehe [Persönliche Notizen](notes.md#ausschalten) |

## Charakter

Das Profil legt fest, wie sehr das Maskottchen von selbst lebt. Die drei Profile und was jedes tut, stehen in
[Konzepte](concepts.md#charakter).

- **`personality`** ist das Profil, das die Leute bekommen, solange sie kein eigenes wählen. Der Standard ist `lively`.
- **`personality_max`** ist die Obergrenze, das lebendigste Profil, das jemand haben darf. Die Reihenfolge ist `plain`,
  `calm`, `lively`. Ein Standard über der Obergrenze wird auf sie gesenkt, eine persönliche Wahl ebenso. Der Standard
  der Obergrenze ist `lively`.
- Beide Schlüssel stehen in `config/admin-mascot.php`, in `panels.<id>` und auf der Einstellungsseite des Panels.
- Eine Person wählt ihr Profil auf dem Screen „Mascot“ aus den Profilen bis zur Obergrenze. Die Wahl liegt auf dem
  Server, in der Spalte `personality` von `admin_mascot_preferences`. Senkt der Administrator die Obergrenze später,
  gilt das niedrigere Profil, und die gespeicherte Wahl wird nicht gelöscht: Sie wirkt wieder, wenn die Obergrenze steigt.
- Mit `lock_user_prefs` gilt für alle das Profil des Administrators.
- Der Server lehnt das Schreiben eines Profils über der Obergrenze mit dem Status 422 ab. Ein Lesezugriff liefert
  immer das geltende Profil, schon durch die Obergrenze begrenzt.
- Der Standard `lively` ist lebendiger als die Ruhe von 1.0. Damit für alle das Verhalten von 1.0 bleibt, setzen Sie
  `'personality' => 'plain'` oder senken Sie den Charakter auf der Einstellungsseite. Die Änderung gilt für die Leute,
  die kein eigenes Profil gewählt haben.
- Die Phrasen von `lively` gibt es auf Englisch und Russisch. In einer anderen Sprache arbeitet `lively` wie `calm`.

## Standardwerte

| Parameter | Wert |
| --- | --- |
| Schwellenwert `thinking` | 1,2 s |
| Schwellenwert `long-wait` | 8 s |
| Schlaf | 5 Min ohne Eingabe |
| Cooldown einer Phrase | 20 s |
| Cooldown von `success` | 30 s |
| Cooldown von `error` | 10 s |
| Begrüßung | Auf der ersten Seite nach der Anmeldung und höchstens einmal in 8 Stunden |
| Der Hinweis auf die Suche | 6 s nach der ersten Seite, einmal pro Person |

Die drei Schwellenwerte können Sie ändern. Die Cooldowns sind fest: Sie halten das Maskottchen leise.

## Die Einstellungsseite des Panels

Es ist die Seite „Mascot“ unter den Einstellungen des Panels, unter `/settings/mascot`. Sie wird mit
`admin.mascot.settings.view` geöffnet und mit `admin.mascot.settings.update` gespeichert. Mit der ersten Berechtigung
allein ist das Formular schreibgeschützt. Die Seite braucht `dskripchenko/laravel-admin` 1.84 oder neuer: In 1.83 war
die Seite einer Einstellungsgruppe ein Platzhalter. Die Seitenleiste hat keinen Eintrag dafür, fügen Sie also einen Link
hinzu, wenn Administratoren sie dort finden sollen:
`MenuNode::make('mascot-settings', 'Mascot-Einstellungen')->url('/settings/mascot')->permissions('admin.mascot.settings.view')`.
Ein Administrator legt fest:

- „Maskottchen anzeigen“ an oder aus für das Panel und „Auf der Anmeldeseite anzeigen“;
- die Ecke und die Größe;
- das Pack, das die Figur zeichnet („Character pack“);
- den Charakter und die Obergrenze für die persönliche Wahl;
- „Ruhemodus für alle“;
- „Hinweise zu langsamen Anfragen“ (die Linse, standardmäßig aus);
- „Persönliche Einstellungen verbieten“;
- die drei Schwellenwerte;
- die abgeschalteten Reaktionen.

Jede Änderung wird in das Audit-Log des Panels geschrieben, als Ereignis `mascot.settings.updated` mit dem Panel, den
Werten davor und danach und der Angabe, wer sie geändert hat.

## Persönliche Einstellungen

Eine Person legt für sich selbst auf dem Screen „Mascot“ fest (`/screens/mascot` des Panels):

- an oder aus;
- die Ecke und die Größe. Die Ecke lässt sich auch durch [Ziehen des Maskottchens](#das-maskottchen-ziehen) festlegen;
- den Charakter, aus den Profilen bis zur Obergrenze des Administrators;
- Ruhemodus (keine Phrasen);
- Pause der Animation;
- „Nicht stören“: Das Maskottchen ist eine Stunde lang oder bis zum Ende des Tages ausgeblendet und kommt von selbst
  zurück. Der kleine Button „Maskottchen anzeigen“ oder dieser Screen beendet es früher. Wird die Seite in dieser Zeit
  neu geladen, wird bis zum Ende nichts geladen, und nur der Screen kann es beenden;
- die abzuschaltenden Reaktionen.

Der Button „Auf die Werte des Administrators zurücksetzen“ entfernt die eigenen Entscheidungen der Person. Der Screen
öffnet sich auch dann, wenn das Maskottchen ausgeblendet ist, denn von dort lässt sich ein ausgeblendetes Maskottchen
zurückholen. Das Menü des Maskottchens enthält die Schnellversionen von Pause, Ruhemodus, „Nicht stören“ und
Ausblenden sowie einen Link zum Screen. Wird der Screen gespeichert, übernimmt das Maskottchen auf der Seite die neuen
Werte sofort, ohne Neuladen.

Das Benutzerprofil des Kerns wird aus den Tabs des Hosts gebaut, und das Plugin fügt ihm nichts hinzu.

Lehnt das Panel einen Schreibzugriff des Menüs ab (Pause, Ruhemodus, „Nicht stören“, Ausblenden), zum Beispiel im
schreibgeschützten Demo-Modus, wird die Entscheidung im Speicher des Browsers abgelegt, und die Person sieht keinen
Fehler. Der Screen selbst schreibt in diesem Modus nichts und antwortet mit der Meldung der Demo.

### Das Maskottchen ziehen

Eine Person kann das Maskottchen in eine andere Ecke ziehen. Man drückt auf die Figur und bewegt sie: Sie folgt dem
Zeiger, und beim Loslassen setzt sie sich in die nächste Ecke, also in das Viertel des Fensters, in dem ihre Mitte
liegt. Maus, Finger und Stift funktionieren gleich. Eine Bewegung unter 6 px bleibt ein Klick und öffnet das Menü. Das
Ziehen schließt ein offenes Menü und eine Sprechblase, und der Klick, der es beendet, öffnet nichts.

Die neue Ecke ist dieselbe persönliche Entscheidung wie das Feld „Corner“ auf dem Screen „Mascot“. Sie wird auf dem
Server gespeichert und folgt der Person in einen anderen Browser. Lehnt das Panel das Schreiben ab, zum Beispiel im
schreibgeschützten Demo-Modus, wird die Ecke im Speicher des Browsers abgelegt, und eine Ecke, die später auf dem Screen „Mascot“ gespeichert wird,
ersetzt sie. „Auf die Werte des Administrators zurücksetzen“ gibt die Ecke des Administrators zurück.

Mit `lock_user_prefs` lässt sich das Maskottchen nicht ziehen, es steht immer in der Ecke des Administrators. Mit
`prefers-reduced-motion: reduce` springt es ohne Gleiten in die Ecke. Das Ziehen ist nie der einzige Weg: Die Ecke
wird auch auf dem Screen „Mascot“ festgelegt, ebenso mit der Tastatur.

### Die API dahinter

Das Skript liest und schreibt die persönlichen Einstellungen über die eigene Sitzung des Panels. Sie bilden den Controller
`mascot_prefs` der API des Panels, deshalb stehen seine Aktionen im OpenAPI-Dokument des Panels (`/api/doc`) und bestehen
`api:lint`:

```text
GET    /{api path}/mascot_prefs/show
PUT    /{api path}/mascot_prefs/update
DELETE /{api path}/mascot_prefs/reset
```

Die Antwort ist `{"success": true, "payload": {"prefs": {...}}}`. `update` nimmt `enabled`, `quiet`, `paused`, `corner`,
`size`, `personality`, `dnd_until` (Epoch-Millisekunden, höchstens 48 Stunden im Voraus), `disabled_reactions` und
`seen`. Ein `null` in `enabled`, `quiet`, `paused`, `corner`, `size` oder `personality` entfernt diese persönliche
Wahl. Ein Wert außerhalb des Erlaubten, etwa eine `personality` über der Obergrenze, bekommt den Status 422 im Format des
Panels (`payload.errorKey` ist `validation`). `reset` nimmt jede persönliche Wahl zurück.

Die Aktionen brauchen `admin.mascot.view` und das Limit `throttle`. Sind die Einstellungen gesperrt, antworten `update`
und `reset` mit 403 (`prefs_locked`), und das Skript ruft sie nicht auf. Im schreibgeschützten Demo-Modus antworten sie
mit 403 (`demo_readonly`).

Die Adressen der ersten Releases, `/{api path}/mascot/me/prefs`, wurden in 1.4 entfernt: Nutzen Sie die drei oben. Die Karte
der Hilfe liefert der Controller `mascot_help` auf dieselbe Weise, siehe [Hilfe](help.md#die-api-dahinter).

## Berechtigungen

| Schlüssel | Erlaubt |
| --- | --- |
| `admin.mascot.view` | Sieht das Maskottchen und speichert persönliche Einstellungen |
| `admin.mascot.ask` | Stellt einem Sprachmodell eine Frage, wenn `help.ask` an ist (1.5). Wird von `admin.*.view` nicht abgedeckt |
| `admin.mascot.lens` | Hört die Bemerkungen zu langsamen Anfragen, wenn der Administrator sie eingeschaltet hat (1.5). Wird von `admin.*.view` nicht abgedeckt |
| `admin.mascot.settings.view` | Öffnet die Einstellungsseite des Panels |
| `admin.mascot.settings.update` | Ändert die Einstellungen des Panels |

Der Server prüft alle. Persönliche Einstellungen sind nur für ihre Besitzerin oder ihren Besitzer verfügbar.

## Was der Browser speichert

Zwei Schlüssel von `localStorage`, ohne Daten darüber, was die Person getan hat:

| Schlüssel | Enthält |
| --- | --- |
| `admin-mascot:welcome-at:v1` | Die Zeit der letzten Begrüßung |
| `admin-mascot:prefs:v1` | Die Entscheidungen, die der Server nicht speichern konnte: die eines Gastes, eines gesperrten Panels und einen Schreibzugriff, den der Server abgelehnt hat. Pause, Ruhemodus, Ausblenden und die bereits gezeigten Hinweise |

## Panels

Ein Plugin bedient ein Panel. In einer Anwendung mit mehreren Panels funktioniert das erste Panel ohne zusätzlichen Code.
Registrieren Sie für jedes weitere Panel eine Unterklasse, die ihm einen eigenen Namen, eine eigene Einstellungsseite und
einen eigenen Screen gibt, damit die gespeicherten Werte getrennt bleiben:

```php
use Dskripchenko\LaravelAdminMascot\MascotPlugin;

final class ClientMascotPlugin extends MascotPlugin
{
    public function name(): string
    {
        return 'mascot-client';          // Buchstaben, Ziffern, Bindestrich und Unterstrich, beginnt mit "mascot"
    }

    protected function settingsClass(): string
    {
        return ClientMascotSettings::class;   // erweitert MascotSettings, eigener slug()
    }

    protected function screenClass(): string
    {
        return ClientMascotScreen::class;     // erweitert MascotScreen, eigener slug()
    }
}
```

Registrieren Sie die Unterklasse für dieses Panel so, wie Sie jedes Plugin des Panels registrieren. Das Skript
installiert sich dann unter dem Namen `mascot-client`: Die URL seines Assets trägt `?plugin=mascot-client`, was das
Plugin selbst hinzufügt. Der Schlüssel `panels.<id>` der Konfiguration legt die Standardwerte dieses Panels fest.

## Die Anmeldeseite

Dort ist niemand angemeldet, die persönlichen Einstellungen gelten also nicht: Es werden die globalen Einstellungen und
die im Browser gespeicherten Entscheidungen verwendet. Die Anmeldeseite bekommt das Maskottchen nur, wenn
`show_on_login` aktiv ist. Das Maskottchen hat dort keine Menüeinträge Ihres Projekts, keinen Link zu den Einstellungen
und kein „Nicht stören“. Die Reaktion `privacy` funktioniert am Passwortfeld.

## Content Security Policy

Das Maskottchen braucht kein `unsafe-eval`, kein `wasm-unsafe-eval` und keine Inline-Skripte. Der kleine Loader
(`mascot.js`) ist das einzige Skript, das die Shell ausgibt. Er lädt `mascot-runtime.js` aus demselben Ordner mit einem
dynamischen `import()`, die Richtlinie muss also Skripte vom Origin des Panels erlauben (`script-src 'self'` oder eine
Nonce mit `'strict-dynamic'`). Die Stile der Figur liegen in ihrem Shadow Root und brauchen keine `style-src`-Ausnahme.

## Siehe auch

- [Hilfe](help.md)
- [Erste Schritte](getting-started.md)
- [Konzepte](concepts.md)
- [Datenschutz und Sicherheit](privacy.md)
