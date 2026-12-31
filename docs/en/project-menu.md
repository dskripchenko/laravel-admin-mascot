---
title: Project items in the menu
audience: developer
status: stable
locale: en
---

# Project items in the menu

A click on the mascot opens a small menu. Your project can add its own items to it: a link to the help desk, a
shortcut to a report, a button that opens a dialog of your application. You register the items in PHP, the way you
register the menu nodes of the panel, and each person sees only the items they may use.

## Add an item

Register the items once, in the `boot()` method of a service provider of your application:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Illuminate\Http\Request;

Mascot::menu()->add(
    MascotItem::make('docs', 'app.mascot.docs')
        ->url('https://docs.example.com', newTab: true)
        ->order(10),
    MascotItem::make('report', ['en' => 'Report a problem', 'ru' => 'Сообщить о проблеме'])
        ->permission('tickets.create')
        ->visible(fn (?Request $request): bool => config('app.reports_enabled'))
        ->order(20),
);
```

An item is one of two kinds:

| Kind | How you make it | What a click does |
| --- | --- | --- |
| Link | `->url('/reports')` or `->url('https://example.com', newTab: true)` | Opens the address. With `newTab: true` it opens in a new tab with `rel="noopener noreferrer"` |
| Event | No `url()`, or `->event()` | Closes the menu, returns the focus to the button of the mascot and sends a `CustomEvent` named `admin-mascot:select` on `window` |

Listen for the event in any script of your page:

```js
window.addEventListener('admin-mascot:select', (event) => {
  if (event.detail.id === 'report') {
    openReportDialog()
  }
})
```

The event carries the id of the item and nothing else. The mascot does not see what your page holds, and your script
decides what to do ([Privacy and security](privacy.md)).

## The label

The label can be given in three forms:

- **A translation key**, such as `'app.mascot.docs'`. The server looks the key up in every language listed in
  `locales` of the config and sends them all, so the item follows the language of the panel without a request.
- **A plain text**, such as `'Documentation'`. It is used as it is in every language when there is no translation for
  it.
- **A map** of language to text, such as `['en' => 'Documentation', 'ru' => 'Документация']`.

The browser takes the label of the current language of the panel, then of its base language, then the English one,
then whatever is there. A label is shown as text: markup in it is not interpreted.

## Who sees an item

- `->permission('reports.view')`, or a list of permissions, shows the item to people who hold at least one of them.
  It is the rule of the side menu of the panel.
- `->visible(fn (?Request $request) => ...)` adds a rule of your own. It runs on every page load. A closure that
  throws hides the item, and the error is reported.
- When both are set, both must pass.
- The server decides. An item a person may not see is not in the response, so it is not hidden with CSS either.
- A person who is not signed in gets no items. The source of the sign-in page must not show the inner links of your
  project.

The menu hides only the entry. The page behind a link has to check the permission itself.

## Order and limit

- `->order(10)`: lower numbers come first. The default is `0`, and items with the same number keep the order of
  registration.
- Your items come first, then a divider, then the items of the [help](help.md) that apply (Hint for this screen,
  Ask a question, Search, Contact support), then a divider, then the built-in ones: Pause, Quiet mode, Do not disturb
  (an hour, until the end of the day), Settings, Hide. Without your items there is no first divider, and without items
  of the help there is no second one. The items of the help do not count against `menu.max_items`.
- A person sees at most `menu.max_items` of your items (6 by default, up to 12, and `0` switches them off). The rest are
  dropped, and the console of the browser says how many. See [Configuration](configuration.md).
- When the administrator forbids personal settings (`lock_user_prefs`), your items stay.

## What the server checks

| Part | Rule |
| --- | --- |
| `id` | 1 to 48 characters of `a-z`, `0-9`, dot, dash and underscore, starting with a letter or a digit. Unique. It travels in the event and in the test id `mascot-menu-item-<id>` |
| `url` | An absolute path that starts with one `/`, or an address with `http://` or `https://`. `javascript:`, `data:`, `//host` and relative paths are refused |
| Label | Not empty in at least one language |

A wrong item throws an `InvalidArgumentException` when you register it. The browser checks again and drops what is
still wrong.

There are no icons, no submenus and no confirmation dialogs in 1.0. A confirmation belongs to your handler of the
event.

## Items from another package

A package of your own that works next to the panel, such as a health check or a monitor of queues, can put a shortcut
in the menu of the mascot. The package must not require the mascot: not everyone who installs your package has it.
Register the item only when the mascot is there:

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Illuminate\Support\ServiceProvider;

class HealthServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (! class_exists(Mascot::class)) {
            return;
        }

        // The panel's own prefix: another one, or none when it is mounted at the root.
        $path = trim((string) config('admin.path', 'admin'), '/');

        Mascot::menu()->add(
            MascotItem::make('health.status', 'health::mascot.status')
                ->url(($path === '' ? '' : '/'.$path).'/r/system-health-results')
                ->permission('admin.health.view')
                ->order(30),
        );
    }
}
```

In the `composer.json` of the package the mascot is a suggestion, not a requirement:

```json
{
    "suggest": {
        "dskripchenko/laravel-admin-mascot": "Adds a shortcut to the system status in the menu of the mascot"
    }
}
```

The rules:

- Ask `class_exists(Mascot::class)`. The `use` lines are harmless without the mascot, because PHP loads a class only
  when the code touches it. Do not touch the classes of the mascot outside that check, and do not put the mascot into
  `require`.
- Register in `boot()`, not in `register()`. By then every provider has registered, so the menu of the mascot exists
  whatever the order of the providers.
- Start the id with the name of your package (`health.status`). An id is unique in the whole project, other packages
  included, and a second item with the same id throws when it is registered.
- Ship the label with the package: a translation key from your own namespace (`health::mascot.status`, the translations
  are loaded with `loadTranslationsFrom`) or a map of languages. A key the server cannot find is shown as it is.
- Use the permission of the package itself (`->permission('admin.health.view')`), so that only the people who may open
  the page behind the item see it.
- Build the address from the path of the panel, `config('admin.path')`, as the sample does, and not by hand. The panel can
  live under another prefix, or at the root, where the prefix is empty. `url()` accepts only an absolute path or an
  http(s) address, so `//r/...` (an empty prefix glued to a slash) throws and stops the application from booting.
- Add one item, not several. A person sees at most `menu.max_items` items (6 by default), and your item shares that
  room with the items of the project and of other packages.
- Without the mascot the package works as before: no item and no error. Test both cases, with the mascot and without it.
## After a sign-in

A page opened on the login form holds the settings of a guest. After a sign-in without a reload the panel reads the
settings of the plugin again, and the mascot takes your items at once. After a sign-out the items go away, and the
next person does not see the items of the previous one.

## Test ids

| `data-testid` | What it is |
| --- | --- |
| `mascot-menu-item-<id>` | An item of your project: a link or a button |
| `mascot-menu-separator` | The divider below your items |
| `mascot-menu-hint`, `mascot-menu-ask`, `mascot-menu-search`, `mascot-menu-support` | The items of the [help](help.md) |
| `mascot-menu-separator-help` | The divider below the items of the help |

The built-in items have the ids `mascot-menu-pause`, `mascot-menu-quiet`, `mascot-menu-dnd-hour`,
`mascot-menu-dnd-day`, `mascot-menu-settings` and `mascot-menu-hide`. The button that brings a hidden mascot back is
`mascot-restore`.

## See also

- [Configuration](configuration.md)
- [Privacy and security](privacy.md)
- [Concepts](concepts.md)
