Before any work, read `../laravel-standards/AGENTS.md` (in the forge workspace
the standards sit next to this repository) and follow it together with the
passport and the notes below. When this package depends on
`dskripchenko/laravel-standards` through Composer, replace this paragraph with
the import line from `templates/claude-import.md`.

## Passport

| Fact | Value |
| --- | --- |
| Standards | `dskripchenko/laravel-standards` @ 1.0.0 |
| AI agents | Droid (Factory), recorded in [docs/internal/agent-compatibility.md](docs/internal/agent-compatibility.md). Confirmation by the owner is pending |
| Shape | None of the four application shapes. A published package: `PKG-01`, `docs/packages.md` |
| PHP / Laravel | PHP ^8.2 (CI 8.2 to 8.5), Laravel 11, 12, 13, `dskripchenko/laravel-admin` ^1.83 (planned release with the frontend extension API) |
| Database | PostgreSQL 18 in tests and CI, no SQLite (`STACK-03`, `DB-01`) |
| Formatter | `pint`, preset `laravel` with `declare_strict_types` (`pint.json`) |
| Line length in old files | 120 |
| Tests | `pest` for PHP, `vitest` for the frontend runtime |
| Coverage | `TEST-01`: 80% of PHP, 70% of frontend logic |
| End-to-end | Python (`E2E-01`). The package has no site, so the scenarios live in the demo repository; the folder is decided at roadmap phase P3 |
| Tracker key | none |
| Branches | `feature/<slug>`, `design/<slug>` for design changes (`GIT-02`) |
| Docs language | Public README and `docs/en` in English, the Russian translation in `docs/ru` and `docs/ru/README.md` (`LANG-01`). Internal notes in `docs/internal`, requirements and ADR in Russian |
| ADR folder | `docs/adr` |
| Check commands | Now (docs only): relative links, the page headers and the en/ru parity are checked by hand. From P1: `vendor/bin/pint --test`, `vendor/bin/phpstan analyse`, `vendor/bin/pest`, `vue-tsc --noEmit`, `eslint`, `vitest run`, `composer audit`, `npm audit` |
| Prototype checks | `npx tsc --noEmit`, `npx eslint resources/ts`, `npx vitest run` (DOM tests run in happy-dom), `npm run build`, `npm audit`, and Pint through the demo (`../demo-mascot/vendor/bin/pint --test --config pint.json src config resources/lang`), because the package has no PHP dev dependencies yet. `phpstan` and `pest` are not set up |

## Project notes

- **Status: design phase, with one exception.** The requirements are still a draft. On the owner's direct
  instruction of 2026-12-29 a local P1 prototype is written on `feature/p1-prototype`. Add no further code,
  workflows or dependencies beyond that prototype until the owner approves `docs/internal/requirements.md` (its
  status line). Nothing from that branch is published.
- **Prototype.** `docs/internal/prototype-p1.md` says what runs, how to start the local stand, what was checked
  and what is not done.
- **Where things are.** `docs/internal/README.md` is the index. Decisions are
  in `docs/adr`. Open questions are in section 14 of the requirements. The
  interactive scenarios of 0.1 and the `data-testid` catalogue are in
  `docs/internal/scenarios.md`; change a requirement and its scenarios together.
- **Docs layout.** It follows `laravel-admin` (`../core/docs/README.md`): English pages in `docs/en`, the same
  paths in `docs/ru` with `translated_from` and `translated_at` in the header, working notes in `docs/internal`.
  A user page is `status: draft` while no code stands behind it. Change an English page and its Russian copy in
  the same change (`DOC-01`).
- **Requirement ids** (`PRS-01`, `BHV-03`, `EXT-02`) belong to this project.
  They are not rule codes of the standards (`CORE-01`, `PKG-01`). Cite both
  kinds by their full code.
- **Facts and assumptions.** In the design documents a statement about
  `laravel-admin` is marked as checked in its code (with the path) or as an
  assumption. Keep that distinction when you edit.
- **Artwork.** Do not take character artwork from marketplaces or other
  projects. The built-in character is original work, and the license of every
  pack is recorded in its manifest.
- **The mascot never sees values.** It receives event types only (`ADR-004`).
  Do not add an event that carries typed text, a query, a record or a toast
  message.
