# GymTracker — Specifiche funzionali e tecniche

> Documento pensato per essere dato in input a un'AI di sviluppo. Implementa tutto ciò che è descritto; dove trovi ambiguità, scegli la soluzione più semplice e annotala in `DECISIONS.md`.

## 1. Obiettivo

GymTracker è un tracker personale per l'allenamento in palestra, single-user, **senza account, senza backend, senza cloud**. Tutti i dati restano sul dispositivo.

Concetti:
- **Giornata** (es. "Giorno 1 – Gambe", "Giorno 2 – Pesi"): contenitore ordinato di esercizi.
- **Esercizio**: un **testo libero** (es. "Leg press 4x10") + un **valore numerico** modificabile nel tempo (es. 80 = kg).
- **Sessione**: una esecuzione reale di una giornata, in cui si spuntano gli esercizi uno dopo l'altro.

Tre aree dell'app (tab bar in basso):
1. **Allenamenti** – consultare/aggiungere/modificare/eliminare giornate ed esercizi (CRUD).
2. **Esegui** – modalità esecuzione di una giornata (checklist).
3. **Report** – andamento dei valori degli esercizi nel tempo, filtrabile per giornata.

## 2. Piattaforma e distribuzione (decisione già presa)

**PWA (Progressive Web App)**, installabile su Android e iPhone **senza store**.

- Stack: **React + TypeScript + Vite**, `vite-plugin-pwa` (service worker + manifest), **Dexie.js** (IndexedDB) per la persistenza, **Recharts** (o uPlot) per i grafici, **React Router**, stile con **Tailwind CSS**. Niente librerie UI pesanti.
- Offline-first: dopo il primo caricamento deve funzionare completamente offline.
- Hosting statico gratuito (GitHub Pages / Cloudflare Pages / Netlify). Serve HTTPS.
- Installazione:
  - **Android (Chrome)**: menu → "Installa app" / "Aggiungi a schermata Home".
  - **iPhone (Safari)**: Condividi → "Aggiungi alla schermata Home" (obbligatorio farlo da Safari; l'app installata è esente dall'eviction dei dati dopo 7 giorni).
- Manifest: `name: "GymTracker"`, `display: "standalone"`, `orientation: "portrait"`, icone 192/512 + maskable + `apple-touch-icon` 180, `theme_color` e `background_color` coerenti col tema.
- Chiedere `navigator.storage.persist()` al primo avvio.
- Includere nel README le istruzioni di deploy e installazione per Android/iOS.

*(Alternativa scartata: React Native/Expo. Su iPhone senza App Store richiede Apple Developer a pagamento o re-firma ogni 7 giorni.)*

## 3. Modello dati (IndexedDB via Dexie)

```ts
Day {
  id: string (uuid)
  name: string            // "Giorno 1 – Gambe"
  order: number           // posizione nella lista
  createdAt: number       // epoch ms
}

Exercise {
  id: string (uuid)
  dayId: string           // FK -> Day
  text: string            // testo libero, non vuoto
  value: number           // valore corrente (decimali ammessi, >= 0)
  unit?: string           // opzionale, testo libero ("kg", "min", "reps")
  order: number
  createdAt: number
}

Session {
  id: string (uuid)
  dayId: string
  dayNameSnapshot: string // nome giornata al momento dell'esecuzione
  startedAt: number
  endedAt?: number
  status: "in_progress" | "completed" | "abandoned"
}

SessionItem {
  id: string (uuid)
  sessionId: string
  exerciseId: string      // collega la serie storica allo stesso esercizio
  textSnapshot: string
  valueSnapshot: number   // valore effettivo usato in quella sessione
  unitSnapshot?: string
  done: boolean
  doneAt?: number
  order: number
}
```

