# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.7.2] - 2027-01-01

The settings screen of the mascot is described in the API reference. Nothing changes in how the mascot works, and there
is no migration. The core stays at `dskripchenko/laravel-admin` ^1.87.

### Changed

- The two commands of the settings screen, `save` and `reset`, carry a summary and what `save` reads from `payload`
  (the switches, the corner, the size, the character, the pause and the reactions the person switched off), so the
  reference at `/api/doc` lists them one by one instead of saying that `method` is a string. A test keeps it so:
  `ScreenCommandSchema::undeclared()` is empty for the screen (it needs the core 1.89.1 to run, as it leaves the
  `saveMethod` of the screen out).

### Documentation

- The address of a pack (`GET …/mascot/pack/{id}/{hash}`) is documented as the one route that stays outside the API of
  the panel, and why: the sign-in page shows the mascot before anyone has signed in, the answer is the same for an
  address forever, and a pack holds nothing of a person (`docs/*/packs.md`, in all four languages).

### Fixed

- `mascot:validate` reads its argument with `$this->input->getArgument()`, so that PHPStan at level max passes on
  Laravel 13.50, where `argument()` of a required argument is typed as a string and the `is_string` check was flagged.
  Nothing changes at run time.

## [1.7.1] - 2027-01-01

The keyboard focus of the character, the menu, the cards and the notes is a soft glow instead of a solid outline, as in
the panel (`@dskripchenko/ui` 1.72.0 and the core 1.88.0). Nothing else changes, and there is no migration. The core
stays at `dskripchenko/laravel-admin` ^1.87.

### Changed

- The focus ring of the button of the character, the menu items, and the links, buttons and fields of the cards and
  the notes is a halo in the focus colour of the panel (`--uid-focus-glow`) with no line around it (`ACC-03`). A page
  whose UI kit is older than 1.72.0 has no such token, and the mascot draws the same halo from the focus colour. The
  halo goes away after a pointer click, as the ring did, and a transparent outline stays so that forced-colors mode
  still paints a ring.

## [1.7.0] - 2027-01-01

Personal notes with reminders (release 1.7). A person writes short notes that only they can read and can ask the mascot
to remind them at a chosen time, while the panel is open. The release needs no change of the core (it stays at
`dskripchenko/laravel-admin` ^1.87) and **adds a migration**: run `php artisan migrate` and `php artisan admin:publish`
after the update. A config file that is already published keeps working, because the new key `notes` has a default.

### Added

- The menu item "Notes" and its card (`NTE-01`, `NTE-02`): the list with a filter, a form for one note, "Delete" with a
  second confirmation. The first line is the title (not empty, at most 60 characters), the whole note has at most 300
  characters, and a person keeps at most 20 notes per panel. The text is counted as the server counts it.
- A reminder for a note (`NTE-05` to `NTE-08`): a time in the clock of the browser, in the future and within 366
  days, stored in UTC. While the panel is open the browser keeps one timer for the nearest reminder, no periodic task.
  When it fires the browser asks the server to hand the reminder over, the server does it once (a second tab, a reload
  or a retry get nothing), and the card of the reminder appears in a layer of its own over the notes card. It takes no
  focus, is announced as a status and offers "In 10 minutes", "In an hour", "Until tomorrow" (9:00 by the clock of the
  person), "Open the note" and "Close". It waits for a safe moment of the character and for a visible tab, and quiet
  mode, the profile and the pause do not hold it back. Reminders that came due while the panel was shut are one line,
  "Reminders missed: N", with no title and no text. When a card of a reminder that held the focus goes away, the focus
  returns to the notes card or to the mascot, so Escape keeps working.
- The table `admin_mascot_notes` (a new migration, the earlier ones do not change) and the model `MascotNote`. The text
  is encrypted with the key of the application (the `encrypted` cast), and the owner, the panel, the time of the
  reminder and the time it was handed over are open, because the server picks reminders by time. A note that cannot be
  read (another `APP_KEY`) does not break the list: it comes as unreadable and can be deleted.
- The API controller `mascot_notes` (`index`, `due`, `store`, `update`, `destroy`, `claim`, `snooze`), behind
  `admin.mascot.view` and the limit `throttle`, in `/api/doc`. Identifiers and text travel in the body, never in the
  address. Switched-off notes, a person who may not use them and a missing table are all the same 404, a note of
  another person and a missing note are the same 404, and a request without a person is 401. Mistakes of the person
  answer 422 with the keys `note_title_empty`, `note_title_long`, `note_too_long`, `notes_limit`, `remind_in_past` and
  `remind_too_far`. In the read-only demo mode the notes can be read and every write answers 403 `demo_readonly`.
