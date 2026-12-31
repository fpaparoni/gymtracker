export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/** Accepts a comma as decimal separator. Returns null if invalid. */
export function parseNum(s: string): number | null {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
}

/** Avoids floating point errors (e.g. 0.1+0.2). */
export const round = (n: number): number => Math.round(n * 1000) / 1000;

let locale = 'en';
/** Active UI locale used by the formatting helpers (set by lib/i18n.ts). */
export const setLocale = (l: string) => { locale = l; };
export const getLocale = () => locale;

/** Locale-aware number (decimal separator follows the language; no digit grouping, so it stays editable). */
export const fmt = (n: number): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 3, useGrouping: false }).format(round(n));

export const fmtDate = (t: number): string =>
  new Date(t).toLocaleDateString(locale, { day: '2-digit', month: 'short' });

export const fmtDateFull = (t: number): string =>
  new Date(t).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });

export function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
