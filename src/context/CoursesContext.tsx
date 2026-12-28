import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import { createProfile } from '../sync/profile';
import { createRepository } from '../sync/storage';
import { t } from '../i18n';
import { syncWithSupabase } from '../sync/engine';
import { mergeCourses, mergeLogs, mergeSemesters } from '../sync/merge';
import type {
  AbsenceLog,
  AbsenceUnit,
  Course,
  LocalDataState,
  Semester,
  SyncStatus,
  UndoAction,
} from '../types/models';
import { createBackupJson, parseBackupJson } from '../utils/backup';
import { triggerSuccess, triggerTap, triggerWarning } from '../utils/haptics';
import {
  computeCurrentAbsences,
  computeSafeDecrementDelta,
  evaluateCourseRisk,
  roundOneDecimal,
  summarizeAbsences,
} from '../utils/risk';
import { generateId } from '../utils/uuid';
import { useAuth } from './AuthContext';

const repository = createRepository(AsyncStorage);

function createInitialSemester(number = 1): Semester {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    name: t('settings.defaultSemesterName', { number }),
    isActive: true,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
}

function emptyState(userId: string | null): LocalDataState {
  const first = { ...createInitialSemester(1), userId };
  return {
    semesters: [first],
    provisionalSemesterId: userId ? first.id : undefined,
    courses: [],
    logs: [],
    lastSyncedAt: null,
  };
}

// Ensure a local tap follows all previously observed events, even in the same millisecond.
function nextLogTime(logs: AbsenceLog[]) {
  return new Date(Math.max(Date.now(), logs.length ? Date.parse(logs[0].createdAt) + 1 : 0)).toISOString();
}

interface CourseInput {
  name: string;
  maxAbsences: number;
  unit: AbsenceUnit;
  step: number;
}

interface CoursesContextValue {
  loaded: boolean;
  activeSemester: Semester | null;
  archivedSemesters: Semester[];
  activeCourses: Course[];
  allCourses: Course[];
  logs: AbsenceLog[];
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  undoAction: UndoAction | null;
  getCourseUsed: (courseId: string) => number;
  getCourseLogs: (courseId: string) => AbsenceLog[];
  getCoursesForSemester: (semesterId: string) => Course[];
  addCourse: (input: CourseInput) => void;
  updateCourse: (courseId: string, input: Partial<CourseInput>) => void;
  deleteCourse: (courseId: string) => void;
  incrementCourse: (courseId: string) => void;
  decrementCourse: (courseId: string) => void;
  resetCourseCounter: (courseId: string) => void;
  undoLastAction: () => void;
  dismissUndo: () => void;
  startNewSemester: (customName?: string) => void;
  storageError: 'read' | 'write' | null;
  retryStorage: () => void;
  guestCount: number;
  decideGuest: (accept: boolean) => Promise<void>;
  removeAccount: (keep: boolean) => Promise<boolean>;
  exportBackup: () => string;
  importBackup: (raw: string) => { ok: boolean; count?: number; error?: string };
  syncNow: () => Promise<void>;
}

const CoursesContext = createContext<CoursesContextValue | null>(null);

