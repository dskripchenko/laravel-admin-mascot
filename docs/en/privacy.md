---
title: Privacy and security
audience: developer
status: draft
locale: en
---

# Privacy and security

> **Draft.** Describes the guarantees the package is designed to give. They become promises when the code exists and
> the tests that check them pass.

The mascot watches events, not data.

## What it receives

Only the type of an event and a few attributes that are not secret: "a request started", "a confirmation of a
destructive action opened", "a secret field got focus". It never receives the text typed into a field, a search query,
the content of a record or the text of a toast. A test in the panel checks that the types of the events carry no such
fields.

## Closed eyes are a decoration

The mascot closes its eyes at a password field as a decoration, not as a protection. It hides nothing from a person who
looks at the screen or from software that records it. Treat the screen with the same care as before.

## What leaves the browser

Nothing except the requests to the own API of the package (the settings, the pack and, in later versions, the help) and
the files of the pack. There is no telemetry, no request to a third party and no analysis of what people do.

## What is stored

- **Personal settings** in the table `admin_mascot_preferences`, for each person and panel: on or off, quiet mode,
  pause, the time of "do not disturb", the corner, the size, the reactions that are switched off and the one-time hints
  that were already shown. Nothing about what the person did.
- **Global settings** in `admin_settings`, under the keys `mascot.*`.
- **The storage of the browser**: the time of the last greeting, so that the mascot does not greet again within eight
  hours, and a fallback copy of the settings for the read-only demo mode. Nothing about what the person did.

## A pack cannot run code

- The manifest has no field for code.
- The server checks the manifest and the limits, removes everything that is not on the list of allowed SVG tags and
  attributes, and checks the CSS.
- The styles of a pack act only inside a shadow root: they cannot change the panel.
- Phrases are shown as text and never as HTML.

## Strict content security policy

The mascot needs no `unsafe-eval`, no `wasm-unsafe-eval` and no inline scripts. The shell of the panel includes its
assets with a nonce.

## Authorisation on the server

The settings and the help check the permissions on the server. Personal settings belong to their owner. Requests to the
help are rate limited.

## Project menu items

The items your project adds to the menu travel in the source of the page, so they hold a label, an address and an id, nothing secret. Nobody who is not signed in receives them. When a person chooses an item that is an event, the mascot sends the id of the item to the page and nothing else. See [Project items in the menu](project-menu.md).

## Help and language models

Both arrive in later versions.

- **Support** (0.3): a link, an e-mail address or a webhook that you set. The context (the route, the version of the
  panel, the language) is attached only with the consent of the person and is shown before it is sent.
- **Language model** (0.4): answers through `laravel-llm`, only on an explicit question and based on the
  documentation. Records the person may not see do not get into the request. A cloud provider is not used until an
  administrator allows it.

## Audit

A change of the global settings is written to the audit log of the panel.

## Report a vulnerability

Please report vulnerabilities privately, see [SECURITY.md](../../SECURITY.md).

## See also

- [Concepts](concepts.md)
- [Configuration](configuration.md)
- [Why events carry no values, in Russian](../adr/ADR-004-events-without-values.md)
