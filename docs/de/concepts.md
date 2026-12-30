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
  eingebaute Pack heißt `ball` und ist in 1.0 Teil des Bundles. Eigene Packs sind für 1.2 geplant, siehe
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
| Verkleidung | Sie arbeiten unter dem Konto einer anderen Person oder sehen das Panel als eine Rolle | `disguise` (ein Modifikator) |
| Blick | Der Cursor bewegt sich, wenn das Pack es unterstützt | `idle`, der dem Cursor folgt |
| Schlaf | Keine Eingabe seit 5 Minuten | `sleep` |

Spätere Versionen ergänzen eine Feier nach einem großen Import oder Download (1.2) und das Zeigen auf Elemente der
Oberfläche (1.3).

Wenn mehrere Reaktionen gleichzeitig zutreffen, gewinnt die mit der höheren Priorität: `privacy`, `danger`, `offline`,
`error`, `long-wait`, `thinking`, `search`, danach kurze Momente wie `success`. `privacy` steht absichtlich über
`danger`: Ein Geheimnis auf dem Bildschirm wiegt schwerer als jedes andere Signal.

Hintergrund-Polling, etwa die Zähler des Menüs und der Benachrichtigungen, zählt nicht als Wartezeit.

## Worauf es nie reagiert

- Die Eingabe in gewöhnlichen Feldern und der Inhalt irgendeines Feldes.
- Validierungsfehler einzelner Felder. Nur das Ergebnis des Absendens eines Formulars zählt.
- Autosave und Hintergrund-Polling.
- Informative Toasts und Warnungen.
- Was eine andere Person tut. Das Maskottchen reagiert nur auf das, was in diesem Tab passiert.

## Standardmäßig leise

- Eine Sprechblase zugleich. Höchstens eine Phrase pro 20 s und `success` höchstens einmal pro 30 s. Dieselbe Phrase
  wiederholt sich nie direkt hintereinander.
- Es nimmt nie den Fokus, macht kein Geräusch und fängt keine Klicks in seiner Umgebung ab. Es steht über den Toasts des
  Panels und über der Leiste ungespeicherter Änderungen am unteren Rand eines Formulars, deckt also nie „Speichern“ ab.
- Standardmäßig erscheinen Phrasen nur bei seltenen Ereignissen: der Begrüßung, einer langen Wartezeit, Fehlern, einer
  gefährlichen Aktion und dem einmaligen ⌘K-Hinweis.
- Keine Scherze nach einem Verlust. Nach `error`, `offline` und `blocked` ist die Phrase sachlich, oder es gibt keine.
- Ein Administrator kann alle Reaktionen für alle abschalten, und jede Person kann es für sich selbst tun.

## Bewegung und Barrierefreiheit

- Mit `prefers-reduced-motion: reduce` gibt es keine dauerhaften Animationen oder Bewegungen. Die Zustände erscheinen
  als ruhende Posen.
- Jede Person kann alle Animationen jederzeit anhalten: das Menü, dann Pause.
- Die Figur ist für Screenreader dekorativ (`aria-hidden`). Der Menü-Button hat einen zugänglichen Namen und einen
  sichtbaren Fokusring. Eine Phrase mit nützlicher Information wird vorgelesen, eine dekorative nicht.
- Das Maskottchen nimmt nicht den Fokus und ändert nicht die Tab-Reihenfolge. Sein Menü-Button kommt zuletzt.
- Nichts blinkt öfter als dreimal pro Sekunde.
- Auf Bildschirmen, die schmaler als 768 px sind, und beim Drucken ist das Maskottchen ausgeblendet. Unter 768 px wird
  nur der kleine Loader geladen, nicht die Runtime.

## Siehe auch

- [Konfiguration](configuration.md)
- [Eine eigene Figur](packs.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Katalog der Reaktionen, auf Russisch](../internal/behaviors.md)
