---
title: Datenschutz und Sicherheit
audience: developer
status: stable
locale: de
translated_from: en/privacy.md
translated_at: 2026-12-30
---

# Datenschutz und Sicherheit

Das Maskottchen beobachtet Ereignisse, keine Daten.

## Was es empfängt

Nur den Typ eines Ereignisses und einige Attribute, die nicht geheim sind: „eine Anfrage hat begonnen“, „die
Bestätigung einer destruktiven Aktion wurde geöffnet“, „ein geheimes Feld hat den Fokus bekommen“. Es erhält nie den
Text, der in ein Feld getippt wurde, eine Suchanfrage, den Inhalt eines Datensatzes oder den Text eines Toasts. Die
Ereignisse sind in der Frontend-Erweiterungs-API von `laravel-admin` typisiert, und keines hat ein solches Feld. Die
Tests des Pakets füttern das Maskottchen nur mit diesen Ereignissen.

## Das Brummen liest keine Daten

Das Brummen der Figur (1.1) nutzt nur drei Dinge, alle innerhalb der Seite: wie lange eine Anfrage läuft, wie lange die
Person weg war und wie oft sie auf das Maskottchen klickt. Es liest keinen Wert, sendet nichts und speichert nichts.
Die Zeilen sind feste Phrasen des Pakets, kein Text der Person steckt darin. Siehe
[Konzepte](concepts.md#charakter).

## Geschlossene Augen sind Dekoration

Das Maskottchen schließt die Augen bei einem Passwortfeld als Dekoration, nicht als Schutz. Es verbirgt nichts vor einer
Person, die auf den Bildschirm schaut, oder vor Software, die ihn aufzeichnet. Behandeln Sie den Bildschirm mit derselben
Sorgfalt wie vorher.

## Was den Browser verlässt

Nichts außer den Anfragen an die eigene API des Pakets (`mascot/me/prefs`, die persönlichen Einstellungen). Es gibt keine
Telemetrie, keine Anfrage an Dritte und keine Auswertung dessen, was Personen tun.

## Was gespeichert wird

- **Persönliche Einstellungen** in der Tabelle `admin_mascot_preferences`, für jede Person und jedes Panel: an oder aus,
  Ruhemodus, Pause, die Zeit von „Nicht stören“, die Ecke, die Größe, das Charakterprofil (die Spalte `personality`), die
  abgeschalteten Reaktionen und die einmaligen Hinweise, die bereits gezeigt wurden. Nichts darüber, was die Person
  getan hat.
- **Globale Einstellungen** in `admin_settings`, in der Gruppe `mascot`.
- **Der Speicher des Browsers** (zwei Schlüssel, siehe [Konfiguration](configuration.md#was-der-browser-speichert)): die
  Zeit der letzten Begrüßung, damit das Maskottchen nicht innerhalb von acht Stunden erneut begrüßt, und die
  Entscheidungen, die der Server nicht speichern konnte. Nichts darüber, was die Person getan hat.

Nach einer Abmeldung verwirft das Skript die Einstellungen und die Menüeinträge der Person, die gegangen ist, damit sie
nicht zur nächsten gelangen.

## Strikte Content Security Policy

Das Maskottchen braucht kein `unsafe-eval`, kein `wasm-unsafe-eval` und keine Inline-Skripte. Der Loader ist das einzige
Skript, das die Shell ausgibt, und er lädt die Runtime vom selben Origin mit einem dynamischen `import()`, was
`script-src 'self'` erlaubt. Siehe [Konfiguration](configuration.md#content-security-policy).

## Autorisierung auf dem Server

Die Einstellungsseite und die persönliche API prüfen die Berechtigungen auf dem Server. Persönliche Einstellungen
gehören ihrer Besitzerin oder ihrem Besitzer. Die Anfragen an die API sind mit dem Schlüssel `throttle` ratenbegrenzt.

## Projekteinträge im Menü

Die Einträge, die Ihr Projekt dem Menü hinzufügt, reisen im Quelltext der Seite, enthalten also eine Beschriftung, eine
Adresse und eine ID, nichts Geheimes. Wer nicht angemeldet ist, erhält sie nicht. Wenn eine Person einen Eintrag wählt,
der ein Ereignis ist, sendet das Maskottchen nur die ID des Eintrags an die Seite und sonst nichts. Siehe
[Projekteinträge im Menü](project-menu.md).

## Audit

Eine Änderung der Einstellungen des Panels wird in das Audit-Log des Panels geschrieben, mit der Angabe, wer sie
vorgenommen hat, und den Werten davor und danach (das Ereignis `mascot.settings.updated`).

## Packs, Hilfe und Sprachmodelle (spätere Versionen)

Diese kommen in späteren Releases. Die folgenden Regeln sind der Entwurf, nach dem sie gebaut werden.

- **Ein Pack kann keinen Code ausführen** (1.2). Das Manifest hat kein Feld für Code. Der Server prüft das Manifest und
  die Limits, entfernt alles, was nicht auf der Liste erlaubter SVG-Tags und -Attribute steht, und prüft das CSS. Die
  Stile eines Packs wirken nur innerhalb eines Shadow Root, und Phrasen werden als Text angezeigt, nie als HTML. Bis dahin
  ist die einzige Figur die eingebaute.
- **Support** (1.3): ein Link, eine E-Mail-Adresse oder ein Webhook, die Sie festlegen. Der Kontext (die Route, die
  Version des Panels, die Sprache) wird nur mit Zustimmung der Person angehängt und vor dem Senden angezeigt.
- **Sprachmodell** (1.4): Antworten über `laravel-llm`, nur auf eine ausdrückliche Frage und auf Grundlage der
  Dokumentation. Datensätze, die die Person nicht sehen darf, gelangen nicht in die Anfrage. Ein Cloud-Anbieter wird
  erst verwendet, wenn ein Administrator es erlaubt.

## Eine Schwachstelle melden

Bitte melden Sie Schwachstellen vertraulich, siehe [SECURITY.md](../../SECURITY.md).

## Siehe auch

- [Konzepte](concepts.md)
- [Konfiguration](configuration.md)
- [Warum Ereignisse keine Werte tragen, auf Russisch](../adr/ADR-004-events-without-values.md)
