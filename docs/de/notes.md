---
title: Persönliche Notizen
audience: developer
status: stable
locale: de
translated_from: en/notes.md
translated_at: 2027-01-01
---

# Persönliche Notizen

Seit 1.7 hat das Menü des Maskottchens einen Eintrag „Notizen“. Eine Person schreibt kurze Notizen, die nur sie selbst
lesen kann, und kann das Maskottchen bitten, sie zu einer gewählten Zeit an eine Notiz zu erinnern. Diese Seite
beschreibt, wie das funktioniert, was Sie einrichten und was Sie Ihren Leuten sagen sollten.

## Was eine Person tut

1. Auf das Maskottchen klicken, dann „Notizen“. Es öffnet sich eine Karte mit der Liste der Notizen, einem Filterfeld
   und der Schaltfläche „Neue Notiz“.
2. Die Notiz schreiben. **Die erste Zeile ist der Titel**: Sie darf nicht leer sein und höchstens 60 Zeichen haben. Die
   ganze Notiz darf höchstens 300 Zeichen haben, und eine Person kann bis zu 20 Notizen führen. Die Karte zählt die
   Zeichen beim Tippen mit.
3. Für eine Erinnerung unter „Erinnern“ eine Zeit wählen. Die Zeit gilt nach der Uhr Ihres Browsers. Eine Erinnerung
   muss in der Zukunft liegen und höchstens ein Jahr (366 Tage) entfernt sein. „Erinnerung entfernen“ nimmt sie wieder
   weg.
4. Speichern. Die Liste zeigt den Titel und die Zeit der Erinnerung oder „Die Zeit ist vorbei“, wenn sie verstrichen
   ist. Zum Ändern die Notiz auswählen. „Löschen“ fragt noch einmal nach, bevor es löscht.

Der Filter durchsucht die Notizen, die die Karte schon hält, im Browser und sendet beim Tippen nichts. Die Karte selbst
trägt zwei Hinweise: „Bitte keine Passwörter hier speichern“ und „Erinnerungen funktionieren, solange das Panel
geöffnet ist“.

## Erinnerungen

Eine Erinnerung kommt **nur, solange das Panel in einem sichtbaren Tab geöffnet ist**. Das Paket hat keinen Scheduler,
keine Mail und keinen Push: Der Browser hält einen Timer für die nächste Erinnerung und fragt den Server nach der
Notiz, wenn er auslöst. Der Server übergibt eine Erinnerung nur einmal, an die erste Anfrage; ein zweiter Tab, ein
Neuladen oder ein Wiederholungsversuch zeigt sie deshalb nicht noch einmal.

- **Eine eigene Karte.** Die Erinnerung erscheint über der Notizkarte in einer eigenen Ebene, mit dem Titel der Notiz
  und den Schaltflächen „In 10 Minuten“, „In einer Stunde“, „Bis morgen“ (9:00 nach der Uhr der Person), „Notiz
  öffnen“ und „Schließen“. Sie nimmt nie den Fokus, und ein Screenreader liest sie als Statusmeldung vor. Wird die Karte
  mit einer Schaltfläche geschlossen, die den Fokus hielt, geht der Fokus zurück zur Notizkarte oder zum Maskottchen.
- **In einem sicheren Moment.** Eine Erinnerung wartet, solange das Maskottchen in `privacy`, `danger`, `offline`,
  `error`, `blocked` oder `lost` ist und 10 Sekunden danach, solange das Menü oder eine Karte der Hilfe oder einer
  Frage offen ist und solange der Tab verborgen ist. Sie geht nicht verloren: Der Browser schaut alle paar Sekunden
  wieder nach, und die Erinnerung kommt, sobald der Moment sicher ist. Der ruhige Modus, das Profil des Charakters und
  die Pause halten sie nicht zurück, denn die Person hat darum gebeten.
