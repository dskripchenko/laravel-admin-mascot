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
| 1.3 | Help: hints for screens, search in the documentation, a link to your support, pointing at elements. German and Chinese interface | planned |
| 1.4 | Answers of a language model through `laravel-llm`, on an explicit question | planned |
| 1.5 | Optional adapters for Rive and Lottie, seasonal looks | planned |

The reactions to notifications and to the mood of the system, the menu items of the companion packages and the preview of
a pack on the settings page were planned for 1.2 and move to a later release, which this page will name when it is
planned. The core release 1.85 they needed is out. The reactions to notifications and to the mood of the system and the
guide for the authors of companion packages are already written and wait for that release.

The panel core got the frontend extension API in the release `1.83.0` (2026-12-29), the working page of a settings
group in `1.84.0` and the API controllers of plugins in `1.85.0` (2026-12-30). The mascot needs all three, so it needs
`dskripchenko/laravel-admin` ^1.85.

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
