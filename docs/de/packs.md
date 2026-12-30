---
title: Eine eigene Figur
audience: developer
status: draft
locale: de
translated_from: en/packs.md
translated_at: 2026-12-30
---

# Eine eigene Figur

> **Geplant für 1.1.** In 1.0 ist die einzige Figur das eingebaute „Ball“, Teil des Bundles: Das Paket liest noch keine
> Packs aus Ihren Ordnern, und `php artisan mascot:validate` gibt es nicht. Diese Seite beschreibt das Format, wie es
> geplant ist. Schema 1 kann sich vor der Veröffentlichung noch ändern.

Ein Projekt bindet sein eigenes Maskottchen als Pack aus Dateien ein, ohne PHP und ohne JavaScript. Das Maskottchen
entscheidet, was gezeigt wird, und Ihr CSS entscheidet, wie es aussieht. Ein Pack über das Panel hochzuladen ist nicht
geplant: Ein Pack ist Teil der Dateien des Projekts.

## Was ein Pack ist

```text
ball/
  mascot.json     das Manifest, Pflicht
  ball.svg        die Zeichnung, Pflicht
  ball.css        Animationen und Gestaltung, Pflicht
  README.md       Beschreibung, Urheberschaft, Lizenz (empfohlen)
```

Legen Sie den Ordner unter einen Pfad, der in `config('admin-mascot.packs')` steht. Packs, die in Composer-Paketen
kommen, werden an einer Markierung in `composer.json` gefunden (geplant für 1.1, der Schlüssel steht noch nicht fest).
Das eingebaute Pack `ball` ist genauso aufgebaut.

## Das Manifest

```json
{
  "schema": 1,
  "id": "ball",
  "name": { "en": "Ball", "ru": "Шарик" },
  "version": "1.0.0",
  "author": "Denis Skripchenko",
  "license": "MIT",
  "renderer": "svg",
  "files": { "image": "ball.svg", "styles": "ball.css" },
  "size": { "width": 96, "height": 96 },
  "look": { "group": "eyes", "radius": 3 },
  "states": {
    "idle": {},
    "thinking": {},
    "success": { "duration": 1200 },
    "privacy": {}
  },
  "variables": {
    "light": { "--mascot-body": "#4f46e5", "--mascot-accent": "#ffffff" },
    "dark": { "--mascot-body": "#818cf8", "--mascot-accent": "#1e1b4b" }
  }
}
```

| Feld | Typ | Pflicht | Bedeutung |
| --- | --- | --- | --- |
| `schema` | integer | ja | Die Schema-Version, jetzt `1` |
| `id` | string | ja | `^[a-z0-9][a-z0-9-]{1,31}$`, unter den Packs eindeutig |
| `name` | object | ja | Der Name pro Sprache, der Schlüssel `en` ist Pflicht |
| `version` | string | ja | Die Version des Packs (semver) |
| `author` | string | ja | Der Autor |
| `license` | string | ja | Die SPDX-ID der Lizenz der Grafik (`MIT`, `CC-BY-4.0`) |
| `renderer` | string | ja | In Schema 1 nur `svg`. `rive`, `lottie` und `sprite` sind reserviert |
| `files` | object | ja | `image` (SVG) und `styles` (CSS), Pfade relativ zum Ordner des Packs |
| `size` | object | ja | `width` und `height` der Basisgröße in px |
| `anchor` | object | nein | `x` und `y` von 0 bis 1: der Punkt, an dem Sprechblase und Zeiger ansetzen |
| `look` | object | nein | `group` (die ID der Pupillengruppe) und `radius` (px): schaltet den Blick ein, der dem Cursor folgt |
| `states` | object | ja | Die Zustände, die das Pack implementiert |
| `variables` | object | nein | Stilvariablen für `light` und `dark` |
| `phrases` | object | nein | Phrasen, die die eingebauten ersetzen, pro Sprache |

Unbekannte Felder werden abgelehnt. Das schützt vor Tippfehlern und hält Code aus dem Manifest heraus.

## Zustände und Rückfälle

Nur `idle` ist Pflicht. Ein Zustand, der nicht in `states` steht, wird durch seine Rückfallkette ersetzt. Für jeden
Zustand in `states` können Sie `duration` setzen, die Länge eines Moments in Millisekunden (ein Zustand, der gilt,
solange eine Bedingung erfüllt ist, braucht keine), und `fallback`, Ihre eigene Kette.

