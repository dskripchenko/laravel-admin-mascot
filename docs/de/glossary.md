---
title: Glossar
audience: developer
status: stable
locale: de
translated_from: en/glossary.md
translated_at: 2026-12-31
---

# Glossar

Begriffe des Pakets `dskripchenko/laravel-admin-mascot`. Die Begriffe des Panels selbst stehen im Glossar von
`laravel-admin`.

## Maskottchen

Die Figur als Ganzes: das Pack, die Zustände, die Reaktionen, das Menü und die Phrasen.

## Pack

Der Dateisatz einer Figur: `mascot.json`, eine SVG-Zeichnung und eine CSS-Datei. Das eingebaute Pack `ball` ist in 1.0
Teil des Bundles, eigene Packs funktionieren seit 1.2. Siehe [Eine eigene Figur](packs.md).

## Zustand

Eine benannte Pose oder Animation aus dem Vokabular: `idle`, `thinking`, `privacy` und so weiter. Ein Pack
implementiert die Teilmenge, die es kann. Nur `idle` ist Pflicht.

## Moment

Ein Zustand, der eine festgelegte Zeit dauert, etwa `success` oder `error`.

## Dauerzustand

Ein Zustand, der gilt, solange eine Bedingung wahr ist, etwa `privacy` oder `danger`. Die Entwurfsdokumente nennen ihn
„modal“.

## Modifikator

Ein Merkmal, das sich mit jedem Zustand kombinieren lässt: `disguise`, `paused`, `reduced`, `dark`, `concern` (die Stimmung des Systems) und seit 1.1 `life`.

## Rückfallkette

Die Liste der Zustände, die einen Zustand ersetzen, den das Pack nicht zeichnet. Zum Beispiel fällt `long-wait` auf
`thinking` zurück, dann auf `idle`.

## Profil

Der Charakter des Maskottchens: `plain`, `calm` oder `lively`. Ein Administrator legt den Standard und die Obergrenze fest, und eine Person wählt ihr Profil bis zur Obergrenze. Siehe [Konzepte](concepts.md#charakter).

## Leben im Ruhezustand

Langsame Bewegungen in Ruhe (ein Blick, ein Wiegen, ein Strecken, ein Schütteln), die das Pack mit langen CSS-Animationen zeichnet. Es braucht das Profil `calm` oder `lively`.

## Pose

Eine kurze Bewegung, die das Maskottchen bei einem Ereignis startet: `yawn`, `stretch`, `squint`, `huff` oder `nod`. Das Pack nennt die Posen, die es kann, in `moves`. Siehe [Eine eigene Figur](packs.md#leben-im-ruhezustand-und-posen).

## Bemerkung

Eine kurze Zeile mit einer Pose, die das Profil `lively` in einer ruhigen Situation sagt: beim Warten, beim Aufwachen, bei Klicks und wenn der Ruhemodus eingeschaltet wird. Die Entwurfsdokumente nennen sie „Brummen“.

## Reaktion

Eine Regel „ein Ereignis im Panel führt zu einem Zustand und vielleicht zu einer Phrase“. Siehe
[Konzepte](concepts.md).

## Phrase

Ein kurzer Text in einer Sprechblase neben der Figur. Sie enthält keine Daten der Person, außer dem Namen in der
Begrüßung.

## Sprechblase

Das Element, das eine Phrase zeigt. Höchstens eine ist gleichzeitig sichtbar, und sie nimmt nie den Fokus.

## Hinweis

Die kurze Hilfe zu einer Seite: ein Titel, ein Text und, wenn Sie möchten, ein Link und ein Element, auf das gezeigt
wird. Ein Hinweis wird im Code mit `Mascot::hints()` geschrieben oder stammt aus einer Seite des Wikis. Siehe
[Hilfe](help.md).

## Seitenschlüssel

Der Name einer Seite, wie ihn der Browser aus der Adresse ableitet: `dashboard`, `r/{slug}`, `screens/{key}` oder
`settings/{slug}`. Ein Hinweis gehört zu einem Schlüssel. Siehe [Hilfe](help.md#seitenschlüssel).

## Karte

Das Element, das einen Hinweis zeigt, oder das Fenster der Zustimmung zur Kontaktaufnahme mit dem Support. Anders als die
Sprechblase hat eine Karte einen Link, nimmt den Fokus und schließt sich mit Esc.

## Ring

Der Ring, den das Maskottchen um das Element zeichnet, auf das ein Hinweis zeigt. Er nimmt keine Klicks an und ist vor
Screenreadern verborgen.

## Quelle

Ein Ort, an dem das Maskottchen in der Dokumentation nachsieht, um eine Frage zu beantworten (seit 1.5): der Hinweis der
Seite, die Seiten des Wikis oder eine Quelle, die Ihr Projekt mit `Mascot::sources()` registriert. Eine Quelle liefert
Auszüge für diese Person und nichts, was sie nicht lesen darf. Siehe [Hilfe](help.md#frage-stellen).

## Linse

Die Bemerkung zu einer langsamen Anfrage, gebildet aus den Zahlen, die der Server in `Server-Timing` gemeldet hat (seit
1.5). Standardmäßig aus. Siehe [Konzepte](concepts.md#bemerkungen-zur-geschwindigkeit-die-linse).

## Director

Der Teil der Runtime, der aus den Ereignissen den Zustand wählt, mit Prioritäten und Cooldowns. Er ist eine reine
Funktion von Ereignis und Zeit.

## Renderer

Der Teil der Runtime, der einen Zustand anzeigt. Der eingebaute heißt `svg`. Seit 1.6 kann ein Adapter-Paket einen weiteren mitbringen, etwa für Lottie. Siehe [Eine eigene Figur](packs.md#andere-renderer).

## Event-Bus

Der öffentliche Ereignisstrom des Panel-Kerns, den Plugins abonnieren. Das Maskottchen erhält nur die Typen der
Ereignisse, nie die Werte.

## Schema

Die Version des Formats von `mascot.json`. Heute `1`. Das Format ist in [Eine eigene Figur](packs.md) beschrieben.

## Saisonaler Look

Der Look, den der eingebaute Ball und manche Packs in der Nähe eines Feiertags tragen (seit 1.6). Solange die Saison läuft, setzt das Maskottchen `data-season` auf die Zeichnung, und das CSS des Packs zeichnet den Look. Siehe [Konzepte](concepts.md#saisonale-looks-und-bemerkungen-an-feiertagen).

## Notiz

Ein kurzer persönlicher Text einer Person, mit einer optionalen Erinnerung (seit 1.7). Nur ihre Autorin oder ihr Autor liest sie, und ihr Text ist in der Tabelle `admin_mascot_notes` verschlüsselt. Siehe [Persönliche Notizen](notes.md).

## Erinnerung

Der Moment, in dem das Maskottchen eine Person auf eine Notiz hinweist. Sie kommt einmal und nur, solange das Panel geöffnet ist, und die Person kann sie verschieben. Siehe [Persönliche Notizen](notes.md#erinnerungen).

## Siehe auch

- [Konzepte](concepts.md)
- [Eine eigene Figur](packs.md)
