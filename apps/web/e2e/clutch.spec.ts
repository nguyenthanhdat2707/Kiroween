// Task 14.4 [test] - toolbar and live region in the browser (production build, standard fake devices).
// Validates: R8.5 (Fixed_Controls each at least Min_Target_Px, operable by pointer and keyboard at any time,
// including without a camera), R8.6 (Pause shows Rest as text), R8.8 (Stop Camera and Mic one Min_Target_Px from
// every other target), R4.11 (the live region announces only transitions), R12.6 (a missing camera is named and the
// Fixed_Controls stay operable), R?-clutch (Lock/Release is a toolbar button), R?-undo-history, R?-heard-feedback.
// Property tag: P35 family (feedback) - the HUD arithmetic itself is in e2e/unit/hud.test.ts.
//
// Selectors use roles and visible names only: there is no browser probe and no test-only hook (design.md,
// "tools/harness"). Toolbar = role toolbar named "Controls". Button names are matched by prefix because the
// face carries counts (`Undo (0)`) and state (`Lock`/`Release`, `Pause`/`Resume`).
//
// Setup: a valid schema-2 Profile is written to localStorage before load, so the app opens in Voice Studio with
// no calibration run. The camera is made unavailable with an init script that rejects video getUserMedia requests
// with NotFoundError (the fake device would otherwise supply a camera); audio passes through to the fake mic.
// Run `npm run build` first (playwright.config.ts serves the production build), or set VJ_E2E_SERVER_COMMAND.

import { expect, test, type Locator, type Page } from '@playwright/test';

const MIN_TARGET_PX = 70; // CONSTANTS.ui.MIN_TARGET_PX (design.md "ui, proposed")
const PROFILE_KEY = 'ghostbrush.profile';

const ZERO12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const ONE12 = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const PROFILE_JSON = JSON.stringify({
  schemaVersion: 2,
  classes: [
    { command: 'PLACE', label: 'ah' },
    { command: 'CLUTCH', label: 'ee' },
    { command: 'CANCEL', label: 'oo' },
  ],
  model: { means: [ZERO12, ONE12, ONE12.map((x) => x * 2)], variance: ONE12 },
  d2P95: [10, 11, 12],
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: -62,
  lowSeparabilityFlag: false,
  neutralPose: { yawDeg: 0, pitchDeg: 0 },
  mouthBaseline: { jawOpen: 0.02, mouthStretch: 0.01, mouthPucker: 0.03 },
  comfortableAmplitude: { jawOpen: 0.4, mouthStretch: 0.3, mouthPucker: 0.35 },
});

/** The eight toolbar buttons of tasks.md 10.4, by accessible-name prefix. */
const TOOLBAR: readonly { readonly id: string; readonly name: RegExp }[] = [
  { id: 'lock', name: /^(lock|release)\b/i },
  { id: 'menu', name: /^menu\b/i },
  { id: 'undo', name: /^undo\b/i },
  { id: 'redo', name: /^redo\b/i },
  { id: 'history', name: /^history\b/i },
  { id: 'export', name: /^export\b/i },
  { id: 'pause', name: /^(pause|resume)\b/i },
  { id: 'stop', name: /^stop camera and mic\b/i },
];

test.use({ viewport: { width: 1366, height: 768 } });
test.describe.configure({ timeout: 45_000 });

async function openStudio(page: Page, options: { noCamera: boolean }): Promise<void> {
  await page.addInitScript(
    ({ key, json, noCamera }) => {
      window.localStorage.setItem(key, json);
      if (noCamera) {
        const md = navigator.mediaDevices;
        const original = md.getUserMedia.bind(md);
        md.getUserMedia = async (constraints?: MediaStreamConstraints): Promise<MediaStream> => {
          if (constraints?.video) throw new DOMException('no camera in this test', 'NotFoundError');
          return original(constraints);
        };
      }
    },
    { key: PROFILE_KEY, json: PROFILE_JSON, noCamera: options.noCamera },
  );
  await page.goto('/');
  await expect(page.getByLabel('Drawing canvas')).toBeVisible();
}

const toolbar = (page: Page): Locator => page.getByRole('toolbar', { name: 'Controls' });
const button = (page: Page, name: RegExp): Locator => toolbar(page).getByRole('button', { name });

