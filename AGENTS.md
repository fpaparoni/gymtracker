# GymTracker: guida per agenti AI

PWA offline-first per tracciare gli allenamenti. Specifiche complete in `SPEC.md` (fonte di verità funzionale).

## Comandi
- `npm run dev`: sviluppo
- `npm test`: test unitari (Vitest + fake-indexeddb)
- `npm run build`: typecheck + build in `dist/`
- Prima di dichiarare finito un lavoro: `npm test && npm run build` devono passare.

## Architettura
- `src/db/`: Dexie (IndexedDB). **Tutte le scritture passano da `src/db/repo.ts`**, non chiamare `db.*.put/add` dalla UI.
- `src/lib/stats.ts`: logica pura del Report (testata).
- `src/features/{days,session,report,settings}`: una cartella per tab/area.
- `src/components/`: UI condivisa (Modal, Confirm, Toast, ValueStepper, form).
- Routing: `HashRouter` (funziona su hosting statico in sottocartella). Non passare a BrowserRouter.

## Regole da non rompere
- Lo storico nel Report deriva dagli **snapshot** in `SessionItem`, mai dai valori correnti degli `Exercise`. Eliminare/rinominare esercizi o giornate non deve alterare lo storico.
- Cambiare un valore durante una sessione aggiorna sia lo snapshot sia `Exercise.value`.
- Una sola sessione `in_progress` alla volta.
- Nessuna rete a runtime, nessun tracking: i dati restano sul dispositivo.
- Formato backup: `{ app: 'GymTracker', schemaVersion: 1, ... }`. Se cambi lo schema Dexie, aggiungi una nuova `version()` con migrazione e aggiorna export/import.
- Stringhe UI in italiano; target touch ≥ 44 px; rispetta le safe area iOS.
- Gli input numerici accettano la virgola (`parseNum` in `src/lib/util.ts`).

## Deploy
Push su `main` → GitHub Actions (`.github/workflows/deploy.yml`) esegue test+build e pubblica su GitHub Pages: https://fpaparoni.github.io/gymtracker/
La base di Vite è `./`. Non commitare `dist/` né `node_modules/`.
