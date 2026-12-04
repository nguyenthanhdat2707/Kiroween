import { chromium } from 'playwright';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFile, readFile, rm } from 'node:fs/promises';
import {
  createExcalidrawBridge, flushHostedMultiBlink, HOST_CHANNEL, HOST_ORIGIN, HOST_VERSION, HOSTED_CONTROL,
  hostEventAllowed, hostedCoverLayout, hostedFreeCanvasPct, INITIAL_HOSTED_BLINK_STATE, parseHostStatus,
  stepHostedMultiBlink,
} from '../../../apps/web/src/core/excalidrawPort.ts';
import { PALETTE } from '../../../apps/web/src/core/session.ts';
import { CONTROL } from '../../../apps/web/src/layout/index.ts';

const dir = dirname(fileURLToPath(import.meta.url));
const extension = resolve(dir, '..');
const profile = resolve(dir, 'profile');
const evid = resolve(dir, '../../../docs/evidence/excalidraw-ext-poc');
const fakeAudioWav = resolve(dir, '../../../video-production/production/qa/asr/demo.wav');
const r = {
  started: new Date().toISOString(),
  input: 'No cleared face fixture exists. Real app iframe + real MediaPipe/camera startup; drawing/cursor/undo/redo are driven via createExcalidrawBridge (apps/web/src/core/excalidrawPort.ts) posting schema messages from that iframe, NOT measured head/eye gestures.',
  criteria: {},
  errors: [],
  scenes: {},
};
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let context, browser;

async function scene(p) {
  await p.bringToFront();
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  await delay(150);
  await p.keyboard.press('Control+a');
  await delay(200);
  await p.keyboard.press('Control+c');
  await delay(600);
  const text = await p.evaluate(() => navigator.clipboard.readText());
  await p.keyboard.press('Escape');
  try { return JSON.parse(text).elements; } catch { return { unparsed: text }; }
}

function testHostEventAllowed() {
  const layout = {
    revision: 1,
    bounds: { width: 1280, height: 900 },
    targets: [
      { id: CONTROL.fill, rect: { x: 1000, y: 840, width: 60, height: 48 } },
      { id: CONTROL.eraseShape, rect: { x: 1120, y: 840, width: 60, height: 48 } },
      { id: CONTROL.export, rect: { x: 960, y: 10, width: 60, height: 48 } },
      { id: CONTROL.line, rect: { x: 160, y: 10, width: 60, height: 48 } },
    ],
    blockers: [],
    canvas: { x: 0, y: 80, width: 1280, height: 740 },
    previewSnap: null,
  };
  const mode = {
    screen: 'Voice Studio',
    inputMode: 'Voice',
    availability: 'live',
    pointer: { kind: 'Tracking', position: { x: 500, y: 400 } },
    overlay: { kind: 'None' },
    draw: { ink: { operations: [], colour: '#EA580C', widthPx: 8 }, phase: { kind: 'Move' } },
    profile: null,
    layout,
    context: 1,
    generation: 1,
    pending: {},
  };
  const cmdPlaceFill = {
    type: 'command', tMs: 100,
    value: { id: 1, command: 'PLACE', source: 'eye', targetId: 'canvas', latchedPosition: { x: 1030, y: 860 }, context: 1, layoutRevision: 1 },
  };
  const cmdPlaceLine = {
    type: 'command', tMs: 101,
    value: { id: 2, command: 'PLACE', source: 'eye', targetId: null, latchedPosition: { x: 190, y: 30 }, context: 1, layoutRevision: 1 },
  };
  const spokenTriangle = {
    type: 'spoken', tMs: 102,
    value: { text: 'triangle', parse: { ok: true, intent: { kind: 'shape', shape: 'triangle' }, text: 'triangle' }, latchedPosition: { x: 500, y: 400 }, onsetMs: 90 },
  };
  const spokenErase = {
    type: 'spoken', tMs: 103,
    value: { text: 'erase shape', parse: { ok: true, intent: { kind: 'erase-shape' }, text: 'erase shape' }, latchedPosition: { x: 500, y: 400 }, onsetMs: 90 },
  };
  const spokenErasePen = {
    type: 'spoken', tMs: 104,
    value: { text: 'erase stroke', parse: { ok: true, intent: { kind: 'erase-pen' }, text: 'erase stroke' }, latchedPosition: { x: 500, y: 400 }, onsetMs: 90 },
  };
  const spokenPlaceFill = {
    type: 'spoken', tMs: 105,
    value: { text: 'click', parse: { ok: true, intent: { kind: 'place' }, text: 'click' }, latchedPosition: { x: 1030, y: 860 }, onsetMs: 90 },
  };
  const spokenLine = {
    type: 'spoken', tMs: 106,
    value: { text: 'line', parse: { ok: true, intent: { kind: 'shape', shape: 'line' }, text: 'line' }, latchedPosition: { x: 500, y: 400 }, onsetMs: 90 },
  };
  const checks = {
    rejectCmdPlaceOnFill: hostEventAllowed(cmdPlaceFill, mode) === false,
    allowCmdPlaceOnLine: hostEventAllowed(cmdPlaceLine, mode) === true,
    rejectSpokenTriangle: hostEventAllowed(spokenTriangle, mode) === false,
    rejectSpokenEraseShape: hostEventAllowed(spokenErase, mode) === false,
    rejectSpokenErasePen: hostEventAllowed(spokenErasePen, mode) === false,
    rejectSpokenPlaceOnFill: hostEventAllowed(spokenPlaceFill, mode) === false,
    allowSpokenLine: hostEventAllowed(spokenLine, mode) === true,
  };
  return { pass: Object.values(checks).every(Boolean), checks };
}