export function CoursesProvider({ children }: { children: React.ReactNode }) {
  const { user, loading, deleteAccount, signOut } = useAuth();
  const userId = user?.id ?? null;
  const profile = useMemo(() => createProfile(userId, emptyState(userId), repository, syncWithSupabase),
    [userId]);
  const { persist, syncNow } = profile;
  const { data, loaded, syncStatus, storageError, guestCount } =
    useSyncExternalStore(profile.subscribe, profile.snapshot, profile.snapshot);

  const [undo, setUndo] = useState<{ profile: typeof profile; action: UndoAction } | null>(null);
  const undoAction = undo?.profile === profile ? undo.action : null;
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (loading) return;
    void profile.load();
    const resume = () => { void profile.syncNow(); };
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') resume();
    });
    if (Platform.OS === 'web') window.addEventListener('online', resume);
    return () => {
      subscription.remove();
      if (Platform.OS === 'web') window.removeEventListener('online', resume);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      profile.stop();
    };
  }, [loading, profile]);

  const removeAccount = useCallback(async (keep: boolean) => {
    // A failed local cleanup must never reopen an already deleted cloud account.
    let deleted = false;
    const ok = await profile.removeAccount(keep, async () => {
      const result = await deleteAccount();
      deleted = result.ok;
      return result;
    });
    if (deleted) await signOut();
    return ok;
  }, [deleteAccount, profile, signOut]);

  const showUndo = useCallback((action: UndoAction) => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    setUndo({ profile, action });
    undoTimerRef.current = setTimeout(() => {
      setUndo(null);
      undoTimerRef.current = null;
    }, 4500);
  }, [profile]);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndo(null);
  }, []);

  const activeSemester = useMemo(
    () => data.semesters.find((s) => s.isActive && !s.archivedAt) ?? null,
    [data.semesters],
  );

  const archivedSemesters = useMemo(
    () => data.semesters.filter((s) => !s.isActive || s.archivedAt !== null),
    [data.semesters],
  );

  const activeCourses = useMemo(() => {
    if (!activeSemester) return [];
    return data.courses
      .filter((c) => c.semesterId === activeSemester.id && !c.deletedAt)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [activeSemester, data.courses]);

  const totals = useMemo(() => summarizeAbsences(data.logs), [data.logs]);
  const getCourseUsed = useCallback(
    (courseId: string) => totals.get(courseId) ?? 0,
    [totals],
  );

  const getCourseLogs = useCallback(
    (courseId: string) =>
      data.logs
        .filter((l) => l.courseId === courseId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [data.logs],
  );

  const getCoursesForSemester = useCallback(
    (semesterId: string) =>
      data.courses
        .filter((c) => c.semesterId === semesterId && !c.deletedAt)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [data.courses],
  );

  const addCourse = useCallback(
    (input: CourseInput) => {
      const current = profile.snapshot().data;
      let targetSemester = current.semesters.find(
        (s) => s.isActive && !s.archivedAt,
      );
      let nextSemesters = current.semesters;

      if (!targetSemester) {
        targetSemester = { ...createInitialSemester(current.semesters.length + 1), userId };
        nextSemesters = [targetSemester, ...current.semesters];
      }

      const now = new Date().toISOString();
      const existingInSemester = current.courses.filter(
        (c) => c.semesterId === targetSemester!.id && !c.deletedAt,
      );

      const newCourse: Course = {
        id: generateId(),
        userId,
        semesterId: targetSemester.id,
        name: input.name.trim(),
        maxAbsences: roundOneDecimal(Math.max(0.5, input.maxAbsences)),
        unit: input.unit,
        step: roundOneDecimal(Math.max(0.5, input.step)),
        sortOrder: existingInSemester.length,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };

      triggerSuccess();
      persist({
        ...current,
        semesters: nextSemesters,
        courses: [...current.courses, newCourse],
      });
    },
    [persist, profile, userId],
  );

  const updateCourse = useCallback(
    (courseId: string, input: Partial<CourseInput>) => {
      const current = profile.snapshot().data;
      const now = new Date().toISOString();
      const nextCourses = current.courses.map((course) => {
        if (course.id !== courseId) return course;
        return {
          ...course,
          name: input.name !== undefined ? input.name.trim() : course.name,
          maxAbsences:
            input.maxAbsences !== undefined
              ? roundOneDecimal(Math.max(0.5, input.maxAbsences))
              : course.maxAbsences,
          unit: current.logs.some(log => log.courseId === courseId)
            ? course.unit : input.unit ?? course.unit,
          step:
            input.step !== undefined
              ? roundOneDecimal(Math.max(0.5, input.step))
              : course.step,
          updatedAt: now,
        };
      });

      persist({ ...current, courses: nextCourses });
    },
    [persist, profile],
  );

  const deleteCourse = useCallback(
    (courseId: string) => {
      const current = profile.snapshot().data;
      const now = new Date().toISOString();
      const nextCourses = current.courses.map((course) =>
        course.id === courseId
          ? { ...course, deletedAt: now, updatedAt: now }
          : course,
      );
      persist({ ...current, courses: nextCourses });
    },
    [persist, profile],
  );

  const incrementCourse = useCallback(
    (courseId: string) => {
      const current = profile.snapshot().data;
      const course = current.courses.find((c) => c.id === courseId);
      if (!course || course.deletedAt) return;

      const delta = roundOneDecimal(course.step > 0 ? course.step : 1);
      const before = computeCurrentAbsences(current.logs, courseId);
      const after = roundOneDecimal(before + delta);
      const risk = evaluateCourseRisk(after, course.maxAbsences, course.step);

      if (risk.isAtOrOverLimit) {
        triggerWarning();
      } else {
        triggerTap();
      }

      const newLog: AbsenceLog = {
        id: generateId(),
        userId,
        courseId,
        delta,
        createdAt: nextLogTime(current.logs),
      };

      persist({
        ...current,
        logs: [newLog, ...current.logs],
      });

      showUndo({
        courseId,
        courseName: course.name,
        unit: course.unit,
        deltaApplied: delta,
        timestamp: Date.now(),
      });
    },
    [persist, profile, showUndo, userId],
  );

  const decrementCourse = useCallback(
    (courseId: string) => {
      const current = profile.snapshot().data;
      const course = current.courses.find((c) => c.id === courseId);
      if (!course || course.deletedAt) return;

      const before = computeCurrentAbsences(current.logs, courseId);
      const delta = computeSafeDecrementDelta(before, course.step);
      if (delta === 0) return;

      triggerTap();

      const newLog: AbsenceLog = {
        id: generateId(),
        userId,
        courseId,
        delta,
        createdAt: nextLogTime(current.logs),
      };

      persist({
        ...current,
        logs: [newLog, ...current.logs],
      });

      showUndo({
        courseId,
        courseName: course.name,
        unit: course.unit,
        deltaApplied: delta,
        timestamp: Date.now(),
      });
    },
    [persist, profile, showUndo, userId],
  );

  const undoLastAction = useCallback(() => {
    if (!undoAction) return;
    const current = profile.snapshot().data;
    const course = current.courses.find((c) => c.id === undoAction.courseId);
    if (!course || course.deletedAt) {
      dismissUndo();
      return;
    }

    const usedNow = computeCurrentAbsences(current.logs, course.id);
    const inverse =
      undoAction.deltaApplied > 0
        ? computeSafeDecrementDelta(usedNow, undoAction.deltaApplied)
        : roundOneDecimal(Math.abs(undoAction.deltaApplied));

    if (inverse !== 0) {
      const undoLog: AbsenceLog = {
        id: generateId(),
        userId,
        courseId: course.id,
        delta: inverse,
        createdAt: nextLogTime(current.logs),
      };
      persist({
        ...current,
        logs: [undoLog, ...current.logs],
      });
      triggerTap();
    }

    dismissUndo();
  }, [dismissUndo, persist, profile, undoAction, userId]);

  const resetCourseCounter = useCallback(
    (courseId: string) => {
      const current = profile.snapshot().data;
      const usedNow = computeCurrentAbsences(current.logs, courseId);
      if (usedNow <= 0) return;

      dismissUndo();
      const resetLog: AbsenceLog = {
        id: generateId(),
        userId,
        courseId,
        delta: -usedNow,
        createdAt: nextLogTime(current.logs),
      };

      triggerSuccess();
      persist({
        ...current,
        logs: [resetLog, ...current.logs],
      });
    },
    [persist, profile, userId, dismissUndo],
  );

  const startNewSemester = useCallback(
    (customName?: string) => {
      const current = profile.snapshot().data;
      const now = new Date().toISOString();
      const archived = current.semesters.map((s) =>
        s.isActive
          ? { ...s, isActive: false, archivedAt: now, updatedAt: now }
          : s,
      );
      const nextNum = current.semesters.length + 1;
      const nextSemester: Semester = {
        id: generateId(),
        userId,
        name:
          customName?.trim() ||
          t('settings.defaultSemesterName', { number: nextNum }),
        isActive: true,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      };

      triggerSuccess();
      dismissUndo();
      persist({
        ...current,
        semesters: [nextSemester, ...archived],
        provisionalSemesterId: undefined,
      });
    },
    [dismissUndo, persist, profile, userId],
  );

  const exportBackup = useCallback(
    () => createBackupJson(profile.snapshot().data),
    [profile],
  );

  const importBackup = useCallback(
    (raw: string): { ok: boolean; count?: number; error?: string } => {
      const parsed = parseBackupJson(raw);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      const current = profile.snapshot().data;
      const incomingSemesters = parsed.data.semesters.map((s) => ({ ...s, userId }));
      const incomingCourses = parsed.data.courses.map((c) => ({ ...c, userId }));
      const incomingLogs = parsed.data.logs.map((l) => ({ ...l, userId }));

      // If current state only has an empty provisional semester and incoming has an active one,
      // avoid archiving the incoming active semester underneath an empty placeholder.
      const hasCurrentCourses = current.courses.some((c) => !c.deletedAt);
      const incomingHasActive = incomingSemesters.some((s) => s.isActive && !s.archivedAt);
      const baseSemesters =
        !hasCurrentCourses && incomingHasActive && current.semesters.length <= 1
          ? []
          : current.semesters;

      const mergedSemesters = mergeSemesters(baseSemesters, incomingSemesters);
      const mergedCourses = mergeCourses(current.courses, incomingCourses);
      const mergedLogs = mergeLogs(current.logs, incomingLogs);

      dismissUndo();
      triggerSuccess();
      persist({
        ...current,
        semesters: mergedSemesters.length > 0 ? mergedSemesters : current.semesters,
        courses: mergedCourses,
        logs: mergedLogs,
        provisionalSemesterId: incomingCourses.length > 0 ? undefined : current.provisionalSemesterId,
      });

      const activeImportedCount = incomingCourses.filter((c) => !c.deletedAt).length;
      return { ok: true, count: activeImportedCount };
    },
    [dismissUndo, persist, profile, userId],
  );

  const value = useMemo<CoursesContextValue>(
    () => ({
      loaded,
      activeSemester,
      archivedSemesters,
      activeCourses,
      allCourses: data.courses,
      logs: data.logs,
      syncStatus,
      lastSyncedAt: data.lastSyncedAt,
      undoAction,
      getCourseUsed,
      getCourseLogs,
      getCoursesForSemester,
      addCourse,
      updateCourse,
      deleteCourse,
      incrementCourse,
      decrementCourse,
      resetCourseCounter,
      undoLastAction,
      dismissUndo,
      startNewSemester,
      guestCount, decideGuest: profile.decide, storageError, retryStorage: profile.retry, removeAccount,
      exportBackup,
      importBackup,
      syncNow,
    }),
    [
      loaded,
      activeSemester,
      archivedSemesters,
      activeCourses,
      data.courses,
      data.logs,
      data.lastSyncedAt,
      syncStatus,
      undoAction,
      getCourseUsed,
      getCourseLogs,
      getCoursesForSemester,
      addCourse,
      updateCourse,
      deleteCourse,
      incrementCourse,
      decrementCourse,
      resetCourseCounter,
      undoLastAction,
      dismissUndo,
      startNewSemester,
      guestCount, profile, storageError, removeAccount,
      exportBackup,
      importBackup,
      syncNow,
    ],
  );

  return (
    <CoursesContext.Provider value={value}>{children}</CoursesContext.Provider>
  );
}

export function useCourses(): CoursesContextValue {
  const ctx = useContext(CoursesContext);
  if (!ctx) {
    throw new Error('useCourses must be used inside CoursesProvider');
  }
  return ctx;
}
