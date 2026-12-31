# GymTracker

A gym workout tracker (PWA, offline-first, data stays on your device). Full specification in [`SPEC.md`](SPEC.md).

## Development
```
npm install
npm run dev        # development server
npm test           # unit tests
npm run build      # typecheck + production build in dist/
npm run preview    # serve dist/
```
Stack: React + TypeScript + Vite, Tailwind, Dexie (IndexedDB), Recharts, vite-plugin-pwa. Routing uses `HashRouter`, so it works on any static host, even in a subfolder.

## Deploy (HTTPS required)
- **GitHub Pages**: push to `main`; the included workflow (`.github/workflows/deploy.yml`) runs tests, builds and publishes. In the repository settings, Pages → Source must be "GitHub Actions".
- **Cloudflare Pages / Netlify**: build command `npm run build`, output directory `dist`.

Live: https://fpaparoni.github.io/gymtracker/

## Install on your phone
- **Android (Chrome)**: open the URL → ⋮ menu → "Install app".
- **iPhone (Safari, required)**: open the URL → Share → "Add to Home Screen".

## Backup
Settings → Export data (JSON). Import restores it. Data never leaves the device, so export a backup from time to time.

## Notes
- Reordering uses "Move up/down" in the ⋯ menu (no drag & drop in v1).
- Wake Lock and vibration depend on browser support (vibration does not exist on iOS).
- The UI is available in English, Italian, French and Spanish. It starts in the device language (English if unsupported) and can be changed in Settings → Language (see SPEC section 6).

## Project conventions
- Everything in this repository (code comments, docs, commit messages, changelog, release notes) is written in **English**. The only exception is the localized UI text in `src/locales/`.
- Versioning follows [Semantic Versioning](https://semver.org/); changes are listed in [`CHANGELOG.md`](CHANGELOG.md).
