import type { LocalDataState } from '../../types/models';
import { computeCurrentAbsences } from '../../utils/risk';
import { alignFirstSemester, mergeLogs } from '../merge';
import { createProfile } from '../profile';
import { createRepository } from '../storage';

const memory = () => {
  const entries = new Map<string, string>();
  const storage = {
    getItem: jest.fn(async (key: string) => entries.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { entries.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { entries.delete(key); }),
  };
  return { entries, storage, repo: createRepository(storage) };
};

function sample(userId: string | null, id = 'guest'): LocalDataState {
  const timestamp = new Date(0).toISOString();
  return {
    semesters: [{ id, userId, isActive: true, name: 'Autumn', archivedAt: null,
      createdAt: timestamp, updatedAt: timestamp }],
    courses: [{ id: 'c-' + id, userId, semesterId: id, name: 'Lab', maxAbsences: 6,
      unit: 'saat', step: 1, sortOrder: 0, deletedAt: null,
      createdAt: timestamp, updatedAt: timestamp }],
    logs: [], lastSyncedAt: null,
  };
}

const success = async (_id: string, state: LocalDataState) => ({ ok: true as const, state });
const event = (i: number, delta: number) => ({
  id: String(i), userId: 'a', courseId: 'c-a', delta, createdAt: new Date(i).toISOString(),
});

it('keeps cloud semester on first login and rehomes provisional courses only', () => {
  const account = sample('a', 'cloud');
  const local = sample('a', 'new');
  local.provisionalSemesterId = 'new';
  const aligned = alignFirstSemester(local, account.semesters);
  expect(aligned.semesters).toEqual([]);
  expect(aligned.courses[0].semesterId).toBe('cloud');
  expect(account.semesters[0].isActive).toBe(true);
  delete local.provisionalSemesterId;
  expect(alignFirstSemester(local, account.semesters)).toEqual(local);
});

it('never replaces two taps and undo with an earlier network snapshot', async () => {
  const { repo } = memory();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let started!: () => void;
  const sent = new Promise<void>(resolve => { started = resolve; });
  let server: LocalDataState['logs'] = [];
  const sync = jest.fn(async (id: string, state: LocalDataState) => {
    if (state.logs.length === 1) { started(); await gate; }
    server = mergeLogs(server, state.logs);
    return success(id, { ...state, logs: server });
  });
  const profile = createProfile('a', sample('a', 'a'), repo, sync);
  await profile.load();
  await profile.syncNow();
  const tap = (i: number, delta: number) => {
    const current = profile.snapshot().data;
    profile.persist({ ...current, logs: [event(i, delta), ...current.logs] });
  };
  tap(1, 1);
  await sent;
  tap(2, 1);
  tap(3, -1);
  expect(profile.snapshot().syncStatus).toBe('syncing');
  release();
  await profile.syncNow();
  expect(profile.snapshot().syncStatus).toBe('synced');
  expect(server).toHaveLength(3);
  expect(computeCurrentAbsences(server, 'c-a')).toBe(1);
  expect((await repo.load('a')).data?.logs).toEqual(server);
});

it('automatically retries when the network recovers', async () => {
  jest.useFakeTimers();
  try {
    const sync = jest.fn<ReturnType<Parameters<typeof createProfile>[3]>, [string, LocalDataState]>(success)
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' });
    const profile = createProfile('a', sample('a'), memory().repo, sync);
    await profile.load();
    await profile.syncNow();
    expect(profile.snapshot().syncStatus).toBe('unavailable');
    await jest.advanceTimersByTimeAsync(3000);
    expect(profile.snapshot().syncStatus).toBe('synced');
    expect(sync).toHaveBeenCalledTimes(2);
  } finally { jest.useRealTimers(); }
});

it('keeps offline changes only for their owner across logout and restart', async () => {
  const { repo } = memory();
  const profile = createProfile('a', sample('a'), repo,
    async () => ({ ok: false, reason: 'unavailable' }));
  await profile.load();
  profile.persist({ ...sample('a', 'a'), logs: [event(1, 1)] });
  await profile.syncNow();
  profile.stop();
  expect((await repo.load(null)).data).toBeNull();
  expect((await repo.load('b')).data).toBeNull();
  const sync = jest.fn(success);
  const again = createProfile('a', sample('a'), repo, sync);
  await again.load();
  await again.syncNow();
  expect(sync).toHaveBeenCalledWith('a', expect.objectContaining({ logs: [event(1, 1)] }));
});

it('discards responses arriving after logout', async () => {
  const { repo } = memory();
  let resolve!: () => void;
  const gate = new Promise<void>(r => { resolve = r; });
  const profile = createProfile('a', sample('a'), repo, async () => {
    await gate;
    return success('a', sample('a', 'stale'));
  });
  await profile.load();
  const task = profile.syncNow();
  profile.stop();
  resolve();
  await task;
  expect((await repo.load('a')).data).toBeNull();
});

it('requires consent before transfer and remembers a declined set', async () => {
  const { repo } = memory();
  await repo.save(null, sample(null));
  const sync = jest.fn(success);
  const profile = createProfile('a', sample('a'), repo, sync);
  await profile.load();
  expect(profile.snapshot().guestCount).toBe(1);
  expect(sync).not.toHaveBeenCalled();
  await profile.decide(false);
  await profile.syncNow();
  expect((await repo.load(null)).data).toEqual(sample(null));
  expect((await repo.load('a')).guestCount).toBe(0);
  expect((await repo.load('b')).guestCount).toBe(1);
});

it('resumes an interrupted move without losing or duplicating identically named courses', async () => {
  const { repo, storage } = memory();
  await repo.save(null, sample(null));
  await repo.save('a', sample('a', 'a'));
  storage.removeItem.mockRejectedValueOnce(new Error('interrupted'));
  await expect(repo.move(null, 'a')).rejects.toThrow();
  const after = await createRepository(storage).load('a');
  expect(after.data?.courses).toHaveLength(2);
  expect(after.data?.courses.every(c => c.userId === 'a' && c.semesterId === 'a')).toBe(true);
  expect((await repo.load(null)).data).toBeNull();
});

it.each([true, false])('respects local copy choice on deletion (%s)', async keep => {
  const { repo } = memory();
  const profile = createProfile('a', sample('a', 'a'), repo, success);
  await profile.load();
  await profile.syncNow();
  expect(await profile.removeAccount(keep, async () => ({ ok: true }))).toBe(true);
  expect((await repo.load('a')).data).toBeNull();
  const guest = (await repo.load(null)).data;
  if (keep) expect(guest?.courses[0].userId).toBeNull();
  else expect(guest).toBeNull();
});

it('blocks writes on invalid stored data, then permits retry', async () => {
  const { repo, entries } = memory();
  entries.set('@devamsiz/data_v1', 'broken');
  const profile = createProfile(null, sample(null), repo, success);
  await profile.load();
  profile.persist(sample(null, 'new'));
  expect(profile.snapshot().storageError).toBe('read');
  expect(entries.size).toBe(1);
  entries.set('@devamsiz/data_v1', JSON.stringify(sample(null)));
  await profile.load();
  expect(profile.snapshot().data).toEqual(sample(null));
});

it('never reports a failed save as synced and can retry it', async () => {
  const { repo, storage } = memory();
  const profile = createProfile('a', sample('a'), repo, success);
  await profile.load();
  await profile.syncNow();
  storage.setItem.mockRejectedValueOnce(new Error('disk full'));
  profile.persist(sample('a','changed'));
  await profile.syncNow();
  expect(profile.snapshot().storageError).toBe('write');
  expect(profile.snapshot().syncStatus).toBe('unavailable');
  profile.retry();
  await profile.syncNow();
  expect(profile.snapshot().storageError).toBeNull();
  expect((await repo.load('a')).data).toEqual(sample('a','changed'));
});

it('does not expose a mixed legacy database or assign it to the next account', async () => {
  const { repo, entries } = memory();
  const data = sample('a');
  data.courses[0].userId = 'b';
  entries.set('@devamsiz/data_v1', JSON.stringify(data));
  expect((await repo.load('c')).data).toBeNull();
  expect((await repo.load(null)).data).toBeNull();
  expect(entries.get('@devamsiz/unassigned_v1')).toBe(JSON.stringify(data));
});
it('does not automatically upload legacy guest activity mixed with account records', async () => {
  const { repo, entries } = memory();
  const data = sample('a');
  data.logs = [{ ...event(1, 1), userId: null }];
  entries.set('@devamsiz/data_v1', JSON.stringify(data));
  expect((await repo.load('a')).data).toBeNull();
  expect(entries.get('@devamsiz/unassigned_v1')).toBe(JSON.stringify(data));
});
