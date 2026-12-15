/**
 * Saved progress (pure, tested in tests/model/progress.test.ts). Teacher approved (13 Dec 2026, "A"):
 * finished missions and archive cards are kept on this device only, under one key. No account, no server.
 * Written only when a card is scanned or a mission is finished. A value that cannot be read is never
 * overwritten. "İlerlememi sil" removes only this key.
 */

export const PROGRESS_KEY = 'menti-dunyalari:progress:v1';

export interface Progress {
  version: 1;
  /** "<world>/<mission>" → ISO date it was first finished. */
  missions: Record<string, string>;
  /** card id → ISO date it was first scanned. */
  archive: Record<string, string>;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function emptyProgress(): Progress {
  return { version: 1, missions: {}, archive: {} };
}

const isDates = (v: unknown): v is Record<string, string> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v as object).every((x) => typeof x === 'string');

/** readable = false: something is saved under the key but it is not a progress value we know. */
export function readProgress(store: Store | null): { progress: Progress; readable: boolean } {
  let raw: string | null = null;
  try {
    raw = store ? store.getItem(PROGRESS_KEY) : null;
  } catch {
    return { progress: emptyProgress(), readable: false };
  }
  if (raw === null) return { progress: emptyProgress(), readable: true };
  try {
    const v = JSON.parse(raw);
    if (v && v.version === 1 && isDates(v.missions) && isDates(v.archive)) {
      return { progress: { version: 1, missions: { ...v.missions }, archive: { ...v.archive } }, readable: true };
    }
  } catch {
    /* falls through */
  }
  return { progress: emptyProgress(), readable: false };
}

export const missionKey = (world: string, mission: string) => `${world}/${mission}`;

export function withCard(p: Progress, card: string, date: string): Progress {
  if (p.archive[card]) return p;
  return { ...p, archive: { ...p.archive, [card]: date } };
}

export function withMission(p: Progress, key: string, date: string): Progress {
  if (p.missions[key]) return p;
  return { ...p, missions: { ...p.missions, [key]: date } };
}

/** Saves, unless the saved value cannot be read (then nothing is changed). Returns whether it was saved. */
export function saveProgress(store: Store | null, p: Progress): boolean {
  if (!store) return false;
  if (!readProgress(store).readable) return false;
  try {
    store.setItem(PROGRESS_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(store: Store | null): boolean {
  if (!store) return false;
  try {
    store.removeItem(PROGRESS_KEY);
    return true;
  } catch {
    return false;
  }
}

/** localStorage, or null where the browser does not allow it. */
export function deviceStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
