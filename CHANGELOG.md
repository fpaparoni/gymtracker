# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Planned
- Multi-language support (English, Italian, French, Spanish) with the device language as default and a manual override in Settings (target: 1.1.0). See SPEC section 6.

### Changed
- Specification, README, `AGENTS.md` and all project documentation are now written in English.
- Specification extended with an Internationalization section and its acceptance criteria.

## [1.0.0] - 2026-12-31

### Added
- Days and exercises: create, rename, duplicate, reorder and delete, with undo; each exercise has free text, a numeric value, an optional unit and a configurable step.
- Run mode: checklist with stopwatch, progress bar, screen wake lock and session resume; editing a value during a session also updates the exercise.
- Session summary with duration and values increased since last time.
- Report: per-exercise line charts with day and period filters, change since first value, sessions per week and weekly streak.
- Settings: light/dark/system theme, JSON export/import, delete all data.
- Animated logo splash screen on launch (3 seconds, tap to skip, respects reduced motion).
- Installable PWA, fully offline, deployed on GitHub Pages.
