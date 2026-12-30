# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Documentation in German and Chinese: the same eight pages as in English and Russian, and a `README.md` of each language
  in `docs/de` and `docs/zh`. The interface of the mascot still speaks English and Russian.

### Changed
- The description and the keywords in `composer.json` no longer promise help with documentation, which arrives in 1.3,
  and no longer call the character replaceable, which arrives in 1.2.

## [1.0.0] - 2026-12-30

The first release. It needs `dskripchenko/laravel-admin` ^1.84 (the frontend extension API and the working page of a
settings group), PHP 8.2 to 8.5 and Laravel 11, 12 or 13.

### Added
- The Composer package with its service provider and the admin plugin, registered in the panel on its own.
- The built-in character "Ball": 14 states, a light and a dark look, original artwork.
- Reactions to what happens in the panel: greeting, thinking, long wait, search, nothing found, success, error, a
  destructive confirmation, a secret field, no access, not found, offline, working under another account, gaze and
  sleep. The mascot receives event types only, never values.
- A bubble with phrases in English and Russian, quiet by default. A one-time hint about the search palette is
  remembered per person on the server, so a second person in the same browser sees it too.
- A menu with pause, quiet mode, "do not disturb" for an hour or until the end of the day, a link to the settings and
  hide. Your project adds its own items in PHP with `Mascot::menu()->add(MascotItem::make(...))`, with permissions.
  During "do not disturb" the character stays on the screen with a button that brings it back; the button cancels the
  pause, and without it the character returns when the time is up.
- Settings on three levels: `config/admin-mascot.php`, the settings page of the panel (stored in `admin_settings`,
  every change is written to the audit log) and a "Mascot" screen for each person (table `admin_mascot_preferences`,
  API `mascot/me/prefs`). `lock_user_prefs` forbids the personal level; pause and hide stay, in the browser only.
- The mascot stands above the toasts and above the bar of unsaved changes of a screen, a record form and a settings page,
  so it never covers "Save".
- Permissions `admin.mascot.view`, `admin.mascot.settings.view` and `admin.mascot.settings.update`.
- Several panels: a subclass of the plugin gives a panel its own settings, screen and script config.
- A loader of 1.5 KB (gzip) that fetches the 15 KB runtime only when a person is to see the mascot.
- Documentation in English and Russian, the requirements, the architecture and the decisions (ADR-001 to ADR-004).
- A CI workflow: Pint, PHPStan at level max, Pest on PostgreSQL 18 for PHP 8.2 to 8.5 and Laravel 11 to 13, the
  frontend checks with a coverage threshold and a size budget.

[Unreleased]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/dskripchenko/laravel-admin-mascot/releases/tag/v1.0.0
