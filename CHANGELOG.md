# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] - 2026-12-31

### Added
- Multi-language UI: English, Italian, French and Spanish. The app starts in the device language (falling back to English) and follows it while set to "Automatic".
- Language selector in Settings (Automatic or a specific language, shown by native name); the change applies immediately and is remembered.
- Locale-aware dates and decimal separators; typing either `2,5` or `2.5` always works.
- Correct plural forms in all languages (including French, where 0 is singular).
- Unit tests for locale key/placeholder/plural parity, language detection and formatting.

### Changed
- All user-visible strings moved to typed locale files in `src/locales/` (`en` is the source; a missing key in another locale is a compile error).
- The app version shown in Settings is now read from `package.json`.
- Specification, README, `AGENTS.md`, code comments and test names are now written in English.
- Duplicated days get a localized "(copy)" suffix.

## [1.0.0] - 2026-12-31

### Added
- Days and exercises: create, rename, duplicate, reorder and delete, with undo; each exercise has free text, a numeric value, an optional unit and a configurable step.
- Run mode: checklist with stopwatch, progress bar, screen wake lock and session resume; editing a value during a session also updates the exercise.
- Session summary with duration and values increased since last time.
- Report: per-exercise line charts with day and period filters, change since first value, sessions per week and weekly streak.
- Settings: light/dark/system theme, JSON export/import, delete all data.
- Animated logo splash screen on launch (3 seconds, tap to skip, respects reduced motion).
- Installable PWA, fully offline, deployed on GitHub Pages.
