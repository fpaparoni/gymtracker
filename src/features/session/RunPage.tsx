import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import * as repo from '../../db/repo';
import { Empty, Header } from '../../components/ui';
import { fmtDateFull } from '../../lib/util';

export default function RunPage() {
  const nav = useNavigate();
  const days = useLiveQuery(async () => {
    const d = await db.days.orderBy('order').toArray();
    const exs = await db.exercises.toArray();
    return d.map((x) => ({ ...x, n: exs.filter((e) => e.dayId === x.id).length }));
  }, []);
  const active = useLiveQuery(() => repo.getActiveSession(), []);
  const activeProgress = useLiveQuery(async () => {
    const a = await repo.getActiveSession();
    if (!a) return null;
    const items = await db.sessionItems.where('sessionId').equals(a.id).toArray();
    return { done: items.filter((i) => i.done).length, total: items.length };
  }, []);

  return (
    <>
      <Header title="Esegui" />
      <div className="px-4 pb-4 space-y-3">
        {active && (
          <div className="card p-4 border-aura">
            <div className="text-sm text-slate-500">Sessione in corso · iniziata il {fmtDateFull(active.startedAt)}</div>
            <div className="font-semibold text-lg">{active.dayNameSnapshot}</div>
            {activeProgress && <div className="text-sm text-slate-500">{activeProgress.done}/{activeProgress.total} completati</div>}
            <button className="btn-primary w-full mt-3" onClick={() => nav(`/run/${active.id}`)}>Riprendi</button>
          </div>
        )}
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide pt-2">Scegli una giornata</h2>
        {days && days.length === 0 && <Empty>Crea prima una giornata nella tab Allenamenti.</Empty>}
        {days?.map((d) => (
          <button key={d.id} disabled={d.n === 0 || !!active} className="card p-4 w-full text-left disabled:opacity-50 flex items-center"
            onClick={async () => { const s = await repo.startSession(d.id); nav(`/run/${s.id}`); }}>
            <div className="flex-1">
              <div className="font-semibold">{d.name}</div>
              <div className="text-sm text-slate-500">{d.n} esercizi</div>
            </div>
            <span className="text-aura text-2xl">▶</span>
          </button>
        ))}
        {active && <p className="text-xs text-slate-500">Termina o abbandona la sessione in corso per avviarne un'altra.</p>}
      </div>
    </>
  );
}
