---
title: Getting started
audience: developer
status: draft
locale: en
---

# Getting started

> **Draft.** The package is in the design phase: there is only a local prototype and no release. This page describes what version
> 0.1 is planned to do. It can change until the [requirements](../internal/requirements.md) are approved.

`laravel-admin-mascot` puts a small animated character in a corner of your panel. It notices what happens in the
panel and reacts, and it can point people to help. One character ships in the package, and a project can plug in its
own.

## Requirements

- PHP 8.2 to 8.5
- Laravel 11, 12 or 13
- `dskripchenko/laravel-admin` ^1.83, the release planned to add the frontend extension API the package needs (see
  [Roadmap](roadmap.md))

## Install

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

The service provider registers itself and adds the plugin to the panel. `migrate` creates the table of personal
settings. `admin:publish` copies the assets of the plugin next to the panel bundle. You do not need your own frontend
build: the mascot works with the prebuilt bundle of the panel, and with a custom build too.

Give the permission `admin.mascot.view` to the roles that should see the mascot, and `admin.mascot.configure` to the
roles that may change the global settings. See [Configuration](configuration.md#permissions).

## What you see

- A small character in a corner of the window, inside the panel and, when `show_on_login` is on, on the login page.
- A click opens a small menu: pause, quiet mode, hide, settings. Your project can add its own items above them ([Project items in the menu](project-menu.md)).
- A greeting once per session, and a one-time tip about the ⌘K search.
- Reactions to the events listed in [Concepts](concepts.md#what-it-reacts-to). Nothing else.

## Turn it off

- **A person:** the menu, then Hide, or the personal settings. A switched-off mascot loads nothing.
- **An administrator:** `'enabled' => false` in `config/admin-mascot.php` for everyone, or the settings of the panel
  for a single panel.

## Next

- [Concepts](concepts.md): what it reacts to and what it never does
- [Configuration](configuration.md): the three levels of settings, defaults, permissions
- [Project items in the menu](project-menu.md): add your own links and actions to the menu of the mascot
- [Your own character](packs.md): a pack of SVG and CSS files
- [Privacy and security](privacy.md): what the mascot can and cannot see
