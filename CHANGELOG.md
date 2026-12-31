# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- The guide for the authors of companion packages (`project-menu.md`, "Items from another package") builds the address of
  the item from `config('admin.path')` instead of a fixed `/admin/...`, and says why: a panel mounted at the root has an
  empty prefix, and `//r/...` is refused by `MascotItem::url()`.

## [1.3.0] - 2026-12-31

The companions. The mascot reacts to the notifications of the panel and to the mood of the system, its personal settings
moved to the API of the panel, and there is a guide for the authors of companion packages. It needs
`dskripchenko/laravel-admin` ^1.85 (it was ^1.84), PHP 8.2 to 8.5 and Laravel 11, 12 or 13. It adds no migration. The
new config key `signal_phrases` has a default, so an existing `config/admin-mascot.php` keeps working.
### Added
- Reactions to the notifications of the panel (`BHV-09`). When the unread count grows, the mascot reacts to the most
  important level among the new ones: `success` gives the `success` moment, `error` gives `error` (without a remark),
  `warning` and `info` change nothing. There is no reaction on the first load of the counter, when you read a
  notification or while the tab is hidden, and the usual cool-downs apply. The mascot never sees the text of a
  notification: the event carries the counts and the level only. The reaction has its own switch, `notifications`.
- The mood of the system (`BHV-10`). While any status indicator of the top bar is in `warning` or `error`, the mascot
  wears a small badge (the modifier `concern`). A pack can draw its own with `svg[data-modifiers~="concern"]`, and a
  pack that does not gets the badge from the base styles. The mascot reads the key and the status of the indicator and
  never its label, hint or address. Signing out clears the list. The reaction has its own switch, `concern`.
- The config key `signal_phrases` (default `false`). When it is on, the mascot says "New notification" for a
  `warning` notification and "There is a warning in the top bar" when an indicator turns to `error`, at most once in
  30 minutes. English and Russian phrases. The phrases are off by default because the reactions are quiet.
- The two reactions in the list of the settings pages: "A new notification" and "A warning in the top bar".
- A guide for the authors of companion packages (`PRS-12`): how a package adds an item to the menu of the mascot
  without requiring it (`suggest` in its `composer.json`, the `class_exists(Mascot::class)` guard in `boot()`, an id that
  starts with the name of the package), with a sample provider on the page "Project items in the menu" in English,
  Russian, German and Chinese. A test runs a provider written as the guide shows. The mascot itself needed no change:
  the menu already took items from any provider.

### Changed
- The personal settings are the controller `mascot_prefs` of the panel's API (`ProvidesApi` of the core 1.85):
  `show` (GET), `update` (PUT) and `reset` (DELETE) under `/{api path}/mascot_prefs/`. They are listed in the OpenAPI
  document of the panel (`/api/doc`) with their inputs and outputs and pass `api:lint`. The script calls them. The key
  is not `mascot`, because the screen of the mascot holds that one.
- On the new addresses a value outside the allowed ones gets the validation error in the panel's format
  (`payload.errorKey` is `validation`). The request limit of the panel counts these calls too, besides
  `admin-mascot.throttle`, which is still counted apart.

### Deprecated
- `GET`, `PUT` and `DELETE /{api path}/mascot/me/prefs`, the addresses of the first releases. They stay as aliases of
  the three actions, answer as before and go in the next minor release.

### Not in this release
- The preview of a pack on the settings page: the core has no field that shows a drawing.
- The celebration after a big import or download. The mascot does not listen to `import:progress` yet.

## [1.2.0] - 2026-12-30

Your own character, and a mascot that goes where you drag it. It needs the same `dskripchenko/laravel-admin` ^1.84,
PHP 8.2 to 8.5 and Laravel 11, 12 or 13. It changes nothing in the core and adds no migration. The new config keys
`pack` and `packs` have defaults, so an existing `config/admin-mascot.php` keeps working.

### Added
- Your own character as a pack, format v1: a folder with `mascot.json`, one SVG and one CSS file. The server checks the
  manifest and the limits, the SVG against a list of allowed tags and attributes and the CSS against a list of allowed
  properties. A pack that holds anything beyond the lists is not loaded, and the check names the file and the line:
  nothing is cut out silently. The browser checks the pack once more before it draws it.
- `php artisan mascot:validate {path}`: runs every check on a pack folder, prints one line per problem with the file
  and the line, and exits with a non-zero code on any error. The server runs the same checks when it loads a pack.
- Packs from the folders in the new config key `packs` and from Composer packages that name their packs in
  `extra.admin-mascot.packs` of their `composer.json`. The first pack with an id keeps it. A second pack with the same
  id and any pack that claims the id `ball` are left out and reported. The outcome of the checks is cached and follows
  the files, so there is no cache to clear.
- The setting `pack` (default `ball`) in `config/admin-mascot.php`, in `panels.<id>` and as a "Character pack" select
  on the settings page of the panel. The page names the packs that failed the checks, each with its first error. A
  chosen pack that is gone or fails the checks gives way to the built-in "Ball", and the error goes to the log.
- The optional manifest field `fallbacks`: a pack names its own chain of replacement for a state it does not draw.
- The route `GET {api}/mascot/pack/{id}/{hash}` hands the browser a checked pack. It needs no session and carries no
  cookie, because the mascot can stand on the sign-in page. The address holds a hash of the files, so the answer is
  cached for a year, and a changed pack gets a new address. If the pack does not arrive within 5 seconds or fails the
  check in the browser, "Ball" is shown and one warning goes to the console.
