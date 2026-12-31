---
title: Concepts
audience: developer
status: stable
locale: en
---

# Concepts

## The mascot, the pack, the state

- **Mascot:** the character as a whole, with its pack, states, reactions, menu and phrases.
- **Pack:** the files that describe one character: `mascot.json`, an SVG drawing and a CSS file. The built-in pack is
  called `ball` and is part of the bundle in 1.0. Packs of your own work since 1.2, see
  [Your own character](packs.md).
- **State:** a named pose or animation such as `idle`, `thinking` or `privacy`. A pack draws the states it can. The
  missing ones are replaced by a fallback chain.
- **Reaction:** a rule "an event in the panel leads to a state and, maybe, a phrase".
- **Phrase:** a short text in a bubble beside the character.

A pack describes the character, not the behaviour. The mascot decides what to show, the pack decides how it looks.

## What it reacts to

The thresholds in the table are the defaults, and an administrator can change them
([Configuration](configuration.md)).

| Reaction | When | State |
| --- | --- | --- |
| Greeting | The first page after sign-in, at most once per 8 hours | `welcome` |
| Thinking | A request takes longer than 1.2 s | `thinking` |
| Long wait | A request takes longer than 8 s | `long-wait` |
| Search | The ⌘K palette is open | `search` |
| Nothing found | The search returns no results | `shrug` |
| Success | A success toast | `success` |
| Error | A request fails or an error toast is shown, at most once per 10 s | `error` |
| Careful | A confirmation of a destructive action is open | `danger` |
| Secret | A secret field is focused, or a one-time value is shown | `privacy` |
| No access, not found | The 403 or the 404 page | `blocked`, `lost` |
| Offline | The browser is offline, or requests fail on the network | `offline` |
| New notification | The number of unread notifications grows (core 1.85) | `success` or `error` by its level, see [Signals of other packages](#signals-of-other-packages) |
| Mood of the system | An indicator of the top bar is in `warning` or `error` (core 1.85) | `concern` (a modifier, a badge on the character) |
| Disguise | You work under someone else's account or view the panel as a role | `disguise` (a modifier) |
| Gaze | The cursor moves, if the pack supports it | `idle` that follows the cursor |
| Slow request | A request took 3 s or more and the server told where the time went (core 1.87, off by default), see [Remarks about speed](#remarks-about-speed-the-lens) | a remark in the bubble, no pose |
| Sleep | No input for 5 minutes | `sleep` |

Later versions add pointing at elements of the interface (1.4) and a celebration after a big import or download.

When several reactions apply at once, the one with the higher priority wins: `privacy`, `danger`, `offline`, `error`,
`long-wait`, `thinking`, `search`, then short moments such as `success`. `privacy` is above `danger` on purpose: a
secret on the screen outweighs every other signal.

Background polling, such as the counters of the menu and the notifications, does not count as a wait.

## What it never reacts to

- Typing in ordinary fields, and the content of any field.
- Validation errors of single fields. Only the result of submitting a form counts.
- Autosave and background polling.
- Informational toasts and warnings.
- An `info` notification. A `warning` notification only earns a line, and only when the administrator turned the lines on.
- What another person does. The mascot reacts only to what happens in this tab.

## Quiet by default

- One bubble at a time. At most one phrase per 20 s and `success` at most once per 30 s. The same phrase never repeats
  in a row.
- It never takes focus, makes no sound and does not intercept clicks around it. It stands above the toasts of the
  panel and above the bar of unsaved changes at the bottom of a form, so it never covers "Save".
- The phrases of the base cases appear only for rare events: the greeting, a long wait, errors, a dangerous action and
  the one-time ⌘K tip. The remarks of the profile `lively` come on top, in four calm situations (see
  [Character](#character)). An administrator who wants the quiet of 1.0 sets the profile `plain`.
- No jokes after a loss. After `error`, `offline` and `blocked` the phrase is to the point, or there is none.
- The lines about notifications and the top bar are off by default (`signal_phrases`, see [Configuration](configuration.md)).
- An administrator can switch off every reaction for everyone, and each person can do it for themselves.

## Signals of other packages

Since the core 1.85 the panel tells the mascot when the number of unread notifications grows and when an indicator of
the top bar changes its status. The mascot reads only the level of the new notification and the key and the status of the
indicator. It never sees the title or the text of a notification, nor the label, the hint or the address of an indicator.

- **A new notification.** A `success` notification gives the `success` moment and an `error` one gives `error`, under
  the usual pauses (30 s and 10 s). A `warning` one earns the line "New notification", only when `signal_phrases` is
  on. An `info` one earns nothing. Nothing happens at the first read of the counter, when notifications are read, or
  on a hidden tab.
- **The mood of the system.** While at least one indicator is in `warning` or `error`, the character wears a badge (the
  modifier `concern`), in the colour of the worst status. The badge goes when all the indicators are `ok` again. When an
  indicator turns to `error`, the mascot may say "There is a warning in the top bar", at most once per 30 minutes and
  only when `signal_phrases` is on. The badge is for the people who see the indicator in the top bar: there is no
  separate permission.
- Both can be switched off as reactions, `notifications` and `concern`.

The package that owns the indicator or the notification decides what is shown. The mascot only follows the top bar.

## Remarks about speed (the lens)

Since 1.5 the mascot can say how long a slow request took and where the server spent the time. It is a short remark in
the bubble, for example "It took 4.2 s. The server answered in 3.9 s: database 2.7 s, queries: 41, outgoing calls
0.6 s". When the server reports only the total, the remark is shorter: "It took 4.2 s, the server answered in 3.9 s".

- **Off by default.** The administrator switches it on with the key `lens` of the config or on the settings page. Only
  people who have the permission `admin.mascot.lens` hear the remarks, and each person can switch the reaction `lens`
  off for themselves.
- **The numbers come from the server.** The core 1.87 reads the header `Server-Timing` of an API response and passes
  four numbers in `request:end` as `timing`: the total, the time of the database, the count of queries and the time of
  outgoing calls. `laravel-telemetry` sends the header: to a person who is signed in it gives all of them, to a guest and
  in its mode `total` only the total. Without the header there is no remark. An API on another origin has to expose the
  header with `Access-Control-Expose-Headers: Server-Timing`.
- **The panel needs the mode `full` for the long remark.** In its mode `auto`, `laravel-telemetry` takes a person for
  signed in when the default guard of the application has a user. The panel signs people in through its own guard
  (`admin`), so with `auto` it gets the total only and the remark is the short one. Set `server_timing` to `full`
  (`TELEMETRY_SERVER_TIMING=full`) to get the long one. Then every response carries the breakdown, a guest's too.
- **When.** A request succeeded, it was not background polling, and the person waited 3 seconds or more (a fixed
  threshold). The total of the server is not larger than the wait. One remark in 60 seconds at most, and only in a safe
  moment: not in quiet mode or on pause, the tab is visible, not during `privacy`, `danger`, `offline`, `error`,
  `blocked` or `lost` and not for 10 seconds after them, and under the common cooldown of remarks (20 seconds).
- **Not for its own question.** The request of a question to a language model ([Help](help.md#ask-a-question)) does not
  earn a remark.
- **What it says.** Only numbers and the names of the parts: never an address, the name of a metric or the text of a
  query. Seconds have one decimal place in the language of the panel, and less than a second is in milliseconds. Like
  the other remarks of the character, it is decorative and hidden from screen readers.

## Character

Since 1.1 the mascot has a character. The character is a **profile**. An administrator sets the profile people get and
the liveliest one anyone may choose ([Configuration](configuration.md#character)).

| Profile | What it adds |
| --- | --- |
| `plain` | Nothing. The mascot behaves as in 1.0: one phrase per case, no idle life, no remarks |
| `calm` | Idle life, and a few variants of the phrases for the greeting and the long wait |
| `lively` | Everything of `calm`, the remarks below and the seasonal looks. It is the default |

### Idle life

When the ball settles into rest it takes three breaths and keeps still. A breathing that never stopped would make the
browser draw every frame. The ball blinks, and now and then it glances aside, sways, stretches or shakes itself, and
1.5 s before it falls asleep it yawns. In sleep it breathes on, slowly. The four slow moves are CSS animations of the pack with periods of
29, 43, 67 and 97 s. Each move takes a few percent of its period, and the rest of the time nothing changes. The page
runs no timer for them. The start of each move is picked once at random, so two people see different patterns.

Idle life runs only in the state `idle`. It stops during a pause, with `prefers-reduced-motion: reduce` and on a hidden
tab.

### Remarks

A remark is a short line with a pose. It is aimed at the situation, never at the person or at their work. The list of
situations is closed:

| Situation | When | Pose |
| --- | --- | --- |
| Waiting | The same request runs for 30 s, then for 60 s. When it ends without an error and the mascot has already grumbled, one line of relief | `squint`, then `huff` |
| Waking | The first input after a sleep that lasted at least 10 minutes (15 minutes without input) | `stretch` |
| Clicks | Three clicks on the character within 1.5 s. The first opens the menu as usual, the third closes it and gets an answer | `huff` |
| Quiet mode | A person switches quiet mode on in the menu or on the "Mascot" screen, on this page. One last line | `nod` |

The limits keep the remarks rare:

- At most three remarks during one wait, and the next wait grumbles no sooner than 3 minutes later. Background polling
  does not count as a wait.
- A wake-up remark at most once per 30 minutes.
- Clicks answer in three steps. After the third answer the mascot is silent for 5 minutes. A click is the person's own
  action, so the general pause of 20 s between phrases does not apply to it.
- The quiet-mode line at most once per minute, and never at page load or when the administrator set quiet mode.
- At most 8 remarks per page load.

The remarks never joke about the person, how fast or how often they work, or what time it is. After an error, a loss of
connection or a refusal the mascot says only what matters.

### Seasonal looks and holiday remarks

Since 1.6 the built-in Ball has a look for six holidays, and the profile `lively` shows it while the holiday is near.
The dates come from the clock of the browser: each person sees the look by their own calendar, and the server never
learns the date.

| Look | When it is on |
| --- | --- |
| `new-year` | 20 December to 10 January |
| `valentines-day` | 14 February, three days either side |
| `defenders-day` | 23 February, three days either side |
| `womens-day` | 8 March, three days either side |
| `programmers-day` | The 256th day of the year (13 September, in a leap year the 12th), three days either side |
| `halloween` | 24 to 31 October |

Two small surprises come with the looks, and nothing more. On the day of the holiday itself the mascot congratulates in
place of the greeting, once in a session. In the window of a season a series of clicks gets a festive answer in place
of the grumble. Both depend only on the date and on the clicks on the mascot itself: it reads nothing a person types,
counts nothing and remembers nothing new.

A look shows only when the profile is `lively`, the reaction `seasons` is not switched off, the pack draws the look (the
Pebble example does not) and its renderer can draw seasons. Quiet mode and the pause do not take a look away, because a
look has no words and moves only for a moment. The remarks of the holidays exist in English and Russian. In German and
Chinese the looks show, and the remarks wait for a reading by native speakers. In the unsafe moments they stay silent
like the other remarks (see [Where it keeps silent](#where-it-keeps-silent)).

The date is read when the page opens, on every new page of the panel and when a tab comes back to the front. A tab that
stays open for long changes its look at the next of these, not at midnight: the page runs no timer for it.

### Where it keeps silent

Idle life, poses and remarks do not start, and do not go on, in these cases:

- in `privacy`, `danger`, `offline`, `error`, `blocked` and `lost`, and for 10 s after them;
- during a pause, with `prefers-reduced-motion` and on a hidden tab (the movement);
- in quiet mode (the phrases), except the last line when quiet mode is switched on;
- in a language that has no variants of the remarks in the package: there `lively` works as `calm`. In 1.1 these are
  English and Russian;
- when the reaction is switched off, by an administrator or by the person (`life`, `grumble`, `poke` and `seasons`, see
  [Configuration](configuration.md#reactions-that-can-be-switched-off)).

The phrases of `error`, `danger` and the ⌘K tip stay in one variant and to the point.

## Motion and accessibility

- With `prefers-reduced-motion: reduce` there are no continuous animations or movements. The states appear as still
  poses.
- A person can pause all animations at any time: the menu, then Pause.
- The character is decorative for screen readers (`aria-hidden`). The menu button has an accessible name and a visible
  focus ring. A phrase with useful information is announced. A decorative one is not, and every remark of the
  character is decorative.
- The mascot does not take focus and does not change the tab order. Its menu button comes last.
- Nothing flashes more than three times per second.
- Dragging the mascot is optional. The corner is also set on the "Mascot" screen, with the keyboard as well, so
  nothing depends on a drag (WCAG 2.5.7). With `prefers-reduced-motion: reduce` the character jumps into the corner
  without gliding.
- On screens narrower than 768 px and when printing the mascot is hidden. Below 768 px only the small loader is
  fetched, not the runtime.

## See also

- [Configuration](configuration.md)
- [Your own character](packs.md)
- [Privacy and security](privacy.md)
- [Reaction catalogue, in Russian](../internal/behaviors.md)
