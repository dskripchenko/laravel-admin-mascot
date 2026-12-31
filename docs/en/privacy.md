---
title: Privacy and security
audience: developer
status: stable
locale: en
---

# Privacy and security

The mascot watches events, not data.

## What it receives

Only the type of an event and a few attributes that are not secret: "a request started", "a confirmation of a
destructive action opened", "a secret field got focus". It never receives the text typed into a field, a search query,
the content of a record or the text of a toast. The events are typed in the frontend extension API of `laravel-admin`,
and none of them has such a field. The events of the signals of other packages carry a count and a level (a new
notification) or a key and a status (an indicator of the top bar), never a title, a text, a label or an address. The
package tests feed the mascot only these events.

## The remarks read no data

The grumbling of the character (1.1) uses only three things, all of them inside the page: how long a request has been
running, how long the person has been away, and how often they click on the mascot. It reads no value, sends nothing
and stores nothing. The lines are fixed phrases of the package, so no text of the person is in them. See
[Concepts](concepts.md#character).

## Closed eyes are a decoration

The mascot closes its eyes at a password field as a decoration, not as a protection. It hides nothing from a person who
looks at the screen or from software that records it. Treat the screen with the same care as before.

## What leaves the browser

Nothing except the requests to the own API of the package: `mascot_prefs` (the personal settings) and, when a person
chooses "Hint for this screen", `mascot_help` (the card of a hint, with the key of the screen). There is no
telemetry, no request to a third party and no analysis of what people do.

## What is stored

- **Personal settings** in the table `admin_mascot_preferences`, for each person and panel: on or off, quiet mode,
  pause, the time of "do not disturb", the corner, the size, the character profile (the column `personality`), the
  reactions that are switched off and the one-time hints that were already shown. Nothing about what the person did.
- **Global settings** in `admin_settings`, in the group `mascot`.
- **The storage of the browser** (two keys, see [Configuration](configuration.md#what-the-browser-stores)): the time of
  the last greeting, so that the mascot does not greet again within eight hours, and the choices the server could not
  keep. Nothing about what the person did.

After a sign-out the script drops the settings and the menu items of the person who left, so they do not reach the
next one.

## Strict content security policy

The mascot needs no `unsafe-eval`, no `wasm-unsafe-eval` and no inline scripts. The loader is the only script the shell
prints, and it fetches the runtime from the same origin with a dynamic `import()`, which `script-src 'self'` allows.
See [Configuration](configuration.md#content-security-policy).

## Authorisation on the server

The settings page and the personal API check the permissions on the server. Personal settings belong to their owner.
The requests to the API are rate limited with the key `throttle`.

## Project menu items

The items your project adds to the menu travel in the source of the page, so they hold a label, an address and an id,
nothing secret. Nobody who is not signed in receives them. When a person chooses an item that is an event, the mascot
sends the id of the item to the page and nothing else. See [Project items in the menu](project-menu.md).

## Audit

A change of the settings of the panel is written to the audit log of the panel, with who made it and the values before
and after (the event `mascot.settings.updated`).

## Character packs

A pack is a drawing and a style sheet, and it cannot run code. The administrator picks the pack. Nobody uploads one
through the panel.

- **The manifest has no field for code.** `php artisan mascot:validate` and the server run the same checks: the manifest
  and the limits, the SVG against a list of allowed tags and attributes (no `script`, `foreignObject`, `image`, event
  handlers or external addresses) and the CSS against a list of allowed properties (no `@import`, no `url()` to another
  address, no `!important`). A pack that breaks a rule is not loaded, and the built-in "Ball" is shown instead. A
  drawing is never changed behind your back.
- **The browser checks the pack once more** before it draws it.
- **The styles of a pack act only inside the shadow root** of the mascot, and phrases are shown as text, never as HTML.
- **A pack comes from your own server,** from an address that carries a hash of the files, without a session and
  without cookies. It makes no request to a third party.
- **A pack does not see the page.** It is drawn inside a shadow root and receives the name of the state, nothing else.


## Help

- **The key of the screen.** "Hint for this screen" sends the key of the page, such as `r/clients`, to the own API of
  the package, and only when the person chooses the item. The key comes from the address without the id of a record and
  without the query string. The page carries the list of the keys that have a card, never a text.
- **Access.** The card is built on the server on every request, and the rule of the hint (the permission, the closure,
  the space and the restrictions of a wiki page) is checked then. A card that is missing and a card the person may not
  see get the same answer, 404.
- **Text only.** The text of a card is set as text, never as HTML. Its link is a path of the site or an `http(s)`
  address, and the element it points at is named by its `data-testid` and nothing else.
- **Search.** It opens the command palette of the panel. The mascot does not see the query and does not receive the
  results.
- **Support.** A link or a mail address that you set. Nothing goes through a server of the package. A window shows the
  screen, the language and the version of the panel before they are put into the address, and only the choice "Attach
  and continue" puts them there. See [Help](help.md).

## Language models (later versions)

This arrives in a later release. The rules below are the design it is built to.

- **Language model** (1.5): answers through `laravel-llm`, only on an explicit question and based on the
  documentation. Records the person may not see do not get into the request. A cloud provider is not used until an
  administrator allows it.

## Report a vulnerability

Please report vulnerabilities privately, see [SECURITY.md](../../SECURITY.md).

## See also

- [Concepts](concepts.md)
- [Configuration](configuration.md)
- [Why events carry no values, in Russian](../adr/ADR-004-events-without-values.md)
