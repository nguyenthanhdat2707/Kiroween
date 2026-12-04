import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const outPath = 'docs/experiments/excalidraw-ext/spike/results-r3-native.json';
const result = { started: new Date().toISOString(), errors: [], dom: {}, events: {} };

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

async function dumpControls(label) {
  return page.evaluate((label) => {
    const pick = el => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      return {
        tag: el.tagName.toLowerCase(),
        type: el.getAttribute('type'),
        role: el.getAttribute('role'),
        testid: el.getAttribute('data-testid'),
        ariaLabel: el.getAttribute('aria-label'),
        title: el.getAttribute('title'),
        name: el.getAttribute('name'),
        className: typeof el.className === 'string' ? el.className : '',
        text: (el.textContent || '').trim().slice(0, 60),
        disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
        checked: !!el.checked || el.getAttribute('aria-checked') === 'true' || el.classList.contains('active'),
        rect: { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 },
        parentTestid: el.parentElement?.getAttribute('data-testid') || null,
        parentClass: typeof el.parentElement?.className === 'string' ? el.parentElement.className.slice(0, 80) : null,
      };
    };
    const q = 'button, label.ToolIcon, [role="button"], [role="menuitem"], [data-testid], input[type="radio"], input[type="checkbox"]';
    const seen = new Set();
    const items = [];
    for (const el of document.querySelectorAll(q)) {
      if (seen.has(el)) continue;
      seen.add(el);
      const info = pick(el);
      if (info) items.push(info);
    }
    const propPanel = document.querySelector('.App-menu_left, .Island.App-menu__left, [class*="App-menu_left"], section[aria-labelledby*="shapes"], aside');
    const propRect = propPanel ? propPanel.getBoundingClientRect() : null;
    const toolbar = document.querySelector('.App-toolbar, .App-toolbar-content, [class*="App-toolbar"]');
    const toolbarRect = toolbar ? toolbar.getBoundingClientRect() : null;
    const canvas = document.querySelector('canvas.excalidraw__canvas.interactive');
    const canvasRect = canvas ? canvas.getBoundingClientRect() : null;
    return {
      label,
      url: location.href,
      canvasClass: canvas?.className || null,
      canvasRect: canvasRect ? { x: canvasRect.x, y: canvasRect.y, w: canvasRect.width, h: canvasRect.height } : null,
      toolbarClass: toolbar?.className || null,
      toolbarRect: toolbarRect ? { x: toolbarRect.x, y: toolbarRect.y, w: toolbarRect.width, h: toolbarRect.height } : null,
      propPanelClass: propPanel?.className || null,
      propPanelRect: propRect ? { x: propRect.x, y: propRect.y, w: propRect.width, h: propRect.height } : null,
      items,
    };
  }, label);
}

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
    return { count: parsed.elements?.length ?? 0, elements: parsed.elements?.map(e => ({ type: e.type, x: Math.round(e.x), y: Math.round(e.y), w: Math.round(e.width), h: Math.round(e.height), strokeColor: e.strokeColor, backgroundColor: e.backgroundColor, strokeWidth: e.strokeWidth, pts: e.points?.length })) };
  } catch {
    return { count: -1, raw: txt.slice(0, 120) };
  }
}