- **Verpasste Erinnerungen.** Eine Erinnerung, deren Zeit kam, während das Panel geschlossen war, wird nicht einzeln
  gezeigt. Beim Öffnen des Panels sagt eine Zeile „Verpasste Erinnerungen: N“ mit „Notizen öffnen“ und „Schließen“. Die
  Zeile enthält weder Titel noch Text.
- **Nach einem langen Schlaf** des Computers kann der Timer zu spät auslösen. Wenn der Tab zurückkehrt, schaut der
  Browser erneut nach, und eine verspätete Erinnerung wird wie eine gewöhnliche gezeigt.

Wer gar keine Erinnerungen will, schaltet die Notizen für sich aus (siehe unten).

## Einrichten

```bash
composer update dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

- `php artisan migrate` legt die Tabelle `admin_mascot_notes` an. Die Migration ist neu in 1.7, die früheren ändern
  sich nicht. Ohne sie sind die Notizen aus, und jede Anfrage an sie bekommt 404.
- `php artisan admin:publish` kopiert jetzt **drei** Dateien: `mascot.js`, `mascot-runtime.js` und `mascot-notes.js`.
  Fehlt die dritte (das Paket wurde aktualisiert, die Dateien nicht veröffentlicht), sagt das Maskottchen
  „Notizen sind gerade nicht verfügbar“, wenn die Person den Eintrag wählt, und der Rest funktioniert.
- Die Notizen sind für alle **eingeschaltet**, die das Recht `admin.mascot.view` haben. Ein neues Recht ist nicht nötig.
- Die Datei der Notizen (etwa 5 KB gzip) wird nur geladen, wenn eine Person „Notizen“ öffnet oder wenn beim Start der
  Seite eine Erinnerung dieser Person wartet. Wer nie eine Notiz schreibt, zahlt nichts dafür.

### Ausschalten

| Wo | Was es bewirkt |
| --- | --- |
| `'notes' => false` in `config/admin-mascot.php` | Die Notizen sind für das ganze Panel weg: kein Menüeintrag, keine Timer, die API antwortet 404. Was geschrieben wurde, bleibt in der Tabelle. Der Schlüssel wird nur aus der Konfigurationsdatei gelesen, nicht von der Einstellungsseite |
| `panels.<id>.notes` | Dasselbe für ein einzelnes Panel |
| Die Reaktion `notes` in `disabled_reactions` oder auf der Einstellungsseite des Panels | Dasselbe für alle, und man kann sie ändern, ohne die Konfigurationsdatei anzufassen |
| Die Reaktion `notes` im Bildschirm „Mascot“ | Eine Person schaltet die Notizen für sich aus. Das löscht sie nicht, und beim Wiedereinschalten sind sie wieder da. `lock_user_prefs` verbietet es |

Ausgeschaltete Notizen, eine Person ohne Recht und eine fehlende Tabelle bekommen dieselbe Antwort, 404, damit die
Antwort einem Außenstehenden nicht verrät, wie das Paket installiert ist. Eine Anfrage ohne angemeldete Person
bekommt 401.

## Der Anwendungsschlüssel

Der Text einer Notiz wird mit dem Schlüssel der Anwendung (`APP_KEY`) verschlüsselt, so wie ein `encrypted`-Cast in
Eloquent. Die Zeit der Erinnerung und der Besitzer sind nicht verschlüsselt, weil der Server Erinnerungen nach der Zeit
auswählt.

**Wenn Sie `APP_KEY` ändern, werden die Notizen unlesbar und gehen verloren.** Tragen Sie vor dem Wechsel des Schlüssels
den alten in `APP_PREVIOUS_KEYS` ein (Laravel 11 und neuer lesen ihre Daten mit den früheren Schlüsseln). Eine Notiz, die
sich nicht lesen lässt, bricht die Liste nicht: Die Karte zeigt „Diese Notiz lässt sich nicht lesen: Der
Anwendungsschlüssel hat sich geändert.“, und die Person kann sie löschen.

## Wer eine Notiz sieht

Nur ihre Autorin oder ihr Autor, und nur in den Notizen des Panels, in dem sie geschrieben wurde (zwei Panels einer
Anwendung haben getrennte Notizen). Es gibt keinen Bildschirm für Administratoren, keinen Export und kein Recht, die
Notizen anderer zu lesen. Die Notiz einer anderen Person und eine nicht vorhandene bekommen dieselbe Antwort, 404. Die
Notizen stehen nicht in der Suche des Panels (⌘K): Die Ergebnisse dieser Suche laufen durch das Register und die
Protokolle des Kerns, und der Text einer Notiz darf nicht weiter als bis zur eigenen API gelangen.

Der Text läuft nur zwischen dem Browser der Person und dem Server des Panels, in der Sitzung der Person. Er steht nicht
in den Ereignissen des Maskottchens, in `localStorage`, `sessionStorage`, Cookies, Attributen der Seite, der Konfiguration
der Seite, dem Audit des Panels oder einer Anfrage an ein Sprachmodell. Siehe
[Datenschutz und Sicherheit](privacy.md#persönliche-notizen-17).

### Ihre Protokolle

Das Paket schreibt den Text nirgends hin. Ihr Projekt kann es: Ein Reverse-Proxy, ein APM, eine Debug-Leiste oder ein
Log-Versender wie `laravel-elk-logger` können die **Rümpfe von Anfragen** aufzeichnen. Schließen Sie die Anfragen an
`mascot_notes` aus solchen Protokollen aus, so wie Sie es bei den Fragen an das Modell tun würden (`LLM_LOG_BODIES`). Der
Text einer Notiz steht im Rumpf der Anfrage, nie in der Adresse, deshalb ist das Zugriffsprotokoll des Webservers
sauber.

### Passwörter

Bitten Sie Ihre Leute, keine Passwörter oder Schlüssel in Notizen zu speichern. Die Verschlüsselung schützt eine Notiz
vor einem Datenbank-Dump oder einer Sicherung, nicht vor einer Person, die Zugriff auf die Anwendung hat.

## Die Demo und andere schreibgeschützte Panels

In einem Panel im Demo-Modus (`ADMIN_DEMO_READONLY`) lassen sich Notizen lesen, aber nicht schreiben: Speichern, Löschen
und Verschieben antworten 403 `demo_readonly`, die Karte erfährt es bei der ersten Ablehnung und sperrt ihre
Schaltflächen, und es kommen keine Erinnerungen, weil sie nicht als übergeben festgehalten werden könnten.

## Die API

Die Notizen haben einen eigenen Controller `mascot_notes` in der API des Panels, hinter `admin.mascot.view` und dem
Limit `throttle`:

| Aktion | Methode | Was sie tut |
| --- | --- | --- |
| `index` | GET | Alle Notizen der Person (bis 20) und die Wörter der Karte in der Sprache der Anfrage |
| `due` | GET | Die Serverzeit und die Zeiten der noch nicht übergebenen Erinnerungen, ohne Text |
| `store`, `update`, `destroy` | POST, PUT, DELETE | Eine Notiz schreiben, ändern und löschen. Kennung und Text stehen im Rumpf |
| `claim` | POST | Übergibt die fälligen Erinnerungen einmal. Antwortet mit Kennung und Titel |
| `snooze` | POST | Verschiebt eine Erinnerung auf eine spätere Zeit, höchstens 3 Tage voraus |

Fehler der Person antworten 422 mit Schlüssel und Meldung: `note_title_empty`, `note_title_long`, `note_too_long`,
`notes_limit`, `remind_in_past` und `remind_too_far`.

## Siehe auch

- [Datenschutz und Sicherheit](privacy.md#persönliche-notizen-17)
- [Konfiguration](configuration.md#configadmin-mascotphp)
- [Warum die Notizen so gebaut sind, auf Russisch](../adr/ADR-010-notes.md)