function testHostedMultiBlink() {
  const params = { closedAbove: 0.55, openBelow: 0.35, minMs: 250, maxMs: 900, gapMs: 1200, refractoryMs: 1500 };
  const feed = (seq) => {
    let st = INITIAL_HOSTED_BLINK_STATE;
    const fired = [];
    for (const [tMs, closed] of seq) {
      const res = stepHostedMultiBlink(st, { tMs, left: closed ? 0.9 : 0.05, right: closed ? 0.9 : 0.05, usable: true }, params);
      st = res.state;
      if (res.fired) fired.push({ tMs, kind: res.fired });
    }
    return { st, fired };
  };
  // 1) Two valid blinks (300ms closed each): nothing at t=1100ms, fires 'double' only after 1200ms gap elapses.
  const dbl = feed([
    [100, true], [400, false],
    [700, true], [1000, false],
    [2100, false], [2250, false],
  ]);
  // 2) Three valid blinks: never fires 'double', fires 'triple' on open of 3rd blink.
  const trp = feed([
    [100, true], [400, false],
    [700, true], [1000, false],
    [1400, true], [1750, false],
    [3500, false],
  ]);
  // 3) Single long closure (1500 ms) or eyes resting closed (3000 ms): never fires anything.
  const lng = feed([
    [100, true], [1600, false],
    [2000, true], [5000, false],
  ]);
  // 4) Flush timeout helper after 2nd blink also fires 'double'.
  const beforeFlush = feed([[100, true], [400, false], [700, true], [1000, false]]);
  const fl = flushHostedMultiBlink(beforeFlush.st, 2250, params);
  const checks = {
    doubleWaitsForGap: dbl.fired.length === 1 && dbl.fired[0].kind === 'double' && dbl.fired[0].tMs === 2250,
    tripleNeverDouble: trp.fired.length === 1 && trp.fired[0].kind === 'triple' && trp.fired[0].tMs === 1750,
    longCloseDoesNothing: lng.fired.length === 0,
    flushTimeoutFiresDouble: beforeFlush.fired.length === 0 && fl.fired === 'double',
  };
  return { pass: Object.values(checks).every(Boolean), checks };
}

