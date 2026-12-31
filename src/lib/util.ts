export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/** Accetta la virgola come separatore decimale. Ritorna null se non valido. */
export function parseNum(s: string): number | null {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
}

/** Evita errori di floating point (es. 0.1+0.2). */
export const round = (n: number): number => Math.round(n * 1000) / 1000;

export const fmt = (n: number): string => String(round(n)).replace('.', ',');

export const fmtDate = (t: number): string =>
  new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });

export const fmtDateFull = (t: number): string =>
  new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });

export function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
