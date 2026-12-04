// Telegram bot delivery (ui/telegramSend.ts). Fake fetch only; no network, no DOM.
// Validates: docs/spec-debate/TELEGRAM-SEND.md "Test/spec follow-up" (token and chat validation, request shape,
// Telegram description truncated to 160 chars, thrown errors never leak the token, findChats parsing and failures),
// privacy.md (no cookies, no referrer, token only in the request URL).
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  TELEGRAM_ORIGIN, findChats, isConfigured, isValidChatId, isValidToken, sendPhoto,
} from '../../src/ui/telegramSend.ts';
import type { FetchLike, TelegramFindResult, TelegramSendResult } from '../../src/ui/telegramSend.ts';

const RUNS = { numRuns: 100, seed: 20261202 } as const;
const TOKEN = '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const CHAT = '-1001234567890';

interface Call { url: string; init: Parameters<FetchLike>[1] }
interface Fake { f: FetchLike; calls: Call[] }
type Reply = { ok: boolean; body?: unknown; jsonThrows?: boolean };

function fake(reply: Reply | ((c: Call) => Reply | Error)): Fake {
  const calls: Call[] = [];
  const f: FetchLike = async (url, init) => {
    const c = { url, init };
    calls.push(c);
    const r = typeof reply === 'function' ? reply(c) : reply;
    if (r instanceof Error) throw r;
    return {
      ok: r.ok,
      json: async () => {
        if (r.jsonThrows === true) throw new SyntaxError('bad json');
        return r.body;
      },
    };
  };
  return { f, calls };
}

const tokenArb = fc.tuple(
  fc.integer({ min: 10000, max: 999999999999 }),
  fc.stringMatching(/^[A-Za-z0-9_-]{30,60}$/),
).map(([a, b]) => `${a}:${b}`);

describe('isValidToken / isValidChatId', () => {
  it('accepts well-formed tokens', () => {
    expect(isValidToken(TOKEN)).toBe(true);
    expect(isValidToken('12345:' + 'a_-Z9'.repeat(6))).toBe(true);
    expect(isValidToken('123456789012345:' + 'A'.repeat(60))).toBe(true);
  });

  it('rejects malformed tokens', () => {
    for (const t of [
      '', 'abc', '123456789', '123456789:', ':AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      '1234:' + 'A'.repeat(35), // id too short (4 digits)
      '1234567890123456:' + 'A'.repeat(35), // id too long (16 digits)
      '123456789:' + 'A'.repeat(29), // secret too short
      '123456789:' + 'A'.repeat(61), // secret too long
      '123456789:' + 'A'.repeat(34) + '!', // bad char
      ' ' + TOKEN, TOKEN + ' ', TOKEN + '\n', 'x123456789:' + 'A'.repeat(35),
    ]) expect(isValidToken(t), JSON.stringify(t)).toBe(false);
  });

  it('property: generated well-formed tokens are valid, and any whitespace or slash breaks them', () => {
    fc.assert(fc.property(tokenArb, (t) => {
      expect(isValidToken(t)).toBe(true);
      expect(isValidToken(` ${t}`)).toBe(false);
      expect(isValidToken(`${t}/x`)).toBe(false);
      expect(isValidToken(`${t}?a=1`)).toBe(false);
    }), RUNS);
  });

  it('property: strings without a colon are never tokens', () => {
    fc.assert(fc.property(fc.string().filter((s) => !s.includes(':')), (s) => {
      expect(isValidToken(s)).toBe(false);
    }), RUNS);
  });

  it('accepts numeric and @channel chat ids', () => {
    for (const c of ['1', '123456789', '-1001234567890', '-5', '@abcd', '@MyChannel_01', '@' + 'a'.repeat(32)]) {
      expect(isValidChatId(c), c).toBe(true);
    }
  });

  it('rejects malformed chat ids', () => {
    for (const c of ['', '-', '--5', '+5', '1.5', '1e3', ' 5', '5 ', '5'.repeat(21), '@', '@abc', '@1abc', '@a b cd', '@' + 'a'.repeat(33), 'abc', '@ab-cd', '5\n']) {
      expect(isValidChatId(c), JSON.stringify(c)).toBe(false);
    }
  });

  it('property: every integer string up to 20 digits is a valid chat id', () => {
    fc.assert(fc.property(
      fc.boolean(), fc.stringMatching(/^[0-9]{1,19}$/),
      (neg, digits) => { expect(isValidChatId((neg ? '-' : '') + digits)).toBe(true); },
    ), RUNS);
  });
});

describe('isConfigured', () => {
  it('is true only for a full valid config', () => {
    expect(isConfigured({ token: TOKEN, chatId: CHAT })).toBe(true);
    expect(isConfigured({ token: TOKEN, chatId: '@mychannel' })).toBe(true);
  });

  it('is false for null, undefined, partial or invalid configs', () => {
    expect(isConfigured(null)).toBe(false);
    expect(isConfigured(undefined)).toBe(false);
    expect(isConfigured({})).toBe(false);
    expect(isConfigured({ token: TOKEN })).toBe(false);
    expect(isConfigured({ chatId: CHAT })).toBe(false);
    expect(isConfigured({ token: 'nope', chatId: CHAT })).toBe(false);
    expect(isConfigured({ token: TOKEN, chatId: 'nope' })).toBe(false);
    expect(isConfigured({ token: 5 as unknown as string, chatId: CHAT })).toBe(false);
  });
});

