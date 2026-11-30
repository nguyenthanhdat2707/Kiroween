// Task 14.4 [test] - "What is heard" card, ticker and voice-load HUD in the browser (production build).
// Validates: R4.11 (the runtime shows Frame_Energy against the floor in dB, Voicing_Score, Spectral_Flatness, the
// class, the Confidence and the gate state as text; the live region announces transitions only), R8.7 (a Command
// or a Rejection_Reason is shown as text), R15.1-R15.3 (voice-load HUD and its disclaimer), R?-heard-feedback,
// R?-heard-independent (what is heard does not wait for acceptance).
//
// Audio: Chromium's fake microphone. With VJ_FAKE_AUDIO_WAV set, that file is played (see playwright.config.ts);
// otherwise Chromium's built-in periodic beep. The beep is voiced and pitched but not one of the taught sounds,
// so the app is expected to hear it and to reject it with a reason, which is exactly the independence under test.
// There is no browser probe: every assertion reads on-screen text, ARIA state, or DOM mutation timing.
// Selectors: region named "What is heard" (the listen card), ordered list "Recent commands" (its ticker).
// A valid schema-2 Profile is written to localStorage before load (same literal as clutch.spec.ts).
// Run `npm run build` first, or set VJ_E2E_SERVER_COMMAND to a dev server on port 4173.

import { expect, test, type Locator, type Page } from '@playwright/test';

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

test.use({ viewport: { width: 1366, height: 768 } });
test.describe.configure({ timeout: 90_000 });

const card = (page: Page): Locator => page.getByRole('region', { name: 'What is heard' });
const ticker = (page: Page): Locator => card(page).getByRole('list', { name: 'Recent commands' });

/**
 * Open Voice Studio with a stored Profile and start the devices with the keyboard (R12.2: a real gesture) through
 * `Start` or, in Voice Studio, `Recalibrate` (the Studio toolbar has no Start control).
 */
async function openAndStart(page: Page): Promise<void> {
  await page.addInitScript(({ key, json }) => { window.localStorage.setItem(key, json); }, { key: PROFILE_KEY, json: PROFILE_JSON });
  await page.goto('/');
  await expect(page.getByLabel('Drawing canvas')).toBeVisible();
  const start = page.getByRole('button', { name: /^(start|recalibrate)\b/i }).first();
  if (await start.count() > 0) {
    await start.focus();
    await page.keyboard.press('Enter');
  }
  await expect(card(page), 'the listen card appears once the microphone is live').toBeVisible({ timeout: 15_000 });
}

/** A ticker line that is only a raw code such as `flat-spectrum` explains nothing. */
const RAW_CODE = /^[a-z0-9]+([-_/:.][a-z0-9]+)+$/;

test.describe('what is heard (R4.11)', () => {
  test('R4.11: the card shows level, YIN, SFM and a signal state as text, and a bar per taught sound', async ({ page }) => {
    await openAndStart(page);
    const c = card(page);
    await expect(c).toContainText(/\d+\s?dB/, { timeout: 10_000 });
    await expect(c).toContainText(/YIN\s+[\d.—]+/);
    await expect(c).toContainText(/SFM\s+[\d.—]+/);
    await expect(c).toContainText(/quiet|noise|voice|ah|ee|oo/i);
    for (const label of ['ah', 'ee', 'oo']) await expect(c).toContainText(label);
  });

  test('R4.11: the microphone-live indicator is shown as text while the card is listening', async ({ page }) => {
    await openAndStart(page);
    await expect(page.getByText(/microphone live/i).first()).toBeVisible();
  });
});

