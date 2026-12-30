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
bundle in 1.0, and packs of your own are planned for 1.1. See [Your own character](packs.md).

## State

A named pose or animation of the vocabulary: `idle`, `thinking`, `privacy` and so on. A pack implements the subset it
can. Only `idle` is required.

## Moment

A state that lasts for a set time, such as `success` or `error`.

## Lasting state

A state that holds while a condition is true, such as `privacy` or `danger`. The documentation of the design calls it
"modal".

## Modifier

A flag that combines with any state: `disguise`, `paused`, `reduced`, `dark`.

## Fallback chain

The list of states that replace a state the pack does not draw. For example `long-wait` falls back to `thinking`, then
to `idle`.

## Reaction

A rule "an event in the panel leads to a state and, maybe, a phrase". See [Concepts](concepts.md).

## Phrase

A short text in a bubble beside the character. It carries no data of the person, except the name in the greeting.

## Bubble

The element that shows a phrase. At most one is visible at a time, and it never takes focus.

## Director

The part of the runtime that chooses the state from the events, with priorities and cooldowns. It is a pure function of
the event and the time.

## Renderer

The part of the runtime that shows a state. There is one, `svg`.

## Event bus

The public stream of events of the panel core that plugins subscribe to. The mascot gets only the types of events,
never the values.

## Schema

The version of the format of `mascot.json`. Today `1`, and the format is published in 1.1.

## See also

- [Concepts](concepts.md)
- [Your own character](packs.md)
