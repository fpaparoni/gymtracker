import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import * as repo from '../../db/repo';
import { Confirm, Empty, Header, Menu, useToast } from '../../components/ui';
import { NameForm } from '../../components/forms';
import { fmtDateFull } from '../../lib/util';

export default function DaysPage() {
  const { t } = useTranslation();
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
      <Header title={t('days.title')} right={<button className="icon-btn" aria-label={t('settings.title')} onClick={() => nav('/settings')}>⚙️</button>} />
      <div className="px-4 pb-4 space-y-3">
        {data && data.length === 0 && <Empty>{t('days.empty')}</Empty>}
        {data?.map(({ d, n, last }, i) => (
          <div key={d.id} className="card p-4" role="button" tabIndex={0}
            onClick={() => nav(`/day/${d.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/day/${d.id}`)}>
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-lg truncate">{d.name}</div>
                <div className="text-sm text-slate-500">
                  {t('days.exerciseCount', { count: n })}{last > 0 && ` · ${t('days.lastTime', { date: fmtDateFull(last) })}`}
                </div>
              </div>
              <Menu items={[
                { label: t('days.rename'), onClick: () => setRenaming(d.id) },
                { label: t('days.duplicate'), onClick: () => repo.duplicateDay(d.id, t('days.copySuffix')) },
                ...(i > 0 ? [{ label: t('days.moveUp'), onClick: () => repo.moveDay(d.id, -1) }] : []),
                ...(i < data.length - 1 ? [{ label: t('days.moveDown'), onClick: () => repo.moveDay(d.id, 1) }] : []),
                { label: t('common.delete'), danger: true, onClick: () => setDeleting(d.id) },
              ]} />
            </div>
            <button className="btn-primary w-full mt-3" disabled={n === 0}
              onClick={(e) => { e.stopPropagation(); start(d.id); }}>{t('days.start')}</button>
          </div>
        ))}
      </div>
      <button aria-label={t('days.newDay')} onClick={() => setCreating(true)}
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] w-14 h-14 rounded-full bg-aura text-white text-3xl shadow-lg active:scale-95">+</button>

      {creating && <NameForm title={t('days.newDay')} onClose={() => setCreating(false)}
        onSave={async (name) => { setCreating(false); const d = await repo.createDay(name); nav(`/day/${d.id}`); }} />}
      {renaming && <NameForm title={t('days.renameDay')} initial={data?.find((x) => x.d.id === renaming)?.d.name}
        onClose={() => setRenaming(null)} onSave={(n) => { repo.renameDay(renaming, n); setRenaming(null); }} />}
      {deleting && <Confirm danger title={t('days.deleteTitle')} confirmLabel={t('common.delete')}
        message={t('days.deleteMessage')}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          const id = deleting; setDeleting(null);
          const snap = await repo.deleteDay(id);
          if (snap) toast({ message: t('days.deleted'), undo: () => repo.restoreDay(snap) });
        }} />}
    </>
  );
}
