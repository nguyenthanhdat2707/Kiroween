// Telegram bot settings store (storage/telegramConfig.ts). In-memory StorageLike; no browser global.
// Validates: docs/spec-debate/TELEGRAM-SEND.md "Test/spec follow-up" (save/load, invalid values rejected, corrupt data
// discarded, storage failures never throw), privacy.md (profiles and secrets only in browser storage, deletable).
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TELEGRAM_KEY, createTelegramStore } from '../../src/storage/telegramConfig.ts';
import type { StorageLike } from '../../src/storage/store.ts';

const RUNS = { numRuns: 100, seed: 20261202 } as const;
const TOKEN = '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const CHAT = '-1001234567890';

function memory(initial: Record<string, string> = {}): StorageLike & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

const throwing: StorageLike = {
  getItem: () => { throw new Error('blocked'); },
  setItem: () => { throw new Error('quota'); },
  removeItem: () => { throw new Error('blocked'); },
};

describe('telegram store', () => {
  it('uses the documented key', () => {
    expect(TELEGRAM_KEY).toBe('ghostbrush.telegram');
  });

  it('load on empty storage is null', () => {
    expect(createTelegramStore(memory()).load()).toBeNull();
  });

  it('save/load round trip stores only token and chatId', () => {
    const st = memory();
    const s = createTelegramStore(st);
    expect(s.save({ token: TOKEN, chatId: CHAT })).toBe(true);
    expect(s.load()).toEqual({ token: TOKEN, chatId: CHAT });
    expect(JSON.parse(st.map.get(TELEGRAM_KEY)!)).toEqual({ token: TOKEN, chatId: CHAT });
    expect(s.save({ token: TOKEN, chatId: '@mychannel' })).toBe(true);
    expect(s.load()).toEqual({ token: TOKEN, chatId: '@mychannel' });
  });

  it('save drops extra fields passed at runtime', () => {
    const st = memory();
    const s = createTelegramStore(st);
    s.save({ token: TOKEN, chatId: CHAT, extra: 'x' } as { token: string; chatId: string });
    expect(Object.keys(JSON.parse(st.map.get(TELEGRAM_KEY)!) as object).sort()).toEqual(['chatId', 'token']);
  });

  it('property: valid pairs round trip', () => {
    const tokenArb = fc.tuple(fc.integer({ min: 10000, max: 999999999999 }), fc.stringMatching(/^[A-Za-z0-9_-]{30,60}$/))
      .map(([a, b]) => `${a}:${b}`);
    const chatArb = fc.oneof(
      fc.tuple(fc.boolean(), fc.stringMatching(/^[0-9]{1,19}$/)).map(([n, d]) => (n ? '-' : '') + d),
      fc.stringMatching(/^@[A-Za-z][A-Za-z0-9_]{3,31}$/),
    );
    fc.assert(fc.property(tokenArb, chatArb, (token, chatId) => {
      const s = createTelegramStore(memory());
      expect(s.save({ token, chatId })).toBe(true);
      expect(s.load()).toEqual({ token, chatId });
    }), RUNS);
  });

  it('save rejects invalid values and writes nothing', () => {
    for (const bad of [
      { token: 'nope', chatId: CHAT }, { token: TOKEN, chatId: 'nope' }, { token: '', chatId: '' },
      { token: TOKEN + ' ', chatId: CHAT }, { token: TOKEN, chatId: '@ab' },
    ]) {
      const st = memory();
      expect(createTelegramStore(st).save(bad)).toBe(false);
      expect(st.map.size).toBe(0);
    }
  });

  it('a rejected save keeps the previously saved value', () => {
    const st = memory();
    const s = createTelegramStore(st);
    s.save({ token: TOKEN, chatId: CHAT });
    expect(s.save({ token: 'bad', chatId: CHAT })).toBe(false);
    expect(s.load()).toEqual({ token: TOKEN, chatId: CHAT });
  });

  // NOTE: expected-failing against current src. load() only removes the entry when the JSON parses but has the wrong
  // shape; unparsable JSON ('{not json', '') hits the catch block, returns null and leaves the entry in storage.
  it('unparsable stored JSON is removed and load returns null', () => {
    for (const raw of ['{not json', '', '{"token":']) {
      const st = memory({ [TELEGRAM_KEY]: raw });
      expect(createTelegramStore(st).load(), JSON.stringify(raw)).toBeNull();
      expect(st.map.has(TELEGRAM_KEY), `removed: ${JSON.stringify(raw)}`).toBe(false);
    }
  });

  it('well-formed JSON of the wrong shape or with invalid values is removed and load returns null', () => {
    for (const raw of [
      'null', '42', '"str"', '[]', '{}',
      JSON.stringify({ token: TOKEN }), JSON.stringify({ chatId: CHAT }),
      JSON.stringify({ token: 'bad', chatId: CHAT }), JSON.stringify({ token: TOKEN, chatId: 'bad' }),
      JSON.stringify({ token: 5, chatId: 7 }),
    ]) {
      const st = memory({ [TELEGRAM_KEY]: raw });
      const s = createTelegramStore(st);
      expect(s.load(), JSON.stringify(raw)).toBeNull();
      expect(st.map.has(TELEGRAM_KEY), `removed: ${JSON.stringify(raw)}`).toBe(false);
    }
  });

  it('load ignores extra stored fields', () => {
    const st = memory({ [TELEGRAM_KEY]: JSON.stringify({ token: TOKEN, chatId: CHAT, junk: 1 }) });
    expect(createTelegramStore(st).load()).toEqual({ token: TOKEN, chatId: CHAT });
  });

  it('storage null: load null, save false, clear does not throw', () => {
    const s = createTelegramStore(null);
    expect(s.load()).toBeNull();
    expect(s.save({ token: TOKEN, chatId: CHAT })).toBe(false);
    expect(() => s.clear()).not.toThrow();
  });

  it('storage that throws never throws out of the store', () => {
    const s = createTelegramStore(throwing);
    expect(() => s.load()).not.toThrow();
    expect(s.load()).toBeNull();
    expect(() => s.save({ token: TOKEN, chatId: CHAT })).not.toThrow();
    expect(s.save({ token: TOKEN, chatId: CHAT })).toBe(false);
    expect(() => s.clear()).not.toThrow();
  });

  it('load returns null when only removal of a corrupt value throws', () => {
    const st: StorageLike = { getItem: () => '{bad', setItem: () => undefined, removeItem: () => { throw new Error('blocked'); } };
    expect(() => createTelegramStore(st).load()).not.toThrow();
    expect(createTelegramStore(st).load()).toBeNull();
  });

  it('clear removes the saved value', () => {
    const st = memory();
    const s = createTelegramStore(st);
    s.save({ token: TOKEN, chatId: CHAT });
    s.clear();
    expect(st.map.has(TELEGRAM_KEY)).toBe(false);
    expect(s.load()).toBeNull();
  });
});
