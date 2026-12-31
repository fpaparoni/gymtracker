import { beforeEach, describe, expect, it } from 'vitest';
import { AuraDB } from '../db';
import * as repo from '../db/repo';
import { buildReport, streakWeeks } from '../lib/stats';
import { parseNum } from '../lib/util';

let db: AuraDB;
beforeEach(async () => {
  db = new AuraDB('test-' + Math.random());
  repo.useDb(db);
});

async function setup() {
  const day = await repo.createDay('Gambe');
  const sq = await repo.addExercise(day.id, { text: 'Squat', value: 60, unit: 'kg', step: 2.5 });
  const lp = await repo.addExercise(day.id, { text: 'Leg press', value: 100, step: 5 });
  return { day, sq, lp };
}

describe('session', () => {
  it('creates a snapshot and does not duplicate active sessions', async () => {
    const { day } = await setup();
    const s = await repo.startSession(day.id);
    const s2 = await repo.startSession(day.id);
    expect(s2.id).toBe(s.id);
    const items = await db.sessionItems.where('sessionId').equals(s.id).sortBy('order');
    expect(items.map((i) => i.textSnapshot)).toEqual(['Squat', 'Leg press']);
  });

  it('changing a value in a session updates exercise and snapshot', async () => {
    const { day, sq } = await setup();
    const s = await repo.startSession(day.id);
    const [it] = await db.sessionItems.where('sessionId').equals(s.id).sortBy('order');
    await repo.setItemValue(it.id, 62.5);
    expect((await db.exercises.get(sq.id))!.value).toBe(62.5);
    expect((await db.sessionItems.get(it.id))!.valueSnapshot).toBe(62.5);
  });

  it('editing an exercise later does not alter history; deleting a day keeps sessions', async () => {
    const { day, sq } = await setup();
    const s = await repo.startSession(day.id);
    const items = await db.sessionItems.where('sessionId').equals(s.id).toArray();
    for (const i of items) await repo.toggleItem(i.id);
    await repo.finishSession(s.id);
    await repo.setExerciseValue(sq.id, 999);
    await repo.deleteDay(day.id);
    const r = buildReport(await db.sessions.toArray(), await db.sessionItems.toArray(), new Map());
    expect(r.groups[0].dayName).toBe('Gambe');
    expect(r.groups[0].exercises.find((e) => e.text === 'Squat')!.last).toBe(60);
  });

  it('undo day deletion', async () => {
    const { day } = await setup();
    const snap = await repo.deleteDay(day.id);
    expect(await db.exercises.count()).toBe(0);
    await repo.restoreDay(snap!);
    expect(await db.exercises.count()).toBe(2);
  });
});

describe('report', () => {
  it('series, delta, filter and completed-only', async () => {
    const { day, sq } = await setup();
    for (const v of [60, 62.5, 65]) {
      const s = await repo.startSession(day.id);
      const items = await db.sessionItems.where('sessionId').equals(s.id).toArray();
      await repo.setItemValue(items.find((i) => i.exerciseId === sq.id)!.id, v);
      for (const i of items) await repo.toggleItem(i.id);
      await repo.finishSession(s.id);
      await new Promise((r) => setTimeout(r, 3));
    }
    const s = await repo.startSession(day.id);
    await repo.abandonSession(s.id);
    const sessions = await db.sessions.toArray(), items = await db.sessionItems.toArray();
    const r = buildReport(sessions, items, new Map([[day.id, 'Gambe']]));
    expect(r.summary.sessions).toBe(3);
    const e = r.groups[0].exercises.find((x) => x.text === 'Squat')!;
    expect(e.points.map((p) => p.value)).toEqual([60, 62.5, 65]);
    expect(e.delta).toBe(5);
    expect(e.pct).toBeCloseTo(8.33, 1);
    expect(buildReport(sessions, items, new Map(), { dayId: 'altro' }).groups).toEqual([]);
  });

  it('weekly streak', () => {
    const now = new Date(2026, 5, 17).getTime(); // Wednesday
    const w = (d: number) => now - d * 86400000;
    expect(streakWeeks([w(0), w(7), w(14)], now)).toBe(3);
    expect(streakWeeks([w(7), w(14)], now)).toBe(2);
    expect(streakWeeks([w(0), w(14)], now)).toBe(1);
    expect(streakWeeks([], now)).toBe(0);
  });
});

describe('export/import', () => {
  it('round trip', async () => {
    const { day } = await setup();
    const s = await repo.startSession(day.id);
    await repo.finishSession(s.id);
    const dump = JSON.parse(JSON.stringify(await repo.exportAll()));
    await repo.clearAll();
    expect(await db.days.count()).toBe(0);
    await repo.importAll(dump);
    expect(await repo.exportAll()).toEqual({ ...dump, exportedAt: expect.any(Number) });
  });
  it('rejects invalid files', async () => {
    await expect(repo.importAll({ foo: 1 })).rejects.toThrow();
  });
});

describe('util', () => {
  it('parseNum accepts a comma', () => {
    expect(parseNum('2,5')).toBe(2.5);
    expect(parseNum('')).toBeNull();
    expect(parseNum('-1')).toBeNull();
    expect(parseNum('abc')).toBeNull();
  });
});
