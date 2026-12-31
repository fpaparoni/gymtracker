import type { Session, SessionItem } from '../db/types';
import { round } from './util';

export interface Point { t: number; value: number; sessionId: string }
export interface ExerciseSeries {
  exerciseId: string; text: string; unit?: string; points: Point[];
  first: number; last: number; min: number; max: number; delta: number; pct: number | null;
}
export interface DayGroup { dayId: string; dayName: string; exercises: ExerciseSeries[] }
export interface Summary { sessions: number; perWeek: number; streakWeeks: number }
export interface Report { summary: Summary; groups: DayGroup[] }

const DAY = 86400000;
/** Lunedì 00:00 locale della settimana di t, come numero (epoch ms). */
export function weekStart(t: number): number {
  const d = new Date(t);
  const dow = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow).getTime();
}

/** Settimane consecutive con >=1 sessione, contando all'indietro da questa (o dalla scorsa se questa è ancora vuota). */
export function streakWeeks(times: number[], now = Date.now()): number {
  const weeks = new Set(times.map(weekStart));
  let w = weekStart(now);
  if (!weeks.has(w)) w = weekStart(w - 3 * DAY);
  let n = 0;
  while (weeks.has(w)) { n++; w = weekStart(w - 3 * DAY); }
  return n;
}

export interface ReportOpts { dayId?: string | null; since?: number | null; now?: number }

export function buildReport(
  sessions: Session[], items: SessionItem[], dayNames: Map<string, string>, opts: ReportOpts = {},
): Report {
  const now = opts.now ?? Date.now();
  const ok = sessions
    .filter((s) => s.status === 'completed')
    .filter((s) => !opts.dayId || s.dayId === opts.dayId)
    .filter((s) => !opts.since || (s.endedAt ?? s.startedAt) >= opts.since);
  const byId = new Map(ok.map((s) => [s.id, s]));
  const times = ok.map((s) => s.endedAt ?? s.startedAt);

  const first = times.length ? Math.min(...times) : now;
  const weeksSpan = Math.max(1, (now - Math.min(first, now)) / (7 * DAY));
  const summary: Summary = {
    sessions: ok.length,
    perWeek: ok.length ? round(ok.length / Math.max(1, Math.ceil(weeksSpan))) : 0,
    streakWeeks: streakWeeks(times, now),
  };

  // dayId -> exerciseId -> items
  const acc = new Map<string, Map<string, { s: Session; it: SessionItem }[]>>();
  for (const it of items) {
    if (!it.done) continue;
    const s = byId.get(it.sessionId);
    if (!s) continue;
    const dm = acc.get(s.dayId) ?? new Map();
    const arr = dm.get(it.exerciseId) ?? [];
    arr.push({ s, it });
    dm.set(it.exerciseId, arr);
    acc.set(s.dayId, dm);
  }

  const groups: DayGroup[] = [];
  for (const [dayId, dm] of acc) {
    const exercises: ExerciseSeries[] = [];
    for (const [exerciseId, arr] of dm) {
      arr.sort((a, b) => (a.s.endedAt ?? a.s.startedAt) - (b.s.endedAt ?? b.s.startedAt));
      const points = arr.map(({ s, it }) => ({ t: s.endedAt ?? s.startedAt, value: it.valueSnapshot, sessionId: s.id }));
      const vals = points.map((p) => p.value);
      const f = vals[0], l = vals[vals.length - 1];
      const lastIt = arr[arr.length - 1].it;
      exercises.push({
        exerciseId, text: lastIt.textSnapshot, unit: lastIt.unitSnapshot, points,
        first: f, last: l, min: Math.min(...vals), max: Math.max(...vals),
        delta: round(l - f), pct: f > 0 ? round(((l - f) / f) * 100) : null,
      });
    }
    exercises.sort((a, b) => a.text.localeCompare(b.text, 'it'));
    const named = dayNames.get(dayId) ?? [...byId.values()].filter((s) => s.dayId === dayId).sort((a, b) => b.startedAt - a.startedAt)[0]?.dayNameSnapshot ?? 'Giornata eliminata';
    groups.push({ dayId, dayName: named, exercises });
  }
  groups.sort((a, b) => a.dayName.localeCompare(b.dayName, 'it'));
  return { summary, groups };
}