try {
  r.hostEventAllowed = testHostEventAllowed();
  r.hostedMultiBlink = testHostedMultiBlink();
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath: '/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
    viewport: { width: 1280, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-audio-capture=${fakeAudioWav}`,
    ],
  });
  await context.addInitScript(() => {
    window.__pocMedia = [];
    window.__pocChrome = [];
    if (location.search.includes('host=excalidraw')) {
      window.addEventListener('message', ev => {
        if (ev.data?.channel === 'vj-excalidraw' && ev.data?.kind === 'host-chrome') window.__pocChrome.push(ev.data);
      });
    }
    if (navigator.mediaDevices) {
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async constraints => {
        const record = { constraints };
        window.__pocMedia.push(record);
        try {
          const stream = await original(constraints);
          record.stream = stream;
          return stream;
        } catch (e) {
          record.error = { name: e.name, message: e.message };
          throw e;
        }
      };
    }
  });
  const a = await context.newPage();
  a.on('dialog', d => d.accept());
  a.on('pageerror', e => r.errors.push({ page: 'A', message: e.message }));
  a.on('console', msg => { if (msg.type() === 'error') r.errors.push({ page: 'A-console', message: msg.text().slice(0, 1000) }); });
  await a.goto('https://excalidraw.com', { waitUntil: 'domcontentloaded' });
  await a.locator('#vj-excalidraw-overlay').waitFor({ timeout: 30000 });
  const iframe = a.locator('#vj-excalidraw-overlay');
  await a.waitForURL(/#room=/, { timeout: 30000 });
  const app = a.frames().find(f => f.url().includes('/app/index.html?host=excalidraw'));
  if (!app) throw new Error('App iframe did not load');
  // Wait up to 20s for Vosk model load + media tracks to settle in the iframe.
  for (let i = 0; i < 40; i++) {
    const ready = await app.evaluate(() => /Voice commands on|Vietnamese voice commands on|Could not load/i.test(document.body.innerText)).catch(() => false);
    if (ready) break;
    await delay(500);
  }
  r.app = await app.evaluate(() => ({
    url: location.href,
    text: document.body.innerText,
    bodyBackground: getComputedStyle(document.body).backgroundColor,
    inkBackground: getComputedStyle(document.querySelector('#gb-ink')).backgroundColor,
    media: window.__pocMedia?.map(m => ({
      constraints: m.constraints,
      error: m.error,
      tracks: m.stream?.getTracks().map(t => ({ kind: t.kind, readyState: t.readyState })),
    })),
  }));
  const videoLive = r.app.media?.some(m => m.tracks?.some(t => t.kind === 'video' && t.readyState === 'live')) === true;
  const audioLive = r.app.media?.some(m => m.tracks?.some(t => t.kind === 'audio' && t.readyState === 'live')) === true;
  const voskLoaded = /Voice commands on|Vietnamese voice commands on/i.test(r.app.text);
  r.criteria.a = {
    pass: videoLive && audioLive && voskLoaded,
    zeroClicks: true,
    appMounted: r.app.text.includes('Camera live'),
    cameraTrackLive: videoLive,
    microphoneRequested: r.app.media?.some(m => !!m.constraints.audio),
    micTrackLive: audioLive,
    micChipLive: r.app.text.includes('Microphone live'),
    voskModelLoaded: voskLoaded,
    note: 'Live fake video + fake WAV mic + Vosk loaded in extension iframe; face gestures not exercised (no cleared face fixture).',
  };

  // Cover-UI checks: opaque cover panels over Excalidraw chrome (except Share), normal big Ghostbrush controls,
  // edge-docked smaller Guide/Words/Camera, single-row bottom status band, >=75% free canvas at 1280x900 and 1920x1080.
  const inspectCoverAtViewport = async () => {
    const dom = await a.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const shareBtn = document.querySelector('button.collab-button');
      const shareRect = shareBtn ? shareBtn.getBoundingClientRect() : null;
      const controlSelectors = [
        'button[data-testid="main-menu-trigger"]',
        '.App-toolbar button',
        'a.plus-banner',
        'button.sidebar-trigger__label-element',
        '.layer-ui__wrapper__footer-left button',
        '.layer-ui__wrapper__footer-right button',
        'a.encrypted-icon',
      ];
      const checkedControls = [];
      let allCoveredExceptShare = true;
      for (const sel of controlSelectors) {
        for (const el of document.querySelectorAll(sel)) {
          const rect = el.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) continue;
          const cx = rect.x + rect.width / 2;
          const cy = rect.y + rect.height / 2;
          const hit = document.elementFromPoint(cx, cy);
          const isCovered = !!(hit && hit.closest('.vj-cover-panel'));
          if (!isCovered) allCoveredExceptShare = false;
          checkedControls.push({
            sel: el.getAttribute('data-testid') || el.className || el.tagName,
            covered: isCovered,
            hitClass: hit?.className || hit?.tagName || null,
          });
        }
      }
      const shareHit = shareRect ? document.elementFromPoint(shareRect.x + shareRect.width / 2, shareRect.y + shareRect.height / 2) : null;
      const shareUncovered = !!(shareBtn && shareHit && (shareHit === shareBtn || shareBtn.contains(shareHit)));
      const coverRects = [...document.querySelectorAll('.vj-cover-panel')].map(el => {
        const b = el.getBoundingClientRect();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      });
      return { vw, vh, allCoveredExceptShare, coveredCount: checkedControls.length, uncovered: checkedControls.filter(c => !c.covered), shareUncovered, coverRects };
    });
    const appUi = await app.evaluate(() => {
      const tgtEls = [...document.querySelectorAll('#gb-targets .gb-tgt')];
      const topBtns = tgtEls.filter(el => el.getBoundingClientRect().top < 40).map(el => {
        const b = el.getBoundingClientRect();
        return { id: el.dataset.id, w: Math.round(b.width), h: Math.round(b.height) };
      });
      const band = document.querySelector('#gb-band')?.getBoundingClientRect();
      const guide = document.querySelector('#gb-guide');
      const guideRect = guide && getComputedStyle(guide).display !== 'none' ? guide.getBoundingClientRect() : null;
      const words = document.querySelector('#gb-words');
      const wordsRect = words && !words.hidden ? words.getBoundingClientRect() : null;
      const cam = document.querySelector('aside[aria-label="Live camera with eye tracking"]');
      const camRect = cam ? cam.getBoundingClientRect() : null;
      const floating = [band, guideRect, wordsRect, camRect].filter(Boolean).map(b => ({ x: b.x, y: b.y, width: b.width, height: b.height }));
      return {
        targetsDisplay: getComputedStyle(document.querySelector('#gb-targets')).display,
        inkDisplay: getComputedStyle(document.querySelector('#gb-ink')).display,
        dockDisplay: getComputedStyle(document.querySelector('#gb-dock')).display,
        topBtnCount: topBtns.length,
        minTopBtnW: topBtns.length ? Math.min(...topBtns.map(t => t.w)) : 0,
        minTopBtnH: topBtns.length ? Math.min(...topBtns.map(t => t.h)) : 0,
        totalTargetsRendered: tgtEls.length,
        bandBottom: band ? Math.round(window.innerHeight - band.bottom) : null,
        camWidth: camRect ? Math.round(camRect.width) : null,
        lockHint: document.querySelector('#gb-targets .gb-tgt[data-id="control:clutch"] .hint')?.textContent ?? null,
        settingsHint: document.querySelector('#gb-targets .gb-tgt[data-id="control:settings"] .hint')?.textContent ?? null,
        wordsLockBasic: [...document.querySelectorAll('#gb-words .gb-wbasics span')].find(s => s.textContent?.startsWith('Lock:'))?.textContent ?? null,
        floating,
      };
    });
    const freeCanvasPct = hostedFreeCanvasPct(
      { width: dom.vw, height: dom.vh },
      [...dom.coverRects, ...appUi.floating],
    );
    return { ...dom, appUi, freeCanvasPct };
  };

  await delay(400);
  const cover1280 = await inspectCoverAtViewport();
  await a.screenshot({ path: resolve(evid, 'startup-A.png') });

  // Mouse click on covered Excalidraw Diamond tool & Rectangle tool must NOT change Excalidraw's active tool.
  const diamondCenter = await a.evaluate(() => {
    const d = document.querySelector('button[data-testid="toolbar-diamond"]')?.getBoundingClientRect();
    return d ? { x: d.x + d.width / 2, y: d.y + d.height / 2 } : null;
  });
  if (diamondCenter) await a.mouse.click(diamondCenter.x, diamondCenter.y);
  await delay(200);
  const excalidrawStayedSelectionAfterClick = await a.evaluate(() =>
    document.querySelector('button[data-testid="toolbar-selection"]')?.classList.contains('ToolIcon--checked') === true
    && document.querySelector('button[data-testid="toolbar-diamond"]')?.classList.contains('ToolIcon--checked') === false,
  );

  // Mouse click on our own Ghostbrush Circle button (over the cover panel) arms Circle inside Ghostbrush while Excalidraw stays Selection.
  const circleCenter = await app.evaluate(() => {
    const b = document.querySelector('#gb-targets .gb-tgt[data-id="control:tool:Circle"]')?.getBoundingClientRect();
    return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null;
  });
  let ghostbrushArmedCircle = false;
  if (circleCenter) {
    await a.mouse.click(circleCenter.x, circleCenter.y);
    for (let k = 0; k < 20; k++) {
      await delay(100);
      ghostbrushArmedCircle = await app.evaluate(() =>
        document.querySelector('#gb-targets .gb-tgt[data-id="control:tool:Circle"]')?.getAttribute('aria-pressed') === 'true',
      );
      if (ghostbrushArmedCircle) break;
    }
    const moveCenter = await app.evaluate(() => {
      const b = document.querySelector('#gb-targets .gb-tgt[data-id="control:tool:Move"]')?.getBoundingClientRect();
      return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null;
    });
    if (moveCenter) {
      await a.mouse.click(moveCenter.x, moveCenter.y);
      for (let k = 0; k < 20; k++) {
        await delay(100);
        const backToMove = await app.evaluate(() =>
          document.querySelector('#gb-targets .gb-tgt[data-id="control:tool:Move"]')?.getAttribute('aria-pressed') === 'true',
        );
        if (backToMove) break;
      }
    }
  }

  await a.setViewportSize({ width: 1920, height: 1080 });
  for (let k = 0; k < 20; k++) {
    await delay(150);
    const resized = await app.evaluate(() => window.innerWidth === 1920 && (document.querySelector('#gb-band')?.getBoundingClientRect().top ?? 0) > 950).catch(() => false);
    if (resized) break;
  }
  await app.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res))));
  await a.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res))));
  await delay(300);
  const cover1920 = await inspectCoverAtViewport();
  await a.screenshot({ path: resolve(evid, 'startup-1920.png') });
  await a.setViewportSize({ width: 1280, height: 900 });
  for (let k = 0; k < 20; k++) {
    await delay(150);
    const resized = await app.evaluate(() => window.innerWidth === 1280).catch(() => false);
    if (resized) break;
  }
  await delay(300);

  const chromeLatest = await app.evaluate(() => window.__pocChrome.at(-1) ?? null);
  const pureCoverCheck = chromeLatest ? hostedCoverLayout(chromeLatest.viewport, PALETTE, chromeLatest, 1, null) : null;
  const shareInPureLayout = pureCoverCheck ? pureCoverCheck.layout.targets.some(t => t.id === HOSTED_CONTROL.share) : false;

  r.cover = {
    pass: !!(cover1280.allCoveredExceptShare && cover1280.shareUncovered
      && cover1920.allCoveredExceptShare && cover1920.shareUncovered
      && cover1280.freeCanvasPct >= 75 && cover1920.freeCanvasPct >= 75
      && cover1280.appUi.targetsDisplay !== 'none'
      && cover1280.appUi.minTopBtnW >= 54 && cover1280.appUi.minTopBtnH >= 60
      && excalidrawStayedSelectionAfterClick && ghostbrushArmedCircle && shareInPureLayout),
    freeCanvasPct1280: cover1280.freeCanvasPct,
    freeCanvasPct1920: cover1920.freeCanvasPct,
    cover1280: {
      coveredCount: cover1280.coveredCount,
      allCoveredExceptShare: cover1280.allCoveredExceptShare,
      uncovered: cover1280.uncovered,
      shareUncovered: cover1280.shareUncovered,
      appUi: cover1280.appUi,
    },
    cover1920: {
      coveredCount: cover1920.coveredCount,
      allCoveredExceptShare: cover1920.allCoveredExceptShare,
      uncovered: cover1920.uncovered,
      shareUncovered: cover1920.shareUncovered,
      appUi: cover1920.appUi,
    },
    excalidrawStayedSelectionAfterClick,
    ghostbrushArmedCircle,
    shareInPureLayout,
    hostedLockLabels: {
      pass: cover1280.appUi.lockHint === '2 blinks'
        && cover1280.appUi.settingsHint === '3 blinks'
        && cover1280.appUi.wordsLockBasic === 'Lock: blink both eyes twice',
      lockHint: cover1280.appUi.lockHint,
      settingsHint: cover1280.appUi.settingsHint,
      wordsLockBasic: cover1280.appUi.wordsLockBasic,
    },
  };

  browser = await chromium.launch({
    headless: true,
    executablePath: '/home/tdat/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });
  const cb = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const b = await cb.newPage();
  b.on('pageerror', e => r.errors.push({ page: 'B', message: e.message }));
  await b.goto(a.url(), { waitUntil: 'domcontentloaded' });
  await b.locator('canvas.interactive').waitFor();
  await delay(4500);
  r.room = 'https://excalidraw.com/#room=<redacted>';

  // Capture status replies from content.js back to the app iframe so bridge.onStatus receives real responses.
  await app.evaluate(() => {
    window.__pocStatuses = [];
    window.addEventListener('message', ev => {
      if (ev.origin === 'https://excalidraw.com' && ev.source === window.parent && ev.data?.kind === 'status') {
        window.__pocStatuses.push(ev.data);
      }
    });
  });

  const emitted = [];
  const warnings = [];
  let statusCursor = 0;
  const bridge = createExcalidrawBridge(
    msg => emitted.push({ ...msg, sequence: msg.sequence + 100000 }),
    text => warnings.push(text),
  );
  async function flushBridge(waitMs = 650) {
    while (emitted.length > 0) {
      const msg = emitted.shift();
      await a.bringToFront();
      await app.evaluate(([data, origin]) => parent.postMessage(data, origin), [msg, HOST_ORIGIN]);
      await delay(msg.kind === 'cursor' ? 500 : waitMs);
      const statuses = await app.evaluate(idx => window.__pocStatuses.slice(idx), statusCursor);
      statusCursor += statuses.length;
      for (const s of statuses) {
        const parsed = parseHostStatus(s);
        if (parsed) bridge.onStatus({ ...parsed, sequence: parsed.sequence - 100000 });
      }
    }
  }

  const operations = [
    // 1. Up-left Line (reverse direction: tests points[0] === [0,0] and bbox centering)
    { tool: 'Line', a: { x: 550, y: 390 }, b: { x: 400, y: 350 }, colour: '#e03131', widthPx: 3 },
    // 2. Circle
    { tool: 'Circle', a: { x: 750, y: 370 }, b: { x: 800, y: 370 }, colour: '#2f9e44', widthPx: 8 },
    // 3. Rect
    { tool: 'Rect', a: { x: 400, y: 500 }, b: { x: 550, y: 600 }, colour: '#1971c2', widthPx: 16 },
    // 4. Right-to-left Pencil (tests points[0] === [0,0] and calibrated freedraw width)
    {
      tool: 'Free', a: { x: 850, y: 580 }, b: { x: 700, y: 500 },
      points: [{ x: 850, y: 580 }, { x: 800, y: 520 }, { x: 750, y: 550 }, { x: 700, y: 500 }],
      colour: '#9c36b5', widthPx: 32,
    },
    // 5. Assisted Ellipse (rx=70, ry=40 centred at 1020, 360)
    { tool: 'Ellipse', a: { x: 1020, y: 360 }, b: { x: 1090, y: 400 }, colour: '#ea580c', widthPx: 8 },
    // 6. Assisted Triangle
    {
      tool: 'Triangle', a: { x: 980, y: 560 }, b: { x: 1100, y: 560 },
      vertices: [{ x: 980, y: 560 }, { x: 1100, y: 560 }, { x: 1040, y: 470 }, { x: 980, y: 560 }],
      colour: '#ca8a04', widthPx: 8,
    },
  ];
  r.operations = operations;
  r.criteria.e = await a.evaluate(() => ({
    pass: document.elementFromPoint(475, 370) === document.querySelector('canvas.interactive'),
    element: document.elementFromPoint(475, 370)?.outerHTML.slice(0, 400),
    iframePointerEvents: getComputedStyle(document.querySelector('#vj-excalidraw-overlay')).pointerEvents,
  }));

  const zeroOffset = { x: 0, y: 0 };
  for (let i = 0; i < operations.length; i++) {
    bridge.observe(operations.slice(0, i), operations.slice(0, i + 1), zeroOffset);
    await flushBridge();
  }
  await delay(2500);

  // Screenshots and pixel measurement before any selection/copy.
  await a.screenshot({ path: resolve(evid, 'four-shapes-A.png') });
  await b.screenshot({ path: resolve(evid, 'four-shapes-B.png') });
  r.dispatchStatus = await iframe.getAttribute('data-status');
  r.cover.propertiesPanelCovered = await a.evaluate(() => {
    const prop = document.querySelector('.App-menu__left');
    if (!prop) return { mounted: false, covered: true };
    const r = prop.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return { mounted: false, covered: true };
    const pts = [
      [r.x + 12, r.y + 12],
      [r.x + r.width / 2, r.y + r.height / 2],
      [r.x + r.width / 2, r.y + r.height - 20],
    ];
    const covered = pts.every(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.vj-cover-panel'));
    return { mounted: true, covered, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } };
  });

  // Measure rendered width of the purple Free stroke on Peer B's static canvas at x = 775 (slope dx=-50, dy=30).
  r.freedrawWidth = await b.evaluate(() => {
    const sc = document.querySelector('canvas.excalidraw__canvas:not(.interactive)');
    const ctx = sc.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const img = ctx.getImageData(Math.round(775 * dpr), Math.round(480 * dpr), 1, Math.round(120 * dpr)).data;
    let minY = 9999, maxY = -1;
    for (let y = 0; y < 120 * dpr; y++) {
      const red = img[y * 4], green = img[y * 4 + 1], blue = img[y * 4 + 2];
      if (red > 110 && green < 110 && blue > 130) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const verticalPx = maxY >= minY ? (maxY - minY + 1) / dpr : 0;
    const cosTheta = 50 / Math.hypot(50, 30);
    return { targetPx: 32, verticalPx, perpendicularPx: Math.round(verticalPx * cosTheta * 10) / 10 };
  });

  // Refused paste test (#1): centre (620, 40) lands over Excalidraw's top toolbar -> refused by content.js.
  const refusedOp = { tool: 'Rect', a: { x: 580, y: 20 }, b: { x: 660, y: 60 }, colour: '#000000', widthPx: 8 };
  const withRefused = [...operations, refusedOp];
  const warnBefore = warnings.length;
  bridge.observe(operations, withRefused, zeroOffset);
  await flushBridge(400);
  const emittedBeforeRefusedUndo = emitted.length;
  bridge.observe(withRefused, operations, zeroOffset);
  const refusedUndoEmittedCount = emitted.length - emittedBeforeRefusedUndo;
  await flushBridge(200);
  r.refusedPaste = {
    warningShown: warnings.slice(warnBefore),
    emittedUndoOnLocalUndo: refusedUndoEmittedCount,
  };

  // Criterion c: Undo removes only the 6th shape (Triangle). Never run scene(a) (Escape/Ctrl+A/C) before all
  // undo/redo steps complete, so A's undo/redo stacks are untouched; verify A via canvas pixels and B via scene(b).
  bridge.observe(operations, operations.slice(0, 5), zeroOffset);
  await flushBridge();
  let afterUndoB = [];
  for (let w = 0; w < 10; w++) {
    await delay(500);
    afterUndoB = await scene(b);
    if (Array.isArray(afterUndoB) && afterUndoB.length === 5) break;
  }
  await a.screenshot({ path: resolve(evid, 'undo-A.png') });
  await b.screenshot({ path: resolve(evid, 'undo-B.png') });
  const afterUndoPixelsA = await a.evaluate(() => {
    const sc = document.querySelector('canvas.excalidraw__canvas:not(.interactive)');
    const ctx = sc.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const has = (cx, cy, pred) => {
      const r = 12;
      const d = ctx.getImageData(Math.round((cx - r) * dpr), Math.round((cy - r) * dpr), Math.round(r * 2 * dpr), Math.round(r * 2 * dpr)).data;
      for (let i = 0; i < d.length; i += 4) if (pred(d[i], d[i + 1], d[i + 2])) return true;
      return false;
    };
    return {
      line: has(475, 370, (r, g, b) => r > 180 && g < 90 && b < 90),
      circle: has(750, 320, (r, g, b) => g > 130 && r < 90 && b < 100),
      rect: has(475, 500, (r, g, b) => b > 150 && r < 80),
      free: has(775, 535, (r, g, b) => r > 110 && g < 110 && b > 130),
      ellipse: has(1020, 320, (r, g, b) => r > 190 && g < 120 && b < 60),
      triangle: has(1040, 560, (r, g, b) => r > 170 && g > 110 && b < 60),
    };
  });
  r.scenes.afterUndo = { A_pixels: afterUndoPixelsA, B: afterUndoB };

  // Redo restores the 6th shape (Triangle) in A and B; now all undo/redo steps are done, so scene(a) is safe.
  bridge.observe(operations.slice(0, 5), operations, zeroOffset);
  await flushBridge();
  await delay(2000);
  r.scenes.all = { A: await scene(a), B: await scene(b) };

  const expectedTypes = ['line', 'ellipse', 'rectangle', 'freedraw', 'ellipse', 'line'];
  const expectedFreeSw = 32 / (4.25 * Math.SQRT2);
  const expectedWidths = [3, 8, 16, expectedFreeSw, 8, 8];
  const matching6 = es => Array.isArray(es) && es.length === 6 && operations.every((o, i) =>
    es.some(e => e.type === expectedTypes[i] && e.strokeColor === o.colour && Math.abs(e.strokeWidth - expectedWidths[i]) < 0.01),
  );
  const pointsOriginZero = es => Array.isArray(es)
    && es.filter(e => e.type === 'line' || e.type === 'freedraw')
      .every(e => Array.isArray(e.points) && e.points[0]?.[0] === 0 && e.points[0]?.[1] === 0);
  const hasEllipseSize = es => Array.isArray(es)
    && es.some(e => e.type === 'ellipse' && e.strokeColor === '#ea580c' && Math.round(e.width) === 140 && Math.round(e.height) === 80);
  const hasTriangle = es => Array.isArray(es)
    && es.some(e => e.type === 'line' && e.strokeColor === '#ca8a04' && Array.isArray(e.points) && e.points.length === 4);

  const fiveSurvivors = es => Array.isArray(es) && es.length === 5
    && !es.some(e => e.strokeColor === '#ca8a04')
    && ['#e03131', '#2f9e44', '#1971c2', '#9c36b5', '#ea580c'].every(c => es.some(e => e.strokeColor === c));

  r.criteria.b = {
    pass: matching6(r.scenes.all.A) && matching6(r.scenes.all.B)
      && pointsOriginZero(r.scenes.all.A) && pointsOriginZero(r.scenes.all.B)
      && hasEllipseSize(r.scenes.all.A) && hasTriangle(r.scenes.all.A),
    input: 'Schema messages emitted by createExcalidrawBridge from app iframe; head/eye gestures not exercised.',
    expectedWidths: expectedWidths.map(w => Math.round(w * 1000) / 1000),
    freedrawMeasuredPx: r.freedrawWidth,
    pointsOriginZero: pointsOriginZero(r.scenes.all.A),
    ellipseMatched: hasEllipseSize(r.scenes.all.A),
    triangleMatched: hasTriangle(r.scenes.all.A),
  };
  const aUndoPixelsOk = afterUndoPixelsA.line && afterUndoPixelsA.circle && afterUndoPixelsA.rect
    && afterUndoPixelsA.free && afterUndoPixelsA.ellipse && !afterUndoPixelsA.triangle;
  r.criteria.c = {
    pass: aUndoPixelsOk && fiveSurvivors(r.scenes.afterUndo.B)
      && r.refusedPaste.emittedUndoOnLocalUndo === 0 && r.refusedPaste.warningShown.length > 0
      && matching6(r.scenes.all.A) && matching6(r.scenes.all.B),
    aUndoPixelsOk,
    refusedPasteUndoSkipped: r.refusedPaste.emittedUndoOnLocalUndo === 0,
    redoRestoredAllSix: matching6(r.scenes.all.A) && matching6(r.scenes.all.B),
    note: 'Verified refused-paste local undo skip (all 6 earlier shapes survived), Undo of 6th shape (A static-canvas pixels + B scene), and Redo restoring 6th shape in A and B.',
  };

  // Paste-gate nudge check: center (130, 200) sits on our left cover panel (8..150, 96..430), right side (160..240) is open canvas -> nudges & pastes.
  const nudgedOp = { tool: 'Rect', a: { x: 20, y: 165 }, b: { x: 240, y: 235 }, colour: '#16A34A', widthPx: 8 };
  bridge.observe(operations, [...operations, nudgedOp], zeroOffset);
  await flushBridge();
  await delay(800);
  const afterNudge = await scene(a);
  r.pasteGateNudge = { countBefore: 6, countAfter: afterNudge.length, pass: afterNudge.length === 7 };
  bridge.observe([...operations, nudgedOp], operations, zeroOffset);
  await flushBridge();

  await app.evaluate(([data, origin]) => parent.postMessage(data, origin), [{
    channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900000, kind: 'cursor', point: { x: 950, y: 500 },
  }, HOST_ORIGIN]);
  await delay(1000);
  await b.screenshot({ path: resolve(evid, 'cursor-B.png') });
  r.criteria.d = { pass: null, screenshot: 'cursor-B.png', note: 'Requires visual inspection of B screenshot for named remote cursor at (950,500).' };
  await delay(600);

  // Share -> Start session click path (only Excalidraw exception): close current room via Share dialog,
  // then re-open Share and click Start session via host-click messages from our app iframe.
  await app.evaluate(([data, origin]) => parent.postMessage(data, origin), [{
    channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900001, kind: 'host-click', targetId: 'host:share',
  }, HOST_ORIGIN]);
  await delay(500);
  const stopModalTarget = await app.evaluate(() =>
    window.__pocChrome.at(-1)?.modalTargets?.find(t => /stop session/i.test(t.label))?.id ?? null,
  );
  if (stopModalTarget) {
    await app.evaluate(([data, origin, tid]) => parent.postMessage({ ...data, targetId: tid }, origin), [{
      channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900002, kind: 'host-click',
    }, HOST_ORIGIN, stopModalTarget]);
    for (let k = 0; k < 20; k++) {
      await delay(200);
      if (!a.url().includes('#room=')) break;
    }
  }
  const urlCleared = !a.url().includes('#room=');
  if (await a.locator('.ShareDialog').count() > 0) {
    await app.evaluate(([data, origin]) => parent.postMessage(data, origin), [{
      channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900003, kind: 'host-click', targetId: 'host:modal:close',
    }, HOST_ORIGIN]);
    await delay(400);
  }
  await app.evaluate(([data, origin]) => parent.postMessage(data, origin), [{
    channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900004, kind: 'host-click', targetId: 'host:share',
  }, HOST_ORIGIN]);
  await delay(600);
  const startModal = await app.evaluate(() =>
    window.__pocChrome.at(-1)?.modalTargets?.find(t => /start session/i.test(t.label)) ?? null,
  );
  const modalHoleOk = startModal ? await a.evaluate(r => {
    const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!(el && el.closest('button') && /start session/i.test(el.textContent || ''));
  }, startModal.rect) : false;
  let restartedRoom = false;
  if (startModal) {
    await app.evaluate(([data, origin, tid]) => parent.postMessage({ ...data, targetId: tid }, origin), [{
      channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900005, kind: 'host-click',
    }, HOST_ORIGIN, startModal.id]);
    try {
      await a.waitForURL(/#room=/, { timeout: 15000 });
      restartedRoom = true;
    } catch {}
    await delay(400);
    await app.evaluate(([data, origin]) => parent.postMessage(data, origin), [{
      channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 900006, kind: 'host-click', targetId: 'host:modal:close',
    }, HOST_ORIGIN]);
    await delay(300);
  }
  r.shareClickPath = {
    pass: !!(stopModalTarget && urlCleared && startModal && modalHoleOk && restartedRoom),
    stopModalTarget, urlCleared, startModalLabel: startModal?.label ?? null, modalHoleOk, restartedRoom,
  };

  // Reject same-schema messages sent by the host page instead of the app iframe.
  const count = r.scenes.all.A.length;
  await a.evaluate(data => window.postMessage(data, location.origin), {
    channel: HOST_CHANNEL, version: HOST_VERSION, sequence: 999999, kind: 'commit', operation: { ...operations[0], colour: '#000000' },
  });
  await delay(500);
  r.invalidSender = { before: count, after: (await scene(a)).length };

  // Normal URL must remain stopped and opaque.
  const normal = await context.newPage();
  await normal.goto(app.url().split('?')[0], { waitUntil: 'domcontentloaded' });
  await delay(2000);
  r.defaultApp = await normal.evaluate(() => ({
    mediaCalls: window.__pocMedia?.length ?? 0,
    background: getComputedStyle(document.body).backgroundColor,
    text: document.body.innerText,
  }));
  r.criteria.f = {
    pass: null,
    defaultNoAutoStart: r.defaultApp.mediaCalls === 0,
    defaultOpaque: r.defaultApp.background !== 'rgba(0, 0, 0, 0)',
    note: 'Typecheck and focused existing tests recorded separately in verification.json.',
  };
  try {
    r.verification = JSON.parse(await readFile(resolve(evid, 'verification.json'), 'utf8'));
    r.criteria.f.pass = r.criteria.f.defaultNoAutoStart && r.criteria.f.defaultOpaque
      && r.verification.typecheck && r.verification.tests && r.hostEventAllowed.pass;
  } catch {}
} catch (e) {
  r.fatal = e.stack;
  console.error(e);
} finally {
  await writeFile(resolve(evid, 'results-poc.json'), JSON.stringify(r, null, 2) + '\n');
  if (browser) await browser.close();
  if (context) await context.close();
  await rm(profile, { recursive: true, force: true });
  console.log(JSON.stringify({ ...r.criteria, cover: r.cover, pasteGateNudge: r.pasteGateNudge, shareClickPath: r.shareClickPath, hostedMultiBlink: r.hostedMultiBlink }, null, 2));
}
