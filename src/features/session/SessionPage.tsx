import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import * as repo from '../../db/repo';
import { Confirm, Empty, Header, ValueStepper } from '../../components/ui';
import { fmt, fmtDuration } from '../../lib/util';
import { useWakeLock } from './useWakeLock';

export default function SessionPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const nav = useNavigate();
  const session = useLiveQuery(() => db.sessions.get(id), [id]);
  const items = useLiveQuery(() => db.sessionItems.where('sessionId').equals(id).sortBy('order'), [id]);
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState<'finish' | 'abandon' | null>(null);
  const active = session?.status === 'in_progress';
  useWakeLock(!!active);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);

  if (session === undefined || items === undefined) return null;
  if (!session) return (<><Header title={t('session.title')} back={() => nav('/run')} /><Empty>{t('session.notFound')}</Empty></>);
  if (session.status === 'completed') return <Summary sessionId={id} />;
  if (session.status === 'abandoned') return (<><Header title={t('session.title')} back={() => nav('/run')} /><Empty>{t('session.abandoned')}</Empty></>);

  const done = items.filter((i) => i.done).length;
  const pct = items.length ? (done / items.length) * 100 : 0;

  const toggle = (itemId: string, wasDone: boolean) => {
    repo.toggleItem(itemId);
    if (!wasDone) try { navigator.vibrate?.(30); } catch { /* ignore */ }
  };
  const finish = async () => { await repo.finishSession(id); setConfirm(null); };
  const abandon = async () => { await repo.abandonSession(id); nav('/run', { replace: true }); };

  return (
    <>
      <Header title={session.dayNameSnapshot} back={() => nav('/run')}
        right={<span className="font-mono tabular-nums text-slate-500 pr-2">{fmtDuration(now - session.startedAt)}</span>} />
      <div className="px-4">
        <div className="flex justify-between text-sm text-slate-500 mb-1"><span>{done}/{items.length}</span><span>{Math.round(pct)}%</span></div>
        <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={done} aria-valuemax={items.length}>
          <div className="h-full bg-aura transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="px-4 py-4 space-y-2">
        {items.map((it) => (
          <div key={it.id} className={'card p-3 flex items-center gap-2 transition ' + (it.done ? 'opacity-60' : '')}>
            <button role="checkbox" aria-checked={it.done} aria-label={it.textSnapshot} onClick={() => toggle(it.id, it.done)}
              className={'w-12 h-12 shrink-0 rounded-xl border-2 flex items-center justify-center text-2xl ' +
                (it.done ? 'bg-aura border-aura text-white' : 'border-slate-300 dark:border-white/25')}>{it.done ? '✓' : ''}</button>
            <div className={'flex-1 min-w-0 whitespace-pre-wrap break-words ' + (it.done ? 'line-through' : '')}>{it.textSnapshot}</div>
            <ValueStepper value={it.valueSnapshot} step={it.stepSnapshot} unit={it.unitSnapshot}
              onChange={(v) => repo.setItemValue(it.id, v)} />
          </div>
        ))}
        <div className="flex gap-3 pt-3">
          <button className="btn-ghost flex-1" onClick={() => setConfirm('abandon')}>{t('session.abandon')}</button>
          <button className="btn-primary flex-1" onClick={() => (done === items.length ? finish() : setConfirm('finish'))}>{t('session.finish')}</button>
        </div>
      </div>
      {confirm === 'finish' && <Confirm title={t('session.finishTitle')} message={t('session.finishMessage', { done, total: items.length })}
        confirmLabel={t('session.finishAnyway')} onCancel={() => setConfirm(null)} onConfirm={finish} />}
      {confirm === 'abandon' && <Confirm danger title={t('session.abandonTitle')} message={t('session.abandonMessage')}
        confirmLabel={t('session.abandon')} onCancel={() => setConfirm(null)} onConfirm={abandon} />}
    </>
  );
}

function Summary({ sessionId }: { sessionId: string }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const data = useLiveQuery(async () => {
    const s = (await db.sessions.get(sessionId))!;
    const items = await db.sessionItems.where('sessionId').equals(sessionId).sortBy('order');
    return { s, items, prev: await repo.previousValues(s) };
  }, [sessionId]);
  if (!data) return null;
  const { s, items, prev } = data;
  const done = items.filter((i) => i.done);
  const up = done.filter((i) => prev.has(i.exerciseId) && i.valueSnapshot > prev.get(i.exerciseId)!);
  return (
    <>
      <Header title={t('summary.title')} />
      <div className="px-4 space-y-4 pb-6">
        <div className="card p-5 text-center">
          <div className="text-4xl">🎉</div>
          <div className="font-semibold text-lg mt-1">{s.dayNameSnapshot}</div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div><div className="text-2xl font-bold">{fmtDuration((s.endedAt ?? s.startedAt) - s.startedAt)}</div><div className="text-sm text-slate-500">{t('summary.duration')}</div></div>
            <div><div className="text-2xl font-bold">{done.length}/{items.length}</div><div className="text-sm text-slate-500">{t('summary.completed')}</div></div>
          </div>
        </div>
        {up.length > 0 && (
          <div className="card p-4">
            <h2 className="font-semibold mb-2">{t('summary.increased')} 📈</h2>
            <ul className="space-y-1">
              {up.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span className="truncate">{i.textSnapshot}</span>
                  <span className="font-semibold tabular-nums">{fmt(prev.get(i.exerciseId)!)} → {fmt(i.valueSnapshot)}{i.unitSnapshot ?? ''}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={() => nav('/report')}>{t('summary.toReport')}</button>
          <button className="btn-primary flex-1" onClick={() => nav('/', { replace: true })}>{t('summary.done')}</button>
        </div>
      </div>
    </>
  );
}
