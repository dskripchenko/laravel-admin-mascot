---
title: Konzepte
audience: developer
status: stable
locale: de
translated_from: en/concepts.md
translated_at: 2026-12-30
---

# Konzepte

## Das Maskottchen, das Pack, der Zustand

- **Maskottchen:** die Figur als Ganzes, mit ihrem Pack, den Zuständen, Reaktionen, dem Menü und den Phrasen.
- **Pack:** die Dateien, die eine Figur beschreiben: `mascot.json`, eine SVG-Zeichnung und eine CSS-Datei. Das
  eingebaute Pack heißt `ball` und ist in 1.0 Teil des Bundles. Eigene Packs funktionieren seit 1.2, siehe
  [Eine eigene Figur](packs.md).
- **Zustand:** eine benannte Pose oder Animation wie `idle`, `thinking` oder `privacy`. Ein Pack zeichnet die Zustände,
  die es kann. Die fehlenden ersetzt eine Rückfallkette.
- **Reaktion:** eine Regel „ein Ereignis im Panel führt zu einem Zustand und vielleicht zu einer Phrase“.
- **Phrase:** ein kurzer Text in einer Sprechblase neben der Figur.

Ein Pack beschreibt die Figur, nicht das Verhalten. Das Maskottchen entscheidet, was gezeigt wird, das Pack entscheidet,
wie es aussieht.

## Worauf es reagiert

Die Schwellenwerte in der Tabelle sind die Standardwerte, ein Administrator kann sie ändern
([Konfiguration](configuration.md)).

