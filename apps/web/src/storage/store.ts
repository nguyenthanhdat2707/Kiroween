// Task 6.7 — Profile_Store and settings store over browser storage (R1.9–R1.12, R12.7).
// Only the validated Profile and interface settings are stored; load never throws and discards anything invalid.
// The storage object is injected; the browser default is read lazily inside the factory (no global at import).
import type { Profile } from '../model/index.ts';
import {
  DEFAULT_SETTINGS, isValidWebProfile, parseSettings, parseWebProfile, serializeSettings, serializeWebProfile,
  type Settings,
} from './profile.ts';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const PROFILE_KEY = 'ghostbrush.profile';
export const SETTINGS_KEY = 'ghostbrush.settings';

export type LoadIssue = Readonly<{ kind: 'discarded'; reason: string }> | Readonly<{ kind: 'unavailable' }>;

export interface ProfileStore {
  /** Throws only when the Profile is invalid or storage refuses the write; the caller reports it (R12). */
  save(p: Profile): void;
  /** Never throws; an unparsable or old-schema Profile is removed and reported by `lastIssue` (R1.11). */
  load(): Profile | null;
  delete(): void;
  lastIssue(): LoadIssue | null;
}

export interface SettingsStore {
  load(): Settings;
  save(s: Settings): void;
}

/** In-memory fallback when browser storage is blocked (private mode, sandbox). */
export function createMemoryStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => { m.set(k, v); },
    removeItem: (k) => { m.delete(k); },
  };
}

function browserStorage(): StorageLike | null {
  try {
    const s = (globalThis as { localStorage?: StorageLike }).localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

export function createProfileStore(storage: StorageLike | null = browserStorage(), key = PROFILE_KEY): ProfileStore {
  let issue: LoadIssue | null = null;
  const remove = (): void => { try { storage?.removeItem(key); } catch { /* storage blocked */ } };
  return {
    save(p) {
      if (!isValidWebProfile(p)) throw new Error('Refusing to save an invalid profile');
      if (storage === null) throw new Error('Browser storage is unavailable');
      storage.setItem(key, serializeWebProfile(p));
      issue = null;
    },
    load() {
      if (storage === null) { issue = { kind: 'unavailable' }; return null; }
      let raw: string | null;
      try { raw = storage.getItem(key); } catch { issue = { kind: 'unavailable' }; return null; }
      if (raw === null) { issue = null; return null; }
      const r = parseWebProfile(raw);
      if (r.ok) { issue = null; return r.profile; }
      remove();
      issue = { kind: 'discarded', reason: r.error };
      return null;
    },
    delete() {
      remove();
      issue = null;
    },
    lastIssue: () => issue,
  };
}

export function createSettingsStore(storage: StorageLike | null = browserStorage(), key = SETTINGS_KEY): SettingsStore {
  return {
    load() {
      try {
        const raw = storage?.getItem(key) ?? null;
        return (raw === null ? null : parseSettings(raw)) ?? DEFAULT_SETTINGS;
      } catch {
        return DEFAULT_SETTINGS;
      }
    },
    save(s) {
      try { storage?.setItem(key, serializeSettings(s)); } catch { /* settings are optional */ }
    },
  };
}
