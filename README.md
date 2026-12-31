# dskripchenko/laravel-admin-mascot

> 🌐 **English** · [Русский](docs/ru/README.md) · [Deutsch](docs/de/README.md) · [中文](docs/zh/README.md)

An animated mascot for [`dskripchenko/laravel-admin`](https://github.com/dskripchenko/laravel-admin) panels: a small
character that reacts to what people do in the panel, stays out of the way, and can be tuned by the administrator and
by each person.

[![CI](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml/badge.svg)](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml)
[![Packagist](https://img.shields.io/packagist/v/dskripchenko/laravel-admin-mascot)](https://packagist.org/packages/dskripchenko/laravel-admin-mascot)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

## Install

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

Then give the permission `admin.mascot.view` to the roles that should see the mascot. The package needs
`dskripchenko/laravel-admin` ^1.87, the release with the frontend extension API, a working page for settings groups,
the API controllers of plugins, a search that a plugin can open and the timing of requests that the speed lens reads. Details:
[Getting started](docs/en/getting-started.md).

## What it does

- **Reactions** - thinks during long requests, looks at the search palette, turns serious before a destructive action,
  closes its eyes while a secret is typed, reacts to success and to errors, falls asleep when nobody is there. It also
  reacts to a new notification and wears a small badge while a status indicator of the top bar shows a warning or an error.
- **Character** - small movements at rest (a glance, a sway, a stretch) and short remarks in calm moments: while you
  wait, on waking, on clicks. Three profiles, `plain`, `calm` and `lively`, with a ceiling set by the administrator.
  `lively` is the default, and `plain` keeps the quiet of 1.0.
- **Seasonal looks** - six looks of the built-in Ball near a holiday (New Year, Programmer's Day, Halloween, 8 March,
  23 February, 14 February) and a congratulation on the day itself. Only `lively` shows them, and the reaction
  `seasons` switches them off ([Concepts](docs/en/concepts.md#seasonal-looks-and-holiday-remarks)).
- **Your own character** - a pack of one SVG and one CSS file, checked on the server and in the browser, with
  `php artisan mascot:validate`. Another renderer, such as Lottie, comes with an adapter package, for Lottie it is
  [`laravel-admin-mascot-lottie`](https://github.com/dskripchenko/laravel-admin-mascot-lottie)
  ([Your own character](docs/en/packs.md)).
- **Where you want it** - drag the mascot to any of the four corners. The choice is yours alone and follows you to
  another browser.
- **Quiet by default** - no sound, never takes focus, speaks rarely and never twice in a row. Pause, quiet mode and
  "do not disturb" for every person, and a policy for administrators.
- **Your items in its menu** - a project adds links and actions to the menu of the mascot in PHP, with permissions
  ([Project items in the menu](docs/en/project-menu.md)).
- **Help on request** - a hint for the screen the person is on, the search of the panel and a way to your support,
  only when the person asks. Hints are written in PHP or come from pages of
  [`laravel-admin-wiki`](https://github.com/dskripchenko/laravel-admin-wiki) ([Help](docs/en/help.md)).
- **Answers of a language model** - a person types a question and gets a short answer made from your documentation
  and the wiki, with links to the sources. It is off until you switch it on, it needs `laravel-llm` and the permission
  `admin.mascot.ask`, and it has limits per minute and per day ([Help](docs/en/help.md#ask-a-question)).
- **Remarks about speed** - after a slow request the mascot can say how long it took and where the server spent the
  time. Off by default, heard only by people with the permission `admin.mascot.lens`
  ([Concepts](docs/en/concepts.md#remarks-about-speed-the-lens)).
- **Personal notes** - a menu item "Notes": short notes that only their author can read, encrypted with the key of the
  application, with an optional reminder that comes while the panel is open. On by default for everyone who sees the
  mascot, and a person or an administrator can switch it off ([Personal notes](docs/en/notes.md)).
- **Settings on three levels** - the config file, the settings page of the panel for administrators, and a "Mascot"
  screen for each person. The personal settings are stored on the server and follow the person to another browser.
- **Private by design** - the reactions receive event types only, never typed text, queries, records or messages. No
  telemetry, no request to a third party of its own. The exception is a question that a person sends from the card
  "Ask a question": it goes to the model that `laravel-llm` routes to
  ([Privacy](docs/en/privacy.md#questions-to-a-language-model-15)). The text of a note goes only to the server of the
  panel ([Privacy](docs/en/privacy.md#personal-notes-17)). The closed eyes at a password field are a
  decoration, not a protection.
- **Accessible** - follows `prefers-reduced-motion`, can be paused, decorative for screen readers, hidden on narrow
  screens and in print.
- **Light** - a 1.5 KB loader (gzip) decides whether the rest is needed; the 37 KB runtime is fetched only for a
  person who is to see the mascot, and the 5 KB module of the notes only when a person opens them or a reminder waits. CSS and Web Animations, no WASM, no inline scripts.
- **Per panel** - a panel of its own gets its own settings ([Configuration](docs/en/configuration.md#panels)).
- **Localised** - the interface in English, Russian, German and Chinese, the remarks of the character in English and
  Russian.

## Planned

- **1.7** - personal notes with reminders.
- **Later** - a preview of a pack on the settings page. It needs a core field that shows a drawing.

The built-in character, "Ball", is part of the bundle in 1.0. See the [roadmap](docs/en/roadmap.md).

## Documentation

- [Getting started](docs/en/getting-started.md)
- [Concepts](docs/en/concepts.md)
- [Configuration](docs/en/configuration.md)
- [Project items in the menu](docs/en/project-menu.md)
- [Help](docs/en/help.md)
- [Personal notes](docs/en/notes.md)
- [Your own character](docs/en/packs.md)
- [Privacy and security](docs/en/privacy.md)
- [Roadmap](docs/en/roadmap.md)
- [Glossary](docs/en/glossary.md)

The working documents are internal notes and are written in Russian:

- [Index of the design documents](docs/internal/README.md)
- [Requirements](docs/internal/requirements.md)
- [Architecture](docs/internal/architecture.md)
- [Decisions (ADR)](docs/adr)

How the documentation is organised: [docs/README.md](docs/README.md).

## Development

```bash
composer install
vendor/bin/pint --test && vendor/bin/phpstan analyse --memory-limit=1G && vendor/bin/pest   # PostgreSQL 18, see phpunit.xml.dist
npm ci
npm run typecheck && npm run lint && npm run coverage
npm run build && npm run check:size                                       # rebuilds public/, which is committed
```

The built files in `public/` are committed, because the package is installed without a frontend build. The CI fails
when they are out of date.

## Requirements

PHP 8.2 to 8.5, Laravel 11, 12 or 13, and `dskripchenko/laravel-admin` ^1.87.

## Security

Please report vulnerabilities privately, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Denis Skripchenko
