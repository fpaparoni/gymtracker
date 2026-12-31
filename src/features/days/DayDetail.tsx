import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import * as repo from '../../db/repo';
import type { Exercise } from '../../db/types';
import { Confirm, Empty, Header, Menu, useToast, ValueStepper } from '../../components/ui';
import { ExerciseForm, NameForm } from '../../components/forms';

export default function DayDetail() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const day = useLiveQuery(() => db.days.get(id), [id]);
  const exs = useLiveQuery(() => db.exercises.where('dayId').equals(id).sortBy('order'), [id]);
  const [form, setForm] = useState<Exercise | 'new' | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState<Exercise | null>(null);

  if (day === undefined || exs === undefined) return null;
  if (!day) return (<><Header title={t('days.title')} back={() => nav('/')} /><Empty>{t('dayDetail.notFound')}</Empty></>);

  const start = async () => { const s = await repo.startSession(id); nav(`/run/${s.id}`); };

  return (
    <>
      <Header title={day.name} back={() => nav('/')}
        right={<button className="icon-btn" aria-label={t('days.rename')} onClick={() => setRenaming(true)}>✏️</button>} />
      <div className="px-4 pb-4 space-y-2">
        {exs.length === 0 && <Empty>{t('dayDetail.noExercises')}</Empty>}
        {exs.map((e, i) => (
          <div key={e.id} className="card p-3 flex items-center gap-2">
            <div className="flex-1 min-w-0 whitespace-pre-wrap break-words">{e.text}</div>
            <ValueStepper value={e.value} step={e.step} unit={e.unit} onChange={(v) => repo.setExerciseValue(e.id, v)} />
            <Menu items={[
              { label: t('dayDetail.edit'), onClick: () => setForm(e) },
              ...(i > 0 ? [{ label: t('days.moveUp'), onClick: () => repo.moveExercise(id, e.id, -1) }] : []),
              ...(i < exs.length - 1 ? [{ label: t('days.moveDown'), onClick: () => repo.moveExercise(id, e.id, 1) }] : []),
              { label: t('common.delete'), danger: true, onClick: () => setDeleting(e) },
            ]} />
          </div>
        ))}
        <button className="btn-ghost w-full" onClick={() => setForm('new')}>{t('dayDetail.addExercise')}</button>
        <button className="btn-primary w-full" disabled={exs.length === 0} onClick={start}>{t('dayDetail.startDay')}</button>
      </div>

      {form && <ExerciseForm initial={form === 'new' ? undefined : form} onClose={() => setForm(null)}
        onSave={async (inp) => {
          if (form === 'new') await repo.addExercise(id, inp); else await repo.updateExercise(form.id, inp);
          setForm(null);
        }} />}
      {renaming && <NameForm title={t('days.renameDay')} initial={day.name} onClose={() => setRenaming(false)}
        onSave={(n) => { repo.renameDay(id, n); setRenaming(false); }} />}
      {deleting && <Confirm danger title={t('dayDetail.deleteTitle')} message={deleting.text} confirmLabel={t('common.delete')}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          const ex = deleting; setDeleting(null);
          await repo.deleteExercise(ex.id);
          toast({ message: t('dayDetail.deleted'), undo: () => repo.restoreExercise(ex) });
        }} />}
    </>
  );
}
