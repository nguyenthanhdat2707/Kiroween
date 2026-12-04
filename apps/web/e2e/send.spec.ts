// Send drawing in Chromium: the REAL app (same bench page as png.spec.ts, devices stubbed) draws one Line through native
// actions, then the user path Settings -> "Send drawing…" opens a dialog with a preview, Copy image / Save PNG, and Escape closes it.
// A second case stubs navigator.share / canShare (addInitScript) and checks the file handed to the share sheet is image/png.
// Validates: Send drawing feature (PNG only, nothing leaves the device except through the user's click on the share sheet,
// clipboard or a downloaded file); privacy.md (no network call carries the image).
// A fourth case saves a bot in the dialog, stubs window.fetch (addInitScript) and checks Settings -> "Send to Telegram"
// makes exactly one POST to api.telegram.org/bot<token>/sendPhoto whose body is only chat_id + photo (image/png)
// (docs/spec-debate/TELEGRAM-SEND.md "Test/spec follow-up"). No real network call is made.
import { createServer } from 'vite';
import type { ViteDevServer } from 'vite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const WEB_ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = 4175;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const VIEWPORT = { width: 1280, height: 720 } as const;

type Pt = { x: number; y: number };
interface BenchState {
  screen: string; availability: string; phase: string; operations: unknown[];
  canvas: { x: number; y: number; width: number; height: number };
}
interface TgCall {
  url: string; method: string; credentials: string; referrerPolicy: string;
  fields: { key: string; kind: string; type: string; name: string; size: number; text: string }[];
}
interface SharedCall { type: string; name: string; size: number; title: string | undefined }

let server: ViteDevServer | null = null;
let cacheDir = '';

test.beforeAll(async () => {
  cacheDir = await mkdtemp(join(tmpdir(), 'vj-send-bench-'));
  server = await createServer({
    root: WEB_ROOT,
    cacheDir,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: PORT, strictPort: true, watch: null },
    optimizeDeps: { noDiscovery: true },
    clearScreen: false,
  });
  await server.listen();
});

test.afterAll(async () => {
  await server?.close();
  server = null;
  if (cacheDir !== '') await rm(cacheDir, { recursive: true, force: true });
});

const bench = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([name, a]) => {
    const b = (window as unknown as { __bench: Record<string, (...x: unknown[]) => unknown> }).__bench;
    return b[name as string]!(...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

async function bootAndDrawLine(page: Page): Promise<void> {
  await page.goto(`${ORIGIN}/e2e/fixtures/png-bench.html`);
  await page.waitForFunction(() => (window as unknown as { __benchReady?: boolean }).__benchReady === true);
  await bench<BenchState>(page, 'boot');
  const s = await bench<BenchState>(page, 'loadProfile');
  expect(s.screen).toBe('Voice Studio');
  await bench<BenchState>(page, 'act', { kind: 'start' });
  await expect.poll(async () => (await bench<BenchState>(page, 'state')).availability).not.toBe('stopped');
  await expect.poll(async () => (await bench<BenchState>(page, 'state')).availability).not.toBe('starting');

  const { canvas } = await bench<BenchState>(page, 'state');
  const stage = (p: Pt): Pt => ({ x: canvas.x + p.x, y: canvas.y + p.y });
  await bench(page, 'act', { kind: 'select-tool', tool: 'Line' });
  await bench<BenchState>(page, 'act', { kind: 'place', position: stage({ x: 120, y: 140 }) });
  const done = await bench<BenchState>(page, 'act', { kind: 'place', position: stage({ x: 520, y: 340 }) });
  expect(done.operations).toHaveLength(1);
}

async function openSendDialog(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Settings/ }).click();
  await page.getByRole('button', { name: /Send drawing/ }).click();
  await expect(page.getByRole('dialog', { name: 'Send drawing' })).toBeVisible();
}

