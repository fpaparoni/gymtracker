import Dexie, { type Table } from 'dexie';
import type { Day, Exercise, Session, SessionItem } from './types';

export class AuraDB extends Dexie {
  days!: Table<Day, string>;
  exercises!: Table<Exercise, string>;
  sessions!: Table<Session, string>;
  sessionItems!: Table<SessionItem, string>;
  constructor(name = 'gymtracker') {
    super(name);
    this.version(1).stores({
      days: 'id, order',
      exercises: 'id, dayId, order',
      sessions: 'id, dayId, status, startedAt',
      sessionItems: 'id, sessionId, exerciseId',
    });
  }
}
export const db = new AuraDB();
