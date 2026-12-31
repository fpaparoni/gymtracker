# GymTracker — Functional and Technical Specification

> This document is meant to be given as input to an AI developer. Implement everything described here; where something is ambiguous, pick the simplest solution and note it in `DECISIONS.md`.
>
> **Status:** v1.1.0 is released: the UI is available in English, Italian, French and Spanish (section 6).

## 1. Goal

GymTracker is a personal gym workout tracker, single user, with **no account, no backend and no cloud**. All data stays on the device.

Concepts:
- **Day** (e.g. "Day 1 – Legs", "Day 2 – Weights"): an ordered container of exercises.
- **Exercise**: a **free text** (e.g. "Leg press 4x10") plus a **numeric value** that can be changed over time (e.g. 80 = kg).
- **Session**: one real execution of a day, in which exercises are checked off one after the other.

Three areas (bottom tab bar):
1. **Workouts**: view/add/edit/delete days and exercises (CRUD).
2. **Run**: day execution mode (checklist).
3. **Report**: progress of exercise values over time, filterable by day.

## 2. Platform and distribution (decision already made)

**PWA (Progressive Web App)**, installable on Android and iPhone **without any app store**.

- Stack: **React + TypeScript + Vite**, `vite-plugin-pwa` (service worker + manifest), **Dexie.js** (IndexedDB) for persistence, **Recharts** for charts, **React Router** (`HashRouter`), **Tailwind CSS** for styling. No heavy UI libraries.
- Offline-first: after the first load it must work fully offline.
- Free static hosting (GitHub Pages / Cloudflare Pages / Netlify). HTTPS is required.
- Installation:
  - **Android (Chrome)**: menu → "Install app" / "Add to Home screen".
  - **iPhone (Safari)**: Share → "Add to Home Screen" (must be done from Safari; the installed app is exempt from the 7-day storage eviction).
- Manifest: `name: "GymTracker"`, `display: "standalone"`, `orientation: "portrait"`, 192/512 icons + maskable + 180 `apple-touch-icon`, coherent `theme_color` and `background_color`.
- Ask for `navigator.storage.persist()` on first launch.
- The README documents deploy and installation for Android/iOS.

*(Discarded alternative: React Native/Expo. On iPhone without the App Store it requires a paid Apple Developer account or re-signing every 7 days.)*

## 3. Data model (IndexedDB via Dexie)

```ts
Day {
  id: string (uuid)
  name: string            // "Day 1 – Legs"
  order: number           // position in the list
  createdAt: number       // epoch ms
}

Exercise {
  id: string (uuid)
  dayId: string           // FK -> Day
  text: string            // free text, non-empty
  value: number           // current value (decimals allowed, >= 0)
  unit?: string           // optional free text ("kg", "min", "reps")
  step: number            // +/- increment, default 1
  order: number
  createdAt: number
}

Session {
  id: string (uuid)
  dayId: string
  dayNameSnapshot: string // day name at execution time
  startedAt: number
  endedAt?: number
  status: "in_progress" | "completed" | "abandoned"
}

SessionItem {
  id: string (uuid)
  sessionId: string
  exerciseId: string      // links the history to the same exercise
  textSnapshot: string
  valueSnapshot: number   // value actually used in that session
  unitSnapshot?: string
  stepSnapshot: number
  done: boolean
  doneAt?: number
  order: number
}
```

Rules:
- **The Report history is derived from `SessionItem` snapshots**, never from the current exercise values: editing or deleting exercises/days must not alter history.
- If an exercise is deleted, its `SessionItem`s stay (history is preserved). If a day is deleted, its `Session`/`SessionItem` rows stay too; in the Report it appears under its `dayNameSnapshot`.
- Renaming an exercise keeps the same `exerciseId`, so its time series continues.
- Deletion always asks for **confirmation**; days/exercises also offer "Undo" (toast, ~5 s).
- Only one session can be `in_progress` at a time.

## 4. Screens and behavior

### 4.1 "Workouts" tab

**Day list**
- One card per day: name, number of exercises, date of the last completed session (if any).
- "+" button (FAB) → create day (name only).
- Reordering via "Move up/down" in the ⋯ menu (drag & drop is out of scope for v1).
- Tap the card → day detail. "⋯" menu: rename, duplicate, delete.
- "▶ Start" button directly on the card (see 4.2).

