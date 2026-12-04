// Telegram bot settings for Send drawing. Browser storage only; the token is a secret and is never exported
// with a project file, logged, or shown after saving. Load never throws and discards anything invalid.
import type { StorageLike } from './store.ts';

export const TELEGRAM_KEY = 'ghostbrush.telegram';

export interface TelegramSettings {
  readonly token: string;
  readonly chatId: string;
}

const TOKEN = /^\d{5,15}:[A-Za-z0-9_-]{30,60}$/;
const CHAT = /^(-?\d{1,20}|@[A-Za-z][A-Za-z0-9_]{3,31})$/;

export interface TelegramStore {
  load(): TelegramSettings | null;
  /** Returns false when the values are invalid or storage refuses the write. */
  save(s: TelegramSettings): boolean;
  clear(): void;
}

export function createTelegramStore(storage: StorageLike | null): TelegramStore {
  return {
    load() {
      try {
        const raw = storage?.getItem(TELEGRAM_KEY);
        if (raw === null || raw === undefined) return null;
        const v: unknown = JSON.parse(raw);
        const o = typeof v === 'object' && v !== null ? v as { token?: unknown; chatId?: unknown } : {};
        if (typeof o.token === 'string' && typeof o.chatId === 'string' && TOKEN.test(o.token) && CHAT.test(o.chatId)) {
          return { token: o.token, chatId: o.chatId };
        }
        storage?.removeItem(TELEGRAM_KEY);
        return null;
      } catch {
        try { storage?.removeItem(TELEGRAM_KEY); } catch { /* storage blocked */ }
        return null;
      }
    },
    save(s) {
      if (storage === null || !TOKEN.test(s.token) || !CHAT.test(s.chatId)) return false;
      try {
        storage.setItem(TELEGRAM_KEY, JSON.stringify({ token: s.token, chatId: s.chatId }));
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      try { storage?.removeItem(TELEGRAM_KEY); } catch { /* storage blocked */ }
    },
  };
}
