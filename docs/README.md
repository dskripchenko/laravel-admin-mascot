# Documentation

English is the default. Every user-facing document lives under a language directory with a mirrored path, so
`docs/en/packs.md`, `docs/ru/packs.md`, `docs/de/packs.md` and `docs/zh/packs.md` are the same page in four languages.

- [English](en/getting-started.md) · [Русский](ru/README.md) · [Deutsch](de/README.md) · [中文](zh/README.md)

## Layout

| Path | What lives there |
| --- | --- |
| `en/` `ru/` `de/` `zh/` | User-facing documentation, one directory per language. Besides the pages, each translation has a `README.md`, the translation of the README of the package |
| `internal/` | Working documents: the vision, the requirements, the reaction catalogue, the interactive scenarios of version 1.0, the architecture, what the panel core has to change, the pack format, the research, the roadmap and the plan. Written in Russian and not translated: they are for whoever builds the package, and they change too often to keep two copies honest. |
| `adr/` | Architecture decision records, in Russian. One decision per file. |

## Page header

Every page under `en/`, `ru/`, `de/` and `zh/` starts with a short header:

| Field | Meaning |
| --- | --- |
| `title` | The page title |
| `audience` | Who reads the page. Today always `developer` |
| `status` | `draft`: the page describes planned behaviour, there is no code behind it yet. `stable`: the page describes what the release does and was checked against the code |
| `locale` | `en`, `ru`, `de` or `zh` |
| `translated_from`, `translated_at` | In translated pages: the English page they were translated from, and the date |

When an English page changes, change its copies in Russian, German and Chinese in the same change.

## Coverage

This table is the honest state, not a plan:

| Section | en | ru | de | zh |
| :--- | :-: | :-: | :-: | :-: |
| getting-started, concepts, configuration, project-menu, help, privacy, roadmap, glossary | ✅ stable | ✅ stable | ✅ stable | ✅ stable |
| packs | ✅ stable | ✅ stable | ✅ stable | ✅ stable |
| notes | ✅ stable | ✅ stable | ✅ stable | ✅ stable |

All four languages cover the same pages, file for file, as the panel itself does. Since 1.4 the interface of the mascot
(the menu, the cards and the screen) speaks the same four languages. The remarks of the character are in English and
Russian only: the German and Chinese ones wait for a check by native speakers, see the [roadmap](en/roadmap.md).