interface Box { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
async function box(l: Locator): Promise<Box> {
  const b = await l.boundingBox();
  if (b === null) throw new Error('element has no layout box');
  return b;
}
const gap = (a: Box, b: Box): number => {
  const dx = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width), 0);
  const dy = Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height), 0);
  return Math.hypot(dx, dy);
};

/**
 * Start the devices with the keyboard through whichever start control the screen offers (R12.2: a real gesture):
 * `Start` on Calibrate & Check, `Recalibrate` in Voice Studio with a stored Profile (the Studio toolbar has no Start).
 */
async function startDevices(page: Page): Promise<void> {
  const start = page.getByRole('button', { name: /^(start|recalibrate)\b/i }).first();
  if (await start.count() === 0) return;
  await start.focus();
  await page.keyboard.press('Enter');
  // A command given while the start is still in flight is overtaken by the start result (a race of the harness,
  // not a requirement), so wait until the start has settled: the microphone chip, then a short quiet period.
  await page.getByText(/microphone live/i).first().waitFor({ timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(1000);
}

// ---- live-region recorder (test side only; observes the page, adds nothing to it) -----------------------

async function recordAnnouncements(page: Page): Promise<void> {
  await page.evaluate(() => {
    const live = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]';
    const w = window as unknown as { __live: string[] };
    w.__live = [];
    const regionOf = (n: Node): Element | null => (n instanceof Element ? n : n.parentElement)?.closest(live) ?? null;
    new MutationObserver((records) => {
      const touched = new Set<Element>();
      for (const r of records) {
        const region = regionOf(r.target);
        if (region !== null) touched.add(region);
        r.addedNodes.forEach((n) => { const g = regionOf(n); if (g !== null) touched.add(g); });
      }
      for (const region of touched) {
        const text = (region.textContent ?? '').trim();
        if (text.length > 0) w.__live.push(text);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
}
const announcements = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...((window as unknown as { __live: string[] }).__live)]);
const clearAnnouncements = (page: Page): Promise<void> =>
  page.evaluate(() => { (window as unknown as { __live: string[] }).__live.length = 0; });

// ---- tests ------------------------------------------------------------------------------------------------

test.describe('toolbar (R8.5, R8.8)', () => {
  test('R8.5: every toolbar button exists and is at least 70 x 70 CSS px', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    for (const t of TOOLBAR) {
      const b = button(page, t.name);
      await expect(b, `toolbar button ${t.id}`).toHaveCount(1);
      const r = await box(b);
      expect(r.width, `${t.id} width`).toBeGreaterThanOrEqual(MIN_TARGET_PX);
      expect(r.height, `${t.id} height`).toBeGreaterThanOrEqual(MIN_TARGET_PX);
    }
  });

  test('R8.8: Stop Camera and Mic is at least 70 px from every other target', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    const stop = await box(button(page, /^stop camera and mic\b/i));
    const others: Box[] = [await box(page.getByLabel('Drawing canvas'))];
    for (const t of TOOLBAR.filter((x) => x.id !== 'stop')) others.push(await box(button(page, t.name)));
    others.forEach((o, i) => {
      expect(gap(stop, o), `gap to target ${i}`).toBeGreaterThanOrEqual(MIN_TARGET_PX);
    });
  });

  test('R8.5: the toolbar does not overlap itself (no button hides another)', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    const boxes = new Map<string, Box>();
    for (const t of TOOLBAR) boxes.set(t.id, await box(button(page, t.name)));
    const ids = [...boxes.keys()];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        expect(gap(boxes.get(ids[i]!)!, boxes.get(ids[j]!)!), `${ids[i]} vs ${ids[j]}`).toBeGreaterThan(0);
      }
    }
  });
});

