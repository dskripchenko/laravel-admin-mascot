---
title: Configuration
audience: developer
status: stable
locale: en
---

# Configuration

The mascot is set on three levels. Each next one overrides the previous:

1. **The config file** `config/admin-mascot.php`, set by developers, and `panels.<id>` in it for one panel.
2. **The settings page of the panel**, set by administrators. The values are stored in `admin_settings`, in the group
   `mascot` (a panel besides the first one has a group of its own).
3. **The personal settings**, set by each person on the "Mascot" screen or in the menu of the mascot. They are stored
   on the server, so they follow the person from one device to another.

`enabled` is the exception. A `false` in the config file, at the top or under `panels.<id>`, is a switch that the
settings page cannot turn back on. A person's own settings count only while the administrator has not locked them.

An administrator can forbid the personal level with `lock_user_prefs`. Then pause and hide stay, because a repeating
animation must be stoppable (WCAG 2.2.2), and they are kept in the browser only. Everything else is unavailable:
quiet mode, "do not disturb", dragging the mascot, the settings and everything that needs the server. The items your
project added to the menu stay.

## config/admin-mascot.php

| Key | Default | Meaning |
| --- | --- | --- |
| `enabled` | `true` (`ADMIN_MASCOT_ENABLED`) | The global switch. Off, the plugin ships nothing to the browser |
| `corner` | `bottom-right` | `bottom-right`, `bottom-left`, `top-right` or `top-left` |
| `size` | `m` | `s` (56 px), `m` (72 px) or `l` (96 px) |
| `show_on_login` | `false` | Show the mascot on the login page, before anybody has signed in |
| `quiet` | `false` | No bubbles with phrases for anyone. The character still reacts, and a person cannot turn the phrases on |
| `personality` | `lively` | The character people get unless they choose their own: `plain`, `calm` or `lively`, see [Character](#character) |
| `personality_max` | `lively` | The liveliest character anyone may choose. A higher `personality` or a higher personal choice is lowered to it |
| `signal_phrases` | `false` | Lines about the signals of other packages: "New notification" for a notification of the level `warning`, and a line when an indicator of the top bar turns to `error`. Off by default: the picture reacts and the mascot stays quiet. Quiet mode and the reactions `notifications` and `concern` switch the lines off too. Set in the config only, not on the settings page |
| `lens` | `false` | Remarks about slow requests: how long a request took and where the server spent the time (3 s or more). Needs the core 1.87 and the permission `admin.mascot.lens`. Also on the settings page. See [Concepts](concepts.md#remarks-about-speed-the-lens) |
| `notes` | `true` | The menu item "Notes": short personal notes with reminders (1.7). Read from the config file only, also per panel. Needs the table made by `php artisan migrate`. A person or an administrator can also switch the reaction `notes` off. See [Personal notes](notes.md) |
| `pack` | `ball` | The id of the pack that draws the character. `ball` ships with the package. A pack that is not found, or fails the checks, is replaced by `ball`. See [Your own character](packs.md) |
| `packs` | `[]` | Folders with packs of your own: a path to one pack (the folder with `mascot.json`) or to a folder of packs. A relative path starts at `base_path()`. Packs in Composer packages are found by `extra.admin-mascot.packs`. Not set per panel |
| `thresholds.thinking_ms` | `1200` | A request runs this long before the mascot starts to think (100 to 60000) |
| `thresholds.long_wait_ms` | `8000` | A request runs this long before the long wait (1000 to 600000) |
| `thresholds.sleep_ms` | `300000` | No input for this long, and the mascot sleeps (10000 to 86400000) |
| `lock_user_prefs` | `false` | Forbid the personal settings |
| `disabled_reactions` | `[]` | Reactions switched off for everyone (see below) |
| `throttle` | `'60,1'` | The request limit of the mascot's own API, `attempts,minutes`, counted apart from the panel's limit (the panel's general limit counts these calls too) |
| `panels` | `[]` | The keys above for one panel, by its id: `'panels' => ['client' => ['enabled' => false]]` |
| `menu.max_items` | `6` | How many project items the menu shows, from 0 (none) to 12. The items are added in code, see [Project items in the menu](project-menu.md) |
| `help.search` | `true` | The menu item "Search", which opens the command palette of the panel. See [Help](help.md#search) |
| `help.ask` | `false` | The menu item "Ask a question": a question to a language model through `laravel-llm`, answered from your documentation. Read from the config file only. Needs the permission `admin.mascot.ask`. See [Help](help.md#ask-a-question) |
| `help.ask_per_minute` | `5` | The questions one person may ask in a minute. A value that is not a whole number above zero is the default |
| `help.ask_per_day` | `50` | The questions one person may ask in a day. The same rule |
| `help.support` | not set | The menu item "Contact support": `type` (`link` or `mail`), `target` and `label`. Not set, no item. See [Help](help.md#contact-support) |
| `locales` | `['en', 'ru', 'de', 'zh']` | The languages of the phrases sent to the browser |

Environment variables are read only inside the config file. A value out of its range is brought back into it.

## Reactions that can be switched off

`blocked`, `concern`, `danger`, `error`, `grumble`, `lens`, `life`, `long-wait`, `lost`, `notes`, `notifications`,
`offline`, `poke`, `privacy`, `search`, `seasons`, `shrug`, `success`, `thinking` and `welcome`. The list is the constant
`Dskripchenko\LaravelAdminMascot\Reactions::ALL`. A switched-off reaction does not change the character and says
nothing. An administrator switches them off for everyone, and a person for themselves. Five of them are about the
character itself and its remarks:

| Reaction | What it switches off |
| --- | --- |
| `life` | Idle life (glances, sways, stretches, shakes) and the yawn and the stretch of the poses |
| `grumble` | The remarks while waiting, on waking and when quiet mode is switched on |
| `poke` | The answers to clicks on the character |
| `lens` | The remarks about slow requests (1.5) |
| `seasons` | The seasonal looks of the character and the remarks on holidays (1.6). Only the profile `lively` shows them |

Two more answer the signals of other packages, which need the core 1.85:

| Reaction | What it switches off |
| --- | --- |
| `notifications` | The reaction to a new notification: `success` and `error` by its level, and the line for `warning` |
| `concern` | The badge on the character while an indicator of the top bar is in `warning` or `error`, and the line about it |

One more is not a reaction to anything the mascot sees. It switches a feature off:

| Reaction | What it switches off |
| --- | --- |
| `notes` | The personal notes and their reminders (1.7): no menu item, no timers, and the API answers 404. The notes stay in the table. See [Personal notes](notes.md#switch-it-off) |

## Character

The profile sets how much the mascot lives on its own. The three profiles and what each one does are in
[Concepts](concepts.md#character).

- **`personality`** is the profile people get unless they choose their own. The default is `lively`.
- **`personality_max`** is the ceiling, the liveliest profile anyone may have. The order is `plain`, `calm`, `lively`.
  A default above the ceiling is lowered to it, and so is a personal choice. The default of the ceiling is `lively`.
- Both keys are in `config/admin-mascot.php`, in `panels.<id>` and on the settings page of the panel.
- A person picks their profile on the "Mascot" screen, from the profiles up to the ceiling. The choice is stored on the
  server, in the column `personality` of `admin_mascot_preferences`. If the administrator lowers the ceiling later,
  the lower profile applies, and the stored choice is not erased: it works again when the ceiling goes up.
- With `lock_user_prefs` the profile of the administrator applies to everybody.
- The server refuses a write of a profile above the ceiling with the status 422. A read always returns the profile
  that applies, already limited by the ceiling.
- The default `lively` is livelier than the quiet of 1.0. To keep the behaviour of 1.0 for everybody, set
  `'personality' => 'plain'`, or lower the character on the settings page. The change takes effect for the people who
  have not chosen their own profile.
- The phrases of `lively` exist in English and Russian. In another language `lively` works as `calm`.

## Defaults

| Parameter | Value |
| --- | --- |
| `thinking` threshold | 1.2 s |
| `long-wait` threshold | 8 s |
| Sleep | 5 min without input |
| Phrase cooldown | 20 s |
| `success` cooldown | 30 s |
| `error` cooldown | 10 s |
| Greeting | On the first page after sign-in, and not more than once per 8 hours |
| The tip about the search | 6 s after the first page, once for a person |

The three thresholds are the ones you can change. The cooldowns are fixed: they keep the mascot quiet.

## The settings page of the panel

It is the page "Mascot" among the settings of the panel, at `/settings/mascot`. It is opened with
`admin.mascot.settings.view` and saved with `admin.mascot.settings.update`; with the first permission alone the form
is read-only. The page needs `dskripchenko/laravel-admin` 1.84 or newer: in 1.83 the page of a settings group was a
stub. The sidebar has no entry for it, so add a link if administrators should find it there:
`MenuNode::make('mascot-settings', 'Mascot settings')->url('/settings/mascot')->permissions('admin.mascot.settings.view')`.
An administrator sets:

- "Show the mascot" on or off for the panel, and "Show on the sign-in page";
- the corner and the size;
- the pack that draws the character ("Character pack");
- the character, and the ceiling for the personal choice;
- "Quiet mode for everyone";
- "Remarks about slow requests" (the lens, off by default);
- "Forbid personal settings";
- the three thresholds;
- the reactions that are switched off.

Every change is written to the audit log of the panel, as the event `mascot.settings.updated` with the panel, the
values before and after, and who changed them.

## Personal settings

A person sets, for themselves, on the screen "Mascot" (`/screens/mascot` of the panel):

- on or off;
- the corner and the size. The corner can also be set by [dragging the mascot](#dragging-the-mascot);
- the character, from the profiles up to the ceiling of the administrator;
- quiet mode (no phrases);
- pause of the animation;
- "do not disturb": the mascot is hidden for an hour or until the end of the day and comes back by itself. The small "Show the mascot" button, or this screen, ends it earlier. If the page is reloaded in that time, nothing is loaded until it is over, and only the screen can end it;
- the reactions to switch off.

The button "Reset to the administrator's values" removes the person's own choices. The screen opens even when the
mascot is hidden, because a hidden mascot can be brought back from there. The menu of the mascot holds the quick
versions of pause, quiet mode, "do not disturb" and hide, and a link to the screen. When the screen is saved, the
mascot on the page takes the new values at once, with no reload.

The user profile of the core is built from the tabs of the host, and the plugin adds nothing to it.

When the panel rejects a write of the menu (pause, quiet mode, "do not disturb", hide), for example in the read-only
demo mode, the choice is kept in the storage of the browser, and the person sees no error. The screen itself writes
nothing in that mode and answers with the demo's message.

### Dragging the mascot

A person can drag the mascot to another corner. Press the character and move it: it follows the pointer, and on release
it settles into the nearest corner, that is the quarter of the window that holds its centre. A mouse, a finger and a pen
work alike. A move shorter than 6 px stays a click and opens the menu. A drag closes an open menu and a bubble, and the
click that ends it opens nothing.

The new corner is the same personal choice as the field "Corner" on the "Mascot" screen. It is written to the server and
follows the person to another browser. When the panel refuses the write, for example in the read-only demo mode, the
corner is kept in the storage of the browser, and a corner saved later on the "Mascot" screen replaces it. "Reset to
the administrator's values" gives back the corner of the administrator.

With `lock_user_prefs` the mascot cannot be dragged and always stands in the corner of the administrator. With
`prefers-reduced-motion: reduce` it jumps into the corner without gliding. A drag is never the only way: the corner is
also set on the "Mascot" screen, with the keyboard as well.

### The API behind it

The script reads and writes the personal settings through the panel's own session. They are the controller
`mascot_prefs` of the panel's API, so its actions are listed in the OpenAPI document of the panel (`/api/doc`) and pass
`api:lint`:

```text
GET    /{api path}/mascot_prefs/show
PUT    /{api path}/mascot_prefs/update
DELETE /{api path}/mascot_prefs/reset
```

The answer is `{"success": true, "payload": {"prefs": {...}}}`. `update` takes `enabled`, `quiet`, `paused`, `corner`,
`size`, `personality`, `dnd_until` (epoch milliseconds, at most 48 hours ahead), `disabled_reactions` and `seen`. A
`null` in `enabled`, `quiet`, `paused`, `corner`, `size` or `personality` removes that personal choice. A value outside
the allowed ones, such as a `personality` above the ceiling, gets the status 422 in the panel's format
(`payload.errorKey` is `validation`). `reset` takes back every personal choice.

The actions need `admin.mascot.view` and the limit `throttle`. When the settings are locked, `update` and `reset` answer
403 (`prefs_locked`) and the script does not call them. In the read-only demo mode they answer 403 (`demo_readonly`).

The addresses of the first releases, `/{api path}/mascot/me/prefs`, were removed in 1.4: use the three above. The card of
the help is served by the controller `mascot_help` the same way, see [Help](help.md#the-api-behind-it).

## Permissions

| Key | Allows |
| --- | --- |
| `admin.mascot.view` | Sees the mascot and keeps personal settings |
| `admin.mascot.ask` | Asks a question to a language model, when `help.ask` is on (1.5). Not covered by `admin.*.view` |
| `admin.mascot.lens` | Hears the remarks about slow requests, when the administrator has switched them on (1.5). Not covered by `admin.*.view` |
| `admin.mascot.settings.view` | Opens the settings page of the panel |
| `admin.mascot.settings.update` | Changes the settings of the panel |

The server checks all of them. Personal settings are available only to their owner.

## What the browser stores

Two keys of `localStorage`, with no data about what the person did:

| Key | Holds |
| --- | --- |
| `admin-mascot:welcome-at:v1` | The time of the last greeting |
| `admin-mascot:prefs:v1` | The choices the server could not keep: those of a guest, of a locked panel, and a write the server refused. Pause, quiet mode, hide and the hints already shown |

## Panels

One plugin serves one panel. In an application with several panels, the first panel works with no extra code. For
each next panel, register a subclass that gives it its own name, settings page and screen, so that the stored values
stay apart:

```php
use Dskripchenko\LaravelAdminMascot\MascotPlugin;

final class ClientMascotPlugin extends MascotPlugin
{
    public function name(): string
    {
        return 'mascot-client';          // letters, digits, dash and underscore, starts with "mascot"
    }

    protected function settingsClass(): string
    {
        return ClientMascotSettings::class;   // extends MascotSettings, its own slug()
    }

    protected function screenClass(): string
    {
        return ClientMascotScreen::class;     // extends MascotScreen, its own slug()
    }
}
```

Register the subclass for that panel as you register any plugin of the panel. The script then installs itself under
the name `mascot-client`: the URL of its asset carries `?plugin=mascot-client`, which the plugin adds on its own.
The `panels.<id>` key of the config sets the defaults of that panel.

## The login page

Nobody is signed in there, so the personal settings do not apply: the global settings and the choices kept in the
browser are used. The login page gets the mascot only when `show_on_login` is on. The mascot has no menu items of your
project, no link to the settings and no "do not disturb" there. The `privacy` reaction works on the password field.

## Content Security Policy

The mascot needs no `unsafe-eval`, no `wasm-unsafe-eval` and no inline scripts. The small loader (`mascot.js`) is the
only script the shell prints. It fetches `mascot-runtime.js` from the same folder with a dynamic `import()`, so the
policy has to allow scripts from the origin of the panel (`script-src 'self'`, or a nonce with `'strict-dynamic'`).
The styles of the character live inside its shadow root and need no `style-src` exception.

## See also

- [Help](help.md)
- [Getting started](getting-started.md)
- [Concepts](concepts.md)
- [Privacy and security](privacy.md)
