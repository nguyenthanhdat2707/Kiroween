// Task 7.5 [test] — PNG export in Chromium: the REAL app (createApp, screens, session, canvas renderer, export-ink effect)
// runs from a Vite dev server rooted at apps/web, with only the two devices stubbed (fixtures/png-bench.html). Shapes are
// placed through native actions (the same operation as the voice command, R8.5); the PNG is downloaded through the real
// "Export PNG" control, decoded in the page and compared pixel by pixel. Also after Undo.
// Validates: R9.10 (PNG holds committed ink only, white paper, canvas-sized), R9.3 (A then Preview), R9.5 (second point
// commits), R9.8 (Undo removes the newest Operation), R9.9 (preset colour and width at commit time), R8.1.
// A missing component fails: a blank export where ink is expected, or ink where none is expected, fails a pixel check.
import { createServer } from 'vite';
import type { ViteDevServer } from 'vite';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Download, Page } from '@playwright/test';

const WEB_ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = 4174;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const VIEWPORT = { width: 1280, height: 720 } as const;

type Pt = { x: number; y: number };
type Rgba = readonly [number, number, number, number];
interface Op { tool: 'Line' | 'Circle'; a: Pt; b: Pt; colour: string; widthPx: number }
interface BenchState {
  screen: string; availability: string; phase: string; tool: string; operations: Op[];
  canvas: { x: number; y: number; width: number; height: number }; colour: string; widthPx: number;
}
interface Probe {
  signature: number[]; width: number; height: number; inked: number;
  box: { minX: number; minY: number; maxX: number; maxY: number } | null; samples: Rgba[];
}

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const WHITE: Rgba = [255, 255, 255, 255];
const rgb = (hex: string): Rgba => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255,
];

let server: ViteDevServer | null = null;
let cacheDir = '';

