import type { AbsenceLog, Course, Semester } from '../../types/models';
import { computeCurrentAbsences } from '../../utils/risk';
import { mergeCourses, mergeLogs, mergeSemesters } from '../merge';

describe('mergeLogs', () => {
  it('preserves simultaneous append-only taps from two devices without loss', () => {
    const local: AbsenceLog[] = [
      { id: 'shared', courseId: 'c1', delta: 2, createdAt: '2026-12-01T10:00:00Z' },
      { id: 'device-a', courseId: 'c1', delta: 2, createdAt: '2026-12-02T09:00:00Z' },
    ];
    const remote: AbsenceLog[] = [
      { id: 'shared', courseId: 'c1', delta: 2, createdAt: '2026-12-01T10:00:00Z' },
      { id: 'device-b', courseId: 'c1', delta: 3, createdAt: '2026-12-02T09:01:00Z' },
    ];

    const merged = mergeLogs(local, remote);
    expect(merged).toHaveLength(3);
    expect(computeCurrentAbsences(merged, 'c1')).toBe(7);
    expect(merged[0].id).toBe('device-b'); // newest first
  });
});

describe('mergeCourses', () => {
  it('resolves conflicts by updatedAt (last-write-wins) including soft deletes', () => {
    const local: Course[] = [
      {
        id: 'c1',
        semesterId: 's1',
        name: 'Veri Yapilari',
        maxAbsences: 12,
        unit: 'saat',
        step: 2,
        sortOrder: 0,
        createdAt: '2026-12-01T08:00:00Z',
        updatedAt: '2026-12-02T10:00:00Z',
        deletedAt: null,
      },
      {
        id: 'c2',
        semesterId: 's1',
        name: 'Lineer Cebir',
        maxAbsences: 8,
        unit: 'saat',
        step: 1,
        sortOrder: 1,
        createdAt: '2026-12-01T08:00:00Z',
        updatedAt: '2026-12-02T08:00:00Z',
        deletedAt: null,
      },
    ];
    const remote: Course[] = [
      {
        id: 'c1',
        semesterId: 's1',
        name: 'Veri Yapilari (Guncel)',
        maxAbsences: 14,
        unit: 'saat',
        step: 2,
        sortOrder: 0,
        createdAt: '2026-12-01T08:00:00Z',
        updatedAt: '2026-12-03T10:00:00Z',
        deletedAt: null,
      },
      {
        id: 'c2',
        semesterId: 's1',
        name: 'Lineer Cebir',
        maxAbsences: 8,
        unit: 'saat',
        step: 1,
        sortOrder: 1,
        createdAt: '2026-12-01T08:00:00Z',
        updatedAt: '2026-12-03T12:00:00Z',
        deletedAt: '2026-12-03T12:00:00Z',
      },
    ];

    const merged = mergeCourses(local, remote);
    expect(merged).toHaveLength(2);
    expect(merged[0].name).toBe('Veri Yapilari (Guncel)');
    expect(merged[0].maxAbsences).toBe(14);
    expect(merged[1].deletedAt).toBe('2026-12-03T12:00:00Z');
  });
});

describe('mergeSemesters', () => {
  it('keeps only the most recently updated active semester active', () => {
    const local: Semester[] = [
      {
        id: 's1',
        name: 'Guz 2026',
        isActive: true,
        createdAt: '2026-09-01T08:00:00Z',
        updatedAt: '2026-09-01T08:00:00Z',
        archivedAt: null,
      },
    ];
    const remote: Semester[] = [
      {
        id: 's2',
        name: 'Bahar 2027',
        isActive: true,
        createdAt: '2027-02-01T08:00:00Z',
        updatedAt: '2027-02-01T08:00:00Z',
        archivedAt: null,
      },
    ];

    const merged = mergeSemesters(local, remote);
    const active = merged.filter((s) => s.isActive);
    expect(active).toHaveLength(1);
    expect(active[0].id).toBe('s2');
    const archived = merged.find((s) => s.id === 's1');
    expect(archived?.isActive).toBe(false);
    expect(archived?.archivedAt).toBeTruthy();
  });
});
