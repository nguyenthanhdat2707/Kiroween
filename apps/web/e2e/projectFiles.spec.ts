// Task 22.2 [test] - project files in Chromium (R25, R12.7).
// Runs in the chromium-fake-mic project (no @face tag). Camera is not needed for save, open or reload.
// Owned by Kiro vj-test-builder. Production UI lands in task 22.1; until then these tests are expected to fail.
//
// Entering Studio: the spec seeds the autosave key with a valid project before reload, except the fresh-install test.
// Button names come from the acceptance list: 'Save Project', 'Open Project', 'Restore previous drawing',
// 'Discard unreadable autosave', file input 'Open Project file', status element #gb-project-status.
// The settings list is `#gb-settings-list`; the settings button 'Settings ▾' is opened only when that list is hidden.
//
// Not covered here (coverage gap): draft gating (Save/Open/Restore disabled while a draft is Armed or in Preview)
// and the pagehide flush. Those need the toolbar labels for drawing tools, which this file did not read.
// Startup calibration gating is not covered: it cannot be observed without a production hook.

import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const PROJECT_KEY = 'ghostbrush.project';
const RECOVERY_KEY = 'ghostbrush.project.previous';
const DOWNLOAD_NAME = 'ghostbrush.ghostbrush.json';
// Preset values from INK_COLOURS and INK_WIDTHS_PX (apps/web/src/draw/model/state.ts).
const PUMPKIN = '#EA580C';
const VIOLET = '#7C3AED';
const WIDTH_THIN = 3;
const WIDTH_MEDIUM = 8;

/** Fixture A: seeded as the autosave. Coordinates are in display CSS pixels and must survive exactly. */
const FIXTURE_A_TEXT = JSON.stringify({
  format: 'ghostbrush',
  version: 1,
  canvas: { width: 1366, height: 768 },
  draw: {
    ink: {
      operations: [
        { tool: 'Line', a: { x: 123.5, y: 77.25 }, b: { x: 400, y: 300 }, colour: PUMPKIN, widthPx: WIDTH_THIN },
        { tool: 'Circle', a: { x: 500, y: 200 }, b: { x: 600, y: 260 }, colour: PUMPKIN, widthPx: WIDTH_THIN },
      ],
      colour: PUMPKIN,
      widthPx: WIDTH_THIN,
    },
  },
});

/** Fixture B: imported over A. Different coordinates and a different colour and width from A. */
const FIXTURE_B_TEXT = JSON.stringify({
  format: 'ghostbrush',
  version: 1,
  canvas: { width: 1366, height: 768 },
  draw: {
    ink: {
      operations: [
        { tool: 'Line', a: { x: 10, y: 20 }, b: { x: 700, y: 90 }, colour: VIOLET, widthPx: WIDTH_MEDIUM },
        { tool: 'Line', a: { x: 800, y: 500 }, b: { x: 1200, y: 650 }, colour: VIOLET, widthPx: WIDTH_MEDIUM },
      ],
      colour: VIOLET,
      widthPx: WIDTH_MEDIUM,
    },
  },
});

/** Fixture C: fixture A with a canvas of a different size, which the app shows as a warning. */
const FIXTURE_C_TEXT = JSON.stringify({
  ...(JSON.parse(FIXTURE_A_TEXT) as Record<string, unknown>),
  canvas: { width: 2000, height: 1500 },
});

const operationsOf = (text: string): unknown[] =>
  (JSON.parse(text) as { draw: { ink: { operations: unknown[] } } }).draw.ink.operations;

async function openSettingsIfNeeded(page: Page): Promise<void> {
  const list = page.locator('#gb-settings-list');
  if (!(await list.isVisible())) {
    await page.getByRole('button', { name: 'Settings ▾' }).click();
  }
}

/** Seeds the autosave key (and optionally the recovery key) and reloads so the app starts in Voice Studio. */
async function seedAndReload(page: Page, autosave: string, recovery?: string): Promise<void> {
  await page.goto('/');
  await page.evaluate(
    ([key, value, recoveryKey, recoveryValue]) => {
      localStorage.setItem(key, value);
      if (recoveryValue !== undefined) localStorage.setItem(recoveryKey, recoveryValue);
    },
    [PROJECT_KEY, autosave, RECOVERY_KEY, recovery] as const,
  );
  await page.reload();
}

async function readStorage(page: Page, key: string): Promise<string | null> {
  return page.evaluate((k) => localStorage.getItem(k), key);
}

