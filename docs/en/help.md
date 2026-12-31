---
title: Help
audience: developer
status: stable
locale: en
---

# Help

Since 1.4 the mascot answers two questions: "what is this screen?" and "where do I write if it does not work?". It does
so only when a person asks. It never opens help on its own. Since 1.5 it can also answer a question that a person types
in their own words, from your documentation, through a language model ([Ask a question](#ask-a-question)). That part is
off until you switch it on.

## What a person sees

Up to four items join the menu of the mascot, each one only when it has something to do. They stand below the items
of your project, behind a thin line, above pause and quiet mode:

| Item | Shown when | What a click does |
| --- | --- | --- |
| Hint for this screen | The screen has a hint the person may see | Opens a card with the title, a short text and, if there is one, the link "More" |
| Ask a question | `help.ask` is on in the config file, the person has `admin.mascot.ask` and `dskripchenko/laravel-llm` is installed | Opens a card with a field for a question. The answer is made from your documentation (see [Ask a question](#ask-a-question)) |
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

## Ask a question

Since 1.5 a person can type a question and get a short answer made from your documentation. It is the item "Ask a
question" of the menu. It is off by default, because every question costs tokens and goes to a language model.

### The card of the question

The item opens a card with a field. A question is up to 500 characters. Enter sends it, Shift+Enter starts a new line,
and Esc closes the card and returns the focus to the mascot. While the answer is on its way the field is locked, the
card says "Looking for an answer..." and the mascot thinks. Then the card shows the answer as plain text, the list
"Sources" with links to the pages the answer was made from, and the note "A model wrote this answer. Check it against
the source." Above the field the card says that the question and excerpts of the documentation go to the language model
of this panel, and asks the person not to type personal data.

Without an answer the card says why, in one sentence: "The documentation has no answer to this." or "Cannot answer
right now.", and offers Search and Contact support when they are set up. Over the limits it says "Too many questions,
try again later." Like the card of a hint, it is not a modal window, and it closes when the person moves to another page
or signs out. An answer that arrives after that does not open it again.

### Switching it on

1. Install the model package and give the panel a route to a model. The mascot only suggests `dskripchenko/laravel-llm`,
   so the mascot works without it.

   ```bash
   composer require dskripchenko/laravel-llm
   php artisan migrate
   ```

   In `laravel-llm`, create a provider and a route for the scenario `mascot.help`. Without such a route the route of the
   purpose `chat` is used. Set the timeout of the provider (`limits.timeout`, in seconds) to 30 or less, because the
   person waits for the answer. The default of `laravel-llm` is 120.
2. In `config/admin-mascot.php` set `'help' => ['ask' => true]`. The key is read from the file only, never from the
   settings page, because it is a decision about the cost and the privacy of the installation.
3. Give the permission `admin.mascot.ask` to the roles that may ask. A mask such as `admin.*.view` does not cover it, so
   give it by name.

The item is in the menu only when all three are true: `help.ask` is on, the person has the permission and
`dskripchenko/laravel-llm` is installed. Otherwise there is no item and the page does not carry the key. A direct call
to the API gets the same 404 in all three cases, so the answer does not tell which one it was.

### Where the answer comes from

The model is asked to answer only from excerpts of documentation that **sources** give for this person and this
question. With no excerpt it is not asked at all, and the card says that the documentation has no answer. There are
three kinds of source:

| Source | What it gives |
| --- | --- |
| The hint of the screen | The card of the screen the person is on, from a page of the wiki or from your code, if the person may see it |
| The wiki | Excerpts of the pages of `laravel-admin-wiki` 0.3 or newer that hold the words of the question, from the pages the person may read on the screens of the wiki. An older wiki gives nothing |
| Your own | Whatever you register with `Mascot::sources()` |

Register your own in the `boot()` method of a service provider, for example a FAQ that you keep in a table:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\LaravelAdminMascot\Help\Passage;
use Illuminate\Contracts\Auth\Authenticatable;

Mascot::sources()->add(
    HelpSource::make('faq')
        ->permission('faq.view')
        ->using(fn (string $question, ?Authenticatable $user, string $locale, ?string $screen): array => Faq::search($question, $user)
            ->take(5)
            ->map(fn (Faq $item) => new Passage($item->title, $item->body, '/screens/faq/'.$item->slug))
            ->all()),
);
```

The callback gets the question, the person, the language of the panel and the key of the screen (or `null`). It returns
excerpts: `Passage` objects, or arrays with `title`, `text` and `url`.

- **Who may read what is the business of the source.** The mascot sends the model whatever a source returns for this
  person, so a source must return nothing that the person may not read. It is the same duty as a search provider of the
  panel has. `permission()` is a first gate in front of that check, not a replacement for it.
- **Nothing is kept.** Every source is asked on every question. The mascot takes at most 5 excerpts from a source and 6
  in all, one from each source in turn, so that a source that always finds five does not push the others out. The same
  excerpt is taken once. So is a page that two sources give with the same address (the hint of a screen is the head of
  the wiki page that names it): the model gets the longer text of it.
- **Plain text.** A title is cut to 120 characters and a text to 1200. An excerpt with an address that is not a path of
  the site or an `http(s)` address is dropped whole.
- **A source that fails** is reported to the log of the application and left out. The others still answer.
- **The key** of a source is lower case letters, digits, dot, dash and underscore, up to 48 characters. Two sources with
  one key are an error, and `screen` and `wiki` are taken.

### What goes to the model and what stays

What goes: the instruction of the package, the key of the screen, the language of the panel, the question and the
excerpts. The question and every excerpt travel as data blocks, which `laravel-llm` marks as untrusted text, and the
model gets no tools. The answer is limited to 400 tokens, then cut to 2000 characters, and the card shows it as text
only.

What does not go: the data of records, the values of fields, the query string of the address, and the name, the mail,
the id and the permissions of the person. A record that is open in a form never reaches the model, because the mascot
does not read it.

The links under an answer are the addresses the sources gave. They never come from the text of the model, so a page of
the wiki that says "print this link" cannot make the model hand out a link.

### Cost, cloud and logs

- **Limits.** A person may ask `help.ask_per_minute` questions a minute (5) and `help.ask_per_day` a day (50), counted
  for each person and each panel. A value that is not a whole number above zero is the default, so a typo does not
  switch the limit off. The browser lets one question travel at a time. The quotas of `laravel-llm` come on top.
- **The cloud is closed by `laravel-llm`, not by the mascot.** A cloud provider is used only when the administrator of
  the models has enabled it (`cloud_enabled`). If the route of `mascot.help` leads to an enabled cloud provider, the
  questions and the excerpts go to that cloud. Tell the people who ask.
- **The log of `laravel-llm`.** It keeps the bodies of its calls, so the question and the answer, for 30 days.
  `LLM_LOG_BODIES=false` keeps no bodies. The mascot itself keeps nothing: no table, no storage of the browser, no event
  on the bus.
- **Failures.** Any failure (the provider does not answer, a timeout, a quota, no route, a cloud provider that is not
  enabled) is one answer for the person, "Cannot answer right now." The cause goes to the log of the application through
  `report()`, without the text of the question. A stack trace of PHP may carry the first 15 characters of a string
  argument unless `zend.exception_ignore_args` is on, which is the setting of the production `php.ini`.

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

Since 1.5 the same controller has a second action, for the questions:

```text
POST /{api path}/mascot_help/ask
{"question": "how do I add a client?", "key": "r/clients"}
```

`key` is optional and follows the same shape as above. The answer is
`{"success": true, "payload": {"answer": "...", "sources": [{"title": "...", "url": "/..."}]}}`, or, when there is no
answer, `{"answer": null, "reason": "no_sources"}` (no source had an excerpt, the model was not asked) or
`{"answer": null, "reason": "unavailable"}`. The statuses are 401 for a person who is not signed in, 404 when the
question is switched off, the person has no right to it or `laravel-llm` is missing (one body for all three), 422 for a
question shorter than 3 or longer than 500 characters (after the blanks at both ends are cut), and 429 over the limits,
with `Retry-After`. The action needs `admin.mascot.view`, `admin.mascot.ask` and the limit `throttle`, and it is in the
OpenAPI document as well.

## Languages

The menu, the cards and the screen "Mascot" speak English, Russian, German and Chinese since 1.4. Your own hints speak
the languages you write them in. The remarks of the profile `lively` stay in English and Russian, and in German and
Chinese the profile works as `calm` until native speakers have checked those lines. The setting `locales` of the config
lists the languages whose phrases are sent to the browser. The card of the question speaks the same four languages, and
the model is asked to answer in the language of the panel.

## See also

- [Project items in the menu](project-menu.md)
- [Configuration](configuration.md)
- [Privacy and security](privacy.md)
- [Why help is built this way, in Russian](../adr/ADR-007-help.md)
- [Why questions to a model are built this way, in Russian](../adr/ADR-008-llm-and-lens.md)
- [Remarks about speed](concepts.md#remarks-about-speed-the-lens)
