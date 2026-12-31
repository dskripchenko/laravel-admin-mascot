---
title: Help
audience: developer
status: stable
locale: en
---

# Help

Since 1.4 the mascot answers two questions: "what is this screen?" and "where do I write if it does not work?". It does
so only when a person asks. It never opens help on its own.

## What a person sees

Three items join the menu of the mascot. They stand below the items of your project, behind a thin line, above pause
and quiet mode:

| Item | Shown when | What a click does |
| --- | --- | --- |
| Hint for this screen | The screen has a hint the person may see | Opens a card with the title, a short text and, if there is one, the link "More" |
| Search | `help.search` is on and the panel can open its command palette (core 1.86) | Opens the command palette of the panel, ⌘K (Ctrl+K elsewhere), with the cursor in the field |
| Contact support | `help.support` is set | Opens a window that lists what can go with the message, and leads to your support |

The card is not a modal window. The page behind it stays usable. It has `role="dialog"` and `aria-modal="false"`, its
name is the title, the focus moves into it when it opens, and Esc closes it and returns the focus to the button of the
mascot. The card also closes when the person moves to another page or signs out, and a click on "More" closes it after
the link is followed.

A hint can point at an element of the page. Then the mascot draws a ring around the element, and a pack that has the
state `point-at` shows the character pointing at it (the built-in `ball` stays in `idle`). The ring sits in a layer of
its own, is hidden from screen readers and takes no clicks. With `prefers-reduced-motion: reduce` it
does not pulse. A ring disappears with the card, on Esc and on a move to another page. When the element is not on the
page or is hidden, the card is shown without a ring and nothing is reported as an error.

## Screen keys

A hint belongs to a key that names a screen. The browser derives the key from the address of the page. The base of the
panel (for example `/admin`) is cut off first. The id of a record and the query string are never part of the key, and
nothing of them is sent anywhere.

| Address of the page | Key |
| --- | --- |
| `/` | `dashboard` |
| `/r/clients`, `/r/clients/create`, `/r/clients/42`, `/r/clients/42/edit` | `r/clients` (the list, the forms and the page of a record share one key) |
| `/screens/reports` | `screens/reports` |
| `/settings/billing` | `settings/billing` |

Other pages have no key and no hint: the sign-in and password pages, the profile, the notifications, a dashboard at
`/dashboard/{slug}`. The item "Hint for this screen" is not in the menu there. A slug is letters, digits, dot, dash and
underscore, up to 63 characters.

## Hints in code

Register the hints once, in the `boot()` method of a service provider, the way you register the items of the menu:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;