Regole:
- La **storia nel Report deriva dai `SessionItem`** (snapshot), mai dai valori correnti degli esercizi: così modificare o eliminare esercizi/giornate non altera lo storico.
- Se un esercizio viene eliminato, i suoi `SessionItem` restano (lo storico si conserva). Se una giornata viene eliminata, idem per `Session`/`SessionItem`; nel Report compare con il `dayNameSnapshot`.
- Rinominare un esercizio mantiene lo stesso `exerciseId`, quindi la serie storica continua.
- Eliminazione sempre con **dialog di conferma**; per giornate/esercizi offrire "Annulla" (toast di undo ~5 s).

## 4. Schermate e comportamento

### 4.1 Tab "Allenamenti"

**Lista giornate**
- Card per giornata: nome, numero di esercizi, data ultima esecuzione (se esiste).
- Pulsante "+" (FAB) → crea giornata (solo nome).
- Riordino con drag & drop (handle) o pulsanti su/giù.
- Tap sulla card → dettaglio giornata. Menu "⋯": rinomina, duplica, elimina.
- Pulsante "▶ Avvia" direttamente sulla card (vedi 4.2).

**Dettaglio giornata**
- Titolo (modificabile), lista ordinata di esercizi: testo + valore + unità.
- Per ogni esercizio: pulsanti **−** e **+** per cambiare il valore al volo (step configurabile per esercizio, default 1; es. 2.5 per i kg) e tap sul valore per inserirlo da tastiera numerica.
- "+ Aggiungi esercizio" → form: testo (multilinea, obbligatorio), valore iniziale (default 0), unità (opz.), step (opz., default 1).
- Modifica/elimina esercizio (swipe o menu "⋯"), riordino drag & drop.
- Pulsante grande "▶ Avvia giornata".

### 4.2 Tab "Esegui" (modalità esecuzione)

**Selezione**: elenco giornate; se c'è una sessione `in_progress` mostrarla in cima con "Riprendi". Una sola sessione attiva alla volta.

**Avvio**: crea `Session` + `SessionItem` copiando (snapshot) gli esercizi correnti della giornata, in ordine.

