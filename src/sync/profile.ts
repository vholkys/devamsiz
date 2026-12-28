import type { LocalDataState, SyncStatus } from '../types/models';
import type { SyncResult } from './engine';
import type { createRepository } from './storage';

interface Profile {
  data: LocalDataState;
  loaded: boolean;
  guestCount: number;
  syncStatus: SyncStatus;
  storageError: 'read' | 'write' | null;
}

type Sync = (owner: string, data: LocalDataState) => Promise<SyncResult>;

// The durable snapshot is also the outbox. The server deduplicates by row id.
// Each login has its own instance, so a late response cannot affect the next login.
export function createProfile(owner: string | null, initial: LocalDataState,
  repository: ReturnType<typeof createRepository>, sync: Sync) {
  let state: Profile = {
    data: initial, loaded: false, guestCount: 0, syncStatus: 'local', storageError: null,
  };
  const listeners = new Set<() => void>();
  let generation = 0;
  let signature = '';
  let writing = Promise.resolve();
  let running: Promise<void> | null = null;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let delay = 3000;
  let stopped = false;

  function update(change: Partial<Profile>) {
    state = { ...state, ...change };
    listeners.forEach(listener => listener());
  }

  async function load() {
    const token = ++generation;
    clearTimeout(retry);
    running = null;
    stopped = false;
    try {
      const result = await repository.load(owner);
      if (token !== generation) return;
      signature = result.signature;
      update({ data: result.data ?? initial, loaded: true, guestCount: result.guestCount,
        syncStatus: owner ? 'idle' : 'local', storageError: null });
      if (!result.guestCount) void syncNow();
    } catch {
      if (token === generation) update({ loaded: false, storageError: 'read' });
    }
  }

  function save(data: LocalDataState) {
    const token = generation;
    writing = repository.save(owner, data).then(
      () => {
        if (token === generation && state.data === data) update({ storageError: null });
      },
      () => {
        if (token === generation && state.data === data) {
          update({ storageError: 'write', syncStatus: owner ? 'unavailable' : 'local' });
        }
      },
    );
    return writing;
  }

  async function drain(user: string, token: number) {
    while (token === generation && !stopped) {
      const snapshot = state.data;
      await writing;
      if (token !== generation || state.storageError) return;
      if (state.data !== snapshot) continue;
      const result = await sync(user, snapshot).catch(() => ({ ok: false as const }));
      if (token !== generation || stopped || state.storageError) return;
      if (!result.ok) {
        update({ syncStatus: 'unavailable' });
        retry = setTimeout(syncNow, delay);
        delay = Math.min(delay * 2, 60000);
        return;
      }
      // If a newer snapshot exists, pull again with that snapshot. The previous
      // request already wrote its rows, so no union with stale metadata is needed.
      if (state.data !== snapshot) continue;
      update({ data: result.state });
      await save(result.state);
      if (token !== generation || state.storageError) return;
      if (state.data !== result.state) continue;
      delay = 3000;
      update({ syncStatus: 'synced' });
      return;
    }
  }

  function syncNow(): Promise<void> {
    if (!owner || stopped || !state.loaded || state.guestCount || state.storageError) {
      return Promise.resolve();
    }
    if (running) return running;
    clearTimeout(retry);
    const token = generation;
    update({ syncStatus: 'syncing' });
    running = drain(owner, token).finally(() => {
      if (token === generation) running = null;
    });
    return running;
  }

  function persist(data: LocalDataState) {
    if (stopped || !state.loaded || state.guestCount) return;
    update({ data, storageError: null, syncStatus: owner ? 'syncing' : 'local' });
    void save(data);
    void syncNow();
  }

  function stop() {
    stopped = true;
    ++generation;
    clearTimeout(retry);
  }

  return {
    snapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    load, stop, persist, syncNow,
    retry: () => {
      if (state.storageError === 'write') persist(state.data);
      else void load();
    },
    decide: async (accept: boolean) => {
      if (!owner || !state.guestCount || stopped) return;
      const token = generation;
      update({ loaded: false, guestCount: 0 });
      try {
        if (accept) await repository.move(null, owner);
        else await repository.decline(owner, signature);
        if (token === generation) await load();
      } catch {
        if (token === generation) update({ storageError: 'read' });
      }
    },
    removeAccount: async (keep: boolean, removeCloud: () => Promise<{ ok: boolean }>) => {
      if (!owner || !state.loaded || state.storageError || stopped) return false;
      const token = generation;
      await writing;
      if (state.storageError || token !== generation) return false;
      stop();
      try {
        if (!(await removeCloud()).ok) {
          if (generation === token + 1) await load();
          return false;
        }
        if (keep) await repository.move(owner, null);
        await repository.remove(owner);
        return true;
      } catch {
        update({ storageError: 'read', loaded: false });
        return false;
      }
    },
  };
}
