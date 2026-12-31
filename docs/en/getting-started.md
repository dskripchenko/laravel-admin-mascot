---
title: Getting started
audience: developer
status: stable
locale: en
---

# Getting started

`laravel-admin-mascot` puts a small animated character in a corner of your panel. It notices what happens in the
panel and reacts, and it stays out of the way. One character ships in the package.

## Requirements

- PHP 8.2 to 8.5
- Laravel 11, 12 or 13
- `dskripchenko/laravel-admin` ^1.87, the release with the frontend extension API the package needs, the working
  page of a settings group, where the panel settings of the mascot are edited, the API controllers of plugins, which
  carry the personal settings, the search that a plugin can open, for the menu item "Search", and the timing of requests that the
  speed lens reads (see [Roadmap](roadmap.md))
- PostgreSQL for the table of personal settings, as the panel itself uses

## Install

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

The service provider registers itself and adds the plugin to the panel. `migrate` creates the table of personal
settings (`admin_mascot_preferences`) and the table of the notes (`admin_mascot_notes`). `admin:publish` copies three
files, `mascot.js`, `mascot-runtime.js` and `mascot-notes.js`, to
`public/vendor/admin-mascot`, next to the bundle of the panel. You do not need your own frontend build: the mascot
works with the prebuilt bundle of the panel and with a custom build too.

Run `php artisan admin:publish` again after every update of the package, so that all three files are replaced together.

To change the defaults, publish the config:

```bash
php artisan vendor:publish --tag=admin-mascot-config
```

## Permissions

Give the permission `admin.mascot.view` to the roles that should see the mascot, and
`admin.mascot.settings.view` and `admin.mascot.settings.update` to the roles that may open and change the settings
of the panel. They are in the group "Mascot" of the roles screen. See [Configuration](configuration.md#permissions).

A person without `admin.mascot.view` gets no mascot, no menu entry and no script.

## What you see

- A small character in a corner of the window, inside the panel and, when `show_on_login` is on, on the login page.
  On screens narrower than 768 px, and when printing, it is hidden.
- A click opens a small menu: pause, quiet mode, "do not disturb" for an hour or until the end of the day, the
  settings, hide. Your project can add its own items above them ([Project items in the menu](project-menu.md)).
- Where the project or its wiki has help, the menu also offers "Hint for this screen", "Search" and "Contact support",
  and, once you have switched it on, "Ask a question". They answer only when asked ([Help](help.md)).
- You can drag it to another corner. It settles into the nearest one, and the choice is yours alone
  ([Dragging the mascot](configuration.md#dragging-the-mascot)).
- A greeting on the first page after sign-in, and a one-time tip about the ⌘K search (Ctrl+K elsewhere).
- Reactions to the events listed in [Concepts](concepts.md#what-it-reacts-to).
- Small movements at rest and, now and then, a short remark in a calm moment (while you wait, on waking, on clicks).
  That is the default profile `lively`, see [Concepts](concepts.md#character). Nothing else.
- A "Mascot" item in the side navigation: the personal settings ([Configuration](configuration.md#personal-settings)).
- A menu item "Notes" (1.7): short notes that only their author can read, with reminders that come while the panel is
  open ([Personal notes](notes.md)).

## Turn it off

- **A person:** the menu, then Hide. A small button stays in the corner to bring the mascot back. After a reload, a person who hid it on the server brings it back on the "Mascot" screen. A hidden mascot loads nothing but the small loader.
- **An administrator:** `'enabled' => false` in `config/admin-mascot.php` for everyone, the setting "Show the mascot"
  on the settings page of the panel, or `panels.<id>.enabled` for a single panel. A `false` in the config file
  cannot be turned back on from the settings page.
- **Only the remarks and the movements:** the profile. `'personality' => 'plain'` in `config/admin-mascot.php` gives the
  quiet of 1.0, `calm` keeps the movements and drops the remarks. See [Configuration](configuration.md#character).

## Next

- [Concepts](concepts.md): what it reacts to and what it never does
- [Configuration](configuration.md): the levels of settings, the keys, the permissions, several panels
- [Project items in the menu](project-menu.md): add your own links and actions to the menu of the mascot
- [Help](help.md): hints for screens, the search and the way to your support
- [Personal notes](notes.md): notes with reminders, the key of the application and your logs
- [Privacy and security](privacy.md): what the mascot can and cannot see
- [Your own character](packs.md): a pack of SVG and CSS files, and how to check it
