---
title: Roadmap
audience: developer
status: stable
locale: en
---

# Roadmap

This page follows the working roadmap in Russian, [docs/internal/roadmap.md](../internal/roadmap.md), which also
holds the exit criteria and the risks. The package starts at 1.0, and the later features arrive in minor releases.

| Version | What it brings | Status |
| --- | --- | --- |
| 1.0 | The package, the global and the personal settings, the built-in pack `ball`, the required reactions, the menu with your items, the bubble, English and Russian, the documentation | released |
| 1.1 | A livelier character: small movements at rest, remarks in safe moments (while you wait, after a long sleep, when you click the mascot, when quiet mode is switched on), and a choice of profile (`plain`, `calm`, `lively`) with a ceiling set by the administrator. The default is `lively`. English and Russian phrases | released |
| 1.2 | Your own character: the pack format v1, the cleaning of SVG and CSS, `php artisan mascot:validate`, packs from Composer packages, the guide for authors, dragging and snapping to the corners | released |
| 1.3 | Signals of the companions: reactions to the notifications of the panel and to the mood of the system, the personal settings on the API of the panel, the guide for the authors of companion packages. Needs the core 1.85 | released |
| 1.4 | Help: a hint for the screen, the search of the panel, a link or a mail address of your support, pointing at elements. German and Chinese interface. Needs the core 1.86 | released |
| 1.5 | Answers of a language model through `laravel-llm`, on an explicit question and from your documentation and the wiki, and remarks about slow requests (the lens). Needs the core 1.87 | released |
| 1.6 | A replaceable renderer (the adapter for Lottie is a separate package, released as 0.1.0; Rive later), seasonal looks of the built-in character and small surprises on holidays | released |
| 1.7 | Personal notes with reminders, visible only to their author | released |

The preview of a pack on the settings page was planned for 1.2 and has no release yet: it needs a core field that shows a drawing.

The panel core got the frontend extension API in the release `1.83.0` (2026-12-29), the working page of a settings
group in `1.84.0`, the API controllers of plugins in `1.85.0` (2026-12-30) and the search that a plugin can open in
`1.86.0` (2026-12-31). The mascot needs all four. Release 1.5 also needs the field `timing` of the event `request:end`, which the lens reads, in
`1.87.0` (2026-12-31), so it needs `dskripchenko/laravel-admin` ^1.87.

## Not planned

- Uploading a pack through the panel.
- Sound and voice.
- Achievements and points.
- Analytics of what people do.
- 3D and heavy animation runtimes in the package.
- Hosts without `laravel-admin`.

## See also

- [Getting started](getting-started.md)
- [Requirements, in Russian](../internal/requirements.md)
