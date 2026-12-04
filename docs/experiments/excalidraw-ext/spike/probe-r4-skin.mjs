import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const outPath = 'docs/experiments/excalidraw-ext/spike/results-r4-skin.json';
const result = { started: new Date().toISOString(), errors: [], viewports: {}, styles: {} };

const browser = await chromium.launch({
  headless: true,
  executablePath: '/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
});

const pause = ms => new Promise(r => setTimeout(r, ms));

async function inspectViewport(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('pageerror', e => result.errors.push(`${w}x${h}: ${e.message}`));
  await page.goto('https://excalidraw.com', { waitUntil: 'domcontentloaded' });
  await page.locator('canvas.excalidraw__canvas.interactive').waitFor({ timeout: 45000 });
  await pause(2000);

  const snapshot = async (label) => page.evaluate((lbl) => {
    const round = r => ({
      x: Math.round(r.x * 10) / 10,
      y: Math.round(r.y * 10) / 10,
      w: Math.round(r.width * 10) / 10,
      h: Math.round(r.height * 10) / 10,
    });
    const selFor = (el) => {
      const tid = el.getAttribute('data-testid');
      if (tid) return `[data-testid="${tid}"]`;
      if (el.classList.contains('collab-button')) return 'button.collab-button';
      if (el.classList.contains('help-icon')) return 'button.help-icon';
      if (el.classList.contains('sidebar-trigger__label-element')) return 'button.sidebar-trigger__label-element';
      if (el.classList.contains('disable-zen-mode')) return 'button.disable-zen-mode';
      if (el.classList.contains('main-menu-trigger')) return 'button.main-menu-trigger';
      const aria = el.getAttribute('aria-label');
      if (aria) return `${el.tagName.toLowerCase()}[aria-label="${aria}"]`;
      const title = el.getAttribute('title');
      if (title) return `${el.tagName.toLowerCase()}[title="${title}"]`;
      return `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`;
    };
    const isStableRegion = (el) => {
      if (el.closest('.welcome-screen-center, .welcome-screen-decor, .welcome-screen-menu')) return false;
      if (el.closest('.App-menu_left, .App-menu__left')) return false;
      return true;
    };
    const els = [...document.querySelectorAll('button, a, [role="button"], .sidebar-trigger__label-element')];
    const seen = new Set();
    const slots = [];
    for (const el of els) {
      if (seen.has(el) || !isStableRegion(el)) continue;
      seen.add(el);
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      slots.push({
        selector: selFor(el),
        tag: el.tagName.toLowerCase(),
        testid: el.getAttribute('data-testid'),
        ariaLabel: el.getAttribute('aria-label'),
        title: el.getAttribute('title'),
        text: (el.textContent || '').trim().slice(0, 40),
        className: typeof el.className === 'string' ? el.className : '',
        parentClass: el.parentElement?.className?.toString().slice(0, 80) || '',
        region: el.closest('.App-toolbar-container') ? 'toolbar'
          : el.closest('.layer-ui__wrapper__top-right') ? 'top-right'
          : el.closest('.layer-ui__wrapper__footer-left') ? 'footer-left'
          : el.closest('.layer-ui__wrapper__footer-right') ? 'footer-right'
          : el.closest('.App-menu_top__left') ? 'top-left'
          : el.closest('.App-menu_bottom') ? 'footer'
          : 'other',
        rect: round(r),
        disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
      });
    }
    const box = (s) => {
      const e = document.querySelector(s);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return r.width > 0 ? round(r) : null;
    };
    return {
      label: lbl,
      viewport: { w: window.innerWidth, h: window.innerHeight },
      regions: {
        toolbarIsland: box('.App-toolbar.Island, .App-toolbar-container'),
        toolbarContainer: box('.App-toolbar-container'),
        topLeft: box('.App-menu_top__left'),
        topRight: box('.layer-ui__wrapper__top-right'),
        footerLeft: box('.layer-ui__wrapper__footer-left'),
        footerRight: box('.layer-ui__wrapper__footer-right'),
        propPanel: box('.Island.App-menu__left, .App-menu_left'),
      },
      slots,
    };
  }, label);

  const empty = await snapshot('empty-scene');

  // Draw a rectangle and select it so properties panel mounts and undo enables, then check slots stability.
  await page.evaluate(async () => {
    document.querySelector('[data-testid="toolbar-rectangle"]')?.click();
    await new Promise(r => setTimeout(r, 150));
    const c = document.querySelector('canvas.excalidraw__canvas.interactive');
    const send = (t, x, y, b) => c.dispatchEvent(new PointerEvent(t, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: b, pressure: b ? 0.5 : 0,
    }));
    send('pointerdown', 500, 350, 1);
    await new Promise(r => setTimeout(r, 60));
    send('pointermove', 660, 470, 1);
    await new Promise(r => setTimeout(r, 60));
    send('pointerup', 660, 470, 0);
  });
  await pause(400);
  const afterDraw = await snapshot('after-draw-selection');

  // Grab CSS custom properties and Island/Button styles once at 1280x900
  if (w === 1280) {
    result.styles = await page.evaluate(() => {
      const root = document.querySelector('.excalidraw') || document.documentElement;
      const cs = getComputedStyle(root);
      const vars = [
        '--color-primary', '--color-primary-darker', '--color-primary-darkest', '--color-primary-light',
        '--color-primary-hover', '--color-selection', '--island-bg-color', '--default-border-radius',
        '--button-bg', '--button-hover-bg', '--button-gray-1', '--button-gray-2',
        '--color-surface-high', '--color-surface-low', '--color-surface-mid',
        '--shadow-island', '--icon-fill-color', '--color-on-surface', '--space-factor',
      ];
      const cssVars = Object.fromEntries(vars.map(k => [k, cs.getPropertyValue(k).trim()]));
      const pickStyle = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          className: el.className,
          rect: { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 },
          backgroundColor: s.backgroundColor,
          border: s.border,
          borderRadius: s.borderRadius,
          boxShadow: s.boxShadow,
          padding: s.padding,
          gap: s.gap,
        };
      };
      return {
        cssVars,
        propPanel: pickStyle('.Island.App-menu__left, .App-menu_left'),
        toolbarIsland: pickStyle('.App-toolbar'),
        toolBtnChecked: pickStyle('.ToolIcon--checked, .ToolIcon.active'),
        toolBtnNormal: pickStyle('[data-testid="toolbar-rectangle"]'),
        undoBtn: pickStyle('[data-testid="button-undo"]'),
        collabBtn: pickStyle('button.collab-button'),
        swatch: pickStyle('[data-testid="color-top-pick-#1e1e1e"]'),
      };
    });
  }

  // Also test collab #room= start at 1280x900 to check if top-right slots move or change!
  let collab = null;
  if (w === 1280) {
    await page.evaluate(() => document.querySelector('button.collab-button')?.click());
    await pause(300);
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => /start session/i.test(`${x.textContent} ${x.getAttribute('aria-label')}`));
      b?.click();
    });
    await page.waitForURL(/#room=/, { timeout: 15000 }).catch(() => {});
    await pause(400);
    await page.evaluate(() => document.querySelector('.Dialog__close, .Modal__background')?.click());
    await pause(400);
    collab = await snapshot('in-collab-room');
  }

  await ctx.close();
  return { empty, afterDraw, ...(collab ? { collab } : {}) };
}

try {
  result.viewports['1280x900'] = await inspectViewport(1280, 900);
  result.viewports['1920x1080'] = await inspectViewport(1920, 1080);
} catch (e) {
  result.fatal = e.stack || String(e);
} finally {
  await writeFile(outPath, JSON.stringify(result, null, 2) + '\n');
  await browser.close();
  console.log('Done:', outPath, 'errors:', result.errors.length);
}