- Dragging the mascot (`PRS-07`). A person presses the character and moves it, and on release it settles into the nearest
  corner, the quarter of the window that holds its centre. A mouse, a finger and a pen work alike. A move shorter
  than 6 px stays a click, and a drag closes an open menu and a bubble. The corner is the person's own choice, the same
  as the field "Corner" on the "Mascot" screen: it goes to the server and follows the person to another browser. When
  the panel refuses the write, for example in the read-only demo mode, the browser keeps it, and a corner saved later on
  the screen replaces it. With `lock_user_prefs` the mascot cannot be dragged and stands in the corner of the
  administrator. With `prefers-reduced-motion` it jumps into the corner without gliding. The screen stays the way to set
  the corner without a drag. Nothing changes on the server or in the database: `corner` was a personal setting already.
- A second example pack, "Pebble", in `docs/examples/pebble`, and the guide for pack authors, "Your own character", in
  English, Russian, German and Chinese. A test keeps the example valid.

### Changed
- The built-in ball takes three breaths when it settles into rest and then keeps still, instead of breathing without
  end. In sleep it still breathes on. On the stand the idle CPU use fell from about 7% to about 3% of one core; the page
  without the mascot takes about 1.5%. The requirement `PRF-05` is now stated against the page without the mascot, see
  [docs/internal/prototype-p1.md](docs/internal/prototype-p1.md). The pack guide has a rule for authors about motion that
  never stops.
- When a pack other than `ball` is chosen, the mascot starts when the pack has arrived, so that the greeting does not
  go to a character that is replaced a moment later. The built-in pack starts at once, as before.
- The page "Your own character" is `status: stable` and no longer says "planned for 1.2".

### Not in this release
- The preview of a pack on the settings page: the core has no field that shows a drawing.
- The signals of the companion packages and the personal settings on `laravel-api`. They wait for the release `1.85` of
  the core and move to a later release.

## [1.1.0] - 2026-12-30

The character release. It needs the same `dskripchenko/laravel-admin` ^1.84, PHP 8.2 to 8.5 and Laravel 11, 12 or 13,
and it changes nothing in the core.

### Added
- A character with three profiles. `plain` behaves as 1.0 did, `calm` adds idle life and a few variants of the greeting
  and the long wait phrases, `lively` adds short remarks in calm moments. An administrator sets the default
  (`personality`) and the ceiling (`personality_max`) in the config file and on the settings page, and a person picks
  theirs on the "Mascot" screen, up to the ceiling. The default is `lively`. A choice stored above a lowered ceiling
  is not erased and works again when the ceiling goes back up. A write of a profile above the ceiling is refused with
  the status 422.
- Idle life: at rest the ball glances aside, sways, stretches and shakes itself, and yawns 1.5 s before it falls
  asleep. Four slow CSS moves of the pack with periods of 29 to 97 s, no timer on the page. It runs only in `idle` and
  stops during a pause, with `prefers-reduced-motion` and on a hidden tab.
- Poses: short moves the mascot starts on an event (`yawn`, `stretch`, `squint`, `huff`, `nod`). A pack names the
  poses it can do in the new optional `moves` field of the manifest, each with a `duration` of at most 2000 ms. A pose
  the pack does not declare is skipped, and the remark stays.
- Remarks in four calm situations: while the same request runs 30 s and then 60 s (and one line of relief when it ends
  without an error), on waking from a sleep of at least 10 minutes, on three clicks on the character within 1.5 s, and
  one last line when a person switches quiet mode on. The remarks aim at the situation, never at the person or their
  work. Cooldowns and a ceiling of 8 remarks per page load keep them rare. They do not start or go on in `privacy`,
  `danger`, `offline`, `error`, `blocked` and `lost`, nor for 10 s after them. Screen readers do not announce them:
  they are decorative.
- The reactions `life`, `grumble` and `poke`, which an administrator switches off for everyone and a person for
  themselves.
- The column `personality` in `admin_mascot_preferences` (migration included).
- Documentation in German and Chinese: the same eight pages as in English and Russian, and a `README.md` of each
  language in `docs/de` and `docs/zh`. The interface of the mascot still speaks English and Russian.

### Changed
- The bubble holds two parts: a phrase with useful information is announced (`role="status"`), a remark of the
  character is not.
- The greeting and the long wait have a few variants each from `calm` up; the same variant never repeats in a row.
- A remark is shown only in a language that has its own translation in the package (English and Russian in 1.1). In
  another language `lively` behaves as `calm`. The variants for German and Chinese arrive with the interface of 1.3.
- The description and the keywords in `composer.json` no longer promise help with documentation, which arrives in 1.3,
  and no longer call the character replaceable, which arrives in 1.2.

### Upgrade note

An update from 1.0.0 switches the character on: the default profile is `lively`, so the mascot moves at rest and, now
and then, grumbles. Nothing migrates the personal settings. To keep the quiet of 1.0 for everyone, set
`'personality' => 'plain'` in `config/admin-mascot.php` or lower the character on the settings page of the panel. Each
person can also pick a calmer profile on the "Mascot" screen.

### Known issues

The idle CPU use measured on the stand is about 7% of one core with the mascot and about 1.5% without it, above the
design budget of 1%. The measurement shows the cost comes from the continuous breathing animation, which was already
in 1.0; the character of 1.1 adds about 0.05 points. A cheaper breathing is being considered, see
[docs/internal/prototype-p1.md](docs/internal/prototype-p1.md).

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

[Unreleased]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.3.0...HEAD
[1.3.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/dskripchenko/laravel-admin-mascot/releases/tag/v1.0.0
