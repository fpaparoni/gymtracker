import { db as defaultDb, type AuraDB } from './index';
import type { Day, Exercise, ExportFile, Session, SessionItem } from './types';
import { uid, round } from '../lib/util';

let _db: AuraDB = defaultDb;
/** Solo per i test. */
export const useDb = (d: AuraDB) => { _db = d; };

// ---------- Giornate ----------
export async function createDay(name: string): Promise<Day> {
  const last = await _db.days.orderBy('order').last();
  const day: Day = { id: uid(), name: name.trim(), order: (last?.order ?? -1) + 1, createdAt: Date.now() };
  await _db.days.add(day);
  return day;
}
export const renameDay = (id: string, name: string) => _db.days.update(id, { name: name.trim() });

export async function duplicateDay(id: string): Promise<void> {
  await _db.transaction('rw', _db.days, _db.exercises, async () => {
    const src = await _db.days.get(id);
    if (!src) return;
    const last = await _db.days.orderBy('order').last();
    const copy: Day = { id: uid(), name: `${src.name} (copia)`, order: (last?.order ?? -1) + 1, createdAt: Date.now() };
    await _db.days.add(copy);
    const exs = await _db.exercises.where('dayId').equals(id).sortBy('order');
    await _db.exercises.bulkAdd(exs.map((e) => ({ ...e, id: uid(), dayId: copy.id, createdAt: Date.now() })));
  });
}

export interface DaySnapshot { day: Day; exercises: Exercise[] }
/** Elimina giornata ed esercizi; lo storico (sessioni) resta. Ritorna uno snapshot per l'undo. */
export async function deleteDay(id: string): Promise<DaySnapshot | null> {
  return _db.transaction('rw', _db.days, _db.exercises, async () => {
    const day = await _db.days.get(id);
    if (!day) return null;
    const exercises = await _db.exercises.where('dayId').equals(id).toArray();
    await _db.exercises.bulkDelete(exercises.map((e) => e.id));
    await _db.days.delete(id);
    return { day, exercises };
  });
}
export async function restoreDay(s: DaySnapshot): Promise<void> {
  await _db.transaction('rw', _db.days, _db.exercises, async () => {
    await _db.days.put(s.day);
    await _db.exercises.bulkPut(s.exercises);
  });
}

async function swapOrder<T extends { id: string; order: number }>(
  table: { update(id: string, ch: { order: number }): Promise<number> }, list: T[], id: string, dir: -1 | 1,
) {
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  // riassegna ordini consecutivi per evitare duplicati
  const arr = [...list];
  [arr[i], arr[j]] = [arr[j], arr[i]];
  await Promise.all(arr.map((x, k) => table.update(x.id, { order: k })));
}
export async function moveDay(id: string, dir: -1 | 1) {
  await _db.transaction('rw', _db.days, async () => swapOrder(_db.days, await _db.days.orderBy('order').toArray(), id, dir));
}

// ---------- Esercizi ----------
export interface ExerciseInput { text: string; value: number; unit?: string; step: number }
export async function addExercise(dayId: string, input: ExerciseInput): Promise<Exercise> {
  const list = await _db.exercises.where('dayId').equals(dayId).sortBy('order');
  const ex: Exercise = {
    id: uid(), dayId, text: input.text.trim(), value: input.value,
    unit: input.unit?.trim() || undefined, step: input.step > 0 ? input.step : 1,
    order: (list[list.length - 1]?.order ?? -1) + 1, createdAt: Date.now(),
  };
  await _db.exercises.add(ex);
  return ex;
}
export const updateExercise = (id: string, input: ExerciseInput) =>
  _db.exercises.update(id, {
    text: input.text.trim(), value: input.value, unit: input.unit?.trim() || undefined,
    step: input.step > 0 ? input.step : 1,
  });
export const setExerciseValue = (id: string, value: number) => _db.exercises.update(id, { value: Math.max(0, round(value)) });
export async function deleteExercise(id: string): Promise<Exercise | undefined> {
  const ex = await _db.exercises.get(id);
  await _db.exercises.delete(id);
  return ex;
}
export const restoreExercise = (ex: Exercise) => _db.exercises.put(ex);
export async function moveExercise(dayId: string, id: string, dir: -1 | 1) {
  await _db.transaction('rw', _db.exercises, async () =>
    swapOrder(_db.exercises, await _db.exercises.where('dayId').equals(dayId).sortBy('order'), id, dir));
}

// ---------- Sessioni ----------
export const getActiveSession = () => _db.sessions.where('status').equals('in_progress').first();

