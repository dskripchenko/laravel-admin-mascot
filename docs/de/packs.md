---
title: Eine eigene Figur
audience: developer
status: stable
locale: de
translated_from: en/packs.md
translated_at: 2026-12-31
---

# Eine eigene Figur

Ein Projekt bindet sein eigenes Maskottchen als Pack aus Dateien ein, ohne PHP und ohne JavaScript. Das Maskottchen
entscheidet, was gezeigt wird, und Ihr CSS entscheidet, wie es aussieht. Seit 1.2 liest das Paket Packs aus Ihren
Ordnern und aus Composer-Paketen, und `php artisan mascot:validate` prüft ein Pack. Ein Pack über das Panel
hochzuladen ist nicht geplant: Ein Pack ist Teil der Dateien des Projekts.

## Ihr erstes Pack in fünf Schritten

1. Kopieren Sie den Ordner [`docs/examples/pebble`](../examples/pebble/) aus dem Repository in Ihr Projekt, zum Beispiel
   nach `resources/mascot/my-pack`.
2. Ändern Sie in `mascot.json` `id`, `name`, `author` und `license`. Benennen Sie die SVG- und die CSS-Datei um und
   passen Sie `files` an.
3. Zeichnen Sie im SVG und gestalten Sie im CSS. Wie, steht unter [Zeichnen](#zeichnen) und
   [Was erlaubt ist](#was-erlaubt-ist).
4. Führen Sie `php artisan mascot:validate resources/mascot/my-pack` aus, bis der Befehl meldet, dass das Pack gültig
   ist.
5. Tragen Sie den übergeordneten Ordner in `config/admin-mascot.php` ein: `'packs' => [resource_path('mascot')]`. Öffnen
   Sie die Einstellungsseite des Maskottchens, wählen Sie Ihr Pack unter „Pack der Figur“ und speichern Sie.

## Was ein Pack ist

```text
pebble/
  mascot.json     das Manifest, Pflicht
  pebble.svg      die Zeichnung, Pflicht
  pebble.css      Animationen und Gestaltung, Pflicht
  README.md       Beschreibung, Urheberschaft, Lizenz (empfohlen)
```

Verwendet werden nur die drei Pflichtdateien. Der Ordner hat höchstens 64 Dateien in höchstens 4 Ebenen, keine
symbolischen Links, und das Pack als Ganzes bleibt innerhalb der [Limits](#limits). Das eingebaute Pack `ball` ist
genauso aufgebaut.

## Wo Packs gefunden werden

Das Paket sucht an drei Stellen, in dieser Reihenfolge:

1. das eingebaute Pack `ball`;
2. die Pfade in `config('admin-mascot.packs')`. Ein Pfad ist ein Pack (ein Ordner mit `mascot.json`) oder ein Ordner
   voller Packs. Ein relativer Pfad zählt vom Wurzelverzeichnis der Anwendung;
3. die installierten Composer-Pakete, die ihre Packs in `composer.json` nennen. Die Pfade sind relativ zum Paket und
   müssen darin bleiben:

```json
{
  "extra": {
    "admin-mascot": { "packs": ["packs"] }
  }
}
```

Das erste Pack mit einer ID behält sie. Ein zweites Pack mit derselben ID wird ausgelassen und gemeldet, ebenso jedes
Pack, das die ID `ball` beansprucht. Was ausgelassen wurde, steht auf der Einstellungsseite des Maskottchens, mit dem
ersten Fehler jedes Packs.

Das Ergebnis der Prüfungen wird zwischengespeichert und folgt Ihren Dateien (Namen, Größen und Zeiten). Nach einer
Änderung an einer Datei prüft die nächste Anfrage das Pack erneut. Einen Cache müssen Sie nicht leeren.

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
  "fallbacks": { "danger": ["thinking", "idle"] },
  "variables": {
    "light": { "--mascot-body": "#4f46e5", "--mascot-accent": "#ffffff" },
    "dark": { "--mascot-body": "#818cf8", "--mascot-accent": "#1e1b4b" }
  }
}
```

| Feld | Typ | Pflicht | Bedeutung |
| --- | --- | --- | --- |
| `schema` | integer | ja | Die Schema-Version, jetzt `1` |
| `id` | string | ja | `^[a-z0-9][a-z0-9-]{1,31}$`, unter den Packs eindeutig. `ball` gehört dem eingebauten Pack |
| `name` | object | ja | Der Name pro Sprache, 1 bis 64 Zeichen, der Schlüssel `en` ist Pflicht |
| `version` | string | ja | Die Version des Packs (semver) |
| `author` | string | ja | Der Autor, bis zu 100 Zeichen |
| `license` | string | ja | Die SPDX-ID der Lizenz der Grafik (`MIT`, `CC-BY-4.0`) |
| `renderer` | string | ja | `svg` oder die ID eines Renderers, den ein Adapter-Paket installiert hat, etwa `lottie` (seit 1.6, siehe [Andere Renderer](#andere-renderer)) |
| `files` | object | ja | Für `svg`: `image` (eine `.svg`-Datei) und `styles` (eine `.css`-Datei), Pfade relativ zum Ordner des Packs. Ein anderer Renderer nennt seine eigenen Einträge |
| `size` | object | ja | `width` und `height` der Basisgröße in px, ganze Zahlen von 16 bis 1024 |
| `anchor` | object | nein | `x` und `y` von 0 bis 1: der Punkt, an dem Sprechblase und Zeiger ansetzen |
| `look` | object | nein | `group` (die ID der Pupillengruppe, sie muss im SVG vorkommen) und `radius` (0 bis 32 px): schaltet den Blick ein, der dem Cursor folgt |
| `states` | object | ja | Die Zustände, die das Pack zeichnet, darunter `idle` |
| `fallbacks` | object | nein | Ihre eigenen Rückfallketten für Zustände, die das Pack nicht zeichnet |
| `moves` | object | nein | Die Posen, die das Pack kann (seit 1.1): `yawn`, `stretch`, `squint`, `huff`, `nod`. Jede hat eine `duration` in ms, höchstens 2000 |
| `seasons` | array | nein | Die saisonalen Looks, die das Pack zeichnet (seit 1.6): eine Liste aus `new-year`, `valentines-day`, `defenders-day`, `womens-day`, `programmers-day` und `halloween`. Siehe [Saisonale Looks](#saisonale-looks) |
| `variables` | object | nein | Stilvariablen für `light` und `dark` |
| `phrases` | object | nein | Phrasen, die die eingebauten ersetzen, pro Sprache |

Unbekannte Felder werden überall im Manifest abgelehnt. Das schützt vor Tippfehlern und hält Code aus dem Manifest
heraus.

## Zustände und Rückfälle

Nur `idle` ist Pflicht. Ein Zustand, der nicht in `states` steht, wird durch seine Rückfallkette ersetzt. Jeder Zustand
in `states` ist ein Objekt, und sein einziges Feld ist `duration`, die Länge eines Moments in Millisekunden (100 bis
10000). Ein Zustand, der gilt, solange eine Bedingung erfüllt ist, braucht keine.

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
| `danger` | dauert an | Eine zerstörerische Aktion wartet auf Bestätigung |
| `privacy` | dauert an | Ein Geheimnis wird eingegeben oder ein Einmalwert wird gezeigt |
| `blocked` | Moment | Kein Zugriff, die 403-Seite |
| `lost` | Moment | Die 404-Seite |
| `offline` | dauert an | Keine Verbindung zum Server |
| `point-at` | Moment | Zeigt auf ein Element (seit 1.4) |

Die Standardketten:

| Zustand | Kette |
| --- | --- |
| `sleep`, `welcome`, `thinking`, `search`, `success`, `error`, `danger`, `privacy`, `point-at` | `idle` |
| `long-wait` | `thinking`, `idle` |
| `shrug` | `search`, `idle` |
| `celebrate` | `success`, `idle` |
| `blocked`, `offline` | `error`, `idle` |
| `lost` | `shrug`, `search`, `idle` |

Um den Ersatz eines Zustands zu ändern, den das Pack nicht zeichnet, nennen Sie ihn in `fallbacks`:

```json
"fallbacks": { "danger": ["error", "idle"], "privacy": ["sleep", "idle"] }
```

Eine eigene Kette ersetzt für diesen Zustand die Standardkette. Beenden Sie sie daher mit `idle`, wenn das Maskottchen
nicht bleiben soll, wie es ist, falls nichts aus der Kette gezeichnet wird. Eine Kette nennt 1 bis 8 Zustände. Der
Validator lehnt einen unbekannten Zustand ab, einen Zustand, der sich selbst ersetzt, einen doppelt genannten Zustand,
eine Kette, die zu ihrem eigenen Zustand zurückführt, und eine Kette für einen Zustand, den das Pack zeichnet (sie
würde nie gebraucht).

Modifikatoren lassen sich mit jedem Zustand kombinieren: `disguise`, `paused`, `reduced` (reduzierte Bewegung), `dark`,
`concern` (ein Indikator der oberen Leiste steht auf `warning` oder `error`, es braucht den Kern 1.85) und seit 1.1 `life`.

Das Abzeichen für `concern` zeichnet das Maskottchen über jedes Pack, in der Farbe der Warnung oder des Fehlers. Ein
Pack, das eine eigene Zeichnung will, ergänzt sie auf `svg[data-modifiers~="concern"]`, zum Beispiel eine Lampe oder eine
hochgezogene Braue. Das Abzeichen des Maskottchens bleibt.

## Zeichnen

Das Maskottchen setzt das SVG des Packs in einen Shadow Root und setzt am Wurzelelement `<svg>`:

- `data-state`, den aktuellen Zustand (`idle`, `thinking`, `privacy` und so weiter);
- `data-modifiers`, die Modifikatoren, durch Leerzeichen getrennt;
- `data-move`, die Pose, die gerade läuft (seit 1.1), und nur solange sie läuft;
- `data-season`, den Look der laufenden Saison (seit 1.6), und nur solange sie läuft;
- `--life-a` und `--life-b`, zwei zufällige Verzögerungen in Sekunden (0 bis 60) für das Leben im Ruhezustand (seit 1.1);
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
6. **Beachten Sie die Kosten dauernder Bewegung.** Eine Bewegung, die nie aufhört, zwingt den Browser, jedes Bild neu zu
   zeichnen. In einer Messung in der Demo-Anwendung brauchte die Seite mit dem eingebauten Ball in Ruhe etwa 7 % eines
   Kerns, solange der Ball endlos atmete, etwa 3 %, nachdem das Atmen auf drei Atemzüge begrenzt wurde, und etwa 1,5 %
   ohne Maskottchen. Geben Sie einer ständigen Bewegung eine endliche Zahl von Wiederholungen. Eine Bewegung, die nur
   einige Prozent einer langen Periode dauert, wie die Bewegungen im Ruhezustand, kostet fast nichts.

## Leben im Ruhezustand und Posen

Seit 1.1 kann die Figur von selbst leben. Ein Pack beteiligt sich auf zwei Arten, und beide sind optional: Ein Pack,
das keines von beiden tut, funktioniert wie zuvor.

**Das Leben im Ruhezustand** ist langsame Bewegung in Ruhe. Das Maskottchen setzt den Modifikator `life`, wenn das
Charakterprofil `calm` oder `lively` ist und die Reaktion `life` eingeschaltet ist. Außerdem setzt es beim Start einmal
`--life-a` und `--life-b`, damit jede Person die Bewegungen zu ihrer eigenen Zeit sieht. Ihr CSS zeichnet die
Bewegungen. Geben Sie jeder Bewegung eine eigene Gruppe, damit die Bewegungen nicht um ein `transform` streiten, und
eine Periode von vielen Sekunden, in der die Bewegung nur einige Prozent einnimmt:

```css
svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-modifiers~="reduced"]):not([data-move]) .eyes {
  animation: glance 29s ease-in-out calc(var(--life-a, 0) * 1s) infinite;
}

