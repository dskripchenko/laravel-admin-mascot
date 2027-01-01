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
| PHP / Laravel | PHP ^8.2 (CI 8.2 to 8.5), Laravel 11, 12, 13, `dskripchenko/laravel-admin` ^1.87 (the release with the frontend extension API, the working settings page, the API controllers of plugins, `ctx.search.open()` and `timing` in `request:end`) |
| Database | PostgreSQL 18 in tests and CI, no SQLite (`STACK-03`, `DB-01`) |
| Formatter | `pint`, preset `laravel` with `declare_strict_types` (`pint.json`) |
| Line length in old files | 120 |
| Tests | `pest` for PHP (PostgreSQL), `vitest` for the frontend runtime (DOM tests run in happy-dom) |
| Coverage | `TEST-01`: 80% of PHP, 70% of frontend logic |
| End-to-end | Python (`E2E-01`). The package has no site, so the scenarios live in the demo repository; the folder is decided when the scenarios move out of the manual stand |
| Tracker key | none |
| Branches | `feature/<slug>`, `design/<slug>` for design changes (`GIT-02`) |
| Docs language | Public README and `docs/en` in English, translations in `docs/ru`, `docs/de` and `docs/zh`, each with its own `README.md` (`LANG-01`). Internal notes in `docs/internal`, requirements and ADR in Russian |
| ADR folder | `docs/adr` |
| Check commands | PHP: `vendor/bin/pint --test`, `vendor/bin/phpstan analyse --memory-limit=1G` (level max), `vendor/bin/pest` (needs PostgreSQL 18, see `phpunit.xml.dist`), `composer audit`. Frontend: `npx tsc --noEmit`, `npx eslint resources/ts`, `npm run coverage` (threshold 70%), `npm run build` and `npm run check:size`, `npm audit`. The CI runs all of them (`.github/workflows/ci.yml`) and fails when `public/` is not rebuilt |

## Project notes

- **Status.** Release `1.0.0` was published on 2026-12-30 (tag `v1.0.0`, GitHub Release, Packagist). The requirements
  are approved (`docs/internal/requirements.md`, 2026-12-30). Release `1.1.0` (the character) was published on 2026-12-30 (tag `v1.1.0`, GitHub Release, Packagist), and the core patch `1.84.1` (`EXT-14`) is out. Release `1.2.0` (your own character: the pack format v1, `mascot:validate`, choosing a pack, dragging, `PRS-07`) was published on 2026-12-30 (tag `v1.2.0`, GitHub Release, Packagist). The core `1.85.0` is out. The signals of the companions (`EXT-12`, the reactions to notifications and to the mood of the system `BHV-09` and `BHV-10`, the guide for the authors of companion packages `PRS-12`) were merged into `main` by PR #12 and went out as release `1.3.0` on 2026-12-31 (tag `v1.3.0`, GitHub Release, Packagist). Release `1.4.0` (help: hints of a screen, the card and the ring, search through the palette of the core, contact support, German and Chinese interface, the old `mascot/me/prefs` routes removed) was merged into `main` by PR #17 and published on 2026-12-31 (tag `v1.4.0`, GitHub Release, Packagist); it needs the core `1.86.0` and works with the wiki `0.2.0` (both released on 2026-12-31). The pack preview is still open and has no release number. Open: the manual check in Firefox, Safari and Edge
  (`CMP-04`). `ADR-004` was accepted by the owner on 2026-12-30, `ADR-007` (help) on 2026-12-31. Release `1.5.0` (answers of a language model through `laravel-llm`, the speed lens) was published on 2026-12-31 (tag `v1.5.0`, GitHub Release, Packagist). `ADR-008` (`docs/adr/ADR-008-llm-and-lens.md`) was accepted by the owner on 2026-12-31 with its assumptions. The code went into `design/1.5-llm-lens` by PR #22 and into `main` with the release pull request #23. It needs the core `1.87.0` (PR #168, release PR #169) and works with the wiki `0.3.0` (PR #6, release PR #7), both released on 2026-12-31. Release `1.6.0` (a replaceable renderer, seasonal looks and holiday surprises, with no adapter inside) went into `main` by PR #26 and was published on 2027-01-01 (tag `v1.6.0`, GitHub Release, Packagist) with the release pull request #27; `ADR-009` (`docs/adr/ADR-009-renderers-seasons.md`) is proposed and waits for the owner. Release `1.7.0` (personal notes with reminders) went into `main` by PR #31 and was published on 2027-01-01 (tag `v1.7.0`, GitHub Release, Packagist) with the release pull request #32; `ADR-010` is proposed and waits for the owner. It needs the migration `php artisan migrate` and `php artisan admin:publish` (three files). Patch `1.7.1` (the keyboard focus is a soft glow instead of a solid outline, `ACC-03`) went into `main` by PR #35 and was published on 2027-01-01 (tag `v1.7.1`, GitHub Release, Packagist) together with the UI kit `1.72.0` and the core `1.88.0`; it changes no requirement and needs no migration. Patch `1.7.2` (the commands of the settings screen are described in the API reference, and the pack address is documented as the one route outside the panel API) went into `main` by PR #37 and was published on 2027-01-01 (tag `v1.7.2`, GitHub Release, Packagist); it changes no requirement and needs no migration. The adapter for Lottie is a separate package, `dskripchenko/laravel-admin-mascot-lottie`, released as `0.1.0` on 2027-01-01 (tag `v0.1.0`, GitHub Release, Packagist; the owner submitted the repository on 2027-01-01 and the webhook of GitHub keeps it current). On 2026-12-31 the owner allowed the author to push branches, open pull requests, merge them after a green CI and publish versions (tag, GitHub Release, Packagist) without asking; an outside action beyond that, a new dependency other than `lottie-web`, a change of `ADR-004` or `SAF-03`, and anything irreversible or not ours still need a question.