| Reaktion | Wann | Zustand |
| --- | --- | --- |
| Begrüßung | Die erste Seite nach der Anmeldung, höchstens einmal in 8 Stunden | `welcome` |
| Nachdenken | Eine Anfrage dauert länger als 1,2 s | `thinking` |
| Lange Wartezeit | Eine Anfrage dauert länger als 8 s | `long-wait` |
| Suche | Die ⌘K-Palette ist geöffnet | `search` |
| Nichts gefunden | Die Suche liefert keine Ergebnisse | `shrug` |
| Erfolg | Ein Erfolgs-Toast | `success` |
| Fehler | Eine Anfrage schlägt fehl oder ein Fehler-Toast erscheint, höchstens einmal in 10 s | `error` |
| Vorsicht | Die Bestätigung einer destruktiven Aktion ist geöffnet | `danger` |
| Geheimnis | Ein geheimes Feld hat den Fokus, oder ein einmaliger Wert wird angezeigt | `privacy` |
| Kein Zugriff, nicht gefunden | Die Seite 403 oder 404 | `blocked`, `lost` |
| Offline | Der Browser ist offline, oder Anfragen scheitern am Netzwerk | `offline` |
| Neue Benachrichtigung | Die Zahl der ungelesenen Benachrichtigungen wächst (Kern 1.85) | `success` oder `error` nach ihrer Stufe, siehe [Signale anderer Pakete](#signale-anderer-pakete) |
| Stimmung des Systems | Ein Indikator der oberen Leiste steht auf `warning` oder `error` (Kern 1.85) | `concern` (ein Modifikator, ein Abzeichen an der Figur) |
| Verkleidung | Sie arbeiten unter dem Konto einer anderen Person oder sehen das Panel als eine Rolle | `disguise` (ein Modifikator) |
| Blick | Der Cursor bewegt sich, wenn das Pack es unterstützt | `idle`, der dem Cursor folgt |
| Langsame Anfrage | Eine Anfrage dauerte 3 s oder länger, und der Server hat gemeldet, wohin die Zeit ging (Kern 1.87, standardmäßig aus), siehe [Bemerkungen zur Geschwindigkeit](#bemerkungen-zur-geschwindigkeit-die-linse) | eine Bemerkung in der Sprechblase, keine Pose |
| Schlaf | Keine Eingabe seit 5 Minuten | `sleep` |

Spätere Versionen ergänzen das Zeigen auf Elemente der Oberfläche (1.4) und eine Feier nach einem großen
Import oder Download.

Wenn mehrere Reaktionen gleichzeitig zutreffen, gewinnt die mit der höheren Priorität: `privacy`, `danger`, `offline`,
`error`, `long-wait`, `thinking`, `search`, danach kurze Momente wie `success`. `privacy` steht absichtlich über
`danger`: Ein Geheimnis auf dem Bildschirm wiegt schwerer als jedes andere Signal.

Hintergrund-Polling, etwa die Zähler des Menüs und der Benachrichtigungen, zählt nicht als Wartezeit.

## Worauf es nie reagiert

- Die Eingabe in gewöhnlichen Feldern und der Inhalt irgendeines Feldes.
- Validierungsfehler einzelner Felder. Nur das Ergebnis des Absendens eines Formulars zählt.
- Autosave und Hintergrund-Polling.
- Informative Toasts und Warnungen.
- Eine Benachrichtigung der Stufe `info`. Eine der Stufe `warning` löst nur eine Phrase aus, und nur wenn der Administrator die Phrasen eingeschaltet hat.
- Was eine andere Person tut. Das Maskottchen reagiert nur auf das, was in diesem Tab passiert.

## Standardmäßig leise

- Eine Sprechblase zugleich. Höchstens eine Phrase pro 20 s und `success` höchstens einmal pro 30 s. Dieselbe Phrase
  wiederholt sich nie direkt hintereinander.
- Es nimmt nie den Fokus, macht kein Geräusch und fängt keine Klicks in seiner Umgebung ab. Es steht über den Toasts des
  Panels und über der Leiste ungespeicherter Änderungen am unteren Rand eines Formulars, deckt also nie „Speichern“ ab.
- Die Phrasen der Grundfälle erscheinen nur bei seltenen Ereignissen: der Begrüßung, einer langen Wartezeit, Fehlern,
  einer gefährlichen Aktion und dem einmaligen ⌘K-Hinweis. Die Bemerkungen des Profils `lively` kommen in vier ruhigen
  Situationen hinzu (siehe [Charakter](#charakter)). Ein Administrator, der die Ruhe von 1.0 will, setzt das Profil
  `plain`.
- Keine Scherze nach einem Verlust. Nach `error`, `offline` und `blocked` ist die Phrase sachlich, oder es gibt keine.
- Die Phrasen zu Benachrichtigungen und zur oberen Leiste sind standardmäßig aus (`signal_phrases`, siehe [Konfiguration](configuration.md)).
- Ein Administrator kann alle Reaktionen für alle abschalten, und jede Person kann es für sich selbst tun.

## Signale anderer Pakete

Seit dem Kern 1.85 meldet das Panel dem Maskottchen, wenn die Zahl der ungelesenen Benachrichtigungen wächst und wenn ein
Indikator der oberen Leiste seinen Status wechselt. Das Maskottchen liest nur die Stufe der neuen Benachrichtigung sowie
den Schlüssel und den Status des Indikators. Es sieht weder den Titel noch den Text einer Benachrichtigung, noch die
Beschriftung, den Hinweis oder die Adresse eines Indikators.

- **Eine neue Benachrichtigung.** Eine Benachrichtigung der Stufe `success` ergibt den Moment `success`, eine der Stufe
  `error` den Moment `error`, mit den üblichen Pausen (30 s und 10 s). Eine der Stufe `warning` löst die Phrase „New
  notification“ aus, nur wenn `signal_phrases` an ist. `info` löst nichts aus. Nichts geschieht beim ersten Lesen des
  Zählers, beim Lesen von Benachrichtigungen und in einem verborgenen Tab.
- **Die Stimmung des Systems.** Solange mindestens ein Indikator auf `warning` oder `error` steht, trägt die Figur ein
  Abzeichen (der Modifikator `concern`) in der Farbe des schlimmsten Status. Das Abzeichen verschwindet, wenn alle
  Indikatoren wieder `ok` sind. Wenn ein Indikator auf `error` springt, kann das Maskottchen „There is a warning in
  the top bar“ sagen, höchstens einmal in 30 Minuten und nur bei eingeschaltetem `signal_phrases`. Das Abzeichen ist für
  die Personen, denen das Panel den Indikator zeigt: Es gibt kein eigenes Recht.
- Beide lassen sich als Reaktionen abschalten, `notifications` und `concern`.

Was gezeigt wird, entscheidet das Paket, dem der Indikator oder die Benachrichtigung gehört. Das Maskottchen folgt nur der oberen Leiste. Die beiden Phrasen gibt es bisher auf Englisch und Russisch.

## Bemerkungen zur Geschwindigkeit (die Linse)

Seit 1.5 kann das Maskottchen sagen, wie lange eine langsame Anfrage gedauert hat und wo der Server die Zeit verbracht
hat. Es ist eine kurze Bemerkung in der Sprechblase, zum Beispiel „Das hat 4,2 s gedauert. Der Server antwortete in
3,9 s: Datenbank 2,7 s, Abfragen: 41, ausgehende Aufrufe 0,6 s“. Meldet der Server nur die Gesamtzeit, ist die Bemerkung
kürzer: „Das hat 4,2 s gedauert, der Server antwortete in 3,9 s“.

- **Standardmäßig aus.** Der Administrator schaltet sie mit dem Schlüssel `lens` der Konfiguration oder auf der
  Einstellungsseite ein. Nur Personen mit dem Recht `admin.mascot.lens` hören die Bemerkungen, und jede Person kann die
  Reaktion `lens` für sich abschalten.
- **Die Zahlen kommen vom Server.** Der Kern 1.87 liest den Header `Server-Timing` einer API-Antwort und gibt vier Zahlen
  in `request:end` als `timing` weiter: die Gesamtzeit, die Zeit der Datenbank, die Zahl der Abfragen und die Zeit
  ausgehender Aufrufe. `laravel-telemetry` sendet den Header: Einer angemeldeten Person gibt es alle vier, einem Gast und
  in seinem Modus `total` nur die Gesamtzeit. Ohne den Header gibt es keine Bemerkung. Eine API auf einer anderen Origin
  muss den Header mit `Access-Control-Expose-Headers: Server-Timing` freigeben.
- **Für die lange Bemerkung braucht das Panel den Modus `full`.** Im Modus `auto` hält `laravel-telemetry` eine Person
  für angemeldet, wenn der Standard-Guard der Anwendung einen Benutzer hat. Das Panel meldet Personen über einen eigenen
  Guard (`admin`) an, deshalb erhält es bei `auto` nur die Gesamtzeit, und die Bemerkung ist die kurze. Setzen Sie
  `server_timing` auf `full` (`TELEMETRY_SERVER_TIMING=full`), um die lange zu erhalten. Dann trägt jede Antwort die
  Aufschlüsselung, auch die an einen Gast.
- **Wann.** Eine Anfrage war erfolgreich, war kein Hintergrund-Polling, und die Person hat 3 Sekunden oder länger
  gewartet (eine feste Schwelle). Die Gesamtzeit des Servers ist nicht größer als die Wartezeit. Höchstens eine
  Bemerkung in 60 Sekunden, und nur in einem sicheren Moment: nicht im Ruhemodus oder in der Pause, der Tab ist sichtbar,
  nicht während `privacy`, `danger`, `offline`, `error`, `blocked` oder `lost` und nicht in den 10 Sekunden danach, und
  unter der gemeinsamen Pause der Bemerkungen (20 Sekunden).
- **Nicht für die eigene Frage.** Die Anfrage einer Frage an ein Sprachmodell ([Hilfe](help.md#frage-stellen)) löst keine
  Bemerkung aus.
- **Was sie sagt.** Nur Zahlen und die Namen der Teile: nie eine Adresse, den Namen einer Metrik oder den Text einer
  Abfrage. Sekunden haben eine Nachkommastelle in der Sprache des Panels, und weniger als eine Sekunde steht in
  Millisekunden. Wie die anderen Bemerkungen der Figur ist sie dekorativ und für Screenreader verborgen.

## Charakter

Seit 1.1 hat das Maskottchen einen Charakter. Der Charakter ist ein **Profil**. Ein Administrator legt das Profil fest,
das die Leute bekommen, und das lebendigste, das jemand wählen darf ([Konfiguration](configuration.md#charakter)).

| Profil | Was es hinzufügt |
| --- | --- |
| `plain` | Nichts. Das Maskottchen verhält sich wie in 1.0: eine Phrase pro Fall, kein Leben im Ruhezustand, keine Bemerkungen |
| `calm` | Leben im Ruhezustand und einige Varianten der Phrasen für die Begrüßung und die lange Wartezeit |
| `lively` | Alles von `calm`, die Bemerkungen unten und die saisonalen Looks. Das ist der Standard |

### Leben im Ruhezustand

Wenn der Ball zur Ruhe kommt, atmet er dreimal und hält dann still. Ein Atmen ohne Ende würde den Browser zwingen, jedes
Bild neu zu zeichnen. Der Ball blinzelt, blickt hin und wieder zur Seite, wiegt sich, streckt sich oder schüttelt sich,
und 1,5 s bevor er einschläft, gähnt er. Im Schlaf atmet er langsam weiter. Die vier langsamen Bewegungen sind CSS-Animationen
des Packs mit Perioden von 29, 43, 67 und 97 s. Jede Bewegung dauert nur einige Prozent ihrer Periode, in der übrigen
Zeit ändert sich nichts. Die Seite startet dafür keinen Timer. Der Beginn jeder Bewegung wird einmal zufällig gewählt,
daher sehen zwei Personen ein unterschiedliches Muster.

Das Leben im Ruhezustand läuft nur im Zustand `idle`. Es stoppt bei einer Pause, mit `prefers-reduced-motion: reduce`
und in einem verborgenen Tab.

### Bemerkungen

Eine Bemerkung ist eine kurze Zeile mit einer Pose. Sie richtet sich an die Situation, nie an die Person oder ihre
Arbeit. Die Liste der Situationen ist geschlossen:

| Situation | Wann | Pose |
| --- | --- | --- |
| Warten | Dieselbe Anfrage läuft 30 s, dann 60 s. Endet sie ohne Fehler und hat das Maskottchen schon gebrummt, kommt eine Zeile der Erleichterung | `squint`, dann `huff` |
| Aufwachen | Die erste Eingabe nach einem Schlaf von mindestens 10 Minuten (15 Minuten ohne Eingabe) | `stretch` |
| Klicks | Drei Klicks auf die Figur innerhalb von 1,5 s. Der erste öffnet wie gewohnt das Menü, der dritte schließt es und bekommt eine Antwort | `huff` |
| Ruhemodus | Eine Person schaltet den Ruhemodus im Menü oder auf dem Screen „Mascot“ auf dieser Seite ein. Eine letzte Zeile | `nod` |

Die Grenzen halten die Bemerkungen selten:

- Höchstens drei Bemerkungen während eines Wartens, und das nächste Warten brummt frühestens 3 Minuten später.
  Hintergrund-Polling zählt nicht als Warten.
- Eine Bemerkung beim Aufwachen höchstens einmal in 30 Minuten.
- Klicks werden in drei Stufen beantwortet. Nach der dritten Antwort schweigt das Maskottchen 5 Minuten. Ein Klick ist
  die eigene Handlung der Person, deshalb gilt die allgemeine Pause von 20 s zwischen Phrasen hier nicht.
- Die Zeile des Ruhemodus höchstens einmal pro Minute, nie beim Laden der Seite und nie, wenn der Administrator den
  Ruhemodus gesetzt hat.
- Höchstens 8 Bemerkungen pro Seitenaufruf.

Die Bemerkungen scherzen nie über die Person, darüber, wie schnell oder wie oft sie arbeitet, oder über die Uhrzeit.
Nach einem Fehler, einem Verbindungsverlust oder einer Ablehnung sagt das Maskottchen nur, was zählt.

### Saisonale Looks und Bemerkungen an Feiertagen

Seit 1.6 hat der eingebaute Ball einen Look für sechs Feiertage, und das Profil `lively` zeigt ihn, solange der
Feiertag nah ist. Die Daten stammen von der Uhr des Browsers: Jede Person sieht den Look nach ihrem eigenen Kalender,
und der Server erfährt das Datum nicht.

| Look | Wann er läuft |
| --- | --- |
| `new-year` | vom 20. Dezember bis zum 10. Januar |
| `valentines-day` | 14. Februar, drei Tage davor und danach |
| `defenders-day` | 23. Februar, drei Tage davor und danach |
| `womens-day` | 8. März, drei Tage davor und danach |
| `programmers-day` | der 256. Tag des Jahres (13. September, im Schaltjahr der 12.), drei Tage davor und danach |
| `halloween` | vom 24. bis zum 31. Oktober |

Zu den Looks kommen zwei kleine Überraschungen, sonst nichts. Am Tag des Feiertags selbst gratuliert das Maskottchen
statt der Begrüßung, einmal pro Sitzung. Im Zeitfenster einer Saison bekommt eine Klickserie eine festliche Antwort
statt des Brummens. Beides hängt nur vom Datum und von Klicks auf das Maskottchen selbst ab: Es liest nichts, was eine
Person eintippt, zählt nichts und merkt sich nichts Neues.

Ein Look erscheint nur, wenn das Profil `lively` ist, die Reaktion `seasons` nicht abgeschaltet ist, das Pack den Look
zeichnet (das Beispiel Pebble zeichnet keinen) und sein Renderer Saisons zeichnen kann. Ruhemodus und Pause nehmen einen
Look nicht weg, denn ein Look hat keine Worte und bewegt sich nur kurz. Die Bemerkungen zu den Feiertagen gibt es auf
Englisch und Russisch. Auf Deutsch und Chinesisch sind die Looks zu sehen, die Bemerkungen warten auf die Durchsicht
durch Muttersprachler. In den unsicheren Momenten schweigen sie wie die übrigen Bemerkungen (siehe
[Wo es schweigt](#wo-es-schweigt)).

Das Datum wird gelesen, wenn die Seite sich öffnet, auf jeder neuen Seite des Panels und wenn ein Tab wieder nach vorn
kommt. Ein lange offener Tab wechselt den Look beim nächsten dieser Anlässe, nicht um Mitternacht: Die Seite führt
dafür keinen Timer.

### Wo es schweigt

Leben im Ruhezustand, Posen und Bemerkungen beginnen und laufen in diesen Fällen nicht weiter:

- in `privacy`, `danger`, `offline`, `error`, `blocked` und `lost` und für 10 s danach;
- bei einer Pause, mit `prefers-reduced-motion` und in einem verborgenen Tab (die Bewegung);
- im Ruhemodus (die Phrasen), außer der letzten Zeile beim Einschalten des Ruhemodus;
- in einer Sprache, für die das Paket keine Varianten der Bemerkungen hat: Dort arbeitet `lively` wie `calm`. In 1.1 sind
  das Englisch und Russisch;
- wenn die Reaktion abgeschaltet ist, von einem Administrator oder von der Person (`life`, `grumble`, `poke` und `seasons`, siehe
  [Konfiguration](configuration.md#abschaltbare-reaktionen)).

Die Phrasen von `error`, `danger` und der ⌘K-Hinweis bleiben in einer Variante und sachlich.

## Bewegung und Barrierefreiheit

- Mit `prefers-reduced-motion: reduce` gibt es keine dauerhaften Animationen oder Bewegungen. Die Zustände erscheinen
  als ruhende Posen.
- Jede Person kann alle Animationen jederzeit anhalten: das Menü, dann Pause.
- Die Figur ist für Screenreader dekorativ (`aria-hidden`). Der Menü-Button hat einen zugänglichen Namen und einen
  sichtbaren Fokusring. Eine Phrase mit nützlicher Information wird vorgelesen. Eine dekorative nicht, und jede
  Bemerkung des Charakters ist dekorativ.
- Das Maskottchen nimmt nicht den Fokus und ändert nicht die Tab-Reihenfolge. Sein Menü-Button kommt zuletzt.
- Nichts blinkt öfter als dreimal pro Sekunde.
- Das Ziehen des Maskottchens ist optional. Die Ecke wird auch auf dem Screen „Mascot“ festgelegt, ebenso mit der
  Tastatur, sodass nichts vom Ziehen abhängt (WCAG 2.5.7). Mit `prefers-reduced-motion: reduce` springt die Figur ohne
  Gleiten in die Ecke.
- Auf Bildschirmen, die schmaler als 768 px sind, und beim Drucken ist das Maskottchen ausgeblendet. Unter 768 px wird
  nur der kleine Loader geladen, nicht die Runtime.

## Siehe auch

- [Konfiguration](configuration.md)
- [Eine eigene Figur](packs.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Katalog der Reaktionen, auf Russisch](../internal/behaviors.md)
