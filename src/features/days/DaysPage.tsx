import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import * as repo from '../../db/repo';
import { Confirm, Empty, Header, Menu, useToast } from '../../components/ui';
import { NameForm } from '../../components/forms';
import { fmtDateFull } from '../../lib/util';
import { T } from '../../lib/strings';

export default function DaysPage() {
  const nav = useNavigate();
  const toast = useToast();
  const data = useLiveQuery(async () => {
    const days = await db.days.orderBy('order').toArray();
    const exs = await db.exercises.toArray();
    const sessions = (await db.sessions.where('status').equals('completed').toArray());
    return days.map((d) => ({
      d, n: exs.filter((e) => e.dayId === d.id).length,
      last: Math.max(0, ...sessions.filter((s) => s.dayId === d.id).map((s) => s.endedAt ?? s.startedAt)),
    }));
  }, []);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const start = async (id: string) => {
    const s = await repo.startSession(id);
    nav(`/run/${s.id}`);
  };

  return (
    <>
      <Header title="Allenamenti" right={<button className="icon-btn" aria-label="Impostazioni" onClick={() => nav('/settings')}>⚙️</button>} />
      <div className="px-4 pb-4 space-y-3">
        {data && data.length === 0 && <Empty>{T.emptyDays}</Empty>}
        {data?.map(({ d, n, last }, i) => (
          <div key={d.id} className="card p-4" role="button" tabIndex={0}
            onClick={() => nav(`/day/${d.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/day/${d.id}`)}>
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-lg truncate">{d.name}</div>
                <div className="text-sm text-slate-500">
                  {n} {n === 1 ? 'esercizio' : 'esercizi'}{last > 0 && ` · ultima volta ${fmtDateFull(last)}`}
                </div>
              </div>
              <Menu items={[
                { label: 'Rinomina', onClick: () => setRenaming(d.id) },
                { label: 'Duplica', onClick: () => repo.duplicateDay(d.id) },
                ...(i > 0 ? [{ label: 'Sposta su', onClick: () => repo.moveDay(d.id, -1) }] : []),
                ...(i < data.length - 1 ? [{ label: 'Sposta giù', onClick: () => repo.moveDay(d.id, 1) }] : []),
                { label: 'Elimina', danger: true, onClick: () => setDeleting(d.id) },
              ]} />
            </div>
            <button className="btn-primary w-full mt-3" disabled={n === 0}
              onClick={(e) => { e.stopPropagation(); start(d.id); }}>▶ Avvia</button>
          </div>
        ))}
      </div>
      <button aria-label="Nuova giornata" onClick={() => setCreating(true)}
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] w-14 h-14 rounded-full bg-aura text-white text-3xl shadow-lg active:scale-95">+</button>

      {creating && <NameForm title="Nuova giornata" onClose={() => setCreating(false)}
        onSave={async (name) => { setCreating(false); const d = await repo.createDay(name); nav(`/day/${d.id}`); }} />}
      {renaming && <NameForm title="Rinomina giornata" initial={data?.find((x) => x.d.id === renaming)?.d.name}
        onClose={() => setRenaming(null)} onSave={(n) => { repo.renameDay(renaming, n); setRenaming(null); }} />}
      {deleting && <Confirm danger title="Eliminare la giornata?" confirmLabel="Elimina"
        message="Verranno eliminati anche i suoi esercizi. Lo storico dei report resta."
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          const id = deleting; setDeleting(null);
          const snap = await repo.deleteDay(id);
          if (snap) toast({ message: 'Giornata eliminata', undo: () => repo.restoreDay(snap) });
        }} />}
    </>
  );
}
