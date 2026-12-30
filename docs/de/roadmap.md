---
title: Roadmap
audience: developer
status: stable
locale: de
translated_from: en/roadmap.md
translated_at: 2026-12-30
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
| 1.3 | Hilfe: Hinweise für Screens, Suche in der Dokumentation, ein Link zu Ihrem Support, Zeigen auf Elemente. Deutsche und chinesische Oberfläche | geplant |
| 1.4 | Antworten eines Sprachmodells über `laravel-llm`, auf eine ausdrückliche Frage | geplant |
| 1.5 | Optionale Adapter für Rive und Lottie, saisonale Looks | geplant |

Die Reaktionen auf Benachrichtigungen und die Stimmung des Systems, die Menüeinträge der Begleitpakete und die Vorschau
eines Packs auf der Einstellungsseite waren für 1.2 geplant und wandern in ein späteres Release, das diese Seite nennt,
sobald es geplant ist. Das Kern-Release 1.85, das sie brauchten, ist erschienen. Die Reaktionen auf Benachrichtigungen
und die Stimmung des Systems sowie die Anleitung für die Autoren von Begleitpaketen sind schon geschrieben und warten
auf dieses Release.

Der Panel-Kern erhielt die Frontend-Erweiterungs-API im Release `1.83.0` (2026-12-29) und die funktionierende Seite
einer Einstellungsgruppe in `1.84.0` und die API-Controller von Plugins in `1.85.0` (2026-12-30). Das Maskottchen braucht
alle drei, deshalb braucht es `dskripchenko/laravel-admin` ^1.85.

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