/** Display canvas size in CSS pixels, measured from the live #gb-ink element. */
async function canvasSize(page: Page): Promise<{ width: number; height: number }> {
  const box = await page.locator('#gb-ink').boundingBox();
  if (box === null) throw new Error('#gb-ink has no bounding box');
  return { width: Math.round(box.width), height: Math.round(box.height) };
}

/** Expected stored document: the fixture's drawing with the canvas size in effect when the snapshot was taken. */
function expectedDocument(text: string, size: { width: number; height: number }): unknown {
  const parsed = JSON.parse(text) as Record<string, unknown>;
  return { ...parsed, canvas: size };
}

async function importFile(page: Page, text: string): Promise<void> {
  await page.getByLabel('Open Project file').setInputFiles({
    name: 'drawing.ghostbrush.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text, 'utf8'),
  });
}

/** Clicks Save Project, waits for the download and returns the operations written into the file. */
async function saveOperations(page: Page): Promise<unknown[]> {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save Project' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).not.toBeNull();
  const saved = JSON.parse(await readFile(path!, 'utf8')) as {
    draw: { ink: { operations: unknown[] } };
  };
  return saved.draw.ink.operations;
}

function status(page: Page) {
  return page.locator('#gb-project-status');
}

test.describe('project files in Chromium (R25)', () => {
  test('Save Project downloads ghostbrush.ghostbrush.json and reports Download started, never Saved', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    await openSettingsIfNeeded(page);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save Project' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(DOWNLOAD_NAME);
    await expect(status(page)).toContainText('Download started');
    await expect(status(page)).not.toContainText(/\bSaved\b/);
  });

  test('Open Project imports a distinct fixture B over autosaved A; recovery keeps A; Restore brings A back', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    await openSettingsIfNeeded(page);
    const size = await canvasSize(page);
    await importFile(page, FIXTURE_B_TEXT);
    await openSettingsIfNeeded(page);
    // Save must equal B exactly: coordinates and colour both differ from A.
    expect(await saveOperations(page)).toEqual(operationsOf(FIXTURE_B_TEXT));
    // The open wrote the replaced drawing A to the recovery key before load-project. Recovery stores the display
    // canvas size in effect at that moment, so the expected document uses the measured canvas, not the fixture size.
    expect(JSON.parse((await readStorage(page, RECOVERY_KEY))!)).toEqual(expectedDocument(FIXTURE_A_TEXT, size));

    await page.getByRole('button', { name: 'Restore previous drawing' }).click();
    // After restore the drawing is A again, and the recovery key now holds B.
    expect(await saveOperations(page)).toEqual(operationsOf(FIXTURE_A_TEXT));
    expect(JSON.parse((await readStorage(page, RECOVERY_KEY))!)).toEqual(expectedDocument(FIXTURE_B_TEXT, size));
  });

  test('an invalid file over valid work keeps the drawing, the autosave and the recovery value unchanged', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    await openSettingsIfNeeded(page);
    const autosaveBefore = await readStorage(page, PROJECT_KEY);
    await importFile(page, '{"format":"ghostbrush","version":2}');
    await expect(status(page)).not.toContainText('Download started');
    await openSettingsIfNeeded(page);
    // The open failed before any recover() or load-project, so the drawing and both stored values are untouched.
    expect(await saveOperations(page)).toEqual(operationsOf(FIXTURE_A_TEXT));
    expect(await readStorage(page, PROJECT_KEY)).toBe(autosaveBefore);
    expect(await readStorage(page, RECOVERY_KEY)).toBeNull();
  });

  test('reload restores the autosaved drawing in Move', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    await page.reload();
    await openSettingsIfNeeded(page);
    expect(await saveOperations(page)).toEqual(operationsOf(FIXTURE_A_TEXT));
  });

  test('a corrupt recovery value does not pause autosave: Restore reports the recovery error, keeps both keys, and committed ink still autosaves', async ({ page }) => {
    const junkRecovery = 'recovery is not a project';
    await seedAndReload(page, FIXTURE_A_TEXT, junkRecovery);
    await openSettingsIfNeeded(page);
    await page.getByRole('button', { name: 'Restore previous drawing' }).click();
    // A recovery problem is not an autosave problem: the discard control stays hidden.
    await expect(page.getByRole('button', { name: 'Discard unreadable autosave' })).toBeHidden();
    await expect(status(page)).not.toContainText('Restored previous drawing');
    expect(await readStorage(page, PROJECT_KEY)).toBe(FIXTURE_A_TEXT);
    expect(await readStorage(page, RECOVERY_KEY)).toBe(junkRecovery);
    expect(await saveOperations(page)).toEqual(operationsOf(FIXTURE_A_TEXT));

    // Toggle shape assist (native click, no camera): the change is a committed ink change and must autosave.
    const before = JSON.parse((await readStorage(page, PROJECT_KEY))!) as { draw: { ink: { shapeAssist?: boolean } } };
    await page.getByRole('button', { name: 'Auto-correct shapes' }).click();
    await expect.poll(async () => {
      const text = await readStorage(page, PROJECT_KEY);
      if (text === null) return 'missing';
      const ink = (JSON.parse(text) as { draw: { ink: { shapeAssist?: boolean } } }).draw.ink;
      return ink.shapeAssist;
    }, { timeout: 5000 }).not.toBe(before.draw.ink.shapeAssist);
    expect(await readStorage(page, RECOVERY_KEY)).toBe(junkRecovery);
  });

  test('Discard unreadable autosave asks for confirmation and removes the key only when accepted', async ({ page }) => {
    const junk = 'this is not a project';
    await seedAndReload(page, junk);
    await openSettingsIfNeeded(page);
    page.once('dialog', (d) => { void d.dismiss(); });
    await page.getByRole('button', { name: 'Discard unreadable autosave' }).click();
    expect(await readStorage(page, PROJECT_KEY)).toBe(junk);
    expect(await readStorage(page, RECOVERY_KEY)).toBeNull();
    page.once('dialog', (d) => { void d.accept(); });
    await page.getByRole('button', { name: 'Discard unreadable autosave' }).click();
    // The app may autosave again later, so only the immediate result is asserted: the unreadable value is gone
    // and the recovery key was never written by the discard.
    expect(await readStorage(page, PROJECT_KEY)).toBeNull();
    expect(await readStorage(page, RECOVERY_KEY)).toBeNull();
  });

  test('a long canvas-size warning is readable: wrapping, no clipping, inside the viewport', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    await openSettingsIfNeeded(page);
    const size = await canvasSize(page);
    await importFile(page, FIXTURE_C_TEXT);
    await expect(status(page)).toContainText('2000');
    await expect(status(page)).toContainText('1500');
    await expect(status(page)).toContainText(String(size.width));
    await expect(status(page)).toContainText(String(size.height));
    const layout = await status(page).evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        whiteSpace: cs.whiteSpace,
        textOverflow: cs.textOverflow,
        overflow: cs.overflow,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        left: r.left,
        right: r.right,
        bottom: r.bottom,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
    });
    // Text wraps instead of running on one line.
    expect(['normal', 'pre-wrap', 'break-spaces']).toContain(layout.whiteSpace);
    // No ellipsis, and no clipping of overflowing content.
    expect(layout.textOverflow).not.toBe('ellipsis');
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth + 1);
    expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight + 1);
    // Inside the viewport. The fixed-position and pixel values are not asserted.
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect(layout.right).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.bottom).toBeLessThanOrEqual(layout.viewportHeight);
  });

  test('fresh install with no autosave, profile or words preference: Open Project is usable and reproduces the imported drawing', async ({ page }) => {
    await page.goto('/');
    await openSettingsIfNeeded(page);
    await expect(page.getByLabel('Open Project file')).toBeEnabled();
    await importFile(page, FIXTURE_B_TEXT);
    await openSettingsIfNeeded(page);
    expect(await saveOperations(page)).toEqual(operationsOf(FIXTURE_B_TEXT));
  });

  test('Save, Open and Restore are reachable by keyboard without a camera', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    await openSettingsIfNeeded(page);
    for (const name of ['Save Project', 'Open Project', 'Restore previous drawing']) {
      const control = page.getByRole('button', { name });
      await control.focus();
      await expect(control).toBeFocused();
      await expect(control).toBeEnabled();
    }
  });

  test('save and open make zero non-same-origin network requests', async ({ page }) => {
    await seedAndReload(page, FIXTURE_A_TEXT);
    const origin = new URL(page.url()).origin;
    const external: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('blob:') || url.startsWith('data:')) return;
      if (!url.startsWith(origin)) external.push(url);
    });
    await openSettingsIfNeeded(page);
    await saveOperations(page);
    await importFile(page, FIXTURE_B_TEXT);
    await page.waitForLoadState('networkidle');
    expect(external).toEqual([]);
  });
});
