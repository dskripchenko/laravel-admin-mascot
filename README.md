# dskripchenko/laravel-admin-mascot

> 🌐 **English** · [Русский](docs/ru/README.md)

An animated mascot for [`dskripchenko/laravel-admin`](https://github.com/dskripchenko/laravel-admin) panels: a small
character that reacts to what people do in the panel, points them to help and documentation, and can be replaced with
your own.

[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Status](https://img.shields.io/badge/status-design%20phase-orange)](docs/en/roadmap.md)

> **Status: design phase, with a prototype.** There is no release. This repository holds the requirements, the
> architecture and the decisions the package is built from, and a prototype of version 0.1 that runs only against
> `laravel-admin` 1.83 or newer. Nothing here is installable from Packagist. The sections below describe what
> version 0.1 is planned to do.

```php
// config/admin-mascot.php (planned, a sketch)
return [
    'enabled'      => true,
    'default_pack' => 'ball',
    'packs'        => [resource_path('mascots')],
    'size'         => 'm',
];
```

## What's inside (planned)

- **Reactions** - thinks during long requests and exports, looks at the search palette, turns serious before a
  destructive action, closes its eyes while a secret is typed, reacts to success and to errors.
- **Quiet by default** - no sound, never takes focus, speaks rarely and never twice in a row. Pause, quiet mode and
  "do not disturb" for every person, a policy for administrators.
- **Help** - hints for the current screen, search in the documentation, a way to your support and, optionally, a
  language model through `laravel-llm`, on an explicit question only (0.3 and 0.4).
- **Your own character** - one mascot ships in the package. A project plugs in its own as a pack of SVG and CSS files
  with a `mascot.json`, checked by `php artisan mascot:validate`.
- **Private by design** - it receives event types only, never typed text, queries, records or messages. No telemetry,
  no third-party requests. The closed eyes at a password field are a decoration, not a protection.
- **Accessible** - follows `prefers-reduced-motion`, a pause for any repeating animation, decorative for screen readers.
- **Light** - loads nothing while switched off. CSS and Web Animations, no WASM, works under a strict CSP.
- **Per panel and per person** - settings for each panel, personal settings stored on the server.
- **Localised** - English and Russian first.

## Install (planned)

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

This does not work yet, because the package is not released. It needs `dskripchenko/laravel-admin` ^1.83, the release
that added the frontend extension API ([details, in Russian](docs/internal/core-extension.md)).

## Documentation

- [Getting started](docs/en/getting-started.md)
- [Concepts](docs/en/concepts.md)
- [Configuration](docs/en/configuration.md)
- [Project items in the menu](docs/en/project-menu.md)
- [Your own character](docs/en/packs.md)
- [Privacy and security](docs/en/privacy.md)
- [Roadmap](docs/en/roadmap.md)
- [Glossary](docs/en/glossary.md)

The user pages are drafts until the first release. The working documents are internal notes and are written in
Russian:

- [Index of the design documents](docs/internal/README.md)
- [Requirements](docs/internal/requirements.md)
- [Architecture](docs/internal/architecture.md)
- [Decisions (ADR)](docs/adr)

How the documentation is organised: [docs/README.md](docs/README.md).

## Requirements

PHP 8.2 to 8.5, Laravel 11, 12 or 13, and `dskripchenko/laravel-admin` ^1.83.

## Security

Please report vulnerabilities privately, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Denis Skripchenko
