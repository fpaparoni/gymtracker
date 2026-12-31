# GymTracker: guide for AI agents

Offline-first PWA to track gym workouts. The full specification is in `SPEC.md` (functional source of truth).

## Language policy
- **Everything in the repository is written in English**: code comments, docs (README, SPEC, this file), commit messages, changelog, release notes, issue/PR text.
- The only non-English content is localized UI text in `src/locales/`. No user-visible string may be hardcoded in a component (this includes `aria-label`s, toasts, placeholders and error messages): use `t('key')`.
- When adding a string, add the key to `en.ts` first, then to `it.ts`, `fr.ts` and `es.ts` (a missing key is a compile error; `npm test` also checks key and placeholder parity). Plurals use `_one` / `_other` keys.
- Use `fmt`, `fmtDate`, `fmtDateFull` from `src/lib/util.ts` for numbers and dates so they follow the active language. `parseNum` must keep accepting both comma and dot.
- User content (day and exercise names) is never translated.
- Commit messages: English, imperative mood, short subject line (e.g. "Add language selector").

## Commands
- `npm run dev`: development
- `npm test`: unit tests (Vitest + fake-indexeddb)
- `npm run build`: typecheck + build into `dist/`
- Before calling work done, `npm test && npm run build` must pass.

## Architecture
- `src/db/`: Dexie (IndexedDB). **All writes go through `src/db/repo.ts`**; never call `db.*.put/add` from the UI.
- `src/lib/stats.ts`: pure Report logic (tested).
- `src/lib/i18n.ts`: language detection, preference (`localStorage`) and i18next setup; `src/locales/`: one typed file per language.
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
- The version shown in the UI is read from `package.json` (`__APP_VERSION__`); never hardcode it.

## Deploy
Push to `main` -> GitHub Actions (`.github/workflows/deploy.yml`) runs tests + build and publishes to GitHub Pages: https://fpaparoni.github.io/gymtracker/
Vite `base` is `./`. Do not commit `dist/` or `node_modules/`.
