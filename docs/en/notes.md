---
title: Personal notes
audience: developer
status: stable
locale: en
---

# Personal notes

Since 1.7 the menu of the mascot has an item "Notes". A person writes short notes that only they can read, and can ask
the mascot to remind them of a note at a time of their choice. This page says how it works, what you set up and what
you must tell your people.

## What a person does

1. Click the mascot, then "Notes". A card opens with the list of notes, a field to filter it and the button "New note".
2. Write the note. **The first line is the title**: it must not be empty and may have up to 60 characters. The whole
   note may have up to 300 characters, and a person may keep up to 20 notes. The card counts the characters as you type.
3. Pick a time in "Remind me" if you want a reminder. The time is in the clock of your browser. A reminder must be in
   the future and not more than a year (366 days) away. "Clear the reminder" takes it off.
4. Save. The list shows the title and the time of the reminder, or "The time has passed" when it has gone by.
   Choose a note to change it. "Delete" asks once more before it deletes.

The filter looks at the notes the card already holds, in the browser, and sends nothing while you type. The card itself
carries two reminders: "Please do not keep passwords here" and "Reminders work while the panel is open".

## Reminders

A reminder comes **only while the panel is open** in a visible tab. The package has no scheduler, no mail and no push:
the browser keeps one timer for the nearest reminder and, when it fires, asks the server for the note. The server hands
a reminder over once, to the first request, so a second tab, a reload or a retry does not show it again.

- **A card of its own.** The reminder appears over the notes card, in a layer of its own, with the title of the note
  and the buttons "In 10 minutes", "In an hour", "Until tomorrow" (9:00 by the clock of the person), "Open the note"
  and "Close". It never takes the focus, and a screen reader hears it as a status message. When the card is closed with
  a button that held the focus, the focus goes back to the notes card or to the mascot.
- **At a safe moment.** A reminder waits while the mascot is in `privacy`, `danger`, `offline`, `error`, `blocked` or
  `lost` and for 10 seconds after, while the menu or a card of help or of a question is open, and while the tab is
  hidden. It is not lost: the browser looks again every few seconds, and the reminder comes when the moment is safe.
  Quiet mode, the profile of the character and the pause do not hold it back, because the person asked for it.
- **Missed reminders.** A reminder whose time came while the panel was shut is not shown one by one. When the panel is
  opened, one line says "Reminders missed: N", with "Open the notes" and "Close". The line holds no title and no text.
- **After a long sleep** of the computer the timer may be late. The browser looks again when the tab comes back, and a
  late reminder is shown as an ordinary one.

If a person wants no reminders at all, they switch the notes off for themselves (see below).

## Set it up

```bash
composer update dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

- `php artisan migrate` creates the table `admin_mascot_notes`. The migration is new in 1.7, and earlier ones do not
  change. Without it the notes are off and every request to them gets a 404.
- `php artisan admin:publish` copies **three** files now: `mascot.js`, `mascot-runtime.js` and `mascot-notes.js`. If
  the third is missing (the package was updated, the files were not published), the mascot says "Notes are not
  available right now" when the person chooses the item, and the rest of it works.
- The notes are **on** for everyone who has the permission `admin.mascot.view`. No new permission is needed.
- The file of the notes (about 5 KB gzip) is fetched only when a person opens "Notes", or at the start of a page when
  a reminder of that person waits. A person who never writes a note does not pay for it.

### Switch it off

| Where | What it does |
| --- | --- |
| `'notes' => false` in `config/admin-mascot.php` | The notes are gone for the whole panel: no menu item, no timers, the API answers 404. What was written stays in the table. The key is read from the config file only, not from the settings page |
| `panels.<id>.notes` | The same, for one panel |
| The reaction `notes` in `disabled_reactions`, or on the settings page of the panel | The same for everyone, and it can be changed without touching the config file |
| The reaction `notes` on the "Mascot" screen | A person switches the notes off for themselves. It does not delete them, and switching it on again brings them back. `lock_user_prefs` forbids it |

Switched-off notes, a person who may not use them and a missing table all get the same answer, 404, so the answer does
not tell an outsider how the package is installed. A request without a signed-in person gets 401.

## The application key

The text of a note is encrypted with the key of the application (`APP_KEY`), in the same way as an `encrypted` cast of
Eloquent. The time of the reminder and the owner are not encrypted, because the server picks reminders by time.

**If you change `APP_KEY`, the notes become unreadable, and they are lost.** Before you rotate the key, put the old one
into `APP_PREVIOUS_KEYS` (Laravel 11 and later read their data with the previous keys). A note that cannot be read does
not break the list: the card shows "This note cannot be read: the application key has changed.", and the person can
delete it.

## Who sees a note

Only its author, and only in the notes of the panel they wrote it in (two panels of one application have separate
notes). There is no screen for an administrator, no export and no permission to read other people's notes. A note of
another person and a note that does not exist get the same answer, 404. The notes are not in the search of the panel
(⌘K): the results of that search pass through the registry and the logs of the core, and the text of a note must not go
further than its own API.

The text travels only between the browser of the person and the server of the panel, over the session of the person.
It is not in the events of the mascot, `localStorage`, `sessionStorage`, cookies, attributes of the page, the config of
the page, the audit of the panel or a request to a language model. See [Privacy and security](privacy.md#personal-notes-17).

### Your logs

The package writes the text nowhere. Your project may: a reverse proxy, an APM, a debug bar or a log shipper such as
`laravel-elk-logger` may record the **bodies of requests**. Exclude the requests to `mascot_notes` from such logs, the
same way you would for the questions to the model (`LLM_LOG_BODIES`). The text of a note travels in the body, never in
the address, so the access log of the web server is clean.

### Passwords

Please tell your people not to keep passwords or keys in the notes. The encryption protects a note from a dump of the
database or a backup, not from a person who has access to the application.

## The demo and other read-only panels

In a panel in the mode of the demo (`ADMIN_DEMO_READONLY`) the notes can be read and nothing can be written: saving,
deleting and snoozing answer 403 `demo_readonly`, the card learns it from the first refusal and disables its buttons,
and no reminders come, because they could not be recorded as handed over.

## The API

The notes have a controller of their own, `mascot_notes`, in the API of the panel, behind `admin.mascot.view` and the
limit `throttle`:

| Action | Method | What it does |
| --- | --- | --- |
| `index` | GET | All the notes of the person (up to 20) and the words of the card in the language of the request |
| `due` | GET | The server time and the times of the reminders that were not handed over yet, with no text |
| `store`, `update`, `destroy` | POST, PUT, DELETE | Write, change and delete a note. The identifier and the text travel in the body |
| `claim` | POST | Hands the reminders that are due over, once. Answers with the id and the title |
| `snooze` | POST | Moves a reminder to a later time, up to 3 days ahead |

Mistakes of the person answer 422 with a key and a message: `note_title_empty`, `note_title_long`, `note_too_long`,
`notes_limit`, `remind_in_past` and `remind_too_far`.

## See also

- [Privacy and security](privacy.md#personal-notes-17)
- [Configuration](configuration.md#configadmin-mascotphp)
- [Why the notes are built this way, in Russian](../adr/ADR-010-notes.md)