- The config key `notes` (default `true`), also as `panels.<id>.notes`, read from the config file only, and the reaction
  `notes` in `Reactions::ALL`, the "Mascot" screen and the settings page, so that a person can switch the notes off for
  themselves and an administrator for everyone. Switched off, there is no menu item and no timer, the API answers 404
  and what was written stays in the table.
- The third file of the frontend, `public/mascot-notes.js` (`NTE-10`), built by its own pass (`vite.notes.config.ts`)
  so that it shares no chunk with the runtime. The runtime fetches it only when the person chooses "Notes", or at the
  start of a page when a reminder waits (`notes.pending` in the config of the page), and hands it a small kit of calls
  instead of letting it import from the runtime. If the file is missing (the files were not published again), the
  mascot says "Notes are not available right now" when the person chooses the item, and the rest of it works. The loader still has no value import.
- The words of the card and of the reminders in English, Russian, German and Chinese (`resources/lang/*/notes.php`),
  sent with the answers of the notes API in the language of the request, and `menu.notes` and `menu.notes-unavailable`.
- Docs: [Personal notes](docs/en/notes.md) with the privacy section, the key of the application and your logs,
  [Privacy](docs/en/privacy.md#personal-notes-17), [Configuration](docs/en/configuration.md) and
  [Getting started](docs/en/getting-started.md), in English, Russian, German and Chinese.

### Changed

- `php artisan admin:publish` now copies three files: `mascot.js`, `mascot-runtime.js` and `mascot-notes.js`.
  `scripts/check-size.mjs` checks the list of files of `public/` and gives the notes module a limit of 10 KB gzip.
- The runtime is 37881 bytes gzip (it was 36225) and the loader 1533 bytes. The notes module is 5473 bytes. The limits
  stay at 40 KB, 2 KB and 10 KB.

### Notes for the upgrade

- Run `php artisan migrate` (the table of the notes) and `php artisan admin:publish` (the third file).
- **Do not change `APP_KEY` without `APP_PREVIOUS_KEYS`**: the notes are encrypted with it, and a changed key makes them
  unreadable and lost.
- Exclude the requests to `mascot_notes` from any log of the bodies of requests (a proxy, an APM, a log shipper). The
  package itself writes the text nowhere.
- Reminders come only while the panel is open in a visible tab, and the card of the notes asks people not to keep
  passwords there.
## [1.6.0] - 2027-01-01

A replaceable renderer, seasonal looks and small surprises on holidays (release 1.6). The main package ships no other
renderer: an adapter, such as the one for Lottie, is a separate Composer package. The release adds no migration and
needs no change of an existing `config/admin-mascot.php`. Packs of 1.2 to 1.5 work as they did.

### Added

- The renderer is a seam (`PCK-13`, `PCK-14`). `Mascot::renderers()` is a registry of the renderers that adapter
  packages install, and `PackRenderer` is the contract of one: `id()`, `version()`, `module()`, `capabilities()`,
  `files()` and `check()`, which returns `RendererCheck::failed(...)` or `RendererCheck::passed($data)`. The schema of
  a pack stays `1`. The field `renderer` takes `svg` or the id of an installed renderer, and `files` follows the
  renderer. A renderer says which of `look`, `moves`, `seasons` and `variables` it can draw. A manifest field it did not
  claim is refused, naming the field and the renderer, and the browser asks a renderer only for what it claimed, and
  only to play a state the pack draws (the host puts the stand-in of a missing one in its place). See
  [Your own character](docs/en/packs.md#other-renderers).
- In the browser the runtime loads the module of an adapter only for a pack of that renderer. The page names its
  address, with the version of the adapter in the query, and the browser takes it only as a path of the site, so a pack
  cannot send the browser to another script. If the module does not load (404, an error, no factory, no answer in 5
  seconds) or cannot mount the pack, the built-in "Ball" is drawn and one warning goes to the console. A renderer that
  fails after the start switches the mascot off for the session and the panel goes on.
- Six seasonal looks of the "Ball" (`CHR-12`, `CHR-14`): New Year (20 December to 10 January), Valentine's Day (14
  February), Defender of the Fatherland Day (23 February), International Women's Day (8 March), Programmer's Day (the
  256th day of the year) and Halloween (24 to 31 October). The single days run three days either side. The mascot sets
  `data-season` on the drawing while a season is on, and the CSS of the pack draws the look. A pack lists the looks it
  draws in the new manifest field `seasons`. The date is the clock of the browser, it is read when the page opens, on
  every new page and when a tab comes back, and no timer runs for it.
- A look shows only with the profile `lively`, when the reaction `seasons` is not switched off, the pack lists the season
  and the renderer can draw seasons. The administrator switches it off in `disabled_reactions` or on the settings page,
  and a person on the "Mascot" screen. Quiet mode and the pause do not take a look away.
- Two small surprises (`CHR-13`): on the day of the holiday itself a congratulation in place of the greeting, and in the
  window of the season a festive answer to a series of clicks in place of the grumble. They depend only on the date and
  on clicks on the mascot itself, and nothing new is read, stored or sent. The remarks (`season.{id}.greeting` and
  `season.{id}.poke`) are in English and Russian. A pack can replace them. German and Chinese wait for a reading by
  native speakers.
- The reaction `seasons` in `Reactions::ALL`, the "Mascot" screen and the settings page.
- Docs: seasonal looks and other renderers in [Your own character](docs/en/packs.md), with a guide for the authors of
  adapters, [Concepts](docs/en/concepts.md#seasonal-looks-and-holiday-remarks) and
  [Privacy](docs/en/privacy.md#seasonal-looks-and-holiday-remarks-16), in English, Russian, German and Chinese.

### Changed

- The built-in "Ball" is version `0.2.0`: six groups of looks and their styles. It is 5.1 KB gzip (the limit is 30 KB).
- The error for a renderer that is not installed names the renderer and the installed ones
  (`renderer: "lottie" is not installed (installed: svg)`). It replaces the earlier `renderer: "lottie" is reserved, schema 1 has only "svg"`.
- The pack cache is stamped with the installed renderers as well, so a pack that needs an adapter is checked again when
  the adapter is installed or updated.
- The runtime is 36225 bytes gzip (it was 32230) and the loader 1528 bytes. The limits stay at 40 KB and 2 KB.

## [1.5.0] - 2026-12-31

Answers of a language model and remarks about speed (release 1.5). A person can ask a question and get a short answer
made from your documentation, and the mascot can say how long a slow request took and where the time went. Both are off
until you switch them on. The release needs `dskripchenko/laravel-admin` ^1.87 (it was ^1.86) for the timing of
requests, PHP 8.2 to 8.5 and Laravel 11, 12 or 13. It adds no migration. The new config keys have defaults, so an
existing `config/admin-mascot.php` keeps working.

### Added

- The menu item "Ask a question" and its card (`HLP-04`). The person types a question of up to 500 characters and gets
  an answer as plain text, with the list of the pages it was made from and the note to check it against the source.
  The item is there only when `help.ask` is on, the person has the permission `admin.mascot.ask` and
  `dskripchenko/laravel-llm` is installed. A direct call gets the same 404 in all three other cases. The card is not a
  modal window: Enter sends, Shift+Enter starts a new line, Esc closes it and returns the focus to the mascot, the
  answer is announced politely, and an answer that comes after the person left the page does not open it. See
  [Help](docs/en/help.md#ask-a-question).
- `POST /{api path}/mascot_help/ask`, the second action of the controller `mascot_help`, in `/api/doc` and passing
  `api:lint`. It answers 401, 404, 422 (a question shorter than 3 or longer than 500 characters) and 429 with
  `Retry-After`.
- `Mascot::sources()` (`HLP-08`), a registry of sources of documentation like the search providers of the core:
  `HelpSource::make($key)->permission()->using(fn ($question, $user, $locale, $screen) => [new Passage(...)])`. Two
  sources come with the package: the hint of the screen and the pages of `laravel-admin-wiki` 0.3 (`HLP-09`). At most 5
  excerpts from a source and 6 in all, taken in turn. An excerpt with an address that is not a path of the site or an
  `http(s)` address is dropped. A source that fails is reported and left out.
- The call to the model goes through `laravel-llm` only (`SAF-06`): the purpose `chat`, the scenario `mascot.help`, the
  question and the excerpts as data blocks, no tools, at most 400 tokens, no name, mail, id or permission of the person.
  With no excerpt the model is not asked. Any failure is one answer, "Cannot answer right now.", and the cause goes to
  the log of the application without the question. The cloud stays closed until the administrator of `laravel-llm`
  enables a cloud provider.
- The config keys `help.ask` (default `false`, read from the file only), `help.ask_per_minute` (5) and
  `help.ask_per_day` (50), counted for each person and each panel.
- The remarks about slow requests, the lens (`BHV-11`): the config key `lens` (default `false`, also on the settings page
  and in the audit log), the permission `admin.mascot.lens` and the reaction `lens` that a person can switch off. The
  mascot says how long a request took and, when the server reports it, where the time went. The threshold is 3 seconds,
  one remark in 60 seconds at most, and only in a safe moment. See [Concepts](docs/en/concepts.md#remarks-about-speed-the-lens).
- The field `timing` of the event `request:end` (`EXT-15`): four numbers, `total`, `db`, `dbCount` and `http`, which the
  core 1.87 reads from the header `Server-Timing`. The copy of the types in the mascot refuses any other field.
- `Help\Passage`, `Help\HelpSource`, `Help\SourceRegistry`, `Help\ScreenSource`, `Help\WikiSource`, `Help\LlmBridge`,
  `Help\Asker` and `Help\AskLimits`, and `ask` and `lens` in the configuration of the page.
- Strings of the question and the lens in English, Russian, German and Chinese. The German and Chinese lines wait for a
  check by native speakers, like the rest.
- The pages [Help](docs/en/help.md), [Concepts](docs/en/concepts.md), [Configuration](docs/en/configuration.md) and
  [Privacy](docs/en/privacy.md) in four languages, the terms Source and Lens in the glossary, the scenarios SCN-107 to
  SCN-124 and [ADR-008](docs/adr/ADR-008-llm-and-lens.md).

### Changed

- The package needs `dskripchenko/laravel-admin` ^1.87 (it was ^1.86).
- `dskripchenko/laravel-llm` ^0.3 is in `suggest` and `require-dev`, not in `require`: the mascot works without it, the
  way it works without the wiki.
- The class names of the card of the question start with `card-ask-`, so they are covered by `card-*`, which a pack may
  not use. Nothing changes for packs.

### Upgrade notes

- Run `composer update dskripchenko/laravel-admin dskripchenko/laravel-admin-mascot`. The core must be 1.87 or newer.
- Nothing changes until you switch something on. To switch on the questions: install `dskripchenko/laravel-llm`, give
  it a provider and a route for the scenario `mascot.help`, set `'help' => ['ask' => true]` in the config file and give
  the permission `admin.mascot.ask` to the roles that may ask. `laravel-llm` keeps the bodies of its calls for 30 days
  (`LLM_LOG_BODIES=false` keeps none), and a cloud provider receives the questions once its administrator enables it.
- To switch on the lens: set `lens` on the settings page or in the config file, give `admin.mascot.lens` to the roles
  that should hear it, and send the header `Server-Timing` (for example with `laravel-telemetry`). An API on another
  origin has to expose the header. The panel signs people in through its own guard, so `laravel-telemetry` in its
  default mode `auto` gives it the total only and the remark is the short one: set `TELEMETRY_SERVER_TIMING=full` for
  the long one.

## [1.4.0] - 2026-12-31

Help on request. The mascot answers "what is this screen?" and "where do I write if it does not work?", and only when a
person asks. It needs `dskripchenko/laravel-admin` ^1.86 (it was ^1.85), PHP 8.2 to 8.5 and Laravel 11, 12 or 13. It
adds no migration. The new config key `help` has defaults, so an existing `config/admin-mascot.php` keeps working.

### Added

- Three items in the menu of the mascot, below the items of your project: "Hint for this screen", "Search" and
  "Contact support". Each one is there only when it has something to do (a hint the person may see, a panel that can
  open its search, a support that is set). See [Help](docs/en/help.md).
- Hints of a screen (`HLP-01`). A project registers them in code with
  `Mascot::hints()->add(MascotHint::make($key, $title, $text)->url()->point()->permission()->visible())`. The key comes
  from the address of the page (`dashboard`, `r/{slug}`, `screens/{key}`, `settings/{slug}`). The page carries only the
  keys that have a card for this person, at most 200, and no texts: the text is asked for through the new controller
  `mascot_help` of the panel's API (`GET /{api path}/mascot_help/hint?key=`), which is in `/api/doc` and passes
  `api:lint`. A key without a card and a key the person may not see get the same 404. A wrong hint is refused when it is
  registered.
- The card of a hint. It is not a modal window: the page behind it stays usable. It has `role="dialog"` and
  `aria-modal="false"`, takes the focus when it opens, and Esc closes it and returns the focus to the mascot. It closes
  when the person moves to another page or signs out.
- The ring that points at an element (`point()`, R-18). It marks the element with the given `data-testid` in a layer of
  its own, hidden from screen readers and taking no clicks, and does not pulse with `prefers-reduced-motion: reduce`. A
  pack with the state `point-at` also shows the character pointing; the built-in `ball` stays in `idle`. When the
  element is not on the page, the card is shown without a ring and nothing is reported.
- Hints from `laravel-admin-wiki` 0.2 (`HLP-07`): a page of the wiki that names its screen in `help_key` is the card for
  it, and the wiki checks the access of the person. A page of the wiki wins over a hint of the code. The wiki is not
  required: without it, or when its migration has not run, the hints of the code work alone.
- "Search" opens the command palette of the panel through `ctx.search.open()` of the core 1.86 (`HLP-02`). The results
  are those of the search providers of the panel, among them the wiki. The mascot never sees what the person types. The
  item is not there on a core that has no `ctx.search`. The config key `help.search` (default `true`) removes it.
- "Contact support" (`HLP-03`): the config key `help.support` with `type` (`link` or `mail`), `target` and `label`. A
  window lists what can go with the message (the screen, the language, the version of the panel), and the person chooses
  "Attach and continue" or "Without details". The browser builds the link or the mail itself: nothing goes to a server of
  the package, and there is no webhook. A wrong setting leaves the item out and writes one line to the log.
- The menu, the cards, the window of the support and the screen "Mascot" in German and Chinese (`I18-02`). The remarks
  of the character (the profile `lively`) are not translated into these two languages yet; they wait for native
  speakers to read them (`CHR-09`), and `lively` works like `calm` there.
- `Mascot::hints()` on the facade, `Help\MascotHint`, `Help\HintRegistry`, `Help\HintResolver`, `Help\HelpConfig`,
  `Http\HelpController`, `Help\WikiHints`, `Support\SafeUrl` and `Support\LocalizedText`.
- The page [Help](docs/en/help.md) in English, Russian, German and Chinese, new entries in the glossary, the privacy
  page and the configuration page, and the scenarios SCN-91 to SCN-106.

### Changed

- The package needs `dskripchenko/laravel-admin` ^1.86 (it was ^1.85) for `ctx.search.open()`.
- The default of `locales` is now `['en', 'ru', 'de', 'zh']`. A published `config/admin-mascot.php` keeps its own list.
- The card and the ring are drawn in the same shadow root as the character, so the class names `badge`, `card`,
  `card-*` and `point-ring` join the list of names a pack may not use. The check of a pack refuses a pack that names
  them in the SVG or selects them in the CSS, and says which class. The words of the menu and of the cards (`menu.*`,
  `help.*`) are not replaced by a pack.
- The guide for the authors of companion packages (`project-menu.md`, "Items from another package") builds the address of
  the item from `config('admin.path')` instead of a fixed `/admin/...`, and says why: a panel mounted at the root has an
  empty prefix, and `//r/...` is refused by `MascotItem::url()`.

### Removed

- `GET`, `PUT` and `DELETE /{api path}/mascot/me/prefs`, the aliases that `1.3` deprecated, and `Http\RunPanelApiMiddleware`
  that served them. Use `GET /{api path}/mascot_prefs/show`, `PUT .../mascot_prefs/update` and
  `DELETE .../mascot_prefs/reset`, which the script of the package already calls.

### Upgrade notes

- Run `composer update dskripchenko/laravel-admin dskripchenko/laravel-admin-mascot`. The core must be 1.86 or newer.
- A project that called the old `mascot/me/prefs` addresses from its own code moves to the `mascot_prefs` ones.
- A project with a published `config/admin-mascot.php` adds `'de', 'zh'` to `locales` to get the German and Chinese
  texts. Without them the panel in those languages shows the English ones.
- A project with its own pack checks it with `php artisan mascot:validate {path}`: a pack that uses `badge`, `card`,
  `card-*` or `point-ring` as a class is refused until it renames them.
- To use the wiki as a source of hints, update `dskripchenko/laravel-admin-wiki` to 0.2 and run `php artisan migrate`
  once for the column `help_key`.

### Not in this release

- Answers of a language model (`HLP-04`): planned for 1.5.
- A webhook for the support: it waits for a field where the person can write.
- The preview of a pack on the settings page: the core has no field that shows a drawing.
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

[Unreleased]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.7.1...HEAD
[1.7.1]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/dskripchenko/laravel-admin-mascot/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/dskripchenko/laravel-admin-mascot/releases/tag/v1.0.0