@keyframes glance {
  0%, 95%, 100% { transform: translateX(0); }
  96.5% { transform: translateX(-3.5px); }
  98.5% { transform: translateX(3.5px); }
}
```

**Posen** sind kurze Bewegungen, die das Maskottchen bei einem Ereignis startet: `yawn` vor dem Schlaf, `stretch` beim
Aufwachen, `squint` und `huff` beim Brummen, `nod`, wenn der Ruhemodus eingeschaltet wird. Das Pack nennt die Posen,
die es kann, in `moves`, mit der `duration` jeder Pose in ms (höchstens 2000):

```json
"moves": { "yawn": { "duration": 1500 }, "huff": { "duration": 900 } }
```

Das Maskottchen setzt `data-move="huff"` am Wurzelelement `<svg>` und entfernt es bei `animationend`, oder nach der
`duration`, falls keine Animation endete. Ihr CSS spielt die Pose einmal ab:

```css
svg[data-move="huff"] .squash { animation: huff 0.9s ease-out 1; }
```

Eine Pose, die nicht in `moves` steht, wird übersprungen, und die Bemerkung dazu bleibt. Für Posen gibt es keinen
Rückfall.

Regeln für die Autorin oder den Autor:

1. **Das Leben im Ruhezustand läuft nur, wenn alles zutrifft:** Der Zustand ist `idle`, der Modifikator `life` ist
   gesetzt, und weder `paused` noch `reduced` ist gesetzt. Das Beispiel oben sagt es, und das Maskottchen nimmt es
   Ihnen nicht ab.
2. **Während einer Pose läuft nichts,** dafür sorgt das `:not([data-move])`.
3. **Eine Bewegung ist langsam und klein.** Eine wiederholte Animation von mehr als 5 s muss sich anhalten lassen, und
   die Pause des Maskottchens tut das mit `animation-play-state`.
4. **Verlassen Sie sich nicht auf einen Timer in JavaScript.** Das Pack hat keinen. Die langen Perioden des CSS sind der
   ganze Zeitplan.

## Saisonale Looks

Ein Pack kann Looks für Feiertage zeichnen (seit 1.6). Es führt sie in `seasons` auf, als Liste aus einer
geschlossenen Menge, und das Maskottchen rechnet die Daten selbst aus. Der eingebaute Ball zeichnet alle sechs.

| Id | Wann er läuft (nach der Uhr des Browsers) |
| --- | --- |
| `new-year` | vom 20. Dezember bis zum 10. Januar |
| `valentines-day` | 14. Februar, drei Tage davor und danach |
| `defenders-day` | 23. Februar, drei Tage davor und danach |
| `womens-day` | 8. März, drei Tage davor und danach |
| `programmers-day` | der 256. Tag des Jahres (13. September, im Schaltjahr der 12.), drei Tage davor und danach |
| `halloween` | vom 24. bis zum 31. Oktober |

Solange eine Saison läuft, setzt das Maskottchen `data-season="{id}"` am Wurzelelement `<svg>` und entfernt es, wenn die
Saison endet. Das Attribut ist nur da, wenn das Profil `lively` ist, die Reaktion `seasons` nicht abgeschaltet ist, das
Pack die Saison aufführt und der Renderer Saisons zeichnen kann. Ruhemodus und Pause entfernen es nicht. Ihr CSS
zeichnet den Look: Halten Sie eine Gruppe des SVG verborgen und zeigen Sie sie in der Saison.

```json
"seasons": ["new-year", "halloween"]
```

```css
.season { opacity: 0; }
svg[data-season="new-year"] .season-new-year,
svg[data-season="halloween"] .season-halloween { opacity: 1; }
```

Drei Regeln halten einen Look ruhig. Er verdeckt die Augen nicht und bleibt im Rahmen der Zeichnung. Seine Animationen
enden nach wenigen Durchläufen (das Herz des Balls pulsiert dreimal), danach steht er still. Und er gehört zur
Zeichnung, nicht zum Zustand: Ein Look ändert nie den Zustand des Maskottchens.

Die Bemerkungen eines Feiertags gehören zum Look und werden nur gesagt, solange er gezeigt wird. Am Tag des Feiertags
selbst gratuliert das Maskottchen statt der Begrüßung (`season.{id}.greeting`), und im Zeitfenster der Saison bekommt
eine Klickserie `season.{id}.poke` statt des Brummens. Das Paket hat sie auf Englisch und Russisch. Ein Pack kann sie
wie jede andere Phrase ersetzen (siehe [Phrasen](#phrasen)).

## Themes

`variables.light` und `variables.dark` enthalten Paare aus Variablenname und Wert. Hat das Manifest Variablen, hat es
beide Sätze mit denselben Namen, damit ein Themenwechsel nichts zurücklässt. Die Namen beginnen mit `--mascot-`. Das
Maskottchen wendet den Satz an, der zum Theme des Panels passt, beim Start und beim Wechsel des Themes. Ein Wert ist
eine Farbe (`#4f46e5`, `rgb()`, `hsl()`, `oklch()` und Ähnliches), eine Zahl mit Einheit oder ein Schlüsselwort, bis zu
64 Zeichen, ohne `url()`. Empfohlene Namen sind `--mascot-body`, `--mascot-accent`, `--mascot-outline`, `--mascot-eye`
und `--mascot-bubble`. Pebble fügt eigene hinzu, etwa `--mascot-moss`.

