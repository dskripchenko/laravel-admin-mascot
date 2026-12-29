# Security policy

The mascot runs inside the admin panel next to signed-in people, reacts to
what they do, and can load character packs a project supplies. The package
is built so that none of this widens what a person may see or do.

## What the design guarantees

These are requirements of the design, not yet of a release. See
[requirements](docs/internal/requirements.md), group `SAF`.

- **It sees event types, never values.** The mascot receives the kind of an
  event (a long request, a destructive confirmation, a secret field in focus),
  never typed text, search queries, record data or toast messages.
- **Packs are data.** A character pack is SVG and CSS described by a manifest.
  The package sanitizes the SVG and checks the CSS, and it never runs
  JavaScript from a pack.
- **Strict CSP is enough.** The built-in character needs no `unsafe-eval`, no
  `wasm-unsafe-eval` and no inline scripts.
- **No telemetry.** The only network calls are the package's own API and the
  assets of the active pack.
- **Authorization on the server.** Preferences belong to their owner, settings
  need a permission, and the help API checks rights and is rate limited.
- **A language model is opt-in.** It answers only an explicit question, and a
  cloud provider stays off until an administrator allows it.

Closed eyes on a password field are a decorative reaction. They are not a
privacy measure, and the documentation says so.

## Reporting a vulnerability

Please report vulnerabilities privately. Use GitHub's private vulnerability
reporting: **Security, Report a vulnerability** on
[github.com/dskripchenko/laravel-admin-mascot](https://github.com/dskripchenko/laravel-admin-mascot/security/advisories/new),
or write to denskrp90@gmail.com. Please include the version, the steps to
reproduce and, if it matters, the pack you used. Do not open a public issue
for a vulnerability.

You will get an answer within five working days. A confirmed issue is fixed in
a patch release of every supported line, and published as a GitHub security
advisory once the release is out.

## Supported versions

There is no release yet.

## Scope

In scope: the loading and sanitizing of packs, the event bridge to the panel,
preferences, the help API and everything the package renders. Out of scope:
the panel core itself, and a host's own packs and implementations of the
package's contracts.
