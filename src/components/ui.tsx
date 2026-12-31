import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// ---------- Modal ----------
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white dark:bg-[#1a1a26] rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">{title}</h2>
        {children}
      </div>
    </div>
  );
}

// ---------- Confirm ----------
export function Confirm({ title, message, confirmLabel, danger, onConfirm, onCancel }: {
  title: string; message?: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal title={title} onClose={onCancel}>
      {message && <p className="mb-5 text-slate-600 dark:text-slate-300">{message}</p>}
      <div className="flex gap-3">
        <button className="btn-ghost flex-1" onClick={onCancel}>{t('common.cancel')}</button>
        <button className={(danger ? 'btn-danger' : 'btn-primary') + ' flex-1'} onClick={onConfirm}>{confirmLabel ?? t('common.confirm')}</button>
      </div>
    </Modal>
  );
}

// ---------- Toast ----------
interface ToastOpts { message: string; undo?: () => void }
const ToastCtx = createContext<(t: ToastOpts) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t: tr } = useTranslation();
  const [t, setT] = useState<ToastOpts | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((o: ToastOpts) => {
    setT(o);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setT(null), o.undo ? 6000 : 2500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && (
        <div className="fixed left-4 right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center" role="status">
          <div className="flex items-center gap-4 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 shadow-lg">
            <span>{t.message}</span>
            {t.undo && (
              <button className="font-semibold text-indigo-300 dark:text-indigo-600 min-h-[32px]"
                onClick={() => { t.undo!(); setT(null); }}>{tr('common.undo')}</button>
            )}
          </div>
        </div>
      )}
    </ToastCtx.Provider>
  );
}

// ---------- Menu ⋯ ----------
export function Menu({ items }: { items: { label: string; onClick: () => void; danger?: boolean }[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button className="icon-btn" aria-label={t('common.moreActions')} onClick={(e) => { e.stopPropagation(); setOpen(!open); }}>⋯</button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-1 min-w-[10rem] rounded-xl bg-white dark:bg-[#1f1f2e] shadow-xl border border-slate-200 dark:border-white/10 py-1">
            {items.map((i) => (
              <button key={i.label} onClick={() => { setOpen(false); i.onClick(); }}
                className={'block w-full text-left px-4 min-h-[44px] ' + (i.danger ? 'text-red-600' : '')}>{i.label}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Value stepper ----------
import { fmt, parseNum } from '../lib/util';
export function ValueStepper({ value, step, unit, onChange }: {
  value: number; step: number; unit?: string; onChange: (v: number) => void;
}) {
  const { t } = useTranslation();
  const [edit, setEdit] = useState(false);
  const [txt, setTxt] = useState('');
  const commit = () => {
    const n = parseNum(txt);
    if (n !== null) onChange(n);
    setEdit(false);
  };
  return (
    <div className="flex items-center gap-1 shrink-0">
      <button className="icon-btn bg-slate-200 dark:bg-white/10 text-xl" aria-label={t('common.decrease')}
        onClick={() => onChange(Math.max(0, value - step))}>−</button>
      {edit ? (
        <input autoFocus inputMode="decimal" className="input !w-20 text-center" value={txt}
          onChange={(e) => setTxt(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
      ) : (
        <button className="min-w-[4rem] min-h-[44px] px-1 text-center font-semibold tabular-nums"
          aria-label={t('common.editValue')} onClick={() => { setTxt(fmt(value)); setEdit(true); }}>
          {fmt(value)}{unit && <span className="text-xs font-normal text-slate-500 ml-0.5">{unit}</span>}
        </button>
      )}
      <button className="icon-btn bg-slate-200 dark:bg-white/10 text-xl" aria-label={t('common.increase')}
        onClick={() => onChange(value + step)}>+</button>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-center text-slate-500 py-12 px-6">{children}</p>;
}

export function Header({ title, back, right }: { title: string; back?: () => void; right?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 flex items-center gap-1 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 bg-slate-50/90 dark:bg-[#0f0f17]/90 backdrop-blur">
      {back && <button className="icon-btn text-xl" aria-label={t('common.back')} onClick={back}>‹</button>}
      <h1 className="flex-1 text-xl font-bold truncate px-1">{title}</h1>
      {right}
    </header>
  );
}