Mascot::hints()->add(
    MascotHint::make('r/clients', 'Clients', 'Cards of the clients are kept here. Archive a card to hide it from the list.')
        ->url('/docs/clients')
        ->point('topbar-search')
        ->permission('clients.view'),
    MascotHint::make('dashboard', ['en' => 'The main page', 'ru' => 'Главная страница'], 'app.help.dashboard'),
);
```

`make()` takes the key, the title and the text. A title or a text is a plain text, a translation key or a map of
language to text, like the label of a menu item. The package refuses a wrong value when you register it, with an
`InvalidArgumentException`, so a mistake shows up at the first start and not for a person.

| Part | Rule |
| --- | --- |
| Key | `dashboard`, `r/{slug}`, `screens/{key}` or `settings/{slug}`. Two hints for one key are an error |
| Title | Up to 80 characters |
| Text | Up to 280 characters. Shown as text, never as HTML |
| `url()` | A path from the root of the site (`/docs/clients`) or an `http(s)` address. It is the link "More". Anything else is refused |
| `point()` | The value of a `data-testid` attribute of an element of the page: 1 to 64 characters of `a-z`, `0-9`, dot, colon, dash and underscore. A selector of any other shape is refused, so a hint cannot make the browser look for an arbitrary element |
| `permission()` | The hint is for people who hold at least one of the permissions, the rule the menu uses |
| `visible()` | An extra rule, a closure that gets the request. The hint is shown when it returns `true`. A closure that throws hides the hint and is reported |

The ids of the elements of the panel, such as `topbar-search`, are the `data-testid` values of the core. Use the ids of
your own pages the same way.

## Hints from the wiki

If `dskripchenko/laravel-admin-wiki` 0.2 or newer is installed, a page of the wiki can explain a screen. The editor opens
the page and chooses More, then "Help for a screen", and enters the key of the screen. The key is stored in the column
`help_key` of the page, and the wiki accepts only the shapes of the table above and gives one key to one page. The wiki needs
`php artisan migrate` once for that column.

- The card shows the title of the page, the first paragraph of its published version without markup, and the address of
  the page for "More". The text is cut at 280 characters.
- A page of the wiki wins over a hint of the code for the same key. The hint of the code is the fallback.
- The wiki checks the access of the person on every request (the space and the restrictions of the page), and nothing is
  kept, so a person sees only a card they may read.
- A page of the wiki cannot point at an element. Only a hint written in code can.
- The wiki is not required. Without it, or when its migration has not run, the hints of the code work alone.

## Search

"Search" does not search itself. It asks the panel to open its own command palette, the one ⌘K opens. The results are
those of the search providers of the panel: the pages of the wiki (`laravel-admin-wiki` 0.2) and any provider your
project registers, including one on `laravel-hybrid-search`. The mascot never sees what the person types, and it
shows no results of its own (see [Privacy and security](privacy.md)).

Set `'help' => ['search' => false]` to remove the item.

## Contact support

Set where support lives in `config/admin-mascot.php`:

```php
'help' => [
    'support' => [
        'type' => 'mail',                      // 'link' or 'mail'
        'target' => 'support@example.com',
        'label' => ['en' => 'Write to us', 'ru' => 'Написать нам'],   // optional
    ],
],
```

| Key | Meaning |
| --- | --- |
| `type` | `link`: `target` is an `http(s)` address. `mail`: `target` is the address of a mailbox |
| `target` | Where the item leads. In a `link`, the places `{screen}`, `{locale}` and `{version}` are replaced with the key of the screen, the language and the version of the panel, encoded |
| `label` | The text of the item: a translation key, a plain text or a map of language to text. Empty: "Contact support" in the language of the panel |

A click does not leave the panel at once. A small window lists what can go with the message, the screen, the language
and the version of the panel, and offers two buttons:

- **Attach and continue.** For a `link`, the places in `target` are filled with those values. For a `mail`, the mail
  program opens with a subject and the same three lines in the body.
- **Without details.** The places of a `link` are left empty. A `mail` gets the subject only.

Nothing is sent before the person chooses, and nothing is sent to a server of the package at all: the browser builds
the address and opens it. So the package has no route for support, no secret and no request that could be forged
toward an internal address. A `link` opens in a new tab. If `type` or `target` is wrong, the item is not in the menu and
one line is written to the log of the application, not one per page load. There is no webhook in 1.4.

## The API behind it

The browser asks for a card through the panel's own session, the controller `mascot_help` of the panel's API. Its action
is in the OpenAPI document of the panel (`/api/doc`) and passes `api:lint`:

```text
GET /{api path}/mascot_help/hint?key=r/clients
```

The answer is `{"success": true, "payload": {"title": "...", "text": "...", "url": null, "point": null}}`. It needs
`admin.mascot.view` and the limit `throttle`. A key that has no card and a key the person may not see get the same
answer, the status 404, so the answer does not tell which screens have help. Nobody who is not signed in gets a card.

The page itself carries only the list of the keys that have a card for this person, at most 200, and no texts. The text
is asked for when the person chooses "Hint for this screen".

## Languages

The menu, the cards and the screen "Mascot" speak English, Russian, German and Chinese since 1.4. Your own hints speak
the languages you write them in. The remarks of the profile `lively` stay in English and Russian, and in German and
Chinese the profile works as `calm` until native speakers have checked those lines. The setting `locales` of the config
lists the languages whose phrases are sent to the browser.

## See also

- [Project items in the menu](project-menu.md)
- [Configuration](configuration.md)
- [Privacy and security](privacy.md)
- [Why help is built this way, in Russian](../adr/ADR-007-help.md)
