import type { AbsenceLog, Course, LocalDataState, Semester } from '../types/models';

function parseTime(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Merges local and remote semesters using last-write-wins by updatedAt.
 * Ensures at most one semester remains active (most recently updated wins).
 */
export function mergeSemesters(
  local: readonly Semester[],
  remote: readonly Semester[],
): Semester[] {
  const byId = new Map<string, Semester>();

  for (const sem of local) {
    byId.set(sem.id, sem);
  }

  for (const sem of remote) {
    const existing = byId.get(sem.id);
    if (!existing || parseTime(sem.updatedAt) >= parseTime(existing.updatedAt)) {
      byId.set(sem.id, sem);
    }
  }

  const merged = Array.from(byId.values()).sort(
    (a, b) => parseTime(b.createdAt) - parseTime(a.createdAt),
  );

  // Enforce a single active semester (most recently updated active one wins)
  const activeList = merged
    .filter((s) => s.isActive && !s.archivedAt)
    .sort((a, b) => parseTime(b.updatedAt) - parseTime(a.updatedAt));

  if (activeList.length > 1) {
    const keepActiveId = activeList[0].id;
    return merged.map((s) =>
      s.isActive && s.id !== keepActiveId
        ? { ...s, isActive: false, archivedAt: s.archivedAt ?? s.updatedAt }
        : s,
    );
  }

  return merged;
}

/**
 * Merges local and remote courses using last-write-wins by updatedAt (including soft deletes).
 */
export function mergeCourses(
  local: readonly Course[],
  remote: readonly Course[],
): Course[] {
  const byId = new Map<string, Course>();

  for (const course of local) {
    byId.set(course.id, course);
  }

  for (const course of remote) {
    const existing = byId.get(course.id);
    if (
      !existing ||
      parseTime(course.updatedAt) >= parseTime(existing.updatedAt)
    ) {
      byId.set(course.id, course);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    return parseTime(a.createdAt) - parseTime(b.createdAt);
  });
}

/**
 * Pure append-only union deduplicated by id, newest first.
 * Simultaneous taps from two devices are always preserved without loss.
 */
export function mergeLogs(
  local: readonly AbsenceLog[],
  remote: readonly AbsenceLog[],
): AbsenceLog[] {
  const byId = new Map<string, AbsenceLog>();

  for (const log of local) {
    byId.set(log.id, log);
  }

  for (const log of remote) {
    if (!byId.has(log.id)) {
      byId.set(log.id, log);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => parseTime(b.createdAt) - parseTime(a.createdAt),
  );
}

// Only a first-use placeholder may be absorbed into a cloud semester.
// An explicit "New semester" is a real change even before adding a course.
export function alignFirstSemester(local: LocalDataState, remote: Semester[]): LocalDataState {
  const placeholder = local.provisionalSemesterId;
  const active = remote.find(s => s.isActive && !s.archivedAt);
  if (!placeholder || !active || active.id === placeholder) return local;
  return {
    ...local,
    semesters: local.semesters.filter(s => s.id !== placeholder),
    courses: local.courses.map(c => c.semesterId === placeholder
      ? { ...c, semesterId: active.id } : c),
    provisionalSemesterId: undefined,
  };
}
