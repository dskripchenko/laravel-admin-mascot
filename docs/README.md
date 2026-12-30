# Documentation

English is the default. Every user-facing document lives under a language directory with a mirrored path, so
`docs/en/packs.md` and `docs/ru/packs.md` are the same page in two languages.

- [English](en/getting-started.md) · [Русский](ru/README.md)

## Layout

| Path | What lives there |
| --- | --- |
| `en/` `ru/` | User-facing documentation, one directory per language |
| `internal/` | Working documents: the vision, the requirements, the reaction catalogue, the interactive scenarios of version 1.0, the architecture, what the panel core has to change, the pack format, the research, the roadmap and the plan. Written in Russian and not translated: they are for whoever builds the package, and they change too often to keep two copies honest. |
| `adr/` | Architecture decision records, in Russian. One decision per file. |

## Page header

Every page under `en/` and `ru/` starts with a short header:

| Field | Meaning |
| --- | --- |
| `title` | The page title |
| `audience` | Who reads the page. Today always `developer` |
| `status` | `draft`: the page describes planned behaviour, there is no code behind it yet. `stable`: the page describes what the release does and was checked against the code |
| `locale` | `en` or `ru` |
| `translated_from`, `translated_at` | In Russian pages: the English page they were translated from, and the date |

When an English page changes, change its Russian copy in the same change.

## Coverage

This table is the honest state, not a plan:

| Section | en | ru | de | zh |
| :--- | :-: | :-: | :-: | :-: |
| getting-started, concepts, configuration, project-menu, privacy, roadmap, glossary | ✅ stable | ✅ stable | planned | planned |
| packs (the format is planned for 1.1) | ✅ draft | ✅ draft | planned | planned |

German and Chinese pages will follow together with the interface languages of the mascot. The panel itself is
documented in four languages, the mascot starts with two.
