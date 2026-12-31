---
title: Glossary
audience: developer
status: stable
locale: en
---

# Glossary

Terms of the package `dskripchenko/laravel-admin-mascot`. For the terms of the panel itself, see the glossary of
`laravel-admin`.

## Mascot

The character as a whole: the pack, the states, the reactions, the menu and the phrases.

## Pack

The set of files of a character: `mascot.json`, an SVG drawing and a CSS file. The built-in pack `ball` is part of the
bundle in 1.0, and packs of your own work since 1.2. See [Your own character](packs.md).

## State

A named pose or animation of the vocabulary: `idle`, `thinking`, `privacy` and so on. A pack implements the subset it
can. Only `idle` is required.

## Moment

A state that lasts for a set time, such as `success` or `error`.

## Lasting state

A state that holds while a condition is true, such as `privacy` or `danger`. The documentation of the design calls it
"modal".

## Modifier

A flag that combines with any state: `disguise`, `paused`, `reduced`, `dark`, `concern` (the mood of the system) and, since 1.1, `life`.

## Fallback chain

The list of states that replace a state the pack does not draw. For example `long-wait` falls back to `thinking`, then
to `idle`.

## Profile

The character of the mascot: `plain`, `calm` or `lively`. An administrator sets the default and the ceiling, and a person picks theirs up to the ceiling. See [Concepts](concepts.md#character).

## Idle life

Slow moves at rest (a glance, a sway, a stretch, a shake) that the pack draws with long CSS animations. It needs the profile `calm` or `lively`.

## Pose

A short move that the mascot starts on an event: `yawn`, `stretch`, `squint`, `huff` or `nod`. The pack names the poses it can do in `moves`. See [Your own character](packs.md#idle-life-and-poses).

## Remark

A short line with a pose that the profile `lively` says in a calm situation: while you wait, on waking, on clicks and when quiet mode is switched on. The documentation of the design calls it "grumbling".

## Reaction

A rule "an event in the panel leads to a state and, maybe, a phrase". See [Concepts](concepts.md).

## Phrase

A short text in a bubble beside the character. It carries no data of the person, except the name in the greeting.

## Bubble

The element that shows a phrase. At most one is visible at a time, and it never takes focus.

## Hint

The short help for one screen: a title, a text and, if you want, a link and an element to point at. A hint is written in
code with `Mascot::hints()` or comes from a page of the wiki. See [Help](help.md).

## Screen key

The name of a screen as the browser derives it from the address: `dashboard`, `r/{slug}`, `screens/{key}` or
`settings/{slug}`. A hint belongs to a key. See [Help](help.md#screen-keys).

## Card

The element that shows a hint, or the window of the consent to contact support. Unlike the bubble, a card has a link,
takes the focus and closes with Esc.

## Ring

The ring the mascot draws around the element that a hint points at. It takes no clicks and is hidden from screen readers.

## Source

A place the mascot looks in for the documentation to answer a question from (since 1.5): the hint of the screen, the
pages of the wiki, or one that your project registers with `Mascot::sources()`. A source gives excerpts for this person
and nothing it may not read. See [Help](help.md#ask-a-question).

## Lens

The remark about a slow request, made of the numbers the server reported in `Server-Timing` (since 1.5). Off by default.
See [Concepts](concepts.md#remarks-about-speed-the-lens).

## Director

The part of the runtime that chooses the state from the events, with priorities and cooldowns. It is a pure function of
the event and the time.

## Renderer

The part of the runtime that shows a state. The built-in one is `svg`. Since 1.6 an adapter package can bring another, such as Lottie. See [Your own character](packs.md#other-renderers).

## Event bus

The public stream of events of the panel core that plugins subscribe to. The mascot gets only the types of events,
never the values.

## Schema

The version of the format of `mascot.json`. Today `1`. The format is described in [Your own character](packs.md).

## Seasonal look

The look that the built-in Ball and some packs wear near a holiday (since 1.6). While the season is on, the mascot sets `data-season` on the drawing, and the CSS of the pack draws the look. See [Concepts](concepts.md#seasonal-looks-and-holiday-remarks).

## Note

A short personal text of a person, with an optional reminder (since 1.7). Only its author reads it, and its text is encrypted in the table `admin_mascot_notes`. See [Personal notes](notes.md).

## Reminder

The moment at which the mascot tells a person about a note. It comes once, only while the panel is open, and the person can put it off. See [Personal notes](notes.md#reminders).

## See also

- [Concepts](concepts.md)
- [Your own character](packs.md)