try {
  await page.goto('https://excalidraw.com', { waitUntil: 'domcontentloaded' });
  await page.locator('canvas.excalidraw__canvas.interactive').waitFor({ timeout: 45000 });
  await pause(2000);

  result.dom.initial = await dumpControls('initial-selection');

  // Click Rectangle tool via synthetic .click() on data-testid="toolbar-rectangle" or label
  const rectToolInfo = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="toolbar-rectangle"]');
    if (!el) return { found: false };
    el.click();
    return {
      found: true,
      tag: el.tagName,
      outer: el.outerHTML.slice(0, 300),
      checked: !!el.checked,
      closestLabel: el.closest('label')?.outerHTML.slice(0, 300) || null,
    };
  });
  await pause(300);
  result.events.selectRectViaClick = rectToolInfo;
  result.dom.afterRectTool = await dumpControls('after-rect-tool');

  // Check stroke color swatches, background color swatches, stroke width, more tools
  const drawRectResult = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas.excalidraw__canvas.interactive');
    const log = [];
    const dispatch = (type, x, y, buttons, button = 0) => {
      const ok = canvas.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y,
        pointerId: 1, pointerType: 'mouse', isPrimary: true, button, buttons,
        pressure: buttons ? 0.5 : 0,
      }));
      log.push({ type, x, y, buttons, ok });
    };
    dispatch('pointerdown', 400, 300, 1, 0);
    await new Promise(r => setTimeout(r, 50));
    dispatch('pointermove', 520, 410, 1, 0);
    await new Promise(r => setTimeout(r, 50));
    dispatch('pointerup', 520, 410, 0, 0);
    return log;
  });
  await pause(300);
  result.events.drawRectPointer = drawRectResult;
  result.events.sceneAfterRect = await readSceneCount();

  // Check Freedraw tool via synthetic click + paced vs unpaced pointermove
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-freedraw"]')?.click());
  await pause(250);
  result.dom.afterFreedrawTool = await dumpControls('after-freedraw-tool');

  // Test stroke color swatch & stroke width click
  result.events.styleClickTest = await page.evaluate(() => {
    const red = document.querySelector('[data-testid="color-e03131"]') || [...document.querySelectorAll('button[aria-label*="Red"], button[data-testid*="color-"]')].find(b => /e03131/i.test(b.getAttribute('data-testid') || '') || /red/i.test(b.getAttribute('aria-label') || ''));
    const bold = document.querySelector('[data-testid="stroke-width-bold"]') || document.querySelector('button[aria-label*="Bold"]');
    red?.click();
    bold?.click();
    return {
      redTestid: red?.getAttribute('data-testid') || null,
      redLabel: red?.getAttribute('aria-label') || null,
      boldTestid: bold?.getAttribute('data-testid') || null,
      boldLabel: bold?.getAttribute('aria-label') || null,
    };
  });
  await pause(200);

  // Freedraw paced (80ms)
  await page.evaluate(async () => {
    const canvas = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => canvas.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: t === 'pointermove' ? 0 : 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 600, 300, 1);
    for (const [x, y] of [[630, 320], [660, 360], [700, 340], [740, 380]]) {
      await new Promise(r => setTimeout(r, 80));
      send('pointermove', x, y, 1);
    }
    await new Promise(r => setTimeout(r, 80));
    send('pointerup', 740, 380, 0);
  });
  await pause(300);
  result.events.sceneAfterFreedrawPaced = await readSceneCount();

  // Test Line tool: drag vs two-click
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-line"]')?.click());
  await pause(200);
  await page.evaluate(async () => {
    const canvas = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => canvas.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 400, 500, 1);
    await new Promise(r => setTimeout(r, 120));
    send('pointermove', 580, 560, 1);
    await new Promise(r => setTimeout(r, 120));
    send('pointerup', 580, 560, 0);
  });
  await pause(300);
  result.events.sceneAfterLineDrag = await readSceneCount();

  // Test Undo button click
  await page.evaluate(() => document.querySelector('[data-testid="button-undo"]')?.click());
  await pause(300);
  result.events.sceneAfterUndoClick = await readSceneCount();

  // Test Redo button click
  await page.evaluate(() => document.querySelector('[data-testid="button-redo"]')?.click());
  await pause(300);
  result.events.sceneAfterRedoClick = await readSceneCount();

  // Test Main menu open
  await page.evaluate(() => document.querySelector('[data-testid="main-menu-trigger"]')?.click());
  await pause(300);
  result.dom.mainMenuOpen = await dumpControls('main-menu-open');
  await page.keyboard.press('Escape');
  await pause(200);

  // Test Zoom menu open
  await page.evaluate(() => document.querySelector('[data-testid="zoom-menu-trigger"]')?.click());
  await pause(300);
  result.dom.zoomMenuOpen = await dumpControls('zoom-menu-open');
  await page.keyboard.press('Escape');
  await pause(200);

  // Test Color picker popover (if there's a "More colors" / color input)
  await page.evaluate(() => document.querySelector('[data-testid="toolbar-rectangle"]')?.click());
  await pause(200);
  const moreColorClicked = await page.evaluate(() => {
    const btn = document.querySelector('[data-testid="color-picker-popover-button"], button[aria-label*="More colors"], button[title*="More"], .color-picker__button.active-color');
    btn?.click();
    return btn ? { testid: btn.getAttribute('data-testid'), ariaLabel: btn.getAttribute('aria-label'), className: btn.className } : null;
  });
  await pause(250);
  result.events.moreColorClicked = moreColorClicked;
  result.dom.colorPickerOpen = await dumpControls('color-picker-open');
  await page.keyboard.press('Escape');
  await pause(200);

  // Test Share / Live collaboration dialog
  const shareClicked = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find(b => /live collaboration|share/i.test(`${b.textContent} ${b.getAttribute('aria-label')}`));
    btn?.click();
    return btn ? { testid: btn.getAttribute('data-testid'), ariaLabel: btn.getAttribute('aria-label'), text: btn.textContent?.trim() } : null;
  });
  await pause(400);
  result.events.shareClicked = shareClicked;
  result.dom.shareDialogOpen = await dumpControls('share-dialog-open');

  // Click Start session and inspect room dialog
  const startClicked = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find(b => /start session/i.test(`${b.textContent} ${b.getAttribute('aria-label')}`));
    btn?.click();
    return btn ? { testid: btn.getAttribute('data-testid'), ariaLabel: btn.getAttribute('aria-label'), text: btn.textContent?.trim() } : null;
  });
  result.events.startClicked = startClicked;
  await page.waitForURL(/#room=/, { timeout: 15000 }).catch(e => { result.events.roomErr = e.message; });
  await pause(500);
  result.dom.roomDialogOpen = await dumpControls('room-dialog-open');

} catch (e) {
  result.fatal = e.stack || String(e);
} finally {
  await writeFile(outPath, JSON.stringify(result, null, 2));
  await browser.close();
  console.log('Probe 1 finished:', outPath);
}
