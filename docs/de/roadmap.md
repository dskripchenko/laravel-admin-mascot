---
title: Roadmap
audience: developer
status: stable
locale: de
translated_from: en/roadmap.md
translated_at: 2026-12-31
---

# Roadmap

Diese Seite folgt der Arbeits-Roadmap auf Russisch, [docs/internal/roadmap.md](../internal/roadmap.md), die auch die
Abschlusskriterien und die Risiken enthält. Das Paket beginnt bei 1.0, und die späteren Funktionen kommen in
Minor-Releases.

| Version | Was sie bringt | Status |
| --- | --- | --- |
| 1.0 | Das Paket, die globalen und die persönlichen Einstellungen, das eingebaute Pack `ball`, die verpflichtenden Reaktionen, das Menü mit Ihren Einträgen, die Sprechblase, Englisch und Russisch, die Dokumentation | veröffentlicht |
| 1.1 | Mehr Charakter: kleine Bewegungen im Ruhezustand, Brummen in sicheren Momenten (beim Warten, nach langem Schlaf, bei Klicks auf das Maskottchen und wenn der Ruhemodus eingeschaltet wird) und eine Wahl des Profils (`plain`, `calm`, `lively`) mit einer Obergrenze, die der Administrator festlegt. Standard ist `lively`. Phrasen auf Englisch und Russisch | veröffentlicht |
| 1.2 | Eine eigene Figur: das Pack-Format v1, die Bereinigung von SVG und CSS, `php artisan mascot:validate`, Packs aus Composer-Paketen, die Anleitung für Autoren, Ziehen und Einrasten an den Ecken | veröffentlicht |
| 1.3 | Signale der Begleitpakete: Reaktionen auf Benachrichtigungen des Panels und auf die Stimmung des Systems, die persönlichen Einstellungen auf der API des Panels, die Anleitung für die Autoren von Begleitpaketen. Braucht den Kern 1.85 | veröffentlicht |
| 1.4 | Hilfe: ein Hinweis zur Seite, die Suche des Panels, ein Link oder eine E-Mail-Adresse Ihres Supports, Zeigen auf Elemente. Deutsche und chinesische Oberfläche. Braucht den Kern 1.86 | veröffentlicht |
| 1.5 | Antworten eines Sprachmodells über `laravel-llm`, auf eine ausdrückliche Frage und aus Ihrer Dokumentation und dem Wiki, und Bemerkungen zu langsamen Anfragen (die Linse). Braucht den Kern 1.87 | veröffentlicht |
| 1.6 | Austauschbarer Renderer (der Adapter für Lottie ist ein eigenes Paket und als 0.1.0 veröffentlicht, Rive später), saisonale Looks der eingebauten Figur und kleine Überraschungen zu Feiertagen | veröffentlicht |
| 1.7 | Persönliche Notizen mit Erinnerungen, nur für den Autor sichtbar | veröffentlicht |

Die Vorschau eines Packs auf der Einstellungsseite war für 1.2 geplant und hat noch kein Release: Sie braucht ein Feld im Kern, das eine Zeichnung zeigt.

Der Panel-Kern erhielt die Frontend-Erweiterungs-API im Release `1.83.0` (2026-12-29) und die funktionierende Seite
einer Einstellungsgruppe in `1.84.0`, die API-Controller von Plugins in `1.85.0` (2026-12-30) und die Suche, die ein
Plugin öffnen kann, in `1.86.0` (2026-12-31). Das Maskottchen braucht alle vier. Das Release 1.5 braucht außerdem das Feld `timing` des Ereignisses `request:end`, das
die Linse liest, in `1.87.0` (2026-12-31), und damit `dskripchenko/laravel-admin` ^1.87.

## Nicht geplant

- Ein Pack über das Panel hochladen.
- Ton und Stimme.
- Erfolge und Punkte.
- Analyse dessen, was Personen tun.
- 3D und schwere Animations-Runtimes im Paket.
- Hosts ohne `laravel-admin`.

## Siehe auch

- [Erste Schritte](getting-started.md)
- [Anforderungen, auf Russisch](../internal/requirements.md)
