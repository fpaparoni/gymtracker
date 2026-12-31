export interface Day { id: string; name: string; order: number; createdAt: number }
export interface Exercise {
  id: string; dayId: string; text: string; value: number; unit?: string; step: number;
  order: number; createdAt: number;
}
export type SessionStatus = 'in_progress' | 'completed' | 'abandoned';
export interface Session {
  id: string; dayId: string; dayNameSnapshot: string; startedAt: number; endedAt?: number;
  status: SessionStatus;
}
export interface SessionItem {
  id: string; sessionId: string; exerciseId: string; textSnapshot: string; valueSnapshot: number;
  unitSnapshot?: string; stepSnapshot: number; done: boolean; doneAt?: number; order: number;
}
export interface ExportFile {
  app: 'GymTracker'; schemaVersion: 1; exportedAt: number;
  days: Day[]; exercises: Exercise[]; sessions: Session[]; sessionItems: SessionItem[];
}
