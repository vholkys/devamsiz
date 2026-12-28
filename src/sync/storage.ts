import type { LocalDataState } from '../types/models';
import { mergeCourses, mergeLogs, mergeSemesters } from './merge';

type Owner = string | null;
type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

const legacyKey = '@devamsiz/data_v1';
const moveKey = '@devamsiz/move_v2';
const key = (owner: Owner) => '@devamsiz/data_v2/' + (owner ?? 'guest');

function decode(raw: string): LocalDataState {
  const data: LocalDataState = JSON.parse(raw);
  if (!Array.isArray(data?.semesters) || !Array.isArray(data.courses) ||
      !Array.isArray(data.logs) ||
      !data.semesters.every(s => s?.id && typeof s.isActive === 'boolean') ||
      !data.courses.every(c => c?.id && c.semesterId && typeof c.name === 'string') ||
      !data.logs.every(l => l?.id && l.courseId && Number.isFinite(l.delta))) {
    throw new Error('Invalid local data');
  }
  return data;
}

function rows(data: LocalDataState) {
  return [...data.semesters, ...data.courses, ...data.logs];
}

export function transfer(from: LocalDataState, into: LocalDataState, owner: Owner): LocalDataState {
  const active = into.semesters.find(s => s.isActive && !s.archivedAt);
  const source = from.semesters.find(s => s.isActive && !s.archivedAt);
  const joining = active && source && active.id !== source.id;
  const semesters = from.semesters
    .filter(s => !joining || s.id !== source.id)
    .map(s => ({ ...s, userId: owner }));
  const courses = from.courses.filter(c => !c.deletedAt).map(c => ({
    ...c, userId: owner,
    semesterId: joining && c.semesterId === source.id ? active.id : c.semesterId,
  }));
  const ids = new Set(courses.map(c => c.id));
  const logs = from.logs.filter(l => ids.has(l.courseId)).map(l => ({ ...l, userId: owner }));
  return {
    ...into,
    semesters: mergeSemesters(into.semesters, semesters),
    courses: mergeCourses(into.courses, courses),
    logs: mergeLogs(into.logs, logs),
    provisionalSemesterId: owner && !active && !into.lastSyncedAt
      ? source?.id : into.provisionalSemesterId,
  };
}

// Serialize saves, loads and ownership changes even across React remounts.
export function createRepository(storage: Storage) {
  let tail = Promise.resolve();
  function serial<T>(operation: () => Promise<T>) {
    const result = tail.then(operation);
    tail = result.then(() => {}, () => {});
    return result;
  }

  async function read(owner: Owner) {
    const raw = await storage.getItem(key(owner));
    if (raw === null) return null;
    const data = decode(raw);
    if (rows(data).some(row => (row.userId ?? null) !== owner)) {
      throw new Error('Profile mismatch');
    }
    return data;
  }

  async function migrate() {
    const raw = await storage.getItem(legacyKey);
    if (raw === null) return;
    const data = decode(raw);
    const owners = new Set(rows(data).map(r => r.userId).filter(Boolean));
    // Never offer previously synced, ambiguous data to a different account.
    const mixed = owners.size > 0 && [...data.courses, ...data.logs].some(row => !row.userId);
    if (owners.size > 1 || mixed || (!owners.size && data.lastSyncedAt)) {
      await storage.setItem('@devamsiz/unassigned_v1', raw);
    } else {
      const owner = [...owners][0] ?? null;
      if (await read(owner)) {
        // A retry or a restored v1 backup must not overwrite newer profile data.
        await storage.setItem('@devamsiz/unassigned_v1', raw);
      } else {
        const migrated = {
          ...data,
          semesters: data.semesters.map(s => ({ ...s, userId: owner })),
          courses: data.courses.map(c => ({ ...c, userId: owner })),
          logs: data.logs.map(l => ({ ...l, userId: owner })),
        };
        await storage.setItem(key(owner), JSON.stringify(migrated));
      }
    }
    await storage.removeItem(legacyKey);
  }

  // The intent survives interruption. Stable ids allow a second execution
  // after the target was saved but the source was not yet removed.
  async function finishMove() {
    const intent = await storage.getItem(moveKey);
    if (!intent) return;
    const { from, to } = JSON.parse(intent);
    if ((from === null) === (to === null) ||
        typeof (from ?? to) !== 'string' || !(from ?? to)) throw new Error('Invalid transfer');
    const source = await read(from);
    if (source) {
      const target = await read(to) ?? { semesters: [], courses: [], logs: [], lastSyncedAt: null };
      await storage.setItem(key(to), JSON.stringify(transfer(source, target, to)));
      await storage.removeItem(key(from));
    }
    await storage.removeItem(moveKey);
  }

  return {
    load: (owner: Owner) => serial(async () => {
      await migrate();
      await finishMove();
      const data = await read(owner);
      const guest = owner ? await read(null) : null;
      const courses = guest?.courses.filter(c => !c.deletedAt) ?? [];
      const signature = courses.map(c => c.id).sort().join(',');
      const declined = owner && signature ? await storage.getItem(key(owner) + '/declined') : null;
      return { data, guestCount: signature === declined ? 0 : courses.length, signature };
    }),
    save: (owner: Owner, data: LocalDataState) => serial(() =>
      storage.setItem(key(owner), JSON.stringify(data))),
    decline: (owner: string, signature: string) => serial(() =>
      storage.setItem(key(owner) + '/declined', signature)),
    move: (from: Owner, to: Owner) => serial(async () => {
      if (from === to) throw new Error('Identical profiles');
      await finishMove();
      await storage.setItem(moveKey, JSON.stringify({ from, to }));
      await finishMove();
    }),
    remove: (owner: string) => serial(async () => {
      await storage.removeItem(key(owner));
      await storage.removeItem(key(owner) + '/declined');
    }),
  };
}
