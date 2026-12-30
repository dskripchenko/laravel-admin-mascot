# Security policy

The mascot runs inside the admin panel next to signed-in people and reacts to what they do. The package is built so
that none of this widens what a person may see or do.

## What the package guarantees

See [requirements](docs/internal/requirements.md), group `SAF`, and
[Privacy and security](docs/en/privacy.md).

- **It sees event types, never values.** The mascot receives the kind of an
  event (a long request, a destructive confirmation, a secret field in focus),
  never typed text, search queries, record data or toast messages.
- **Strict CSP is enough.** The character needs no `unsafe-eval`, no
  `wasm-unsafe-eval` and no inline scripts. The runtime is loaded with a dynamic
  `import()` from the panel's own origin, so `script-src 'self'` covers it.
- **No telemetry.** The only network calls are the package's own API.
- **Authorization on the server.** Preferences belong to their owner, the
  settings need a permission, and the API is rate limited.
- **Nothing of one person reaches another.** After a sign-out the script drops
  the settings and the menu items of the last person.
- **Packs are data.** The character pack is SVG and CSS described by a manifest,
  never JavaScript. Packs of your own (since 1.2) are checked on the server and in the
  browser against lists of allowed SVG tags and CSS properties, and a pack that
  holds anything else is not loaded.

Closed eyes on a password field are a decorative reaction. They are not a
privacy measure, and the documentation says so.

## Reporting a vulnerability

Please report vulnerabilities privately. Use GitHub's private vulnerability
reporting: **Security, Report a vulnerability** on
[github.com/dskripchenko/laravel-admin-mascot](https://github.com/dskripchenko/laravel-admin-mascot/security/advisories/new),
or write to denskrp90@gmail.com. Please include the version and the steps to
reproduce. Do not open a public issue for a vulnerability.

You will get an answer within five working days. A confirmed issue is fixed in
a patch release of every supported line, and published as a GitHub security
advisory once the release is out.

## Supported versions

The latest release of the 1.x line.

## Scope

In scope: the script of the plugin, the event bridge to the panel, the
preferences and their API, the settings page and everything the package renders.
Out of scope: the panel core itself, and a host's own code that listens to the
events of the mascot menu.
