---
title: Roadmap
audience: developer
status: draft
locale: en
---

# Roadmap

> **Draft.** The package is in the design phase. None of the package versions below is released. This page follows the working roadmap in
> Russian, [docs/internal/roadmap.md](../internal/roadmap.md), which also holds the exit criteria and the risks.

Versions before 1.0 are `0.x`.

| Version | What it brings | Status |
| --- | --- | --- |
| Before 0.1 | The requirements are approved. The panel core gets the frontend extension API in the release `1.83.0` (released on 2026-12-29). A prototype of the character and of the runtime. The artwork of the built-in character | design phase |
| 0.1 | The package, the global and the personal settings, the built-in pack `ball`, the reactions that are required, the menu, the bubble, English and Russian, the documentation | planned |
| 0.2 | The pack format v1, the cleaning of SVG and CSS, `php artisan mascot:validate`, packs from Composer packages, the guide for authors, dragging and snapping to the corners | planned |
| 0.3 | Help: hints for screens, search in the documentation, a link to your support, pointing at elements. German and Chinese interface | planned |
| 0.4 | Answers of a language model through `laravel-llm`, on an explicit question | planned |
| 0.5 | Optional adapters for Rive and Lottie, seasonal looks | planned |

## Not planned in 0.x

- Uploading a pack through the panel.
- Sound and voice.
- Achievements and points.
- Analytics of what people do.
- 3D and heavy animation runtimes in the package.
- Hosts without `laravel-admin`.

## See also

- [Getting started](getting-started.md)
- [Requirements, in Russian](../internal/requirements.md)