## Was erlaubt ist

Der Server bereinigt das Pack anhand von Listen des Erlaubten. Ein Pack, das etwas jenseits der Listen enthält, wird
nicht geladen, und die Prüfung sagt, wo, damit eine Zeichnung nie hinter Ihrem Rücken verändert wird. Das sind die
Listen der ersten Version, sie wachsen, wenn ein echter Bedarf und eine Sicherheitsprüfung vorliegen.

| | Erlaubt | Verboten |
| --- | --- | --- |
| **SVG** | `svg` (mit `viewBox`), `g`, `defs`, `symbol`, `use` (nur `href="#id"`, und nicht auf ein Element, das ein weiteres `use` enthält), `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `title` und `desc` (ein kurzer Text). Geometrie- und Darstellungsattribute, `id`, `class`. `fill`, `stroke` und `stop-color` nehmen eine Farbe, `none`, `currentColor`, `url(#id)` oder `var(--name)` | `script`, `style`, `foreignObject`, `image`, `a`, `animate*`, `set`, jeder Filter (`filter`, `fe*`), jedes andere Element und Text, die Attribute `on*` und `style`, ein externes `href`, ein DOCTYPE oder eine Entität, Editor-Metadaten in einem Namensraum (Inkscape, Sketch: SVGO entfernt sie) |
| **CSS** | Selektoren nach den SVG-Elementen des Packs, Klassen, IDs und den Attributen `data-state`, `data-modifiers`, `data-move` und (seit 1.6) `data-season`, mit `:not()`, `:is()`, `:where()`, `:nth-child()`, `:first-child` und Ähnlichem. Die Eigenschaften `transform`, `transform-origin`, `transform-box`, `opacity`, `fill*`, `stroke*`, `stop-color`, `stop-opacity`, `visibility`, `animation*`, `transition*` und benutzerdefinierte Eigenschaften. `@keyframes`. `url(#id)` auf einen Verlauf oder eine Maske im SVG. `var()`, `calc()`, `min()`, `max()`, `clamp()`, die Transform- und Farbfunktionen, `cubic-bezier()`, `steps()` | `@import`, `@font-face`, `@media` und jede andere At-Regel außer `@keyframes`, ein `url()`, das kein Fragment ist, `filter`, `backdrop-filter`, `position`, `content`, `background` und jede Eigenschaft, die nicht in der Liste steht, `!important`, Escapes mit Backslash, verschachtelte Regeln |

Zwei weitere Regeln. Die Klassennamen `bubble`, `menu`, `item`, `root`, `restore`, `trigger`, `character`,
`separator`, `badge`, `card`, `point-ring` und jeder Name, der mit `card-` beginnt, gehören der eigenen Sprechblase, dem
Menü und den Karten des Maskottchens, die sich das Shadow-Root mit der Zeichnung teilen, also darf ein Pack sie nicht
verwenden. `!important` ist ausgeschlossen, weil es die Regeln für Pause und
reduzierte Bewegung des Maskottchens überstimmen würde.

Filter sind wegen der Kosten beim Zeichnen und wegen der Angriffsfläche ausgeschlossen.

## Limits

| Prüfung | Wert (ein Startwert) |
| --- | --- |
| SVG | bis 100 KB, bis 32 Ebenen tief verschachtelt |
| CSS | bis 50 KB |
| Das Manifest | bis 64 KB, Schema `1`, unbekannte Felder werden abgelehnt |
| Das ganze Pack | bis 300 KB, 64 Dateien |
| Rückfallketten | 1 bis 8 Zustände, keine Zyklen, keine unbekannten Zustände |
| Phrasen | bis zu 8 Varianten mit je bis zu 160 Zeichen |
| Pflichtfelder | `schema`, `id`, `name.en`, `version`, `author`, `license`, `renderer`, `files`, `size`, `states.idle` |

## Ihr Pack prüfen

```bash
php artisan mascot:validate path/to/pebble
```

Der Befehl führt alle Prüfungen aus und beendet sich bei jedem Fehler mit einem Code ungleich null. Bei einem guten
Pack sagt er das:

```text
The pack "pebble" 1.0.0 is valid: 5 states, 7.7 KB.
```

Bei einem schlechten gibt er pro Problem eine Zeile aus, mit Datei und Zeile:

```text
pebble.svg:3: event handler attributes (onclick) are not allowed
pebble.svg:3: <script> is not allowed
pebble.css:115: the property filter is not allowed, a pack changes transform, opacity, fill, stroke, animation and transition
pebble.css:116: the rule @import is not allowed, only @keyframes
4 problems
```

Die Meldungen des Befehls sind englisch. Der Server führt dieselben Prüfungen aus, wenn er ein Pack lädt. Ein Pack mit
einem Fehler wird nicht geladen: Stattdessen arbeitet das eingebaute, der Fehler wird ins Log geschrieben, und die
Einstellungsseite nennt das Pack und seinen ersten Fehler.

## Wie ein Pack in den Browser kommt

Die Administratorin oder der Administrator wählt das Pack auf der Einstellungsseite des Maskottchens. Die Seite des
Panels trägt danach nur die ID, die Version und eine Adresse mit einem Hash der Dateien, `…/mascot/pack/{id}/{hash}`.
Der Browser holt diese Adresse ohne Sitzung und ohne Cookies, und die Antwort wird ein Jahr lang zwischengespeichert,
weil eine geänderte Datei den Hash ändert. Der Browser prüft das Pack noch einmal (keine Skripte, kein
`foreignObject`, keine Ereignis-Handler, eine Größenbegrenzung), zeichnet es und startet das Maskottchen erst, wenn das
Pack angekommen ist. Kommt das Pack nicht binnen 5 Sekunden an oder besteht die Prüfung nicht, wird das eingebaute
„Ball“ gezeigt, und in der Browser-Konsole erscheint eine Warnung.

Die Adresse des Packs ist das Einzige, was das Maskottchen außerhalb der API des Panels ausliefert. Alles andere, die persönlichen Einstellungen, die Hilfekarten und die Notizen, sind Controller dieser API (`mascot_prefs`, `mascot_help`, `mascot_notes`) und stehen in der Referenz unter `/api/doc`. Die Pack-Route bleibt mit Absicht draußen. Die Anmeldeseite zeigt das Maskottchen, bevor sich jemand angemeldet hat, die Route kann also keine Sitzung verlangen. Ein Pack ist eine Zeichnung und enthält nichts über Personen oder Daten des Projekts. Die Antwort für eine Adresse ändert sich nie, darum ist sie öffentlich, unveränderlich und ein Jahr zwischenspeicherbar, was ein Aufruf der Panel-API (Sitzung, kein gemeinsamer Cache) nicht ist. Der Hash in der Adresse ist die Version: Ein geänderter Pack bekommt eine neue Adresse, die alte antwortet mit `404`. Die Route ist auf 120 Anfragen pro Minute und Client-Adresse begrenzt.

## Andere Renderer

Seit 1.6 darf das Feld `renderer` auch einen anderen Renderer als `svg` nennen. Das Hauptpaket bringt keinen mit und
braucht keinen: Ein Adapter ist ein eigenes Composer-Paket mit eigenem Repository und eigenen Versionen. Er registriert
einen Renderer auf dem Server und bringt ein JavaScript-Modul für den Browser mit. Der Adapter für Lottie ist ein
eigenes Paket, [`dskripchenko/laravel-admin-mascot-lottie`](https://github.com/dskripchenko/laravel-admin-mascot-lottie) (Version 0.1.0): `composer require dskripchenko/laravel-admin-mascot-lottie`,
danach `php artisan admin:publish`. Ein Lottie-Pack besteht aus einem Manifest und einer Datei, einer Lottie-Szene, die
der Adapter auf Ausdrücke und auf Dateien von außen prüft.

Was jedes Pack gemeinsam hat, was auch immer es zeichnet: `schema`, `id`, `name`, `version`, `author`, `license`,
`size`, `anchor`, `states`, `fallbacks` und `phrases`. Sie werden geprüft wie bei `svg`. Den Rest bestimmt der
Renderer:

- **`files`.** Die Einträge und ihre Endungen sind die des Renderers. Er prüft die Dateien selbst und nennt Datei, Stelle
  und Grund jedes Problems. Statt einer Zeichnung und eines Stylesheets reicht der Server dem Browser die Daten, die der
  Renderer aus den Dateien gemacht hat.
- **Was er zeichnen kann.** Ein Renderer sagt, welche der Felder `look`, `moves`, `seasons` und `variables` er zeichnen
  kann. Ein Pack mit einem Feld, das der Renderer nicht angegeben hat, wird abgelehnt, und die Meldung nennt das Feld
  und den Renderer. Das Maskottchen fragt einen Renderer nur nach dem, was er angegeben hat.

`php artisan mascot:validate`, der Server und die Einstellungsseite lesen dieselbe Liste der installierten Renderer.
Ein Pack, dessen Renderer nicht installiert ist, wird nicht geladen, und der eingebaute Ball arbeitet an seiner
Stelle. Die Meldung nennt den Renderer und die installierten (`renderer: "lottie" is not installed (installed: svg)`).
Die Versionen 1.2 bis 1.5 lehnen ein solches Pack genauso ab.

Im Browser lädt die Runtime das Modul eines Adapters nur, wenn ein Pack dieses Renderers gewählt ist. Die Seite nennt
die Adresse des Moduls, mit der Version des Adapters in der Query, damit ein Update neu geholt wird, und der Browser
nimmt sie nur als Pfad Ihrer eigenen Website an. Lädt das Modul nicht (404, ein Fehler, keine Factory, keine Antwort
in 5 Sekunden) oder kann der Renderer das Pack nicht einhängen, erscheint der eingebaute Ball, und eine Warnung geht
an die Konsole. Ein Renderer, der nach dem Start ausfällt, schaltet das Maskottchen bis zum Ende der Sitzung ab, und
das Panel arbeitet weiter.

### Für Autoren von Adaptern

Ein Adapter registriert seinen Renderer in `boot()`:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;

Mascot::renderers()->add(new LottieRenderer);
```

Der Renderer implementiert `Dskripchenko\LaravelAdminMascot\Pack\PackRenderer`:

| Methode | Was sie liefert |
| --- | --- |
| `id()` | Den Wert von `renderer` in den Manifesten: 2 bis 32 Zeichen aus a-z, 0-9 und `-`, beginnt mit einem Buchstaben, nie `svg` |
| `version()` | Die Version des Adapters. Sie geht in die Adresse des Moduls ein |
| `module()` | Den Pfad des Browser-Moduls auf Ihrer Website, etwa `/vendor/admin-mascot-lottie/lottie.js` |
| `capabilities()` | Einige von `look`, `moves`, `seasons` und `variables` |
| `files()` | Die Einträge von `files` und ihre Endungen, etwa `['scene' => 'json']`. Alle sind Pflicht, andere sind nicht erlaubt |
| `check($files, $manifest)` | Prüft die Dateien. Liefert `RendererCheck::failed('scene.json: …')` oder `RendererCheck::passed($data)`, wobei `$data` das ist, was das Browser-Modul bekommt. Bewahren Sie ein dekodiertes Objekt als Objekt auf, damit `{}` ein `{}` bleibt |

Ein Adapter, der den Vertrag bricht, scheitert beim Start der Anwendung mit einer Meldung, die den Grund nennt. Der
Default-Export des Browser-Moduls ist eine Funktion ohne Argumente, die einen Renderer liefert (der Vertrag steht in
`resources/ts/Renderer.ts` dieses Pakets):

```ts
export default function createRenderer(): Renderer {
  return {
    capabilities: {},          // beliebige von look, moves, seasons, variables
    mount(parent, pack) {},    // pack.data in parent zeichnen, und werfen, wenn es nicht geht
    play(state) {},            // ein Zustand, den das Pack zeichnet: den Ersatz für einen fehlenden setzt der Host schon
    setModifiers(modifiers) {}, // das Theme, die Pause und reduzierte Bewegung
    destroy() {},
  }
}
```

Zu einer Fähigkeit gehören die optionalen Methoden: `move` und `setLifeOffsets` zu `moves`, `look` zu `look`,
`setSeason` zu `seasons`. Liefern Sie das Modul von Ihrer eigenen Website aus, neben der Runtime. Es muss unter einer
strengen Content-Security-Policy laufen: ohne `eval`, ohne `new Function` und ohne WASM. Ein Pack bittet nie darum, die
Policy zu lockern.

## Phrasen

`phrases` im Manifest ersetzen die eingebauten Phrasen pro Sprache, damit eine Figur mit eigener Stimme sprechen kann.
Die Schlüssel sind die IDs der Phrasen: `welcome` (der Text nimmt `:name`), `long-wait`, `error`, `danger`,
`hint.search` (nimmt `:key`), `notification`, `concern` (diese beiden erklingen nur, wenn der Administrator `signal_phrases` eingeschaltet hat), `grumble.wait`, `grumble.wait-long`, `grumble.relief`, `grumble.wake`, `grumble.poke.1`,
`grumble.poke.2`, `grumble.poke.3`, `grumble.quiet` und, seit 1.6, `season.{id}.greeting` und `season.{id}.poke` für jeden Look der geschlossenen Menge. Ein Wert ist ein Text oder eine Liste von bis zu 8 Varianten mit
1 bis 160 Zeichen, das Maskottchen wählt zufällig eine und wiederholt nicht die letzte. Die Wörter des Menüs und der Karten der Hilfe
lassen sich nicht ersetzen. Für eine Sprache, in der das Pack keine Phrase hat, gilt die eingebaute Phrase dieser Sprache. Phrasen
werden als Text gezeigt und nie als HTML.

## Lizenz und Versionen

- Tragen Sie die Lizenz der Grafik in `license` ein. Stellen Sie sicher, dass Sie die Zeichnung nutzen und weitergeben
  dürfen.
- `schema` ist eine ganze Zahl. Ein neues optionales Feld ändert sie nicht. Das Entfernen eines Feldes oder eine
  geänderte Bedeutung erhöht sie. Das Maskottchen lehnt ein Pack mit einem Schema ab, das es nicht unterstützt.

## Siehe auch

- [Konzepte](concepts.md)
- [Datenschutz und Sicherheit](privacy.md)
- [Das Beispiel Pebble](../examples/pebble/)
- [Packformat, auf Russisch](../internal/mascot-pack.md)
