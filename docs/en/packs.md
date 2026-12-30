---
title: Your own character
audience: developer
status: draft
locale: en
---

# Your own character

> **Planned for 1.2.** In 1.0 the only character is the built-in "Ball", part of the bundle: the package reads no
> packs from your folders yet, and `php artisan mascot:validate` does not exist. This page describes the format as it
> is planned. Schema 1 can still change before it ships.

A project plugs in its own mascot as a pack of files, with no PHP and no JavaScript. The mascot decides what to show,
and your CSS decides how it looks. Uploading a pack through the panel is not planned: a pack is a part of the
files of the project.

## What a pack is

```text
ball/
  mascot.json     the manifest, required
  ball.svg        the drawing, required
  ball.css        animations and styling, required
  README.md       description, authorship, licence (recommended)
```

Put the folder under a path listed in `config('admin-mascot.packs')`. Packs that come in Composer packages are found by
a marker in `composer.json` (planned for 1.2, the key is not decided yet). The built-in pack `ball` is built the same
way.

## The manifest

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

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `schema` | integer | yes | The schema version, now `1` |
| `id` | string | yes | `^[a-z0-9][a-z0-9-]{1,31}$`, unique among the packs |
| `name` | object | yes | The name per language, the key `en` is required |
| `version` | string | yes | The version of the pack (semver) |
| `author` | string | yes | The author |
| `license` | string | yes | The SPDX id of the licence of the artwork (`MIT`, `CC-BY-4.0`) |
| `renderer` | string | yes | In schema 1 only `svg`. `rive`, `lottie` and `sprite` are reserved |
| `files` | object | yes | `image` (SVG) and `styles` (CSS), paths relative to the folder of the pack |
| `size` | object | yes | `width` and `height` of the base size in px |
| `anchor` | object | no | `x` and `y` from 0 to 1: the point the bubble and the pointer attach to |
| `look` | object | no | `group` (the id of the group of pupils) and `radius` (px): turns on the gaze that follows the cursor |
| `states` | object | yes | The states the pack implements |
| `moves` | object | no | The poses the pack can do (since 1.1): `yawn`, `stretch`, `squint`, `huff`, `nod`. Each has a `duration` in ms, at most 2000 |
| `variables` | object | no | Styling variables for `light` and `dark` |
| `phrases` | object | no | Phrases that replace the built-in ones, per language |

Unknown fields are rejected. This guards against typos and keeps code out of the manifest.

## States and fallbacks

Only `idle` is required. A state that is not listed in `states` is replaced by its fallback chain. For each state in
`states` you can set `duration`, the length of a moment in milliseconds (a state that lasts while a condition holds
needs none), and `fallback`, your own chain.

The states of vocabulary v1:

| State | Kind | Meaning |
| --- | --- | --- |
| `idle` | base | Rest: breathes, blinks, may follow the cursor |
| `sleep` | base | No input for 5 minutes |
| `welcome` | moment | A greeting |
| `thinking` | lasts | A wait longer than the threshold |
| `long-wait` | lasts | The wait dragged on |
| `search` | lasts | The search palette is open |
| `shrug` | moment | The search found nothing |
| `success` | moment | An operation succeeded |
| `celebrate` | moment | A big operation finished (rare) |
| `error` | moment | An operation failed |
| `danger` | lasts | A destructive action is waiting for confirmation |
| `privacy` | lasts | A secret is typed or a one-time value is shown |
| `blocked` | moment | No access, the 403 page |
| `lost` | moment | The 404 page |
| `offline` | lasts | No connection to the server |
| `point-at` | moment | Points at an element (since 1.3) |

The default chains:

| State | Chain |
| --- | --- |
| `sleep`, `welcome`, `thinking`, `search`, `success`, `error`, `danger`, `privacy`, `point-at` | `idle` |
| `long-wait` | `thinking`, `idle` |
| `shrug` | `search`, `idle` |
| `celebrate` | `success`, `idle` |
| `blocked`, `offline` | `error`, `idle` |
| `lost` | `shrug`, `search`, `idle` |

The validator rejects cycles and unknown states. If no state of a chain is implemented, the mascot stays in the
current one.

Modifiers combine with any state: `disguise`, `paused`, `reduced` (reduced motion), `dark` and, since 1.1, `life`.

## Drawing

The mascot puts the SVG of the pack into a shadow root and sets these on the root `<svg>`:

- `data-state`, the current state (`idle`, `thinking`, `privacy` and so on);
- `data-modifiers`, the modifiers separated by spaces;
- `data-move`, the pose that is playing (since 1.1), and only while it plays;
- `--life-a` and `--life-b`, two random delays in seconds (0 to 60) for the idle life (since 1.1);
- `--look-x` and `--look-y` from -1 to 1, the direction of the gaze, when the manifest sets `look`;
- the styling variables.

You write CSS on these attributes:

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

Rules for the author:

1. **A state must be readable without animation.** With reduced motion the mascot turns animations and transitions off.
   Set the difference between states with properties (`opacity`, `transform`, colour), not with `@keyframes` alone.
