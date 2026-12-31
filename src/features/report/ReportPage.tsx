import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '../../db';
import { buildReport, type ExerciseSeries } from '../../lib/stats';
import { Empty, Header, Modal } from '../../components/ui';
import { fmt, fmtDate, fmtDateFull } from '../../lib/util';

const PERIODS = [
  { k: '1m', label: '1 mese', days: 30 }, { k: '3m', label: '3 mesi', days: 90 },
  { k: '1y', label: '1 anno', days: 365 }, { k: 'all', label: 'Tutto', days: 0 },
];

function Chart({ s, height }: { s: ExerciseSeries; height: number }) {
  const data = s.points.map((p) => ({ t: p.t, v: p.value }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} />
        <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={fmtDate}
          tick={{ fontSize: 11, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.3} />
        <YAxis domain={['auto', 'auto']} width={44} tick={{ fontSize: 11, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.3} />
        <Tooltip labelFormatter={(t) => fmtDateFull(Number(t))} formatter={(v) => [`${fmt(Number(v))}${s.unit ?? ''}`, 'Valore']}
          contentStyle={{ borderRadius: 12, border: 'none' }} />
        <Line type="monotone" dataKey="v" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 6 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function Delta({ s }: { s: ExerciseSeries }) {
  const up = s.delta > 0, down = s.delta < 0;
  return (
    <span className={'text-sm font-semibold ' + (up ? 'text-emerald-600' : down ? 'text-rose-500' : 'text-slate-500')}>
      {up ? '+' : ''}{fmt(s.delta)}{s.unit ?? ''}{s.pct !== null && ` (${up ? '+' : ''}${fmt(s.pct)}%)`}
    </span>
  );
}

export default function ReportPage() {
  const [dayId, setDayId] = useState<string | null>(null);
  const [period, setPeriod] = useState('3m');
  const [open, setOpen] = useState<ExerciseSeries | null>(null);

  const raw = useLiveQuery(async () => ({
    days: await db.days.orderBy('order').toArray(),
    sessions: await db.sessions.toArray(),
    items: await db.sessionItems.toArray(),
  }), []);

  const report = useMemo(() => {
    if (!raw) return null;
    const p = PERIODS.find((x) => x.k === period)!;
    return buildReport(raw.sessions, raw.items, new Map(raw.days.map((d) => [d.id, d.name])), {
      dayId, since: p.days ? Date.now() - p.days * 86400000 : null,
    });
  }, [raw, dayId, period]);

  // Filtro: giornate esistenti + giornate eliminate presenti nello storico
  const filterDays = useMemo(() => {
    if (!raw) return [];
    const m = new Map(raw.days.map((d) => [d.id, d.name]));
    for (const s of raw.sessions) if (s.status === 'completed' && !m.has(s.dayId)) m.set(s.dayId, s.dayNameSnapshot);
    return [...m];
  }, [raw]);

  if (!raw || !report) return null;
  const chip = (active: boolean) =>
    'shrink-0 px-4 min-h-[40px] rounded-full text-sm font-medium ' + (active ? 'bg-aura text-white' : 'bg-slate-200 dark:bg-white/10');

  return (
    <>
      <Header title="Report" />
      <div className="px-4 space-y-3 pb-4">
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1" role="tablist" aria-label="Giornata">
          <button className={chip(dayId === null)} onClick={() => setDayId(null)}>Tutte</button>
          {filterDays.map(([id, name]) => <button key={id} className={chip(dayId === id)} onClick={() => setDayId(id)}>{name}</button>)}
        </div>
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
          {PERIODS.map((p) => <button key={p.k} className={chip(period === p.k)} onClick={() => setPeriod(p.k)}>{p.label}</button>)}
        </div>

        {report.summary.sessions === 0 ? (
          <Empty>Completa la tua prima sessione per vedere i progressi.</Empty>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[['Sessioni', report.summary.sessions], ['A settimana', fmt(report.summary.perWeek)], ['Streak (sett.)', report.summary.streakWeeks]].map(([l, v]) => (
                <div key={l} className="card p-3"><div className="text-2xl font-bold">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
              ))}
            </div>
            {report.groups.map((g) => (
              <section key={g.dayId} className="space-y-2">
                {(dayId === null) && <h2 className="font-semibold pt-2">{g.dayName}</h2>}
                {g.exercises.map((e) => (
                  <button key={e.exerciseId} className="card p-3 w-full text-left" onClick={() => setOpen(e)}>
                    <div className="flex justify-between gap-2 items-baseline">
                      <span className="font-medium break-words min-w-0">{e.text}</span>
                      <span className="font-bold tabular-nums shrink-0">{fmt(e.last)}{e.unit ?? ''}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>{e.points.length} {e.points.length === 1 ? 'sessione' : 'sessioni'}</span>
                      {e.points.length > 1 && <Delta s={e} />}
                    </div>
                    {e.points.length > 1 ? <Chart s={e} height={110} /> : <p className="text-xs text-slate-500 py-3">Serve almeno un'altra sessione per il grafico.</p>}
                  </button>
                ))}
              </section>
            ))}
          </>
        )}
      </div>

      {open && (
        <Modal title={open.text} onClose={() => setOpen(null)}>
          <div className="flex justify-between text-sm mb-2">
            <span>Min {fmt(open.min)} · Max {fmt(open.max)}{open.unit ?? ''}</span>
            {open.points.length > 1 && <Delta s={open} />}
          </div>
          <Chart s={open} height={240} />
          <table className="w-full text-sm mt-3">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Data</th><th className="text-right">Valore</th></tr></thead>
            <tbody>
              {[...open.points].reverse().map((p) => (
                <tr key={p.sessionId} className="border-t border-slate-200 dark:border-white/10">
                  <td className="py-1.5">{fmtDateFull(p.t)}</td><td className="text-right tabular-nums">{fmt(p.value)}{open.unit ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="btn-ghost w-full mt-4" onClick={() => setOpen(null)}>Chiudi</button>
        </Modal>
      )}
    </>
  );
}