- **Built files are committed.** `public/mascot.js`, `public/mascot-runtime.js` and `public/mascot-notes.js` come from
  `npm run build` (two passes of Vite). Change `resources/ts`, rebuild, commit all three. The package is installed without a frontend build.
- **Three files, one loader.** The panel's shell prints only the loader (`mascot.js`, imports types only, budget 2 KB
  gzip). The runtime loads on demand (budget 40 KB gzip, never raised silently). The notes module `mascot-notes.js`
  (budget 10 KB gzip) is fetched by the runtime only when the person opens the notes or a reminder waits, and it takes
  no value from the runtime: they share only the types of `resources/ts/notesKit.ts`, so that the build makes no common
  chunk. `scripts/check-size.mjs` requires exactly these three files in `public/`. Do not add a value import to the
  loader.
- **Dependencies.** The runtime has none. A new dependency, PHP or npm, needs the owner's decision (`CORE-08`).
- **Prototype.** `docs/internal/prototype-p1.md` keeps the history of the prototype and how to start the local stand
  in the demo.
- **Where things are.** `docs/internal/README.md` is the index. Decisions are
  in `docs/adr`. Open questions are in section 14 of the requirements. The
  interactive scenarios of 1.0 and the `data-testid` catalogue are in
  `docs/internal/scenarios.md`; change a requirement and its scenarios together. The plan for working with the
  companion packages (`health`, `pulse`, `jobs`, `wiki` and the others) and what the stand check found are in
  `docs/internal/companions.md`. The plan for the character (idle life, grumbling, the profiles `plain`, `calm` and
  `lively`, default `lively`) is in `docs/internal/personality.md` and `docs/adr/ADR-005-personality.md`, accepted by
  the owner on 2026-12-30.
- **Docs layout.** It follows `laravel-admin` (`../core/docs/README.md`): English pages in `docs/en`, the same
  paths in `docs/ru`, `docs/de` and `docs/zh` with `translated_from` and `translated_at` in the header, working notes
  in `docs/internal`. A user page is `status: draft` while no code stands behind it. Change an English page and its
  copies in Russian, German and Chinese in the same change (`DOC-01`).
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