**Schermata sessione**:
- Header: nome giornata, timer cronometro (tempo trascorso dall'inizio), barra di avanzamento "3/7".
- Lista checklist: ogni riga ha checkbox grande (target touch ≥ 48 px), testo, valore con **− / +** per aggiustarlo durante la sessione.
- Spuntare un esercizio: `done = true`, `doneAt = now`, feedback aptico (`navigator.vibrate` dove supportato) e riga attenuata/barrata; la riga spuntata scende in fondo (o resta in posizione con stile "fatto" — scegliere "resta in posizione"). Deselezionabile.
- **Modificare il valore durante la sessione** aggiorna `valueSnapshot` **e** il `value` corrente dell'`Exercise` (così la prossima volta si parte dal nuovo valore).
- Lo schermo non deve spegnersi durante la sessione (Screen Wake Lock API, se disponibile).
- La sessione sopravvive a chiusura app/refresh (stato su IndexedDB).
- Pulsante "Termina": 
  - se tutti spuntati → `completed` con schermata riepilogo (durata, esercizi completati, valori aumentati rispetto all'ultima volta);
  - se ci sono non spuntati → conferma ("Termina comunque?") → `completed` (gli item non fatti restano `done=false`);
  - "Abbandona" → `abandoned` (non conta nel Report).

### 4.3 Tab "Report"

- **Filtro giornata**: chip/selettore "Tutte" + una per giornata (basato su `dayId`, mostrando il nome corrente o lo snapshot se eliminata).
- **Filtro periodo**: 1 mese / 3 mesi / 1 anno / Tutto.
- Considerare solo sessioni `completed`, e solo `SessionItem` con `done = true`.
- **Lista esercizi** della giornata selezionata; per ognuno una card con: nome, valore attuale, variazione rispetto al primo valore (es. "+15 kg, +23%"), **grafico a linee** valore vs data (un punto per sessione), min/max.
- Tap su una card → vista espansa con grafico grande, tooltip al tocco e tabella delle sessioni (data, valore).
- Riepilogo in cima: numero di sessioni nel periodo, sessioni a settimana, streak (settimane consecutive con ≥1 sessione).
- Stato vuoto chiaro se non ci sono dati ("Completa la tua prima sessione per vedere i progressi").
- Con "Tutte" le giornate: raggruppare gli esercizi per giornata.

### 4.4 Impostazioni (icona ingranaggio nell'header)
- **Esporta dati** (JSON, download file / Web Share API) e **Importa dati** (con conferma: sostituisce tutto). Fondamentale come backup, visto che i dati sono solo locali. Includere `schemaVersion` nel JSON.
- Tema: chiaro / scuro / sistema.
- "Cancella tutti i dati" (doppia conferma).
- Versione app.
- Promemoria nell'UI (banner non invasivo ogni ~30 giorni) a esportare un backup.

## 5. UX / Design

- **Mobile-first**, portrait, usabile con una mano; tab bar in basso con 3 voci (Allenamenti, Esegui, Report); rispettare `safe-area-inset` (notch iPhone).
- Tema scuro e chiaro, scuro come default se il sistema lo richiede. Tono sobrio, palette con un colore accento ("aura": viola/indaco).
- Lingua: **italiano** (stringhe centralizzate in un file per eventuale i18n futuro).
- Accessibilità: contrasto AA, target touch ≥ 44–48 px, label ARIA sui pulsanti icona.
- Input numerici: `inputmode="decimal"`; accettare la virgola come separatore decimale.
- Nessuna animazione pesante; transizioni brevi (<200 ms).

## 6. Requisiti non funzionali

- Funziona offline al 100%; nessuna chiamata di rete a runtime, nessun tracking/analytics.
- Avvio < 2 s su telefono medio; bundle iniziale piccolo (code-splitting della pagina Report/grafici).
- Persistenza robusta: tutte le scritture transazionali; nessuna perdita dati su chiusura improvvisa.
- Migrazioni schema tramite versioning Dexie.
- Codice TypeScript strict, struttura a cartelle: `src/db`, `src/features/{days,session,report,settings}`, `src/components`, `src/lib`.
- Test unitari (Vitest) per: logica di snapshot sessione, calcolo statistiche report, export/import. Un test E2E smoke (Playwright) del flusso: crea giornata → aggiungi esercizio → avvia → spunta → termina → vedi report.

## 7. Fuori scopo (v1)

Account/login, sincronizzazione cloud, condivisione sociale, timer di recupero tra serie, libreria predefinita di esercizi, notifiche push, più utenti. (Possibili evoluzioni: timer recupero, note per sessione, serie×ripetizioni strutturate, sync.)

## 8. Piano di implementazione suggerito

1. Scaffold Vite + React + TS + Tailwind + PWA plugin, routing con 3 tab, tema.
2. Livello DB Dexie + repository + test.
3. CRUD Giornate/Esercizi (tab Allenamenti) con +/− e riordino.
4. Modalità esecuzione con snapshot, timer, wake lock, ripresa sessione, riepilogo.
5. Report con filtri e grafici.
6. Impostazioni: export/import, tema, cancellazione.
7. Icone, manifest, test offline, README con deploy e installazione Android/iOS.

## 9. Criteri di accettazione

- [ ] Posso creare, rinominare, riordinare, duplicare ed eliminare giornate; idem per gli esercizi al loro interno.
- [ ] Posso aumentare/diminuire il valore di un esercizio con +/− e da tastiera.
- [ ] Avviando una giornata vedo la checklist; spunto gli esercizi; chiudere e riaprire l'app non perde la sessione.
- [ ] Cambiare un valore in sessione lo aggiorna anche nella giornata.
- [ ] Dopo ≥2 sessioni completate il Report mostra il grafico per esercizio; il filtro per giornata funziona.
- [ ] Eliminare un esercizio/giornata non cancella lo storico nel Report.
- [ ] Export → cancellazione dati → Import ripristina tutto identico.
- [ ] L'app si installa da Home Screen su Android (Chrome) e iPhone (Safari) e funziona in modalità aereo.
