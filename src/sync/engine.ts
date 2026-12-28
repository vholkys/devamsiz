import { supabase } from '../lib/supabase';
import type {
  AbsenceLog,
  AbsenceUnit,
  Course,
  LocalDataState,
  Semester,
} from '../types/models';
import { alignFirstSemester, mergeCourses, mergeLogs, mergeSemesters } from './merge';

interface RemoteSemesterRow {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

interface RemoteCourseRow {
  id: string;
  user_id: string;
  semester_id: string;
  name: string;
  max_absences: number | string;
  unit: AbsenceUnit;
  step: number | string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface RemoteLogRow {
  id: string;
  user_id: string;
  course_id: string;
  delta: number | string;
  created_at: string;
}

function mapRemoteSemester(row: RemoteSemesterRow): Semester {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at,
  };
}

function mapRemoteCourse(row: RemoteCourseRow): Course {
  return {
    id: row.id,
    userId: row.user_id,
    semesterId: row.semester_id,
    name: row.name,
    maxAbsences: Number(row.max_absences),
    unit: row.unit === 'ders' ? 'ders' : 'saat',
    step: Number(row.step) > 0 ? Number(row.step) : 1,
    sortOrder: Number(row.sort_order) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapRemoteLog(row: RemoteLogRow): AbsenceLog {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    delta: Number(row.delta),
    createdAt: row.created_at,
  };
}

// Fetch the entire history, including accounts that exceed the API row limit.
async function readRows<T>(table: string, columns: string, userId: string): Promise<T[]> {
  if (!supabase) throw new Error('Storage unavailable');
  const rows: T[] = [];
  const size = 500;
  for (;;) {
    const { data, error, count } = await supabase.from(table)
      .select(columns, { count: 'exact' })
      .eq('user_id', userId)
      .order('id')
      .range(rows.length, rows.length + size - 1);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (count === null ? page.length < size : rows.length >= count) return rows;
    if (!page.length) throw new Error('Incomplete response');
  }
}

export type SyncResult =
  | { ok: true; state: LocalDataState }
  | { ok: false; reason: 'unconfigured' | 'unavailable'; message?: string };

/**
 * Pulls remote rows, merges with local state using CRDT-style append-only logs
 * + last-write-wins metadata, and pushes missing/newer rows back to Supabase.
 * Never throws or wipes local data when offline or when free project is paused.
 */
export async function syncWithSupabase(
  userId: string,
  localState: LocalDataState,
): Promise<SyncResult> {
  if (!supabase) {
    return { ok: false, reason: 'unconfigured' };
  }

  if ([...localState.semesters, ...localState.courses, ...localState.logs]
    .some(row => row.userId !== userId)) {
    return { ok: false, reason: 'unavailable' };
  }

  try {
    const [semesters, courses, logs] = await Promise.all([
      readRows<RemoteSemesterRow>('semesters',
        'id,user_id,name,is_active,created_at,updated_at,archived_at', userId),
      readRows<RemoteCourseRow>('courses',
        'id,user_id,semester_id,name,max_absences,unit,step,sort_order,created_at,updated_at,deleted_at', userId),
      readRows<RemoteLogRow>('absence_logs', 'id,user_id,course_id,delta,created_at', userId),
    ]);
    const remoteSemesters = semesters.map(mapRemoteSemester);
    const remoteCourses = courses.map(mapRemoteCourse);
    const remoteLogs = logs.map(mapRemoteLog);

    const aligned = alignFirstSemester(localState, remoteSemesters);
    const mergedSemesters = mergeSemesters(aligned.semesters, remoteSemesters);
    const mergedCourses = mergeCourses(aligned.courses, remoteCourses);
    const mergedLogs = mergeLogs(localState.logs, remoteLogs);

    const remoteSemMap = new Map(remoteSemesters.map((s) => [s.id, s]));
    const semToPush = mergedSemesters.filter((sem) => {
      const rem = remoteSemMap.get(sem.id);
      if (!rem) return true;
      return (
        Date.parse(sem.updatedAt) > Date.parse(rem.updatedAt) ||
        sem.isActive !== rem.isActive ||
        sem.archivedAt !== rem.archivedAt
      );
    });

    if (semToPush.length > 0) {
      const { error } = await supabase.from('semesters').upsert(
        semToPush.map((sem) => ({
          id: sem.id,
          user_id: userId,
          name: sem.name,
          is_active: sem.isActive,
          created_at: sem.createdAt,
          updated_at: sem.updatedAt,
          archived_at: sem.archivedAt,
        })),
        { onConflict: 'id' },
      );
      if (error) {
        return { ok: false, reason: 'unavailable', message: error.message };
      }
    }

    const remoteCourseMap = new Map(remoteCourses.map((c) => [c.id, c]));
    const coursesToPush = mergedCourses.filter((course) => {
      const rem = remoteCourseMap.get(course.id);
      if (!rem) return true;
      return Date.parse(course.updatedAt) > Date.parse(rem.updatedAt);
    });

    if (coursesToPush.length > 0) {
      const { error } = await supabase.from('courses').upsert(
        coursesToPush.map((course) => ({
          id: course.id,
          user_id: userId,
          semester_id: course.semesterId,
          name: course.name,
          max_absences: course.maxAbsences,
          unit: course.unit,
          step: course.step,
          sort_order: course.sortOrder,
          created_at: course.createdAt,
          updated_at: course.updatedAt,
          deleted_at: course.deletedAt,
        })),
        { onConflict: 'id' },
      );
      if (error) {
        return { ok: false, reason: 'unavailable', message: error.message };
      }
    }

    const remoteLogIds = new Set(remoteLogs.map((l) => l.id));
    const logsToPush = mergedLogs.filter((log) => !remoteLogIds.has(log.id));

    if (logsToPush.length > 0) {
      const { error } = await supabase.from('absence_logs').upsert(
        logsToPush.map((log) => ({
          id: log.id,
          user_id: userId,
          course_id: log.courseId,
          delta: log.delta,
          created_at: log.createdAt,
        })),
        { onConflict: 'id', ignoreDuplicates: true },
      );
      if (error) {
        return { ok: false, reason: 'unavailable', message: error.message };
      }
    }

    const syncedAt = new Date().toISOString();
    return {
      ok: true,
      state: {
        semesters: mergedSemesters,
        courses: mergedCourses,
        logs: mergedLogs,
        lastSyncedAt: syncedAt,
      },
    };
  } catch (err) {
    return {
      ok: false,
      reason: 'unavailable',
      message: err instanceof Error ? err.message : 'Network error',
    };
  }
}