test.describe('heard is independent of acceptance (R?-heard-feedback, R8.7)', () => {
  test('R8.7: a sound the app rejects is both heard and explained, and nothing is drawn', async ({ page }) => {
    await openAndStart(page);
    const seen = new Set<string>();
    const rows: { text: string; hint: string }[] = [];
    const deadline = Date.now() + 25_000;
    while (Date.now() < deadline && (rows.length === 0 || !seen.has('voiced'))) {
      const main = (await card(page).locator('b').first().textContent({ timeout: 2000 }).catch(() => '')) ?? '';
      if (/voice|\bah\b|\bee\b|\boo\b/i.test(main)) seen.add('voiced');
      if (/noise/i.test(main)) seen.add('noise');
      const items = ticker(page).getByRole('listitem');
      const n = await items.count();
      for (let i = 0; i < n; i++) {
        const li = items.nth(i);
        const hint = (await li.locator('small').textContent().catch(() => '')) ?? '';
        const whole = ((await li.textContent()) ?? '').trim();
        const text = hint === '' ? whole : whole.slice(0, whole.length - hint.length).trim();
        if (!rows.some((r) => r.text === text && r.hint === hint)) rows.push({ text, hint });
      }
      await page.waitForTimeout(40);
    }
    expect([...seen], 'the card should show that it hears a voiced sound').toContain('voiced');
    expect(rows.length, 'the ticker should list at least one decision').toBeGreaterThan(0);
    const rejected = rows.filter((r) => r.hint !== '');
    expect(rejected.length, 'a rejection row carries an actionable hint').toBeGreaterThan(0);
    for (const r of rejected) {
      expect(r.text, 'rejection text').not.toMatch(RAW_CODE);
      expect(r.text.length, 'rejection text').toBeGreaterThan(3);
      expect(r.hint, 'rejection hint').not.toMatch(RAW_CODE);
    }
    // R8.7 also asks for the Rejection as text outside the ticker: the held result in the label box.
    await expect(page.getByText(/not accepted|✗/i).first()).toBeVisible({ timeout: 25_000 });
  });
});

test.describe('one paint per animation frame (R?-heard-feedback)', () => {
  test('the listen card is rewritten at most once per frame while audio flows', async ({ page }) => {
    await openAndStart(page);
    await expect(card(page)).toContainText(/\d+\s?dB/, { timeout: 10_000 });
    // Records, per animation frame, how many separate DOM write batches reached the card. One paint writes all its
    // nodes in one synchronous run, which the browser reports to a MutationObserver as one batch; a second paint
    // in the same frame (an audio message handler writing besides the rAF paint) is a second batch.
    const stats = await page.evaluate(async (frames) => {
      const el = document.querySelector('[aria-label="What is heard"]');
      if (el === null) throw new Error('listen card not found');
      let batches = 0;
      new MutationObserver((records) => { if (records.length > 0) batches += 1; })
        .observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
      const perFrame: number[] = [];
      await new Promise<void>((resolve) => {
        const tick = (): void => {
          perFrame.push(batches);
          batches = 0;
          if (perFrame.length <= frames) requestAnimationFrame(tick); else resolve();
        };
        requestAnimationFrame(tick);
      });
      perFrame.shift(); // the first tick only starts the window
      return { frames: perFrame.length, max: Math.max(...perFrame), total: perFrame.reduce((a, b) => a + b, 0) };
    }, 240);
    expect(stats.frames).toBeGreaterThanOrEqual(200);
    expect(stats.total, 'the card must actually repaint while audio flows (otherwise this test proves nothing)').toBeGreaterThan(0);
    expect(stats.max, `most write batches in one frame: ${JSON.stringify(stats)}`).toBeLessThanOrEqual(1);
  });

  test('R4.11: the live region speaks transitions, not hops', async ({ page }) => {
    await openAndStart(page);
    const result = await page.evaluate(async (ms) => {
      const live = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]';
      const spoken: string[] = [];
      let tickerChanges = 0;
      const regionOf = (n: Node): Element | null => (n instanceof Element ? n : n.parentElement)?.closest(live) ?? null;
      new MutationObserver((records) => {
        const touched = new Set<Element>();
        for (const r of records) { const g = regionOf(r.target); if (g !== null) touched.add(g); }
        for (const g of touched) { const t = (g.textContent ?? '').trim(); if (t.length > 0) spoken.push(t); }
      }).observe(document, { subtree: true, childList: true, characterData: true });
      const list = document.querySelector('[aria-label="Recent commands"]');
      if (list !== null) new MutationObserver(() => { tickerChanges += 1; }).observe(list, { childList: true, subtree: true });
      await new Promise((r) => setTimeout(r, ms));
      return { spoken, tickerChanges };
    }, 4000);
    // Per-hop or per-frame announcing would give hundreds in 4 s. Allow one per ticker change plus device,
    // gate and state transitions at the start (budget of 3).
    expect(result.spoken.length, JSON.stringify(result)).toBeLessThanOrEqual(result.tickerChanges + 3);
    for (const text of result.spoken) expect(text).not.toMatch(/\b\d+\s?dB\b|YIN\s|SFM\s/);
  });
});

test.describe('voice-load HUD (R15.1-R15.3)', () => {
  test('R15.1, R15.3: in Voice mode the HUD shows open seconds and commands per minute, as an indicator, not a safety limit', async ({ page }) => {
    await openAndStart(page);
    await expect(page.getByText(/s open\/min/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/commands\/min/i).first()).toBeVisible();
    await expect(page.getByText(/indicator|interface convention|not a (medical|safety)/i).first()).toBeVisible();
  });
});
