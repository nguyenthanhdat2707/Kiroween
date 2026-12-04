// One-step Telegram delivery through the Bot API. A fetch needs no click, so a head, eye or voice "select" can send.
// What leaves the device: the PNG of the committed drawing, to https://api.telegram.org, only when the user sends.
// Never sent: audio, MFCC frames, landmarks, profiles. The bot token is a secret: it is kept only in this browser's
// storage, put only in the request URL, and never appears in a message, log or error shown to the user.

export const TELEGRAM_ORIGIN = 'https://api.telegram.org';

export interface TelegramConfig {
  readonly token: string;
  readonly chatId: string;
}

export type TelegramFailure = 'not-configured' | 'network' | 'rejected';
export type TelegramSendResult = Readonly<{ ok: true }> | Readonly<{ ok: false; reason: TelegramFailure; detail: string }>;

export interface TelegramChat {
  readonly id: string;
  readonly label: string;
}
export type TelegramFindResult =
  | Readonly<{ ok: true; chats: readonly TelegramChat[] }>
  | Readonly<{ ok: false; reason: TelegramFailure; detail: string }>;

export type FetchLike = (url: string, init: {
  method: 'POST' | 'GET';
  body?: FormData;
  credentials: 'omit';
  referrerPolicy: 'no-referrer';
}) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

/** `123456789:AA…` from @BotFather. */
export function isValidToken(t: string): boolean {
  return /^\d{5,15}:[A-Za-z0-9_-]{30,60}$/.test(t);
}

/** A numeric chat id (groups are negative) or a public @channel name. */
export function isValidChatId(c: string): boolean {
  return /^-?\d{1,20}$/.test(c) || /^@[A-Za-z][A-Za-z0-9_]{3,31}$/.test(c);
}

export function isConfigured(c: Partial<TelegramConfig> | null | undefined): c is TelegramConfig {
  return c != null && typeof c.token === 'string' && typeof c.chatId === 'string' && isValidToken(c.token) && isValidChatId(c.chatId);
}

const endpoint = (token: string, method: string): string => `${TELEGRAM_ORIGIN}/bot${token}/${method}`;

async function describe(res: { json(): Promise<unknown> }): Promise<string> {
  try {
    const body = await res.json();
    const d = typeof body === 'object' && body !== null ? (body as { description?: unknown }).description : undefined;
    return typeof d === 'string' ? d.slice(0, 160) : 'Telegram refused the request';
  } catch {
    return 'Telegram refused the request';
  }
}

export async function sendPhoto(
  f: FetchLike, cfg: Partial<TelegramConfig> | null, file: Blob, fileName: string,
): Promise<TelegramSendResult> {
  if (!isConfigured(cfg)) return { ok: false, reason: 'not-configured', detail: 'Set up the Telegram bot first' };
  const form = new FormData();
  form.append('chat_id', cfg.chatId);
  form.append('photo', file, fileName);
  try {
    const res = await f(endpoint(cfg.token, 'sendPhoto'), { method: 'POST', body: form, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (res.ok) return { ok: true };
    return { ok: false, reason: 'rejected', detail: await describe(res) };
  } catch {
    // The thrown message can contain the request URL, so it is dropped on purpose.
    return { ok: false, reason: 'network', detail: 'No connection to Telegram' };
  }
}

/** Lists the chats that wrote to the bot (the person must first open the bot and press Start). */
export async function findChats(f: FetchLike, token: string): Promise<TelegramFindResult> {
  if (!isValidToken(token)) return { ok: false, reason: 'not-configured', detail: 'That does not look like a bot token' };
  try {
    const res = await f(endpoint(token, 'getUpdates'), { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) return { ok: false, reason: 'rejected', detail: await describe(res) };
    const body = await res.json();
    const result = typeof body === 'object' && body !== null ? (body as { result?: unknown }).result : undefined;
    const seen = new Map<string, string>();
    for (const u of Array.isArray(result) ? result : []) {
      const m = typeof u === 'object' && u !== null ? ((u as { message?: unknown }).message ?? (u as { channel_post?: unknown }).channel_post) : undefined;
      const chat = typeof m === 'object' && m !== null ? (m as { chat?: unknown }).chat : undefined;
      if (typeof chat !== 'object' || chat === null) continue;
      const c = chat as { id?: unknown; title?: unknown; first_name?: unknown; username?: unknown };
      if (typeof c.id !== 'number' || !Number.isSafeInteger(c.id)) continue;
      const name = [c.title, c.first_name, typeof c.username === 'string' ? `@${c.username}` : undefined]
        .filter((x): x is string => typeof x === 'string' && x.length > 0).join(' ');
      seen.set(String(c.id), name || String(c.id));
    }
    return { ok: true, chats: [...seen].map(([id, label]) => ({ id, label })) };
  } catch {
    return { ok: false, reason: 'network', detail: 'No connection to Telegram' };
  }
}