**Day detail**
- Title (editable), ordered list of exercises: text + value + unit.
- For each exercise: **−** and **+** buttons to change the value on the spot (step configurable per exercise, default 1; e.g. 2.5 for kg), and tap on the value to type it with a numeric keypad.
- "+ Add exercise" → form: text (multiline, required), initial value (default 0), unit (optional), step (optional, default 1).
- Edit/delete exercise and reorder via the ⋯ menu.
- Big "▶ Start day" button.

### 4.2 "Run" tab (execution mode)

**Selection**: list of days; if a session is `in_progress`, show it on top with "Resume". Only one active session at a time.

**Start**: creates a `Session` + `SessionItem`s by copying (snapshot) the day's current exercises, in order.

**Session screen**:
- Header: day name, elapsed-time stopwatch, progress bar "3/7".
- Checklist: each row has a large checkbox (touch target ≥ 48 px), the text, and the value with **− / +** to adjust it during the session.
- Checking an exercise: `done = true`, `doneAt = now`, haptic feedback (`navigator.vibrate` where supported), dimmed/struck-through row. The row stays in place. Can be unchecked.
- **Changing the value during the session** updates `valueSnapshot` **and** the current `value` of the `Exercise`, so next time the user starts from the new value.
- The screen must not turn off during the session (Screen Wake Lock API, if available).
- The session survives closing the app/refresh (state in IndexedDB).
- "Finish" button:
  - if all items are checked → `completed` with a summary screen (duration, completed exercises, values increased since last time);
  - if some are unchecked → confirmation ("Finish anyway?") → `completed` (unchecked items stay `done=false`);
  - "Abandon" → `abandoned` (not counted in the Report).

### 4.3 "Report" tab

- **Day filter**: chips "All" + one per day (based on `dayId`, showing the current name or the snapshot if the day was deleted).
- **Period filter**: 1 month / 3 months / 1 year / All.
- Consider only `completed` sessions and only `SessionItem`s with `done = true`.
- **Exercise list** for the selected day; each card shows: name, current value, change from the first value (e.g. "+15 kg, +23%"), a **line chart** of value vs. date (one point per session), min/max.
- Tap a card → expanded view with a larger chart, touch tooltip and a table of sessions (date, value).
- Top summary: number of sessions in the period, sessions per week, streak (consecutive weeks with ≥ 1 session).
- Clear empty state when there is no data ("Complete your first session to see your progress").
- With "All" days selected: group exercises by day.

### 4.4 Settings (gear icon in the header)
- **Export data** (JSON, file download / Web Share API) and **Import data** (with confirmation: replaces everything). Essential as a backup, since data lives only on the device. The JSON includes `app: "GymTracker"` and `schemaVersion`.
- Theme: light / dark / system.
- Language (see section 6).
- "Delete all data" (double confirmation).
- App version, read from `package.json` (not hardcoded).
- Show the date of the last backup.

## 5. UX / Design

- **Mobile-first**, portrait, usable with one hand; bottom tab bar with 3 items (Workouts, Run, Report); respect `safe-area-inset` (iPhone notch).
- Light and dark theme; dark by default if the system requests it. Sober tone, one accent color ("aura": indigo/violet).
- Animated logo splash on launch for 3 seconds (tap to skip); static logo when `prefers-reduced-motion` is set.
- Accessibility: AA contrast, touch targets ≥ 44–48 px, ARIA labels on icon buttons.
- Numeric inputs: `inputmode="decimal"`; accept both comma and dot as decimal separator.
- No heavy animations; short transitions (< 200 ms).

## 6. Internationalization (i18n) — implemented in v1.1.0

### 6.1 Supported languages
- **English (`en`)**, **Italian (`it`)**, **French (`fr`)**, **Spanish (`es`)**.
- English is the source language and the fallback: any missing key or unsupported device language falls back to `en`.
- Right-to-left languages are out of scope.

### 6.2 Language selection
- **Default = device language.** On first launch, read `navigator.languages` in order and pick the first whose primary subtag (`it-IT` → `it`) is supported; otherwise `en`. The same PWA installation adapts by itself; there is no per-language build.
- **Manual override** in Settings: a selector with "Automatic (device language)", then each language by its **native name** (English, Italiano, Français, Español), so it is readable whatever the current language.
- The choice is stored in `localStorage` (same try/catch pattern as the theme). With "Automatic" the app keeps following the device language (re-evaluated on each launch and on the `languagechange` event).
- Switching language applies **immediately**, without reload, and updates `<html lang>`.

