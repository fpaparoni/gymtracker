# GymTracker: guide for AI agents

Offline-first PWA to track gym workouts. The full specification is in `SPEC.md` (functional source of truth).

## Language policy
- **Everything in the repository is written in English**: code comments, docs (README, SPEC, this file), commit messages, changelog, release notes, issue/PR text.
- The only non-English content is localized UI text. Until i18n ships (v1.1.0, SPEC section 6) the UI strings are Italian; once it ships, no user-visible string may be hardcoded in a component: use `t('key')` and add the key to all four locales (`en`, `it`, `fr`, `es`), with `en` as the source.
- Commit messages: English, imperative mood, short subject line (e.g. "Add language selector").

## Commands
- `npm run dev`: development
- `npm test`: unit tests (Vitest + fake-indexeddb)
- `npm run build`: typecheck + build into `dist/`
- Before calling work done, `npm test && npm run build` must pass.

## Architecture
- `src/db/`: Dexie (IndexedDB). **All writes go through `src/db/repo.ts`**; never call `db.*.put/add` from the UI.
- `src/lib/stats.ts`: pure Report logic (tested).
- `src/features/{days,session,report,settings}`: one folder per tab/area.
- `src/components/`: shared UI (Modal, Confirm, Toast, ValueStepper, forms, Splash).
- Routing: `HashRouter` (works on static hosting in a subfolder). Do not switch to BrowserRouter.

## Rules not to break
- Report history comes from **snapshots** in `SessionItem`, never from the current `Exercise` values. Deleting/renaming exercises or days must not alter history.
- Changing a value during a session updates both the snapshot and `Exercise.value`.
- Only one `in_progress` session at a time.
- No network at runtime, no tracking: data stays on the device.
- Backup format: `{ app: 'GymTracker', schemaVersion: 1, ... }`. If you change the Dexie schema, add a new `version()` with a migration and update export/import.
- Touch targets >= 44 px; respect iOS safe areas.
- Numeric inputs accept both comma and dot (`parseNum` in `src/lib/util.ts`).

## Releases
- Semantic Versioning. For each release: bump `version` in `package.json`, update `CHANGELOG.md` (move items from Unreleased), create an annotated git tag `vX.Y.Z`, and optionally a GitHub release with English notes.
- Do not hardcode the version in the UI; read it from `package.json`.

## Deploy
Push to `main` -> GitHub Actions (`.github/workflows/deploy.yml`) runs tests + build and publishes to GitHub Pages: https://fpaparoni.github.io/gymtracker/
Vite `base` is `./`. Do not commit `dist/` or `node_modules/`.