test.beforeAll(async () => {
  // Private cache dir and no dependency discovery: no pre-bundling reload in the middle of a run, nothing written under node_modules.
  cacheDir = await mkdtemp(join(tmpdir(), 'vj-png-bench-'));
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

async function exportPng(page: Page): Promise<Buffer> {
  const [download]: [Download, void] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('button[data-id="control:export"]').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^ghostbrush-.*\.png$/);
  const path = await download.path();
  return readFile(path);
}

const probe = (page: Page, png: Buffer, points: Pt[]): Promise<Probe> =>
  bench<Probe>(page, 'probe', png.toString('base64'), points);

const near = (a: Rgba, b: Rgba, tol = 2): boolean => a.every((v, i) => Math.abs(v - b[i]!) <= tol);
const isColour = (got: Rgba | undefined, want: Rgba, what: string): void => {
  expect(got !== undefined && near(got, want), `${what}: got rgba(${String(got)}), want rgba(${want.join(',')})`).toBe(true);
};
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

test.describe('PNG export (R9.10) through the real app', () => {
  test.use({ viewport: VIEWPORT });

  test.beforeEach(async ({ page }) => {
    await page.goto(`${ORIGIN}/e2e/fixtures/png-bench.html`);
    await page.waitForFunction(() => (window as unknown as { __benchReady?: boolean }).__benchReady === true);
    await bench<BenchState>(page, 'boot');
    const s = await bench<BenchState>(page, 'loadProfile');
    expect(s.screen).toBe('Voice Studio');
    // R12.2: devices start only from the start operation; the stubs open at once. Native place acts only after that.
    await bench<BenchState>(page, 'act', { kind: 'start' });
    await expect.poll(async () => (await bench<BenchState>(page, 'state')).availability).not.toBe('stopped');
    await expect.poll(async () => (await bench<BenchState>(page, 'state')).availability).not.toBe('starting');
  });

  test('decoder control: a known 4x4 PNG with one red pixel is read back exactly', async ({ page }) => {
    const control = Buffer.from(await bench<string>(page, 'controlPng'), 'base64');
    const p = await probe(page, control, [{ x: 1, y: 2 }, { x: 0, y: 0 }]);
    expect(p.signature).toEqual(PNG_SIGNATURE);
    expect([p.width, p.height]).toEqual([4, 4]);
    expect(p.inked).toBe(1);
    expect(p.samples[0]).toEqual([255, 0, 0, 255]);
    expect(p.samples[1]).toEqual(WHITE);
  });

  test('blank canvas exports a canvas-sized all-white PNG (R9.10)', async ({ page }) => {
    const s = await bench<BenchState>(page, 'state');
    const p = await probe(page, await exportPng(page), []);
    expect(p.signature).toEqual(PNG_SIGNATURE);
    expect([p.width, p.height]).toEqual([Math.round(s.canvas.width), Math.round(s.canvas.height)]);
    expect(p.inked).toBe(0);
  });

  test('Line then Undo then Circle: pixels follow the committed Operations only (R9.3, R9.5, R9.8, R9.9, R9.10)', async ({ page }) => {
    const s0 = await bench<BenchState>(page, 'state');
    const { canvas } = s0;
    expect(canvas.height).toBeGreaterThan(500); // the fixed sample points below lie inside the canvas
    const stage = (p: Pt): Pt => ({ x: canvas.x + p.x, y: canvas.y + p.y });

    // Line: arm, place A (Preview), export while the preview is pending, place B (commit).
    await bench(page, 'act', { kind: 'select-tool', tool: 'Line' });
    const A: Pt = { x: 120, y: 140 };
    const B: Pt = { x: 520, y: 340 };
    let s = await bench<BenchState>(page, 'act', { kind: 'place', position: stage(A) });
    expect(s.phase).toBe('Preview'); // R9.3
    expect(s.operations).toHaveLength(0);

    const pending = await probe(page, await exportPng(page), [A, mid(A, B)]);
    expect(pending.inked).toBe(0); // the dashed preview and the anchor never reach the PNG (R9.10)

    s = await bench<BenchState>(page, 'act', { kind: 'place', position: stage(B) });
    expect(s.phase).toBe('Move');
    expect(s.operations).toHaveLength(1); // R9.5
    const line = s.operations[0]!;
    expect(line.tool).toBe('Line');
    expect(line.a).toEqual(A);
    expect(line.b).toEqual(B);

    const ink = rgb(line.colour);
    const normal = (() => { const dx = B.x - A.x; const dy = B.y - A.y; const l = Math.hypot(dx, dy); return { x: -dy / l, y: dx / l }; })();
    const off = line.widthPx / 2 + 6;
    const m = mid(A, B);
    const aroundLine: Pt[] = [m, { x: m.x + normal.x * off, y: m.y + normal.y * off }, { x: m.x - normal.x * off, y: m.y - normal.y * off }, { x: 900, y: 450 }];
    const one = await probe(page, await exportPng(page), aroundLine);
    isColour(one.samples[0], ink, 'midpoint of the Line carries its colour');
    expect(one.samples[1]).toEqual(WHITE);
    expect(one.samples[2]).toEqual(WHITE);
    expect(one.samples[3]).toEqual(WHITE);
    expect(one.inked).toBeGreaterThan(0);
    // Everything inked lies inside the Line's bounding box plus half its width; no cursor, HUD or Menu pixels.
    const pad = Math.ceil(line.widthPx) + 2;
    expect(one.box!.minX).toBeGreaterThanOrEqual(A.x - pad);
    expect(one.box!.maxX).toBeLessThanOrEqual(B.x + pad);
    expect(one.box!.minY).toBeGreaterThanOrEqual(A.y - pad);
    expect(one.box!.maxY).toBeLessThanOrEqual(B.y + pad);

    // Undo through the real control (R9.8): the PNG is blank again.
    await page.locator('button[data-id="control:undo"]').click();
    s = await bench<BenchState>(page, 'state');
    expect(s.operations).toHaveLength(0);
    const afterUndo = await probe(page, await exportPng(page), [m]);
    expect(afterUndo.inked).toBe(0);
    expect(afterUndo.samples[0]).toEqual(WHITE);

    // Circle in another preset colour and width (R9.9): centre A2, radius |A2 B2|.
    await bench(page, 'act', { kind: 'select-colour', colour: '#7C3AED' });
    await bench(page, 'act', { kind: 'select-width', widthPx: 8 });
    await bench(page, 'act', { kind: 'select-tool', tool: 'Circle' });
    const C: Pt = { x: 640, y: 300 };
    const R = 150;
    await bench(page, 'act', { kind: 'place', position: stage(C) });
    s = await bench<BenchState>(page, 'act', { kind: 'place', position: stage({ x: C.x + R, y: C.y }) });
    expect(s.operations).toHaveLength(1);
    const circle = s.operations[0]!;
    expect(circle.tool).toBe('Circle');
    expect(circle.colour).toBe('#7C3AED');
    expect(circle.widthPx).toBe(8);

    const violet = rgb('#7C3AED');
    const diag = R / Math.SQRT2;
    const two = await probe(page, await exportPng(page), [
      { x: C.x + R, y: C.y }, { x: C.x - R, y: C.y }, { x: C.x + diag, y: C.y + diag }, { x: C.x, y: C.y - R },
      C, { x: C.x + R + 20, y: C.y }, m,
    ]);
    for (let i = 0; i < 4; i += 1) isColour(two.samples[i], violet, `circumference point ${i}`);
    expect(two.samples[4], 'circle centre is not filled').toEqual(WHITE);
    expect(two.samples[5], 'outside the circle').toEqual(WHITE);
    expect(two.samples[6], 'the undone Line does not come back').toEqual(WHITE);
    expect(two.box!.minX).toBeGreaterThanOrEqual(C.x - R - 8);
    expect(two.box!.maxX).toBeLessThanOrEqual(C.x + R + 8);
    expect(two.box!.minY).toBeGreaterThanOrEqual(C.y - R - 8);
    expect(two.box!.maxY).toBeLessThanOrEqual(C.y + R + 8);

    // Two Operations: a new Line (pumpkin, 3 px) joins the Circle and both show; Undo removes only the newest, the Line.
    await bench(page, 'act', { kind: 'select-colour', colour: '#EA580C' });
    await bench(page, 'act', { kind: 'select-width', widthPx: 3 });
    await bench(page, 'act', { kind: 'select-tool', tool: 'Line' });
    await bench(page, 'act', { kind: 'place', position: stage(A) });
    s = await bench<BenchState>(page, 'act', { kind: 'place', position: stage(B) });
    expect(s.operations.map((o) => o.tool)).toEqual(['Circle', 'Line']);
    const both = await probe(page, await exportPng(page), [m, { x: C.x + R, y: C.y }]);
    isColour(both.samples[0], ink, 'Line midpoint');
    isColour(both.samples[1], violet, 'Circle point');

    await page.locator('button[data-id="control:undo"]').click();
    s = await bench<BenchState>(page, 'state');
    expect(s.operations.map((o) => o.tool)).toEqual(['Circle']);
    const afterSecondUndo = await probe(page, await exportPng(page), [m, { x: C.x + R, y: C.y }]);
    expect(afterSecondUndo.samples[0]).toEqual(WHITE);
    isColour(afterSecondUndo.samples[1], violet, 'Circle survives Undo of the Line');
  });

  test('a shorter-than-minimum second point commits nothing and the PNG stays blank (R9.5)', async ({ page }) => {
    const { canvas } = await bench<BenchState>(page, 'state');
    await bench(page, 'act', { kind: 'select-tool', tool: 'Line' });
    await bench(page, 'act', { kind: 'place', position: { x: canvas.x + 200, y: canvas.y + 200 } });
    const s = await bench<BenchState>(page, 'act', { kind: 'place', position: { x: canvas.x + 201, y: canvas.y + 200 } });
    expect(s.operations).toHaveLength(0);
    const p = await probe(page, await exportPng(page), []);
    expect(p.inked).toBe(0);
  });

  test('no request leaves the dev origin while drawing and exporting (privacy)', async ({ page }) => {
    const foreign: string[] = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.protocol !== 'blob:' && u.protocol !== 'data:' && u.origin !== ORIGIN) foreign.push(r.url());
    });
    const { canvas } = await bench<BenchState>(page, 'state');
    await bench(page, 'act', { kind: 'select-tool', tool: 'Line' });
    await bench(page, 'act', { kind: 'place', position: { x: canvas.x + 100, y: canvas.y + 100 } });
    await bench(page, 'act', { kind: 'place', position: { x: canvas.x + 400, y: canvas.y + 300 } });
    await exportPng(page);
    expect(foreign).toEqual([]);
  });
});
