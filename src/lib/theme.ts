export type Theme = 'system' | 'light' | 'dark';
const KEY = 'aura.theme';
export function getTheme(): Theme {
  try { return (localStorage.getItem(KEY) as Theme) || 'system'; } catch { return 'system'; }
}
export function applyTheme(t: Theme = getTheme()) {
  const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}
export function setTheme(t: Theme) {
  try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
  applyTheme(t);
}
const BK = 'aura.lastBackup';
export const getLastBackup = (): number | null => { try { return Number(localStorage.getItem(BK)) || null; } catch { return null; } };
export const setLastBackup = (t: number) => { try { localStorage.setItem(BK, String(t)); } catch { /* ignore */ } };