Die Zustände des Vokabulars v1:

| Zustand | Art | Bedeutung |
| --- | --- | --- |
| `idle` | Basis | Ruhe: atmet, blinzelt, folgt vielleicht dem Cursor |
| `sleep` | Basis | Keine Eingabe seit 5 Minuten |
| `welcome` | Moment | Eine Begrüßung |
| `thinking` | dauert an | Eine Wartezeit über dem Schwellenwert |
| `long-wait` | dauert an | Die Wartezeit zieht sich hin |
| `search` | dauert an | Die Suchpalette ist geöffnet |
| `shrug` | Moment | Die Suche hat nichts gefunden |
| `success` | Moment | Eine Operation war erfolgreich |
| `celebrate` | Moment | Eine große Operation ist beendet (selten) |
| `error` | Moment | Eine Operation ist fehlgeschlagen |
| `danger` | dauert an | Eine destruktive Aktion wartet auf Bestätigung |
| `privacy` | dauert an | Ein Geheimnis wird getippt oder ein einmaliger Wert wird angezeigt |
| `blocked` | Moment | Kein Zugriff, die Seite 403 |
| `lost` | Moment | Die Seite 404 |
| `offline` | dauert an | Keine Verbindung zum Server |
| `point-at` | Moment | Zeigt auf ein Element (seit 1.2) |

Die Standardketten:

| Zustand | Kette |
| --- | --- |
| `sleep`, `welcome`, `thinking`, `search`, `success`, `error`, `danger`, `privacy`, `point-at` | `idle` |
| `long-wait` | `thinking`, `idle` |
| `shrug` | `search`, `idle` |
| `celebrate` | `success`, `idle` |
| `blocked`, `offline` | `error`, `idle` |
| `lost` | `shrug`, `search`, `idle` |

Der Validator lehnt Zyklen und unbekannte Zustände ab. Ist kein Zustand einer Kette implementiert, bleibt das
Maskottchen im aktuellen.

Modifikatoren lassen sich mit jedem Zustand kombinieren: `disguise`, `paused`, `reduced` (reduzierte Bewegung) und
`dark`.

## Zeichnen

Das Maskottchen setzt das SVG des Packs in einen Shadow Root und setzt am Wurzelelement `<svg>`:

- `data-state`, den aktuellen Zustand (`idle`, `thinking`, `privacy` und so weiter);
- `data-modifiers`, die Modifikatoren, durch Leerzeichen getrennt;
- `--look-x` und `--look-y` von -1 bis 1, die Richtung des Blicks, wenn das Manifest `look` setzt;
- die Stilvariablen.

Sie schreiben CSS auf Grundlage dieser Attribute:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <rect class="body" x="16" y="20" width="64" height="64" rx="16"/>
  <g id="eyes">
    <circle class="eye" cx="38" cy="48" r="6"/>
    <circle class="eye" cx="58" cy="48" r="6"/>
  </g>
  <rect class="lids" x="28" y="40" width="40" height="16" rx="8"/>
</svg>
```

```css
.body { fill: var(--mascot-body); }
.eye { fill: var(--mascot-accent); transform-box: fill-box; transform-origin: center; }
.lids { fill: var(--mascot-body); opacity: 0; }

#eyes { transform: translate(calc(var(--look-x, 0) * 3px), calc(var(--look-y, 0) * 3px)); }

svg[data-state="idle"] .eye { animation: blink 4s infinite; }
svg[data-state="privacy"] .lids { opacity: 1; }

