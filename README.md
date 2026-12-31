# GymTracker

Tracker allenamenti (PWA, offline-first, dati solo sul dispositivo). Specifiche in `SPEC.md`.

## Sviluppo
```
npm install
npm run dev        # sviluppo
npm test           # test unitari
npm run build      # build in dist/
npm run preview    # serve dist/
```
Stack: React + TypeScript + Vite, Tailwind, Dexie (IndexedDB), Recharts, vite-plugin-pwa. Routing con HashRouter, quindi funziona su qualsiasi hosting statico, anche in sottocartella.

## Deploy (serve HTTPS)
- **GitHub Pages**: pusha su `main` di un repo GitHub e attiva Settings → Pages → Source: "GitHub Actions" (workflow già incluso).
- **Cloudflare Pages / Netlify**: build `npm run build`, cartella `dist`.

## Installazione sul telefono
- **Android (Chrome)**: apri l'URL → menu ⋮ → "Installa app".
- **iPhone (Safari, obbligatorio)**: apri l'URL → Condividi → "Aggiungi alla schermata Home".

## Backup
Impostazioni → Esporta dati (JSON). Importa per ripristinare. I dati non lasciano mai il dispositivo, quindi fai backup ogni tanto.

## Note
- Riordino con "Sposta su/giù" nel menu ⋯ (niente drag & drop in v1).
- Wake Lock e vibrazione dipendono dal supporto del browser (la vibrazione non esiste su iOS).
