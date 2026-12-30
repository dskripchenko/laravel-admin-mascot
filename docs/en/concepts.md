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
  called `ball` and is part of the bundle in 1.0. Packs of your own are planned for 1.2, see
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
| Disguise | You work under someone else's account or view the panel as a role | `disguise` (a modifier) |
| Gaze | The cursor moves, if the pack supports it | `idle` that follows the cursor |
| Sleep | No input for 5 minutes | `sleep` |

Later versions add a celebration after a big import or download (1.2) and pointing at elements of the interface (1.3).

When several reactions apply at once, the one with the higher priority wins: `privacy`, `danger`, `offline`, `error`,
`long-wait`, `thinking`, `search`, then short moments such as `success`. `privacy` is above `danger` on purpose: a
secret on the screen outweighs every other signal.

Background polling, such as the counters of the menu and the notifications, does not count as a wait.

## What it never reacts to

- Typing in ordinary fields, and the content of any field.
- Validation errors of single fields. Only the result of submitting a form counts.
- Autosave and background polling.
- Informational toasts and warnings.
- What another person does. The mascot reacts only to what happens in this tab.

## Quiet by default

- One bubble at a time. At most one phrase per 20 s and `success` at most once per 30 s. The same phrase never repeats
  in a row.
- It never takes focus, makes no sound and does not intercept clicks around it. It stands above the toasts of the
  panel and above the bar of unsaved changes at the bottom of a form, so it never covers "Save".
- By default phrases appear only for rare events: the greeting, a long wait, errors, a dangerous action and the
  one-time ⌘K tip.
- No jokes after a loss. After `error`, `offline` and `blocked` the phrase is to the point, or there is none.
- An administrator can switch off every reaction for everyone, and each person can do it for themselves.

## Motion and accessibility

- With `prefers-reduced-motion: reduce` there are no continuous animations or movements. The states appear as still
  poses.
- A person can pause all animations at any time: the menu, then Pause.
- The character is decorative for screen readers (`aria-hidden`). The menu button has an accessible name and a visible
  focus ring. A phrase with useful information is announced, a decorative one is not.
- The mascot does not take focus and does not change the tab order. Its menu button comes last.
- Nothing flashes more than three times per second.
- On screens narrower than 768 px and when printing the mascot is hidden. Below 768 px only the small loader is
  fetched, not the runtime.

## See also

- [Configuration](configuration.md)
- [Your own character](packs.md)
- [Privacy and security](privacy.md)
- [Reaction catalogue, in Russian](../internal/behaviors.md)
