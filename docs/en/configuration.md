---
title: Configuration
audience: developer
status: draft
locale: en
---

# Configuration

> **Draft.** The keys below are a sketch. The numbers are starting values that a prototype confirms.

Settings live on three levels, from the widest to the narrowest:

1. **The config file** `config/admin-mascot.php`, set by developers.
2. **The global settings of the panel**, set by administrators in the settings of the panel. They are stored in
   `admin_settings` under the keys `mascot.*`.
3. **The personal settings**, set by each person and stored on the server, so they follow the person from one device
   to another.

An administrator can forbid the personal level with `lock_user_prefs`. Then pause and hide stay, because a repeating
animation must be stoppable (WCAG 2.2.2), and they are kept in the browser only. Everything else, including "do not
disturb", is unavailable. The items your project added to the menu stay.

## config/admin-mascot.php

| Key | Meaning |
| --- | --- |
| `enabled` | The global switch |
| `panels` | The panels where the mascot is on |
| `show_on_login` | Show it on the login and password-reset pages |
| `default_pack` | The id of the default pack, `ball` |
| `packs` | Paths to the folders with your packs |
| `corner`, `size` | The default corner and size (S, M or L) |
| `reactions` | A switch for each reaction |
| `thresholds` | The wait thresholds and the cooldowns |
| `lock_user_prefs` | Forbid personal settings |
| `menu.max_items` | How many project items the menu shows: 6 by default, from 0 (none) to 12. The items are added in code, see [Project items in the menu](project-menu.md) |
| `help.*` | Hints, documentation search, support and the language model (since 0.3) |

Environment variables are read only inside the config file.

## Defaults

| Parameter | Value |
| --- | --- |
| `thinking` threshold | 1.2 s |
| `long-wait` threshold | 8 s |
| Sleep | 5 min without input |
| Phrase cooldown | 20 s |
| `success` cooldown | 30 s |
| `error` cooldown | 10 s |
| Greeting | Once per session, and not more than once per 8 hours |
| Size M | About 96 px |

A new person gets this profile: the mascot is on, the quiet mode is off, but phrases appear only for rare events. All
numbers are assumptions until the prototype confirms them.

## Administrator settings

An administrator sets:

- the mascot on or off for everyone and, separately, for each panel;
- who sees it, with the permission `admin.mascot.view`;
- the default pack;
- the thresholds and cooldowns;
- the reactions that are switched off;
- whether people may change their personal settings.

A change of the global settings is written to the audit log of the panel.

## Personal settings

A person sets, for themselves:

- on or off;
- pause of the animation;
- quiet mode (no phrases);
- "do not disturb" for an hour or until the end of the day: the mascot is hidden for that time and comes back by
  itself;
- the corner and the size. In 0.2 the mascot can also be dragged and snaps to the corners;
- the reactions to switch off.

The Reset button brings back the values of the administrator.

The personal settings live on a separate "Mascot" screen of the plugin, reached from an item in the side navigation.
The screen opens without the mascot, because a hidden mascot can only be brought back from there. The user profile of
the core is built from the tabs of the host, and the plugin adds nothing to it.

When the panel rejects the write because it is in the read-only demo mode, the settings are kept in the storage of the
browser and the person sees no error.

## Permissions

| Key | Allows |
| --- | --- |
| `admin.mascot.view` | Sees the mascot |
| `admin.mascot.configure` | Changes the global settings |

The server checks both. Personal settings are available only to their owner.

## Panels

In an application with several panels the mascot is switched on and configured for each panel on its own.

## The login page

Nobody is signed in there, so personal settings do not apply: the global settings and the settings kept in the browser
are used. The `privacy` reaction works on the password field of the login page.

## See also

- [Getting started](getting-started.md)
- [Concepts](concepts.md)
- [Privacy and security](privacy.md)
