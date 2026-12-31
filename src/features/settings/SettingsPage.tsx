import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as repo from '../../db/repo';
import { Confirm, Header, useToast } from '../../components/ui';
import { getLastBackup, getTheme, setLastBackup, setTheme, type Theme } from '../../lib/theme';
import { fmtDateFull } from '../../lib/util';

export default function SettingsPage() {
  const nav = useNavigate();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [theme, setT] = useState<Theme>(getTheme());
  const [pending, setPending] = useState<unknown>(null);
  const [wipe, setWipe] = useState(0);
  const [last, setLast] = useState(getLastBackup());

  const doExport = async () => {
    const data = await repo.exportAll();
    const name = `gymtracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(data, null, 2)], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: name });
      else throw new Error('no-share');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      const url = URL.createObjectURL(file);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    const t = Date.now(); setLastBackup(t); setLast(t);
    toast({ message: 'Backup esportato' });
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try { const json = JSON.parse(await f.text()); repo.validateExport(json); setPending(json); }
    catch (e) { toast({ message: (e as Error).message || 'File non valido' }); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      <Header title="Impostazioni" back={() => nav(-1)} />
      <div className="px-4 space-y-4 pb-6">
        <section className="card p-4">
          <h2 className="font-semibold mb-2">Tema</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['system', 'light', 'dark'] as Theme[]).map((t) => (
              <button key={t} className={(theme === t ? 'btn-primary' : 'btn-ghost')}
                onClick={() => { setTheme(t); setT(t); }}>{{ system: 'Sistema', light: 'Chiaro', dark: 'Scuro' }[t]}</button>
            ))}
          </div>
        </section>
        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">Backup</h2>
          <p className="text-sm text-slate-500">I dati sono solo su questo dispositivo. Esporta un backup ogni tanto.
            {last ? ` Ultimo backup: ${fmtDateFull(last)}.` : ' Non hai ancora fatto backup.'}</p>
          <button className="btn-primary w-full" onClick={doExport}>Esporta dati (JSON)</button>
          <button className="btn-ghost w-full" onClick={() => fileRef.current?.click()}>Importa dati…</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </section>
        <section className="card p-4">
          <h2 className="font-semibold mb-2">Zona pericolosa</h2>
          <button className="btn-danger w-full" onClick={() => setWipe(1)}>Cancella tutti i dati</button>
        </section>
        <p className="text-center text-xs text-slate-500">GymTracker v1.0.0</p>
      </div>

      {pending !== null && <Confirm danger title="Importare il backup?" confirmLabel="Sostituisci tutto"
        message="Tutti i dati attuali verranno sostituiti da quelli del file."
        onCancel={() => setPending(null)}
        onConfirm={async () => { try { await repo.importAll(pending); toast({ message: 'Dati importati' }); } catch (e) { toast({ message: (e as Error).message }); } setPending(null); }} />}
      {wipe === 1 && <Confirm danger title="Cancellare tutto?" message="Giornate, esercizi e storico saranno eliminati." confirmLabel="Continua"
        onCancel={() => setWipe(0)} onConfirm={() => setWipe(2)} />}
      {wipe === 2 && <Confirm danger title="Ultima conferma" message="Sei davvero sicuro? Non si può annullare." confirmLabel="Cancella tutto"
        onCancel={() => setWipe(0)} onConfirm={async () => { await repo.clearAll(); setWipe(0); toast({ message: 'Dati cancellati' }); }} />}
    </>
  );
}
