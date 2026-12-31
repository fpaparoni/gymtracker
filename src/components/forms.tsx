import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from './ui';
import { fmt, parseNum } from '../lib/util';
import type { Exercise } from '../db/types';
import type { ExerciseInput } from '../db/repo';

export function NameForm({ title, initial = '', onSave, onClose }: {
  title: string; initial?: string; onSave: (name: string) => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const ok = name.trim().length > 0;
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onSave(name); }}>
        <input autoFocus className="input mb-4" placeholder={t('days.namePlaceholder')} value={name}
          onChange={(e) => setName(e.target.value)} maxLength={80} />
        <div className="flex gap-3">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="btn-primary flex-1" disabled={!ok}>{t('common.save')}</button>
        </div>
      </form>
    </Modal>
  );
}

export function ExerciseForm({ initial, onSave, onClose }: {
  initial?: Exercise; onSave: (e: ExerciseInput) => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(initial?.text ?? '');
  const [value, setValue] = useState(initial ? fmt(initial.value) : '0');
  const [unit, setUnit] = useState(initial?.unit ?? '');
  const [step, setStep] = useState(initial ? fmt(initial.step) : '1');
  const v = parseNum(value), s = parseNum(step);
  const ok = text.trim().length > 0 && v !== null && s !== null && s > 0;
  return (
    <Modal title={initial ? t('exerciseForm.editTitle') : t('exerciseForm.newTitle')} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onSave({ text, value: v!, unit, step: s! }); }} className="space-y-3">
        <label className="block text-sm">{t('exerciseForm.description')}
          <textarea autoFocus className="input !py-2 mt-1" rows={2} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={t('exerciseForm.descriptionPlaceholder')} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm">{t('exerciseForm.value')}
            <input className="input mt-1" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <label className="block text-sm">{t('exerciseForm.unit')}
            <input className="input mt-1" placeholder={t('exerciseForm.unitPlaceholder')} value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={10} />
          </label>
          <label className="block text-sm">{t('exerciseForm.step')}
            <input className="input mt-1" inputMode="decimal" value={step} onChange={(e) => setStep(e.target.value)} />
          </label>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="btn-primary flex-1" disabled={!ok}>{t('common.save')}</button>
        </div>
      </form>
    </Modal>
  );
}