/** Avvia una sessione copiando (snapshot) gli esercizi correnti. Se ce n'è già una attiva, la ritorna. */
export async function startSession(dayId: string): Promise<Session> {
  return _db.transaction('rw', _db.days, _db.exercises, _db.sessions, _db.sessionItems, async () => {
    const active = await getActiveSession();
    if (active) return active;
    const day = await _db.days.get(dayId);
    if (!day) throw new Error('Giornata inesistente');
    const exs = await _db.exercises.where('dayId').equals(dayId).sortBy('order');
    const s: Session = { id: uid(), dayId, dayNameSnapshot: day.name, startedAt: Date.now(), status: 'in_progress' };
    await _db.sessions.add(s);
    await _db.sessionItems.bulkAdd(exs.map((e, i): SessionItem => ({
      id: uid(), sessionId: s.id, exerciseId: e.id, textSnapshot: e.text, valueSnapshot: e.value,
      unitSnapshot: e.unit, stepSnapshot: e.step, done: false, order: i,
    })));
    return s;
  });
}
export const toggleItem = async (id: string) => {
  const it = await _db.sessionItems.get(id);
  if (!it) return;
  await _db.sessionItems.update(id, it.done ? { done: false, doneAt: undefined } : { done: true, doneAt: Date.now() });
};
/** Aggiorna il valore nello snapshot della sessione E nell'esercizio corrente. */
export async function setItemValue(id: string, value: number) {
  const v = Math.max(0, round(value));
  await _db.transaction('rw', _db.sessionItems, _db.exercises, async () => {
    const it = await _db.sessionItems.get(id);
    if (!it) return;
    await _db.sessionItems.update(id, { valueSnapshot: v });
    if (await _db.exercises.get(it.exerciseId)) await _db.exercises.update(it.exerciseId, { value: v });
  });
}
export const finishSession = (id: string) => _db.sessions.update(id, { status: 'completed', endedAt: Date.now() });
export const abandonSession = (id: string) => _db.sessions.update(id, { status: 'abandoned', endedAt: Date.now() });

/** Per il riepilogo: valori della precedente sessione completata della stessa giornata. */
export async function previousValues(session: Session): Promise<Map<string, number>> {
  const prev = (await _db.sessions.where('dayId').equals(session.dayId).toArray())
    .filter((s) => s.status === 'completed' && s.id !== session.id && s.startedAt < session.startedAt)
    .sort((a, b) => b.startedAt - a.startedAt);
  const map = new Map<string, number>();
  for (const s of prev) {
    const items = await _db.sessionItems.where('sessionId').equals(s.id).toArray();
    for (const it of items) if (it.done && !map.has(it.exerciseId)) map.set(it.exerciseId, it.valueSnapshot);
  }
  return map;
}

// ---------- Export / Import ----------
export async function exportAll(): Promise<ExportFile> {
  const [days, exercises, sessions, sessionItems] = await Promise.all([
    _db.days.toArray(), _db.exercises.toArray(), _db.sessions.toArray(), _db.sessionItems.toArray(),
  ]);
  return { app: 'GymTracker', schemaVersion: 1, exportedAt: Date.now(), days, exercises, sessions, sessionItems };
}

export function validateExport(x: unknown): ExportFile {
  const f = x as Partial<ExportFile>;
  if (!f || f.app !== 'GymTracker' || f.schemaVersion !== 1) throw new Error('File non valido (non è un backup di GymTracker)');
  for (const k of ['days', 'exercises', 'sessions', 'sessionItems'] as const)
    if (!Array.isArray(f[k])) throw new Error(`File non valido: manca "${k}"`);
  return f as ExportFile;
}

export async function importAll(x: unknown): Promise<void> {
  const f = validateExport(x);
  await _db.transaction('rw', _db.days, _db.exercises, _db.sessions, _db.sessionItems, async () => {
    await Promise.all([_db.days.clear(), _db.exercises.clear(), _db.sessions.clear(), _db.sessionItems.clear()]);
    await _db.days.bulkAdd(f.days);
    await _db.exercises.bulkAdd(f.exercises);
    await _db.sessions.bulkAdd(f.sessions);
    await _db.sessionItems.bulkAdd(f.sessionItems);
  });
}

export async function clearAll(): Promise<void> {
  await _db.transaction('rw', _db.days, _db.exercises, _db.sessions, _db.sessionItems, async () => {
    await Promise.all([_db.days.clear(), _db.exercises.clear(), _db.sessions.clear(), _db.sessionItems.clear()]);
  });
}
