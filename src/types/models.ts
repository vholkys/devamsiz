export type AbsenceUnit = 'saat' | 'ders';

export type RiskLevel =
  | 'safe'
  | 'caution'
  | 'critical'
  | 'at_limit'
  | 'over_limit';

export type ThemePreference = 'system' | 'light' | 'dark';

export type SyncStatus =
  | 'local'
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'unavailable';

export interface Semester {
  id: string;
  userId?: string | null;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface Course {
  id: string;
  userId?: string | null;
  semesterId: string;
  name: string;
  maxAbsences: number;
  unit: AbsenceUnit;
  step: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface AbsenceLog {
  id: string;
  userId?: string | null;
  courseId: string;
  delta: number;
  createdAt: string;
}

export interface LocalDataState {
  semesters: Semester[];
  courses: Course[];
  logs: AbsenceLog[];
  lastSyncedAt: string | null;
  // A device may add courses before the account's first successful pull.
  provisionalSemesterId?: string;
}

export interface UndoAction {
  courseId: string;
  courseName: string;
  unit: AbsenceUnit;
  deltaApplied: number;
  timestamp: number;
}

export interface RiskSummary {
  level: RiskLevel;
  color: string;
  ratio: number;
  remaining: number;
  overBy: number;
  isAtOrOverLimit: boolean;
}