@keyframes blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }
```

Regeln für die Autorin oder den Autor:

1. **Ein Zustand muss ohne Animation lesbar sein.** Bei reduzierter Bewegung schaltet das Maskottchen Animationen und
   Übergänge ab. Legen Sie den Unterschied zwischen den Zuständen mit Eigenschaften fest (`opacity`, `transform`,
   Farbe), nicht allein mit `@keyframes`.
2. **Bewegen Sie nur `transform` und `opacity`.** Sie laufen auf dem Compositor und berechnen das Layout nicht neu.
   `fill` ist für einen Farbwechsel in Ordnung.
3. **Blinken Sie nicht öfter als dreimal pro Sekunde.**
4. **Wiederholte Animationen pausieren.** Mit `data-modifiers~="paused"` setzt das Maskottchen
   `animation-play-state: paused`. Verlassen Sie sich nicht auf JavaScript.
5. **Nehmen Sie Farben aus Variablen.** Fest eingetragene Farben zerstören das dunkle Theme.

## Themes

`variables.light` und `variables.dark` enthalten Paare aus einem Variablennamen und einem Wert. Die Namen beginnen mit
`--mascot-`. Das Maskottchen wendet den Satz an, der zum Theme des Panels passt, beim Start und beim Wechsel des Themes.
Die Werte werden als Farben, Zahlen mit Einheiten und Schlüsselwörter geprüft, ohne `url()`. Die empfohlenen Namen sind
`--mascot-body`, `--mascot-accent`, `--mascot-outline`, `--mascot-eye` und `--mascot-bubble`.

## Was erlaubt ist

Der Server bereinigt das Pack anhand von Listen des Erlaubten. Diese Listen sind der Vorschlag für die erste Version und
wachsen, wenn ein echter Bedarf und eine Sicherheitsprüfung vorliegen.

| | Erlaubt | Verboten |
| --- | --- | --- |
| **SVG** | `svg`, `g`, `defs`, `symbol`, `use` (nur `#id`), `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `title`, `desc`. Geometrie- und Darstellungsattribute, `id`, `class` | `script`, `style`, `foreignObject`, `image`, `a`, `animate*`, `set`, jeder Filter (`filter`, `fe*`), die Attribute `on*` und `style`, externes `href` |
| **CSS** | Selektoren nach Klasse, ID und den Attributen `data-state` und `data-modifiers`. `transform`, `transform-origin`, `transform-box`, `opacity`, `fill`, `stroke*`, `animation*`, `transition*`, `visibility`, Custom Properties, `@keyframes`, `url(#id)` auf einen Verlauf oder eine Maske innerhalb des SVG | `@import`, `@font-face`, ein `url()`, das kein Fragment ist, `filter`, `backdrop-filter`, `position`, `content`, `behavior`, `expression()` |

Filter sind wegen der Kosten des Zeichnens und wegen der Angriffsfläche ausgeschlossen.

## Limits

| Prüfung | Wert (ein Startwert) |
| --- | --- |
| SVG | bis zu 100 KB |
| CSS | bis zu 50 KB |
| Das gesamte Pack | bis zu 300 KB |
| Das Manifest | Schema `1`, unbekannte Felder werden abgelehnt |
| Rückfallketten | keine Zyklen, keine unbekannten Zustände |
| Pflichtfelder | `schema`, `id`, `name.en`, `version`, `author`, `license`, `renderer`, `files`, `size`, `states.idle` |

## Ihr Pack prüfen

```bash
php artisan mascot:validate path/to/ball
```

Der Befehl führt jede Prüfung aus, gibt die Fehler zeilenweise aus und endet bei jedem Fehler mit einem Exit-Code
ungleich null. Der Server führt dieselben Prüfungen aus, wenn er ein Pack lädt. Ein Pack mit einem Fehler wird nicht
geladen: Stattdessen arbeitet das eingebaute Pack, und der Fehler wird ins Log geschrieben und in den Einstellungen
angezeigt.

## Phrasen, Lizenz und Versionen

- `phrases` im Manifest ersetzen die eingebauten Phrasen pro Sprache, sodass eine Figur mit eigener Stimme sprechen
  kann. Phrasen werden als Text angezeigt, nie als HTML.
- Tragen Sie die Lizenz der Grafik in `license` ein. Stellen Sie sicher, dass Sie die Zeichnung nutzen und verbreiten
  dürfen.
- `schema` ist eine ganze Zahl. Ein neues optionales Feld ändert sie nicht. Das Entfernen eines Feldes oder die Änderung
  seiner Bedeutung erhöht sie. Das Maskottchen lehnt ein Pack mit einem Schema ab, das es nicht unterstützt.

## Siehe auch

- [Konzepte](concepts.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Pack-Format, auf Russisch](../internal/mascot-pack.md)