describe('sendPhoto', () => {
  const png = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' });

  it('not configured: no fetch call', async () => {
    for (const cfg of [null, {}, { token: TOKEN }, { token: 'bad', chatId: CHAT }, { token: TOKEN, chatId: 'bad' }]) {
      const { f, calls } = fake({ ok: true });
      const r = await sendPhoto(f, cfg, png, 'a.png');
      expect(r).toEqual({ ok: false, reason: 'not-configured', detail: 'Set up the Telegram bot first' });
      expect(calls).toHaveLength(0);
    }
  });

  it('success: POST to the token URL with exactly chat_id and photo, no credentials, no referrer', async () => {
    const { f, calls } = fake({ ok: true, body: { ok: true } });
    const r = await sendPhoto(f, { token: TOKEN, chatId: CHAT }, png, 'ghostbrush-test.png');
    expect(r).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    const { url, init } = calls[0]!;
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendPhoto`);
    expect(url.startsWith(TELEGRAM_ORIGIN)).toBe(true);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(init.referrerPolicy).toBe('no-referrer');
    const body = init.body;
    expect(body).toBeInstanceOf(FormData);
    const keys = [...body!.keys()];
    expect(keys.sort()).toEqual(['chat_id', 'photo']);
    expect(body!.get('chat_id')).toBe(CHAT);
    const photo = body!.get('photo');
    expect(photo).toBeInstanceOf(File);
    expect((photo as File).name).toBe('ghostbrush-test.png');
    expect((photo as File).type).toBe('image/png');
    expect((photo as File).size).toBe(8);
  });

  it('non-ok response: reason rejected with Telegram description', async () => {
    const { f } = fake({ ok: false, body: { ok: false, error_code: 400, description: 'Bad Request: chat not found' } });
    const r = await sendPhoto(f, { token: TOKEN, chatId: CHAT }, png, 'a.png');
    expect(r).toEqual({ ok: false, reason: 'rejected', detail: 'Bad Request: chat not found' });
  });

  it('non-ok response: description truncated to 160 chars', async () => {
    const { f } = fake({ ok: false, body: { description: 'x'.repeat(500) } });
    const r = await sendPhoto(f, { token: TOKEN, chatId: CHAT }, png, 'a.png');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('rejected');
      expect(r.detail).toBe('x'.repeat(160));
    }
  });

  it('non-ok response without a usable description falls back to a fixed text', async () => {
    for (const reply of [
      { ok: false, body: {} }, { ok: false, body: null }, { ok: false, body: 'text' },
      { ok: false, body: { description: 42 } }, { ok: false, jsonThrows: true },
    ] satisfies Reply[]) {
      const r = await sendPhoto(fake(reply).f, { token: TOKEN, chatId: CHAT }, png, 'a.png');
      expect(r).toEqual({ ok: false, reason: 'rejected', detail: 'Telegram refused the request' });
    }
  });

  it('thrown error that contains the token: reason network, detail without the token', async () => {
    const { f } = fake(() => new TypeError(`Failed to fetch https://api.telegram.org/bot${TOKEN}/sendPhoto`));
    const r = await sendPhoto(f, { token: TOKEN, chatId: CHAT }, png, 'a.png');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('network');
      expect(r.detail).not.toContain(TOKEN);
      expect(r.detail).not.toContain(TOKEN.split(':')[1]!);
    }
  });

  it('property: no result detail ever contains the token', async () => {
    // Thrown messages (which may embed the request URL) are dropped; Telegram descriptions are its own text,
    // generated here independently of the token.
    await fc.assert(fc.asyncProperty(
      tokenArb, fc.constantFrom('throw', 'non-ok', 'bad-json'), fc.string(),
      async (token, mode, noise) => {
        const reply: Reply | (() => Error) =
          mode === 'throw' ? () => new Error(`${noise}https://api.telegram.org/bot${token}/sendPhoto${noise}`)
            : mode === 'bad-json' ? { ok: false, jsonThrows: true }
              : { ok: false, body: { description: noise.replaceAll(token, '') } };
        const r: TelegramSendResult = await sendPhoto(fake(reply).f, { token, chatId: CHAT }, png, 'a.png');
        expect(r.ok).toBe(false);
        if (!r.ok) {
          expect(r.detail).not.toContain(token);
          expect(r.detail.length).toBeLessThanOrEqual(160);
          expect(r.reason).toBe(mode === 'throw' ? 'network' : 'rejected');
        }
      },
    ), RUNS);
  });
});