2. **Move only `transform` and `opacity`.** They run on the compositor and do not recalculate the layout. `fill` is
   fine for a change of colour.
3. **Do not flash more than three times per second.**
4. **Repeating animations pause.** With `data-modifiers~="paused"` the mascot sets `animation-play-state: paused`. Do
   not rely on JavaScript.
5. **Take colours from variables.** Hard-coded colours break the dark theme.

## Idle life and poses

Since 1.1 the character can live on its own. A pack takes part in two ways, and both are optional: a pack that does
neither works as before.

**Idle life** is slow movement at rest. The mascot sets the modifier `life` when the character profile is `calm` or
`lively` and the reaction `life` is on. It also sets `--life-a` and `--life-b` once at start, so that every person sees
the moves at their own time. Your CSS draws the moves. Give each move a group of its own, so that moves do not fight for
one `transform`, and a period of many seconds in which the move takes a few percent:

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

**Poses** are short moves that the mascot starts on an event: `yawn` before sleep, `stretch` on waking, `squint` and
`huff` while it grumbles, `nod` when quiet mode is switched on. The pack names the poses it can do in `moves`, with the
`duration` of each in ms (at most 2000):

```json
"moves": { "yawn": { "duration": 1500 }, "huff": { "duration": 900 } }
```

The mascot sets `data-move="huff"` on the root `<svg>` and removes it at `animationend`, or after the `duration` if no
animation ended. Your CSS plays the pose once:

```css
svg[data-move="huff"] .squash { animation: huff 0.9s ease-out 1; }
```

A pose that is not in `moves` is skipped, and the remark that goes with it stays. There is no fallback for poses.

Rules for the author:

1. **Idle life runs only when all of it holds:** the state is `idle`, the modifier `life` is set, and neither `paused`
   nor `reduced` is set. The example above says so, and the mascot does not do it for you.
2. **Nothing runs during a pose,** which the `:not([data-move])` takes care of.
3. **A move is slow and small.** A repeating animation of more than 5 s must be stoppable, and the pause of the mascot
   does it with `animation-play-state`.
4. **Do not rely on a timer in JavaScript.** The pack has none. The long periods of the CSS are the whole schedule.

## Themes

`variables.light` and `variables.dark` hold pairs of a variable name and a value. The names start with `--mascot-`.
The mascot applies the set that matches the theme of the panel when it starts and when the theme changes. The values
are checked as colours, numbers with units and keywords, with no `url()`. The recommended names are `--mascot-body`,
`--mascot-accent`, `--mascot-outline`, `--mascot-eye` and `--mascot-bubble`.

## What is allowed

The server cleans the pack by lists of what is allowed. These lists are the proposal for the first version and grow
when a real need and a security check appear.

| | Allowed | Forbidden |
| --- | --- | --- |
| **SVG** | `svg`, `g`, `defs`, `symbol`, `use` (only `#id`), `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `title`, `desc`. Geometry and presentation attributes, `id`, `class` | `script`, `style`, `foreignObject`, `image`, `a`, `animate*`, `set`, every filter (`filter`, `fe*`), the attributes `on*` and `style`, external `href` |
| **CSS** | Selectors by class, id and the attributes `data-state` and `data-modifiers`. `transform`, `transform-origin`, `transform-box`, `opacity`, `fill`, `stroke*`, `animation*`, `transition*`, `visibility`, custom properties, `@keyframes`, `url(#id)` to a gradient or mask inside the SVG | `@import`, `@font-face`, a `url()` that is not a fragment, `filter`, `backdrop-filter`, `position`, `content`, `behavior`, `expression()` |

Filters are out because of the cost of drawing them and because of the attack surface.

## Limits

| Check | Value (a starting value) |
| --- | --- |
| SVG | up to 100 KB |
| CSS | up to 50 KB |
| The whole pack | up to 300 KB |
| The manifest | schema `1`, unknown fields rejected |
| Fallback chains | no cycles, no unknown states |
| Required fields | `schema`, `id`, `name.en`, `version`, `author`, `license`, `renderer`, `files`, `size`, `states.idle` |

## Check your pack

```bash
php artisan mascot:validate path/to/ball
```

The command runs every check, prints the errors line by line and exits with a non-zero code on any error. The server
runs the same checks when it loads a pack. A pack with an error is not loaded: the built-in pack works instead, and the
error is written to the log and shown in the settings.

## Phrases, licence and versions

- `phrases` in the manifest replace the built-in phrases per language, so a character can speak in its own voice.
  Phrases are shown as text and never as HTML.
- Record the licence of the artwork in `license`. Make sure you have the right to use and distribute the drawing.
- `schema` is an integer. A new optional field does not change it. Removing a field or changing its meaning raises it.
  The mascot rejects a pack with a schema it does not support.

## See also

- [Concepts](concepts.md)
- [Privacy and security](privacy.md)
- [Pack format, in Russian](../internal/mascot-pack.md)
