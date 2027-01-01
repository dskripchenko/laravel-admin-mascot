---
title: Your own character
audience: developer
status: stable
locale: en
---

# Your own character

A project plugs in its own mascot as a pack of files, with no PHP and no JavaScript. The mascot decides what to show,
and your CSS decides how it looks. Since 1.2 the package reads packs from your folders and from Composer packages, and
`php artisan mascot:validate` checks one. Uploading a pack through the panel is not planned: a pack is a part of the
files of the project.

## Your first pack in five steps

1. Copy the folder [`docs/examples/pebble`](../examples/pebble/) from the repository into your project, for example to
   `resources/mascot/my-pack`.
2. In `mascot.json` change `id`, `name`, `author` and `license`. Rename the SVG and the CSS file and change `files` to
   match.
3. Draw in the SVG and style in the CSS. [Drawing](#drawing) and [What is allowed](#what-is-allowed) say how.
4. Run `php artisan mascot:validate resources/mascot/my-pack` until it says the pack is valid.
5. List the parent folder in `config/admin-mascot.php` as `'packs' => [resource_path('mascot')]`. Open the mascot
   settings page, choose your pack under "Character pack" and save.

## What a pack is

```text
pebble/
  mascot.json     the manifest, required
  pebble.svg      the drawing, required
  pebble.css      animations and styling, required
  README.md       description, authorship, licence (recommended)
```

Only the three required files are used. The folder holds at most 64 files in at most 4 levels, no symbolic links, and
the pack as a whole stays within [the limits](#limits). The built-in pack `ball` is built the same way.

## Where packs are found

The package looks in three places, in this order:

1. the built-in pack `ball`;
2. the paths in `config('admin-mascot.packs')`. A path is one pack (a folder with a `mascot.json`) or a folder of
   packs. A relative path counts from the root of the application;
3. the installed Composer packages that name their packs in `composer.json`. The paths are relative to the package and
   must stay inside it:

```json
{
  "extra": {
    "admin-mascot": { "packs": ["packs"] }
  }
}
```

The first pack with an id keeps it. A second pack with the same id is left out and reported, and so is any pack that
claims the id `ball`. What is left out is listed on the mascot settings page, next to the first error of each.

The outcome of the checks is cached and follows your files (their names, sizes and times), so after you edit a file the
next request checks the pack again. There is no cache to clear.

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
  "fallbacks": { "danger": ["thinking", "idle"] },
  "variables": {
    "light": { "--mascot-body": "#4f46e5", "--mascot-accent": "#ffffff" },
    "dark": { "--mascot-body": "#818cf8", "--mascot-accent": "#1e1b4b" }
  }
}
```

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `schema` | integer | yes | The schema version, now `1` |
| `id` | string | yes | `^[a-z0-9][a-z0-9-]{1,31}$`, unique among the packs. `ball` belongs to the built-in pack |
| `name` | object | yes | The name per language, 1 to 64 characters, the key `en` is required |
| `version` | string | yes | The version of the pack (semver) |
| `author` | string | yes | The author, up to 100 characters |
| `license` | string | yes | The SPDX id of the licence of the artwork (`MIT`, `CC-BY-4.0`) |
| `renderer` | string | yes | `svg`, or the id of a renderer that an adapter package installed, such as `lottie` (since 1.6, see [Other renderers](#other-renderers)) |
| `files` | object | yes | For `svg`: `image` (an `.svg` file) and `styles` (a `.css` file), paths relative to the folder of the pack. Another renderer names its own entries |
| `size` | object | yes | `width` and `height` of the base size in px, whole numbers from 16 to 1024 |
| `anchor` | object | no | `x` and `y` from 0 to 1: the point the bubble and the pointer attach to |
| `look` | object | no | `group` (the id of the group of pupils, which must exist in the SVG) and `radius` (0 to 32 px): turns on the gaze that follows the cursor |
| `states` | object | yes | The states the pack draws, `idle` among them |
| `fallbacks` | object | no | Your own chains of replacement for states the pack does not draw |
| `moves` | object | no | The poses the pack can do (since 1.1): `yawn`, `stretch`, `squint`, `huff`, `nod`. Each has a `duration` in ms, at most 2000 |
| `seasons` | array | no | The seasonal looks the pack draws (since 1.6): a list taken from `new-year`, `valentines-day`, `defenders-day`, `womens-day`, `programmers-day` and `halloween`. See [Seasonal looks](#seasonal-looks) |
| `variables` | object | no | Styling variables for `light` and `dark` |
| `phrases` | object | no | Phrases that replace the built-in ones, per language |

Unknown fields are rejected, everywhere in the manifest. This guards against typos and keeps code out of the manifest.

## States and fallbacks

Only `idle` is required. A state that is not listed in `states` is replaced by its fallback chain. Each state in
`states` is an object, and its only field is `duration`, the length of a moment in milliseconds (100 to 10000). A state
that lasts while a condition holds needs none.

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
| `point-at` | moment | Points at an element (since 1.4) |

The default chains:

| State | Chain |
| --- | --- |
| `sleep`, `welcome`, `thinking`, `search`, `success`, `error`, `danger`, `privacy`, `point-at` | `idle` |
| `long-wait` | `thinking`, `idle` |
| `shrug` | `search`, `idle` |
| `celebrate` | `success`, `idle` |
| `blocked`, `offline` | `error`, `idle` |
| `lost` | `shrug`, `search`, `idle` |

To change the replacement of a state the pack does not draw, name it in `fallbacks`:

```json
"fallbacks": { "danger": ["error", "idle"], "privacy": ["sleep", "idle"] }
```

A chain of your own replaces the default one for that state, so end it with `idle` unless you want the mascot to stay
as it is when nothing in the chain is drawn. A chain lists 1 to 8 states. The validator rejects an unknown state, a
state that replaces itself, a state listed twice, a chain that leads back to its own state, and a chain for a state
that the pack draws (it would never be used).

Modifiers combine with any state: `disguise`, `paused`, `reduced` (reduced motion), `dark`, `concern` (an indicator of the
top bar is in `warning` or `error`, it needs the core 1.85) and, since 1.1, `life`.

The mascot draws a badge for `concern` over every pack, in the colour of the warning or of the error. A pack that wants
a drawing of its own adds it on `svg[data-modifiers~="concern"]`, a lamp or a raised brow for example. The badge of the
mascot stays.

## Drawing

The mascot puts the SVG of the pack into a shadow root and sets these on the root `<svg>`:

- `data-state`, the current state (`idle`, `thinking`, `privacy` and so on);
- `data-modifiers`, the modifiers separated by spaces;
- `data-move`, the pose that is playing (since 1.1), and only while it plays;
- `data-season`, the look of the season that is on (since 1.6), and only while it is on;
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
6. **Count the cost of motion that never stops.** A movement that goes on all the time makes the browser draw every
   frame. In a measurement in the demo application, the page with the built-in ball at rest took about 7% of one core
   while the ball breathed without end, about 3% once the breathing was limited to three breaths, and about 1.5% without
   the mascot. Give a constant movement a finite number of repeats. A move that takes a few percent of a long period, as
   the idle moves do, costs almost nothing.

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

## Seasonal looks

A pack may draw looks for holidays (since 1.6). It lists them in `seasons`, a list taken from a closed set, and the
mascot works out the dates itself. The built-in Ball draws all six.

| Id | When it is on (by the clock of the browser) |
| --- | --- |
| `new-year` | 20 December to 10 January |
| `valentines-day` | 14 February, three days either side |
| `defenders-day` | 23 February, three days either side |
| `womens-day` | 8 March, three days either side |
| `programmers-day` | The 256th day of the year (13 September, in a leap year the 12th), three days either side |
| `halloween` | 24 to 31 October |

While a season is on, the mascot sets `data-season="{id}"` on the root `<svg>` and removes it when the season ends. The
attribute is there only when the profile is `lively`, the reaction `seasons` is not switched off, the pack lists the
season and the renderer can draw seasons. Quiet mode and the pause do not remove it. Your CSS draws the look: keep a
group of the SVG hidden and show it for the season.

```json
"seasons": ["new-year", "halloween"]
```

```css
.season { opacity: 0; }
svg[data-season="new-year"] .season-new-year,
svg[data-season="halloween"] .season-halloween { opacity: 1; }
```

Three rules keep a look calm. It does not cover the eyes and stays inside the frame of the drawing. Its animations end
after a few turns (the heart of the Ball pulses three times) and then it keeps still. And it belongs to the drawing,
not to the state: a look never changes the state of the mascot.

The remarks of a holiday go with the look and are said only while it is shown. On the day of the holiday itself the
mascot congratulates in place of the greeting (`season.{id}.greeting`), and in the window of the season a series of
clicks gets `season.{id}.poke` in place of the grumble. The package has them in English and Russian. A pack can replace
them like any other phrase (see [Phrases](#phrases)).

## Themes

`variables.light` and `variables.dark` hold pairs of a variable name and a value. If the manifest has variables, it has
both sets, with the same names in each, so that a change of theme leaves nothing behind. The names start with
`--mascot-`. The mascot applies the set that matches the theme of the panel when it starts and when the theme changes.
A value is a colour (`#4f46e5`, `rgb()`, `hsl()`, `oklch()` and the like), a number with a unit or a keyword, up to 64
characters, with no `url()`. The recommended names are `--mascot-body`, `--mascot-accent`, `--mascot-outline`,
`--mascot-eye` and `--mascot-bubble`. Pebble adds its own, such as `--mascot-moss`.

## What is allowed

The server cleans the pack by lists of what is allowed. A pack that holds anything beyond the lists is not loaded, and
the check says where, so that a drawing is never changed behind your back. These lists are the first version and grow
when a real need and a security check appear.

| | Allowed | Forbidden |
| --- | --- | --- |
| **SVG** | `svg` (with a `viewBox`), `g`, `defs`, `symbol`, `use` (only `href="#id"`, not at an element that holds another `use`), `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `title` and `desc` (a short text). Geometry and presentation attributes, `id`, `class`. `fill`, `stroke` and `stop-color` take a colour, `none`, `currentColor`, `url(#id)` or `var(--name)` | `script`, `style`, `foreignObject`, `image`, `a`, `animate*`, `set`, every filter (`filter`, `fe*`), any other element or text, the attributes `on*` and `style`, an external `href`, a DOCTYPE or an entity, editor metadata in a namespace (Inkscape, Sketch: SVGO removes it) |
| **CSS** | Selectors by the SVG elements of the pack, classes, ids and the attributes `data-state`, `data-modifiers`, `data-move` and (since 1.6) `data-season`, with `:not()`, `:is()`, `:where()`, `:nth-child()` and `:first-child` and the like. The properties `transform`, `transform-origin`, `transform-box`, `opacity`, `fill*`, `stroke*`, `stop-color`, `stop-opacity`, `visibility`, `animation*`, `transition*` and custom properties. `@keyframes`. `url(#id)` to a gradient or mask inside the SVG. `var()`, `calc()`, `min()`, `max()`, `clamp()`, the transform and colour functions, `cubic-bezier()`, `steps()` | `@import`, `@font-face`, `@media` and every other at-rule but `@keyframes`, a `url()` that is not a fragment, `filter`, `backdrop-filter`, `position`, `content`, `background` and any property not in the list, `!important`, backslash escapes, nested rules |

Two more rules. The class names `bubble`, `menu`, `item`, `root`, `restore`, `trigger`, `character`, `separator`,
`badge`, `card`, `point-ring` and every name that starts with `card-` belong to the mascot's own bubble, menu and cards,
which share the shadow root with the drawing, so a pack may not use them.
`!important` is out because it would override the pause and the reduced-motion rules of the mascot.

Filters are out because of the cost of drawing them and because of the attack surface.

## Limits

| Check | Value (a starting value) |
| --- | --- |
| SVG | up to 100 KB, nested up to 32 levels |
| CSS | up to 50 KB |
| The manifest | up to 64 KB, schema `1`, unknown fields rejected |
| The whole pack | up to 300 KB, 64 files |
| Fallback chains | 1 to 8 states, no cycles, no unknown states |
| Phrases | up to 8 variants of up to 160 characters |
| Required fields | `schema`, `id`, `name.en`, `version`, `author`, `license`, `renderer`, `files`, `size`, `states.idle` |

## Check your pack

```bash
php artisan mascot:validate path/to/pebble
```

The command runs every check and exits with a non-zero code on any error. For a good pack it says so:

```text
The pack "pebble" 1.0.0 is valid: 5 states, 7.7 KB.
```

For a bad one it prints one line per problem, with the file and the line:

```text
pebble.svg:3: event handler attributes (onclick) are not allowed
pebble.svg:3: <script> is not allowed
pebble.css:115: the property filter is not allowed, a pack changes transform, opacity, fill, stroke, animation and transition
pebble.css:116: the rule @import is not allowed, only @keyframes
4 problems
```

The messages of the command are in English. The server runs the same checks when it loads a pack. A pack with an error is not loaded: the built-in pack works
instead, the error is written to the log, and the settings page names the pack and its first error.

## How a pack reaches the browser

The administrator picks the pack on the settings page of the mascot. The page of the panel then carries only the id,
the version and an address with a hash of the files, `…/mascot/pack/{id}/{hash}`. The browser fetches that address
without a session and without cookies, and the answer is cached for a year because a changed file changes the hash. The
browser checks the pack once more (no scripts, no `foreignObject`, no event handlers, a size limit), draws it, and
starts the mascot only when the pack has arrived. If the pack does not arrive within 5 seconds or fails the check, the
built-in "Ball" is shown and a warning goes to the browser console.

The pack address is the one thing the mascot serves outside the API of the panel. Everything else, the personal settings, the cards of the help and the notes, is a controller of that API (`mascot_prefs`, `mascot_help`, `mascot_notes`) and stands in the reference at `/api/doc`. The pack route is left out on purpose. The sign-in page shows the mascot before anyone has signed in, so the route cannot ask for a session. A pack is a drawing and holds nothing of a person or of the project's data. The answer for an address never changes, so it is public, immutable and cached for a year, which a call of the panel API (a session, no shared cache) is not. The hash in the address is the version: a changed pack has a new address, and the old one answers `404`. The route is limited to 120 requests a minute per client address.

## Other renderers

Since 1.6 the field `renderer` may name a renderer other than `svg`. The main package ships none and needs none: an
adapter is a separate Composer package with its own repository and its own versions. It registers a renderer on the
server and brings a JavaScript module for the browser. The adapter for Lottie is its own package,
[`dskripchenko/laravel-admin-mascot-lottie`](https://github.com/dskripchenko/laravel-admin-mascot-lottie) (release 0.1.0): `composer require dskripchenko/laravel-admin-mascot-lottie`, then
`php artisan admin:publish`. A Lottie pack holds a manifest and one file, a Lottie scene, which the adapter checks for
expressions and for files from outside.

What every pack has in common, whatever draws it: `schema`, `id`, `name`, `version`, `author`, `license`, `size`,
`anchor`, `states`, `fallbacks` and `phrases`. They are checked as for `svg`. The renderer decides the rest:

- **`files`.** The entries and their extensions are the renderer's own. It checks the files itself and names the file,
  the place and the reason of every problem. In place of a drawing and a style sheet the server hands the browser the
  data the renderer made of the files.
- **What it can draw.** A renderer says which of `look`, `moves`, `seasons` and `variables` it can draw. A pack that has
  a field the renderer did not claim is refused, and the message names the field and the renderer. The mascot asks a
  renderer only for what it claimed.

`php artisan mascot:validate`, the server and the settings page read the same list of installed renderers. A pack whose
renderer is not installed is not loaded, and the built-in Ball works instead. The message names the renderer and the
installed ones (`renderer: "lottie" is not installed (installed: svg)`). Versions 1.2 to 1.5 refuse such a pack in the
same way.

In the browser the runtime loads the module of an adapter only when a pack of that renderer is chosen. The page names
the address of the module, with the version of the adapter in the query so that an update is fetched again, and the
browser takes it only as a path of your own site. If the module does not load (404, an error, no factory, no answer in
5 seconds) or the renderer cannot mount the pack, the built-in Ball is shown and one warning goes to the console. A
renderer that fails after the start switches the mascot off until the end of the session, and the panel goes on working.

### For the authors of adapters

An adapter registers its renderer in `boot()`:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;

Mascot::renderers()->add(new LottieRenderer);
```

The renderer implements `Dskripchenko\LaravelAdminMascot\Pack\PackRenderer`:

| Method | What it returns |
| --- | --- |
| `id()` | The value of `renderer` in the manifests: 2 to 32 characters of a-z, 0-9 and `-`, starting with a letter, never `svg` |
| `version()` | The version of the adapter. It goes into the address of the module |
| `module()` | The path on your site of the browser module, such as `/vendor/admin-mascot-lottie/lottie.js` |
| `capabilities()` | Some of `look`, `moves`, `seasons` and `variables` |
| `files()` | The entries of `files` and their extensions, such as `['scene' => 'json']`. All are required and no others are allowed |
| `check($files, $manifest)` | Looks at the files. Returns `RendererCheck::failed('scene.json: …')` or `RendererCheck::passed($data)`, where `$data` is what the browser module gets. Keep a decoded object as an object, so that `{}` stays `{}` |

An adapter that breaks the contract fails when the application boots, with a message that says why. The default export
of the browser module is a function with no arguments that returns a renderer (the contract is
`resources/ts/Renderer.ts` of this package):

```ts
export default function createRenderer(): Renderer {
  return {
    capabilities: {},          // any of look, moves, seasons, variables
    mount(parent, pack) {},    // draw pack.data into parent, and throw if you cannot
    play(state) {},            // a state the pack draws: the host already put a stand-in for one it lacks
    setModifiers(modifiers) {}, // the theme, the pause and reduced motion
    destroy() {},
  }
}
```

With a capability come the optional methods: `move` and `setLifeOffsets` with `moves`, `look` with `look`, `setSeason`
with `seasons`. Serve the module from your own site, next to the runtime. It has to work under a strict content
security policy: no `eval`, no `new Function` and no WASM. A pack never asks to loosen the policy.

## Phrases

`phrases` in the manifest replace the built-in phrases per language, so a character can speak in its own voice. The keys
are the ids of the phrases: `welcome` (the text takes `:name`), `long-wait`, `error`, `danger`, `hint.search` (takes
`:key`), `notification`, `concern` (these two are said only when the administrator turned `signal_phrases` on), `grumble.wait`, `grumble.wait-long`, `grumble.relief`, `grumble.wake`, `grumble.poke.1`, `grumble.poke.2`,
`grumble.poke.3`, `grumble.quiet` and, since 1.6, `season.{id}.greeting` and `season.{id}.poke` for each look of the closed set. A value is a text or a list of up to 8 variants of 1 to 160 characters, and the
mascot picks one at random without repeating the last. The words of the menu and of the cards of the help are not replaceable. For a language in
which the pack has no phrase, the built-in phrase of that language is used. Phrases are shown as text and never as HTML.

## Licence and versions

- Record the licence of the artwork in `license`. Make sure you have the right to use and distribute the drawing.
- `schema` is an integer. A new optional field does not change it. Removing a field or changing its meaning raises it.
  The mascot rejects a pack with a schema it does not support.

## See also

- [Concepts](concepts.md)
- [Privacy and security](privacy.md)
- [The Pebble example](../examples/pebble/)
- [Pack format, in Russian](../internal/mascot-pack.md)