describe('findChats', () => {
  const upd = (u: unknown[]): Reply => ({ ok: true, body: { ok: true, result: u } });

  it('invalid token: no call, not-configured', async () => {
    const { f, calls } = fake({ ok: true });
    const r = await findChats(f, 'nope');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('not-configured');
    expect(calls).toHaveLength(0);
  });

  it('GET getUpdates with no body, no credentials, no referrer', async () => {
    const { f, calls } = fake(upd([]));
    const r = await findChats(f, TOKEN);
    expect(r).toEqual({ ok: true, chats: [] });
    expect(calls).toHaveLength(1);
    const { url, init } = calls[0]!;
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/getUpdates`);
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(init.credentials).toBe('omit');
    expect(init.referrerPolicy).toBe('no-referrer');
  });

  it('parses message.chat and channel_post.chat, builds labels, dedupes by id', async () => {
    const { f } = fake(upd([
      { update_id: 1, message: { chat: { id: 111, first_name: 'Ana', username: 'ana_x' } } },
      { update_id: 2, message: { chat: { id: 111, first_name: 'Ana', username: 'ana_x' } } },
      { update_id: 3, channel_post: { chat: { id: -1002222, title: 'My Channel' } } },
      { update_id: 4, message: { chat: { id: -3333, title: 'Family', first_name: 'Bo' } } },
      { update_id: 5, message: { chat: { id: 444 } } },
      { update_id: 6, message: { chat: { id: 555, username: 'only_user' } } },
    ]));
    const r = await findChats(f, TOKEN);
    expect(r).toEqual({
      ok: true,
      chats: [
        { id: '111', label: 'Ana @ana_x' },
        { id: '-1002222', label: 'My Channel' },
        { id: '-3333', label: 'Family Bo' },
        { id: '444', label: '444' },
        { id: '555', label: '@only_user' },
      ],
    });
  });

  it('prefers message over channel_post when both are present', async () => {
    const { f } = fake(upd([{ message: { chat: { id: 1, first_name: 'M' } }, channel_post: { chat: { id: 2, title: 'C' } } }]));
    expect(await findChats(f, TOKEN)).toEqual({ ok: true, chats: [{ id: '1', label: 'M' }] });
  });

  it('ignores malformed items', async () => {
    const { f } = fake(upd([
      null, 5, 'x', [], {}, { message: null }, { message: 'x' }, { message: {} }, { message: { chat: null } },
      { message: { chat: 'x' } }, { message: { chat: { id: '123' } } }, { message: { chat: { id: 1.5 } } },
      { message: { chat: { id: Number.NaN } } }, { message: { chat: { id: 2 ** 60 } } },
      { message: { chat: { id: 7, title: 5, first_name: null, username: 9 } } },
    ]));
    expect(await findChats(f, TOKEN)).toEqual({ ok: true, chats: [{ id: '7', label: '7' }] });
  });

  it('result missing or not an array gives an empty list', async () => {
    for (const body of [{}, null, 'x', { result: 'x' }, { result: {} }]) {
      expect(await findChats(fake({ ok: true, body }).f, TOKEN)).toEqual({ ok: true, chats: [] });
    }
  });

  it('non-ok (including 409) gives rejected with the description', async () => {
    for (const status of [401, 409]) {
      const { f } = fake({ ok: false, body: { ok: false, error_code: status, description: `Conflict ${status}` } });
      expect(await findChats(f, TOKEN)).toEqual({ ok: false, reason: 'rejected', detail: `Conflict ${status}` });
    }
    const long = await findChats(fake({ ok: false, body: { description: 'y'.repeat(400) } }).f, TOKEN);
    expect(long).toEqual({ ok: false, reason: 'rejected', detail: 'y'.repeat(160) });
    expect(await findChats(fake({ ok: false, jsonThrows: true }).f, TOKEN))
      .toEqual({ ok: false, reason: 'rejected', detail: 'Telegram refused the request' });
  });

  it('a thrown error gives network without the token; a json failure on an ok response also gives network', async () => {
    const t = await findChats(fake(() => new Error(`boom ${TOKEN}`)).f, TOKEN);
    expect(t.ok).toBe(false);
    if (!t.ok) {
      expect(t.reason).toBe('network');
      expect(t.detail).not.toContain(TOKEN);
    }
    const j = await findChats(fake({ ok: true, jsonThrows: true }).f, TOKEN);
    expect(j.ok).toBe(false);
    if (!j.ok) expect(j.reason).toBe('network');
  });

  it('property: no failure detail contains the token', async () => {
    await fc.assert(fc.asyncProperty(
      tokenArb, fc.constantFrom('throw', 'bad-json', 'non-ok'), fc.string(),
      async (token, mode, noise) => {
        const reply: Reply | (() => Error) =
          mode === 'throw' ? () => new Error(`${noise}${token}`)
            : mode === 'bad-json' ? { ok: true, jsonThrows: true }
              : { ok: false, body: { description: noise.replaceAll(token, '') } };
        const r: TelegramFindResult = await findChats(fake(reply).f, token);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.detail).not.toContain(token);
      },
    ), RUNS);
  });
});
