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
chooses "Hint for this screen", `mascot_help` (the card of a hint, with the key of the screen, and, since 1.5, the
question a person sends) and, since 1.7, `mascot_notes` (the notes a person writes and the times of their reminders).
There is no telemetry, no request to a third party and no analysis of what people do.

## What is stored

- **Personal settings** in the table `admin_mascot_preferences`, for each person and panel: on or off, quiet mode,
  pause, the time of "do not disturb", the corner, the size, the character profile (the column `personality`), the
  reactions that are switched off and the one-time hints that were already shown. Nothing about what the person did.
- **Global settings** in `admin_settings`, in the group `mascot`.
- **Personal notes (1.7)** in the table `admin_mascot_notes`, for each person and panel: the text of the note, encrypted
  with the key of the application, the time of the reminder and whether it was handed over. See
  [Personal notes](#personal-notes-17).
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
- **Other renderers (1.6).** A pack of another renderer, such as Lottie, is still only data. The code that draws it
  comes with an adapter package, which the developer of the project installs through Composer like any package. The
  address of its module comes from the page and not from the pack, and the browser takes it only as a path of your own
  site. The module is served from the same source as the runtime and has to work under a strict content security
  policy: no `eval`, no WASM. The adapter checks the files of its packs on the server and refuses what can run code or
  reach outside, and the module checks them once more in the browser. If the module does not load, the built-in "Ball"
  is shown.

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

## Questions to a language model (1.5)

It is off until you switch it on (`help.ask`), and only people with `admin.mascot.ask` can use it. The setup is in
[Help](help.md#ask-a-question).

- **What is sent.** Only on an explicit question: the instruction of the package, the question the person typed,
  excerpts of the documentation that the sources of the mascot gave for this person, the key of the screen and the
  language. Never the data of records, the values of fields, the query string, or the name, the mail, the id or the
  permissions of the person. The question and the excerpts are marked as untrusted data, and the model has no tools.
- **Where it goes.** To the model that `laravel-llm` routes the scenario `mascot.help` to. The cloud is closed by
  `laravel-llm` until its administrator enables a cloud provider. When one is enabled, the questions and the excerpts go
  to that cloud.
- **What is kept.** The mascot keeps nothing. The question lives in the field of the card until it is sent, and the
  answer is shown and dropped. Neither goes to the event bus, `localStorage`, an attribute of the page or a table of the
  package. `laravel-llm` keeps the bodies of its calls for 30 days (none with `LLM_LOG_BODIES=false`), so the question
  and the answer are in its log.
- **Access.** Each source checks what the person may read, on every question, and the excerpts are not kept. A switched
  off `help.ask`, a person without `admin.mascot.ask` and a missing `laravel-llm` all get the same 404.
- **The answer.** Text only, cut to 2000 characters. The links come from the sources, not from the model. A model can
  still be wrong, so the card tells the person to check the answer against the source.
- **Failures.** One answer, "Cannot answer right now.", whatever the cause. The cause is reported to the log of the
  application without the question.

## Remarks about speed (1.5)

The lens reads numbers that the server already sent in the header `Server-Timing`: the time of the request, the time of
the database, the count of queries and the time of outgoing calls. The core passes them in `request:end` as four numbers
(`total`, `db`, `dbCount` and `http`), never an address, the name of a metric or the text of a query, and the mascot
says only those numbers. It sends nothing and stores nothing. See
[Concepts](concepts.md#remarks-about-speed-the-lens).

## Seasonal looks and holiday remarks (1.6)

The mascot reads the date from the clock of the browser, only to choose a look and a remark, and sends it nowhere. It
reads nothing that a person types and nothing of the content of the page: the festive remarks depend only on the date
and on clicks on the mascot itself. It stores nothing new, so there are no counters, no achievements and no record of
what a person saw. The reaction `seasons` switches both off. See
[Concepts](concepts.md#seasonal-looks-and-holiday-remarks).

## Personal notes (1.7)

The notes are the second place, after the question to a language model, where a person types text into the card of the
mascot itself. The reactions of the mascot still read nothing of the panel: what a person writes in a note is typed into
the card of the mascot and nowhere else. See [Personal notes](notes.md).

- **Who sees it.** Only the author, and only in the panel the note was written in. There is no screen for an
  administrator, no export and no permission to read the notes of others. The note of another person and a note that does
  not exist get the same answer, 404.
- **Where the text lives.** In the field of the card, in the body of the requests to `mascot_notes` and of their answers,
  and in the table `admin_mascot_notes`, encrypted with the key of the application (`APP_KEY`). It is not in the events
  of the mascot, `localStorage`, `sessionStorage`, a cookie, an attribute of the page, the config of the page (which holds
  only the address of the API and whether a reminder waits), the log or the audit of the application, a request to a
  language model or the search of the panel.
- **What is not encrypted.** The owner, the time of a reminder and whether it was handed over, because the server picks
  reminders by time. The title of a note reaches the browser with its reminder, and the reminders that were missed are
  told only as a number.
- **The key.** A changed `APP_KEY` without `APP_PREVIOUS_KEYS` makes the notes unreadable, and they are lost.
- **Your logs.** The package writes no text. A proxy, an APM or a log shipper of your project may record the bodies of
  requests: exclude `mascot_notes` from them.
- **Passwords.** The card asks people not to keep passwords. The encryption protects a dump of the database, not a
  person who has access to the application.
- **Reminders.** One timer in the browser while the panel is open, no periodic task, no mail, no push and no request to a
  third party.
- **The demo** only reads: writing answers 403.

## Report a vulnerability

Please report vulnerabilities privately, see [SECURITY.md](../../SECURITY.md).

## See also

- [Concepts](concepts.md)
- [Configuration](configuration.md)
- [Why events carry no values, in Russian](../adr/ADR-004-events-without-values.md)
