import type { AbsenceLog, Course, LocalDataState, Semester } from '../types/models';

export const BACKUP_FORMAT_VERSION = 1;

export interface BackupPayload {
  app: 'devamsiz';
  version: number;
  exportedAt: string;
  semesters: Semester[];
  courses: Course[];
  logs: AbsenceLog[];
}

export type ParseBackupResult =
  | { ok: true; data: LocalDataState }
  | { ok: false; error: 'invalid_json' | 'invalid_schema' };

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isIsoString(val: unknown): val is string {
  return typeof val === 'string' && !Number.isNaN(Date.parse(val));
}

function stripOwner<T extends { userId?: string | null }>(row: T): T {
  return { ...row, userId: null };
}

/**
 * Serializes local semesters, courses, and logs into a portable JSON backup file.
 * Strips userId so restored backups cleanly belong to whichever profile imports them.
 */
export function createBackupJson(state: LocalDataState): string {
  const payload: BackupPayload = {
    app: 'devamsiz',
    version: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    semesters: state.semesters.map(stripOwner),
    courses: state.courses.map(stripOwner),
    logs: state.logs.map(stripOwner),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Strictly validates an imported JSON backup before merging into local state.
 */
export function parseBackupJson(raw: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'invalid_schema' };
  }

  const record = parsed as Record<string, unknown>;
  if (
    record.app !== 'devamsiz' ||
    record.version !== BACKUP_FORMAT_VERSION ||
    !Array.isArray(record.semesters) ||
    !Array.isArray(record.courses) ||
    !Array.isArray(record.logs)
  ) {
    return { ok: false, error: 'invalid_schema' };
  }

  const semesters: Semester[] = [];
  const semesterIds = new Set<string>();
  for (const item of record.semesters) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'invalid_schema' };
    }
    const s = item as Record<string, unknown>;
    if (
      !isNonEmptyString(s.id) ||
      !isNonEmptyString(s.name) ||
      typeof s.isActive !== 'boolean' ||
      !isIsoString(s.createdAt) ||
      !isIsoString(s.updatedAt) ||
      (s.archivedAt !== null &&
        s.archivedAt !== undefined &&
        !isIsoString(s.archivedAt))
    ) {
      return { ok: false, error: 'invalid_schema' };
    }
    semesterIds.add(s.id);
    semesters.push({
      id: s.id,
      userId: null,
      name: s.name.trim(),
      isActive: s.isActive,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      archivedAt: (s.archivedAt as string | null | undefined) ?? null,
    });
  }

  const courses: Course[] = [];
  const courseIds = new Set<string>();
  for (const item of record.courses) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'invalid_schema' };
    }
    const c = item as Record<string, unknown>;
    if (
      !isNonEmptyString(c.id) ||
      !isNonEmptyString(c.semesterId) ||
      !semesterIds.has(c.semesterId) ||
      !isNonEmptyString(c.name) ||
      typeof c.maxAbsences !== 'number' ||
      !Number.isFinite(c.maxAbsences) ||
      c.maxAbsences <= 0 ||
      (c.unit !== 'saat' && c.unit !== 'ders') ||
      typeof c.step !== 'number' ||
      !Number.isFinite(c.step) ||
      c.step <= 0 ||
      typeof c.sortOrder !== 'number' ||
      !Number.isFinite(c.sortOrder) ||
      !isIsoString(c.createdAt) ||
      !isIsoString(c.updatedAt) ||
      (c.deletedAt !== null &&
        c.deletedAt !== undefined &&
        !isIsoString(c.deletedAt))
    ) {
      return { ok: false, error: 'invalid_schema' };
    }
    courseIds.add(c.id);
    courses.push({
      id: c.id,
      userId: null,
      semesterId: c.semesterId,
      name: c.name.trim(),
      maxAbsences: c.maxAbsences,
      unit: c.unit,
      step: c.step,
      sortOrder: Math.trunc(c.sortOrder),
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      deletedAt: (c.deletedAt as string | null | undefined) ?? null,
    });
  }

  const logs: AbsenceLog[] = [];
  for (const item of record.logs) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'invalid_schema' };
    }
    const l = item as Record<string, unknown>;
    if (
      !isNonEmptyString(l.id) ||
      !isNonEmptyString(l.courseId) ||
      !courseIds.has(l.courseId) ||
      typeof l.delta !== 'number' ||
      !Number.isFinite(l.delta) ||
      !isIsoString(l.createdAt)
    ) {
      return { ok: false, error: 'invalid_schema' };
    }
    logs.push({
      id: l.id,
      userId: null,
      courseId: l.courseId,
      delta: l.delta,
      createdAt: l.createdAt,
    });
  }

  return {
    ok: true,
    data: {
      semesters,
      courses,
      logs,
      lastSyncedAt: null,
    },
  };
}
