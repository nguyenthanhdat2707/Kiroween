import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const outPath = 'docs/experiments/excalidraw-ext/spike/results-r3-native-2.json';
const result = { started: new Date().toISOString(), errors: [], probes: {} };

const browser = await chromium.launch({
  headless: true,
  executablePath: '/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
});

const page = await context.newPage();
page.on('pageerror', e => result.errors.push(e.message));
const pause = ms => new Promise(r => setTimeout(r, ms));

async function readSceneCount() {
  await page.keyboard.press('Escape');
  await page.keyboard.press('v');
  await pause(100);
  await page.keyboard.press('Control+a');
  await pause(150);
  await page.keyboard.press('Control+c');
  await pause(400);
  const txt = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  await page.keyboard.press('Escape');
  try {
    const parsed = JSON.parse(txt);
    return { count: parsed.elements?.length ?? 0, types: parsed.elements?.map(e => ({ type: e.type, strokeWidth: e.strokeWidth, strokeColor: e.strokeColor, backgroundColor: e.backgroundColor, fillStyle: e.fillStyle, pts: e.points?.length })) };
  } catch {
    return { count: -1 };
  }
}

try {
  await page.goto('https://excalidraw.com', { waitUntil: 'domcontentloaded' });
  await page.locator('canvas.excalidraw__canvas.interactive').waitFor({ timeout: 45000 });
  await pause(2000);

  // 1. Inspect properties panel wrappers (labels around radios, fill styles when bg color is non-transparent)
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-rectangle"]')?.click());
  await pause(200);
  await page.evaluate(() => document.querySelector('[data-testid="color-top-pick-#ffc9c9"]')?.click());
  await pause(200);

  result.probes.propPanelControls = await page.evaluate(() => {
    const panel = document.querySelector('.Island.App-menu__left, .App-menu__left');
    if (!panel) return null;
    const out = [];
    for (const el of panel.querySelectorAll('button, label, input, [data-testid]')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      out.push({
        tag: el.tagName.toLowerCase(),
        type: el.getAttribute('type'),
        testid: el.getAttribute('data-testid'),
        aria: el.getAttribute('aria-label'),
        title: el.getAttribute('title'),
        name: el.getAttribute('name'),
        cls: typeof el.className === 'string' ? el.className : '',
        rect: { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 },
      });
    }
    return { panelRect: panel.getBoundingClientRect(), controls: out };
  });

  // 2. Test clicking strokeWidth-bold via label/input and elementFromPoint on toolbar & swatch
  result.probes.elementFromPointCheck = await page.evaluate(() => {
    const targets = [
      '[data-testid="toolbar-rectangle"]',
      '[data-testid="toolbar-freedraw"]',
      '[data-testid="color-top-pick-#e03131"]',
      '[data-testid="button-undo"]',
      '[data-testid="zoom-menu-trigger"]',
      '[data-testid="main-menu-trigger"]',
      'button.collab-button',
    ];
    return targets.map(sel => {
      const el = document.querySelector(sel);
      if (!el) return { sel, found: false };
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const closestBtn = hit?.closest('button, label, [role="button"], [role="menuitem"]');
      return {
        sel,
        rect: { x: r.x, y: r.y, w: r.width, h: r.height },
        hitTag: hit?.tagName.toLowerCase(),
        hitClass: typeof hit?.className === 'string' ? hit.className : (hit?.className?.baseVal || ''),
        sameOrDescendant: el === hit || el.contains(hit),
        closestMatchesEl: closestBtn === el,
      };
    });
  });

  // 3. Test strokeWidth-bold click + draw rectangle with slow head pause (800ms between down and up)
  await page.evaluate(() => {
    const inp = document.querySelector('[data-testid="strokeWidth-bold"]');
    (inp?.closest('label') || inp)?.click();
  });
  await pause(150);
  await page.evaluate(async () => {
    const c = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => c.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 400, 300, 1);
    await new Promise(r => setTimeout(r, 400));
    send('pointermove', 520, 400, 1);
    await new Promise(r => setTimeout(r, 400));
    send('pointerup', 520, 400, 0);
  });
  await pause(300);
  const afterRect = await readSceneCount();

  // Check undo button state BEFORE clicking undo
  const undoBefore = await page.evaluate(() => {
    const u = document.querySelector('[data-testid="button-undo"]');
    const r = document.querySelector('[data-testid="button-redo"]');
    return { undoDisabled: u?.disabled, undoAria: u?.getAttribute('aria-disabled'), redoDisabled: r?.disabled };
  });

  // Click button-undo (synthetic .click())
  await page.evaluate(() => document.querySelector('[data-testid="button-undo"]')?.click());
  await pause(400);
  const afterUndoClick = await readSceneCount();

  // Click button-redo (synthetic .click())
  await page.evaluate(() => document.querySelector('[data-testid="button-redo"]')?.click());
  await pause(400);
  const afterRedoClick = await readSceneCount();

  // Draw a second rectangle and test Eraser drag
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-eraser"]')?.click());
  await pause(200);
  const panelDuringEraser = await page.evaluate(() => !!document.querySelector('.App-menu__left'));
  await page.evaluate(async () => {
    const c = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => c.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 390, 350, 1);
    await new Promise(r => setTimeout(r, 80));
    send('pointermove', 450, 350, 1);
    await new Promise(r => setTimeout(r, 80));
    send('pointerup', 450, 350, 0);
  });
  await pause(300);
  const afterEraserDrag = await readSceneCount();

  // Undo the erase so shape is back, then test Selection click on shape -> does prop panel appear?
  await page.evaluate(() => document.querySelector('[data-testid="button-undo"]')?.click());
  await pause(300);
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-selection"]')?.click());
  await pause(200);
  const panelInSelectionEmpty = await page.evaluate(() => !!document.querySelector('.App-menu__left'));
  await page.evaluate(async () => {
    const c = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => c.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 460, 350, 1);
    await new Promise(r => setTimeout(r, 50));
    send('pointerup', 460, 350, 0);
  });
  await pause(200);
  const panelInSelectionSelected = await page.evaluate(() => !!document.querySelector('.App-menu__left'));
  await page.keyboard.press('Escape');

  // Test Hand tool, Text tool prop panel presence
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-hand"]')?.click());
  await pause(150);
  const panelInHand = await page.evaluate(() => !!document.querySelector('.App-menu__left'));
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-text"]')?.click());
  await pause(150);
  const panelInText = await page.evaluate(() => !!document.querySelector('.App-menu__left'));

  // Test Freedraw unpaced vs 40ms vs 80ms
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-freedraw"]')?.click());
  await pause(200);
  await page.evaluate(async () => {
    const c = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => c.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    // Unpaced synchronous
    send('pointerdown', 600, 200, 1);
    for (const [x, y] of [[630, 220], [660, 260], [690, 220], [720, 250]]) send('pointermove', x, y, 1);
    send('pointerup', 720, 250, 0);
  });
  await pause(300);
  const afterUnpacedFree = await readSceneCount();

  // 40ms paced freedraw
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-freedraw"]')?.click());
  await pause(150);
  await page.evaluate(async () => {
    const c = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => c.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 600, 400, 1);
    for (const [x, y] of [[630, 420], [660, 460], [690, 420], [720, 450]]) {
      await new Promise(r => setTimeout(r, 40));
      send('pointermove', x, y, 1);
    }
    await new Promise(r => setTimeout(r, 40));
    send('pointerup', 720, 450, 0);
  });
  await pause(300);
  const after40msFree = await readSceneCount();

  // Zoom menu click -> zoomIn -> check label
  await page.evaluate(() => document.querySelector('[data-testid="zoom-menu-trigger"]')?.click());
  await pause(200);
  await page.evaluate(() => document.querySelector('[data-testid="zoom-menu-zoomIn"]')?.click());
  await pause(200);
  const zoomAfterIn = await page.evaluate(() => document.querySelector('[data-testid="zoom-menu-trigger"]')?.textContent?.trim());

  // Share -> Start session -> inspect ShareDialog & Room active dialog
  await page.evaluate(() => document.querySelector('button.collab-button, [title="Live collaboration..."]')?.click());
  await pause(400);
  const shareDialogButtons = await page.evaluate(() => {
    const dlg = document.querySelector('.ShareDialog, [role="dialog"]');
    if (!dlg) return null;
    return [...dlg.querySelectorAll('button, input')].map(el => {
      const r = el.getBoundingClientRect();
      return { tag: el.tagName.toLowerCase(), type: el.getAttribute('type'), testid: el.getAttribute('data-testid'), aria: el.getAttribute('aria-label'), cls: el.className, txt: (el.textContent || '').trim(), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } };
    });
  });
  await page.evaluate(() => {
    const dlg = document.querySelector('.ShareDialog, [role="dialog"]');
    const btn = [...(dlg?.querySelectorAll('button') || [])].find(b => /start session/i.test(`${b.textContent} ${b.getAttribute('aria-label')}`));
    btn?.click();
  });
  await page.waitForURL(/#room=/, { timeout: 15000 }).catch(e => { result.probes.roomErr = e.message; });
  await pause(600);
  const activeRoomButtons = await page.evaluate(() => {
    const dlg = document.querySelector('.ShareDialog, [role="dialog"]');
    const collabBtn = document.querySelector('button.collab-button');
    return {
      urlHasRoom: location.hash.startsWith('#room='),
      collabBtnClass: collabBtn?.className,
      collabBtnTitle: collabBtn?.getAttribute('title'),
      collabBtnAria: collabBtn?.getAttribute('aria-label'),
      dialogButtons: dlg ? [...dlg.querySelectorAll('button, input')].map(el => {
        const r = el.getBoundingClientRect();
        return { tag: el.tagName.toLowerCase(), testid: el.getAttribute('data-testid'), aria: el.getAttribute('aria-label'), cls: el.className, txt: (el.textContent || '').trim().slice(0, 50), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } };
      }) : null,
    };
  });

  // Mobile/narrow viewport check for properties toggle
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 700, height: 800 });
  await pause(400);
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-rectangle"]')?.click());
  await pause(300);
  const narrowControls = await page.evaluate(() => {
    return [...document.querySelectorAll('button')].map(b => {
      const r = b.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      return { tid: b.getAttribute('data-testid'), aria: b.getAttribute('aria-label'), title: b.getAttribute('title'), cls: b.className.slice(0, 50), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } };
    }).filter(Boolean);
  });

  result.probes.drawAndUndo = {
    afterRect, undoBefore, afterUndoClick, afterRedoClick, afterEraserDrag,
    panelDuringEraser, panelInSelectionEmpty, panelInSelectionSelected, panelInHand, panelInText,
    afterUnpacedFree, after40msFree, zoomAfterIn,
  };
  result.probes.shareDialogButtons = shareDialogButtons;
  result.probes.activeRoomButtons = activeRoomButtons;
  result.probes.narrowControls = narrowControls;
} catch (e) {
  result.fatal = e.stack || String(e);
} finally {
  await writeFile(outPath, JSON.stringify(result, null, 2));
  await browser.close();
  console.log('Probe 2 finished:', outPath);
}