### 6.3 Implementation
- Library: **`i18next` + `react-i18next`**, with locale files `src/locales/{en,it,fr,es}.ts` bundled with the app (they are small; no network at runtime).
- **No hardcoded user-visible string** in components: everything goes through `t('key')`. This includes `aria-label`s, toasts, confirmation dialogs, placeholders and empty states.
- `en.ts` is the source of truth and defines the key type; the other locales must be typed against it so that a missing key is a **compile error**.
- **Plurals** use i18next plural rules (e.g. "1 exercise" / "2 exercises"). Note that French treats 0 as singular.
- **Dates, numbers and durations** are formatted with `Intl` using the active locale (replace the fixed `it-IT` currently used). The displayed decimal separator follows the locale; **parsing keeps accepting both comma and dot**.
- The `<title>` and the PWA manifest `name` are **not** localized: the app name "GymTracker" is the same everywhere. The manifest `description` stays in English.
- **User content is never translated**: day names, exercise texts and units are stored exactly as typed.
- Technical output stays language-neutral: backup file name `gymtracker-backup-YYYY-MM-DD.json` and the JSON format do not depend on the language.
- The backup/import format and the database schema are **unchanged** by this feature (`schemaVersion` stays 1, no Dexie migration).

### 6.4 Tests
- Unit test: every locale has exactly the same keys as `en` and valid plural forms.
- Unit test: language detection (`it-IT` → `it`, `pt-BR` → `en`, `fr` first in a list `['pt','fr']` → `fr`, manual override beats automatic).
- Unit test: locale-aware formatting helpers (date, number, duration).

### 6.5 Acceptance criteria

*Verified in desktop Chromium with emulated device languages (it, fr, es, pt) and by unit tests; not yet verified on real phones.*
- [x] On a phone set to Italian/French/Spanish, a fresh install starts in that language; with any other language it starts in English.
- [x] Settings → Language offers Automatic, English, Italiano, Français, Español, and applies the choice immediately and persistently.
- [x] Choosing "Automatic" again returns to following the device language.
- [x] No screen, dialog, toast or accessibility label shows a string in the wrong language or a raw key.
- [x] Plurals are correct in all four languages (e.g. "0/1/2 exercises").
- [x] Dates and the decimal separator follow the selected language; typing `2,5` or `2.5` always works.
- [x] Day and exercise names typed by the user are not altered when the language changes.
- [x] An export made in one language imports correctly in any other.

## 7. Non-functional requirements

- Works 100% offline; no network calls at runtime, no tracking/analytics.
- Start-up < 2 s on a mid-range phone; small initial bundle (code-split the Report page/charts).
- Robust persistence: all writes are transactional; no data loss on abrupt closing.
- Schema migrations via Dexie versioning.
- Strict TypeScript; folder structure: `src/db`, `src/features/{days,session,report,settings}`, `src/components`, `src/lib`, `src/locales`.
- Unit tests (Vitest) for: session snapshot logic, report statistics, export/import. A Playwright E2E smoke test of the flow (create day → add exercise → start → check → finish → see report) is planned but **not yet implemented**.

## 8. Out of scope (for now)

Accounts/login, cloud sync, social sharing, rest timers between sets, predefined exercise library, push notifications, multiple users, drag & drop reordering, right-to-left languages, languages beyond the four above. (Possible evolutions: rest timer, per-session notes, structured sets×reps, sync, more languages.)

## 9. Acceptance criteria (v1.0.0)

- [x] Days can be created, renamed, reordered, duplicated and deleted; same for the exercises inside them.
- [x] An exercise value can be increased/decreased with +/− and typed from the keyboard.
- [x] Starting a day shows the checklist; exercises can be checked; closing and reopening the app does not lose the session.
- [x] Changing a value during a session also updates it in the day.
- [x] After ≥ 2 completed sessions the Report shows the per-exercise chart; the day filter works.
- [x] Deleting an exercise/day does not delete the history in the Report.
- [x] Export → delete data → Import restores everything identically.
- [ ] The app installs from the Home Screen on Android (Chrome) and iPhone (Safari) and works in airplane mode (to be verified on real devices).