test.describe('keyboard operation without a camera (R8.5, R12.6)', () => {
  test('R12.6: after a start with no camera the cause is named as text', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    await expect(page.getByText(/camera/i).filter({ hasText: /no device|not found|unavailable|denied|could not start/i }).first())
      .toBeVisible({ timeout: 10_000 });
  });

  test('R8.5: Tab reaches Menu, Undo, History, Export, Pause and Stop (Lock needs a tracked head and Redo needs something to redo)', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    const seen = new Set<string>();
    await page.locator('body').click({ position: { x: 2, y: 2 } });
    const required = ['export', 'history', 'menu', 'pause', 'stop', 'undo'];
    for (let i = 0; i < 60 && !required.every((id) => seen.has(id)); i++) {
      await page.keyboard.press('Tab');
      const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim() ?? '');
      TOOLBAR.forEach((t) => { if (t.name.test(label)) seen.add(t.id); });
    }
    // Every button still exists in the accessibility tree even when it is disabled for a stated reason.
    for (const t of TOOLBAR) await expect(button(page, t.name), t.id).toHaveCount(1);
    expect(required.filter((id) => seen.has(id))).toEqual(required);
  });

  test('R8.5: Menu and History open and close with Enter and Space and show their pressed state', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    for (const [name, key] of [[/^menu\b/i, 'Enter'], [/^history\b/i, 'Space']] as const) {
      const b = button(page, name);
      await expect(b).toBeEnabled();
      await b.focus();
      await page.keyboard.press(key);
      await expect(b).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press(key);
      await expect(b).toHaveAttribute('aria-pressed', 'false');
    }
  });

  test('R8.5, R8.6: Pause by keyboard shows Rest as text and Resume returns', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    const pause = button(page, /^pause\b/i);
    await expect(pause).toBeEnabled();
    await pause.focus();
    await page.keyboard.press('Enter');
    await expect(button(page, /^resume\b/i)).toBeVisible();
    await expect(page.getByText(/\brest\b/i).filter({ visible: true }).first(), 'Rest_State shown as visible text (R8.6)').toBeVisible();
    await button(page, /^resume\b/i).focus();
    await page.keyboard.press('Enter');
    await expect(button(page, /^pause\b/i)).toBeVisible();
  });

  test('R8.5: Undo, Export and Stop are enabled and focusable at any time', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    for (const name of [/^undo\b/i, /^export\b/i, /^stop camera and mic\b/i]) {
      const b = button(page, name);
      await expect(b).toBeEnabled();
      await b.focus();
      await expect(b).toBeFocused();
    }
  });

  test('R?-clutch: the Lock button is present and, with no tracked head, does not claim to hold a point', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    const lock = button(page, /^(lock|release)\b/i);
    await expect(lock).toHaveCount(1);
    await expect(lock).toHaveAccessibleName(/^lock\b/i);
    await expect(lock).not.toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('live region (R4.11)', () => {
  test('R4.11: nothing is announced while nothing changes', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    await page.waitForTimeout(500);
    await recordAnnouncements(page);
    await page.waitForTimeout(1500);
    expect(await announcements(page)).toEqual([]);
  });

  test('R4.11: each Pause and Resume transition is announced exactly once', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    await page.waitForTimeout(500);
    await recordAnnouncements(page);

    await clearAnnouncements(page);
    await button(page, /^pause\b/i).focus();
    await page.keyboard.press('Enter');
    await expect(button(page, /^resume\b/i)).toBeVisible();
    await page.waitForTimeout(500);
    const paused = await announcements(page);
    expect(paused, `announcements after Pause: ${JSON.stringify(paused)}`).toHaveLength(1);
    expect(paused[0]).toMatch(/rest|pause/i);

    await clearAnnouncements(page);
    await button(page, /^resume\b/i).focus();
    await page.keyboard.press('Enter');
    await expect(button(page, /^pause\b/i)).toBeVisible();
    await page.waitForTimeout(500);
    const resumed = await announcements(page);
    expect(resumed, `announcements after Resume: ${JSON.stringify(resumed)}`).toHaveLength(1);
  });

  test('R4.11: opening and closing the Menu announces nothing about hops or frames', async ({ page }) => {
    await openStudio(page, { noCamera: true });
    await startDevices(page);
    await page.waitForTimeout(500);
    await recordAnnouncements(page);
    const menu = button(page, /^menu\b/i);
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('aria-pressed', 'false');
    await page.waitForTimeout(500);
    const said = await announcements(page);
    expect(said.length, `announcements: ${JSON.stringify(said)}`).toBeLessThanOrEqual(2); // one per Overlay transition
    for (const text of said) expect(text).not.toMatch(/\b\d+\s?dB\b|YIN|SFM/i);
  });
});
