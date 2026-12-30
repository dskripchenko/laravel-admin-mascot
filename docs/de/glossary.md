---
title: Glossar
audience: developer
status: stable
locale: de
translated_from: en/glossary.md
translated_at: 2026-12-30
---

# Glossar

Begriffe des Pakets `dskripchenko/laravel-admin-mascot`. Die Begriffe des Panels selbst stehen im Glossar von
`laravel-admin`.

## Maskottchen

Die Figur als Ganzes: das Pack, die Zustände, die Reaktionen, das Menü und die Phrasen.

## Pack

Der Dateisatz einer Figur: `mascot.json`, eine SVG-Zeichnung und eine CSS-Datei. Das eingebaute Pack `ball` ist in 1.0
Teil des Bundles, eigene Packs sind für 1.1 geplant. Siehe [Eine eigene Figur](packs.md).

## Zustand

Eine benannte Pose oder Animation aus dem Vokabular: `idle`, `thinking`, `privacy` und so weiter. Ein Pack
implementiert die Teilmenge, die es kann. Nur `idle` ist Pflicht.

## Moment

Ein Zustand, der eine festgelegte Zeit dauert, etwa `success` oder `error`.

## Dauerzustand

Ein Zustand, der gilt, solange eine Bedingung wahr ist, etwa `privacy` oder `danger`. Die Entwurfsdokumente nennen ihn
„modal“.

## Modifikator

Ein Merkmal, das sich mit jedem Zustand kombinieren lässt: `disguise`, `paused`, `reduced`, `dark`.

## Rückfallkette

Die Liste der Zustände, die einen Zustand ersetzen, den das Pack nicht zeichnet. Zum Beispiel fällt `long-wait` auf
`thinking` zurück, dann auf `idle`.

## Reaktion

Eine Regel „ein Ereignis im Panel führt zu einem Zustand und vielleicht zu einer Phrase“. Siehe
[Konzepte](concepts.md).

## Phrase

Ein kurzer Text in einer Sprechblase neben der Figur. Sie enthält keine Daten der Person, außer dem Namen in der
Begrüßung.

## Sprechblase

Das Element, das eine Phrase zeigt. Höchstens eine ist gleichzeitig sichtbar, und sie nimmt nie den Fokus.

## Director

Der Teil der Runtime, der aus den Ereignissen den Zustand wählt, mit Prioritäten und Cooldowns. Er ist eine reine
Funktion von Ereignis und Zeit.

## Renderer

Der Teil der Runtime, der einen Zustand anzeigt. Es gibt einen, `svg`.

## Event-Bus

Der öffentliche Ereignisstrom des Panel-Kerns, den Plugins abonnieren. Das Maskottchen erhält nur die Typen der
Ereignisse, nie die Werte.

## Schema

Die Version des Formats von `mascot.json`. Heute `1`, das Format wird in 1.1 veröffentlicht.

## Siehe auch

- [Konzepte](concepts.md)
- [Eine eigene Figur](packs.md)
