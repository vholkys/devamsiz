import type { LocalDataState } from '../../types/models';
import { createBackupJson, parseBackupJson } from '../backup';

const sampleState: LocalDataState = {
  semesters: [
    {
      id: 's-active',
      userId: 'user-1',
      name: 'Bahar 2027',
      isActive: true,
      createdAt: '2027-02-01T08:00:00Z',
      updatedAt: '2027-02-01T08:00:00Z',
      archivedAt: null,
    },
    {
      id: 's-old',
      userId: 'user-1',
      name: 'Güz 2026',
      isActive: false,
      createdAt: '2026-09-01T08:00:00Z',
      updatedAt: '2027-01-15T08:00:00Z',
      archivedAt: '2027-01-15T08:00:00Z',
    },
  ],
  courses: [
    {
      id: 'c1',
      userId: 'user-1',
      semesterId: 's-active',
      name: 'Veri Yapıları',
      maxAbsences: 12,
      unit: 'saat',
      step: 2,
      sortOrder: 0,
      createdAt: '2027-02-02T10:00:00Z',
      updatedAt: '2027-02-02T10:00:00Z',
      deletedAt: null,
    },
    {
      id: 'c2',
      userId: 'user-1',
      semesterId: 's-old',
      name: 'Fizik I',
      maxAbsences: 6,
      unit: 'ders',
      step: 1,
      sortOrder: 0,
      createdAt: '2026-09-02T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
      deletedAt: null,
    },
  ],
  logs: [
    {
      id: 'l1',
      userId: 'user-1',
      courseId: 'c1',
      delta: 2,
      createdAt: '2027-02-05T10:00:00Z',
    },
  ],
  lastSyncedAt: '2027-02-05T10:05:00Z',
};

describe('backup export/import', () => {
  it('round-trips semesters, courses, and logs while stripping userId', () => {
    const json = createBackupJson(sampleState);
    const parsed = parseBackupJson(json);

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.data.semesters).toHaveLength(2);
    expect(parsed.data.courses).toHaveLength(2);
    expect(parsed.data.logs).toHaveLength(1);
    expect(parsed.data.semesters.every((s) => s.userId === null)).toBe(true);
    expect(parsed.data.courses.every((c) => c.userId === null)).toBe(true);
    expect(parsed.data.logs.every((l) => l.userId === null)).toBe(true);
    expect(parsed.data.lastSyncedAt).toBeNull();
  });

  it('rejects malformed JSON', () => {
    expect(parseBackupJson('{not-valid')).toEqual({
      ok: false,
      error: 'invalid_json',
    });
  });

  it('rejects wrong app identifier or version', () => {
    const wrongApp = JSON.stringify({
      app: 'other',
      version: 1,
      semesters: [],
      courses: [],
      logs: [],
    });
    expect(parseBackupJson(wrongApp)).toEqual({
      ok: false,
      error: 'invalid_schema',
    });
  });

  it('rejects invalid course limits or dangling references', () => {
    const badLimit = JSON.stringify({
      app: 'devamsiz',
      version: 1,
      semesters: [
        {
          id: 's1',
          name: 'Dönem 1',
          isActive: true,
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
          archivedAt: null,
        },
      ],
      courses: [
        {
          id: 'c1',
          semesterId: 's1',
          name: 'Test',
          maxAbsences: -2,
          unit: 'saat',
          step: 1,
          sortOrder: 0,
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
          deletedAt: null,
        },
      ],
      logs: [],
    });
    expect(parseBackupJson(badLimit)).toEqual({
      ok: false,
      error: 'invalid_schema',
    });

    const danglingLog = JSON.stringify({
      app: 'devamsiz',
      version: 1,
      semesters: [],
      courses: [],
      logs: [
        {
          id: 'l1',
          courseId: 'missing',
          delta: 1,
          createdAt: '2026-12-01T00:00:00Z',
        },
      ],
    });
    expect(parseBackupJson(danglingLog)).toEqual({
      ok: false,
      error: 'invalid_schema',
    });
  });
});