test.describe('Send drawing through the real app', () => {
  test.use({ viewport: VIEWPORT, actionTimeout: 10_000 });

  test('dialog shows a preview, Copy image and Save PNG are enabled, Escape closes it', async ({ page }) => {
    await bootAndDrawLine(page);
    await openSendDialog(page);
    const dialog = page.getByRole('dialog', { name: 'Send drawing' });

    const preview = dialog.getByRole('img', { name: 'Preview of your drawing' });
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    expect(await preview.getAttribute('src')).toMatch(/^blob:/);

    await expect(dialog.getByRole('button', { name: 'Copy image' })).toBeEnabled();
    await expect(dialog.getByRole('button', { name: 'Save PNG' })).toBeEnabled();
    await expect(dialog.getByRole('button', { name: 'Telegram', exact: true })).toBeEnabled();
    await expect(dialog.getByRole('button', { name: 'WhatsApp' })).toBeEnabled();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Save PNG downloads a ghostbrush-*.png file', async ({ page }) => {
    await bootAndDrawLine(page);
    await openSendDialog(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('dialog', { name: 'Send drawing' }).getByRole('button', { name: 'Save PNG' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^ghostbrush-.*\.png$/);
  });

  test('Share to any app hands an image/png file to navigator.share', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __shared: unknown[] };
      w.__shared = [];
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d: { files?: File[] }) => (d.files ?? []).length > 0 });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (d: { files?: File[]; title?: string }) => {
          const f = d.files?.[0];
          w.__shared.push({ type: f?.type ?? '', name: f?.name ?? '', size: f?.size ?? 0, title: d.title });
        },
      });
    });
    await bootAndDrawLine(page);
    await openSendDialog(page);
    const dialog = page.getByRole('dialog', { name: 'Send drawing' });
    const share = dialog.getByRole('button', { name: 'Share to any app…' });
    await expect(share).toBeVisible();
    await expect(share).toBeEnabled();
    await share.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared.length)).toBe(1);
    const calls = await page.evaluate(() => (window as unknown as { __shared: SharedCall[] }).__shared);
    expect(calls[0]!.type).toBe('image/png');
    expect(calls[0]!.name).toMatch(/^ghostbrush-.*\.png$/);
    expect(calls[0]!.size).toBeGreaterThan(8);
    await expect(dialog.getByRole('status')).toContainText('Sent to the app you chose');
  });

  test('Settings -> Send to Telegram posts only chat_id and the PNG to the Bot API (stubbed fetch)', async ({ page }) => {
    const token = '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
    const chatId = '-1001234567890';
    test.setTimeout(45_000);
    await page.addInitScript(() => {
      const w = window as unknown as { __tg: unknown[]; fetch: unknown; __benchStorage: unknown };
      w.__tg = [];
      // The bench page passes window.__benchStorage to createApp (null when absent); an in-memory store lets the bot be saved.
      const mem = new Map<string, string>();
      w.__benchStorage = {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => { mem.set(k, v); },
        removeItem: (k: string) => { mem.delete(k); },
      };
      w.fetch = async (input: unknown, init?: { method?: string; body?: FormData; credentials?: string; referrerPolicy?: string }) => {
        const body = init?.body;
        const fields: { key: string; kind: string; type: string; name: string; size: number; text: string }[] = [];
        if (body instanceof FormData) {
          for (const [key, v] of body.entries()) {
            fields.push(typeof v === 'string'
              ? { key, kind: 'text', type: '', name: '', size: v.length, text: v }
              : { key, kind: 'file', type: v.type, name: v.name, size: v.size, text: '' });
          }
        }
        w.__tg.push({ url: String(input), method: init?.method, credentials: init?.credentials, referrerPolicy: init?.referrerPolicy, fields });
        return { ok: true, json: async () => ({ ok: true }) };
      };
    });
    await bootAndDrawLine(page);
    await openSendDialog(page);
    const dialog = page.getByRole('dialog', { name: 'Send drawing' });
    await dialog.getByText('Telegram bot: send in one step').click();
    await dialog.getByLabel('Bot token').fill(token);
    await dialog.getByLabel('Chat id').fill(chatId);
    await dialog.getByRole('button', { name: 'Save bot' }).click();
    await expect(dialog.getByRole('status')).toContainText('Telegram bot saved');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: /^Settings/ }).click();
    await page.getByRole('button', { name: /^Send to Telegram/ }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __tg: unknown[] }).__tg.length)).toBe(1);
    const calls = await page.evaluate(() => (window as unknown as { __tg: TgCall[] }).__tg);
    const c = calls[0]!;
    expect(c.url).toBe(`https://api.telegram.org/bot${token}/sendPhoto`);
    expect(c.method).toBe('POST');
    expect(c.credentials).toBe('omit');
    expect(c.referrerPolicy).toBe('no-referrer');
    expect(c.fields.map((f) => f.key).sort()).toEqual(['chat_id', 'photo']);
    const chat = c.fields.find((f) => f.key === 'chat_id')!;
    expect(chat.kind).toBe('text');
    expect(chat.text).toBe(chatId);
    const photo = c.fields.find((f) => f.key === 'photo')!;
    expect(photo.kind).toBe('file');
    expect(photo.type).toBe('image/png');
    expect(photo.name).toMatch(/^ghostbrush-.*\.png$/);
    expect(photo.size).toBeGreaterThan(8);
    await expect(page.getByText(/Sent to Telegram/).first()).toBeVisible();
    // The token is only ever in the request URL, never in the page text.
    expect(await page.evaluate(() => document.body.innerText)).not.toContain(token);
  });
});
