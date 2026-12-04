(() => {
  'use strict';
  const AUTO_START_ROOM = true; // Set false to let a helper join/create the room first.
  const ENABLE_VOICE = true; // Owner decision 2026-12-04: voice ON by default in Excalidraw mode (&voice=0 disables).
  const CHANNEL = 'vj-excalidraw';
  const ORIGIN = `chrome-extension://${chrome.runtime.id}`;
  // Excalidraw's getFreeDrawSvgPath passes size = strokeWidth * 4.25 to perfect-freehand;
  // with simulatePressure: false and constant pressure 0.5, diameter = size * sin(pi/4) * 2 = strokeWidth * 4.25 * sqrt(2).
  const FREEDRAW_WIDTH_FACTOR = 4.25 * Math.SQRT2;
  const PASTE_GATE_PAD_PX = 4;

  if (document.getElementById('vj-excalidraw-overlay')) return;
  const frame = document.createElement('iframe');
  frame.id = 'vj-excalidraw-overlay';
  frame.title = 'Ghostbrush head and eye controls';
  frame.allow = 'camera; microphone';
  frame.src = chrome.runtime.getURL(`app/index.html?host=excalidraw${ENABLE_VOICE ? '' : '&voice=0'}`);
  frame.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;background:transparent;pointer-events:none;z-index:2147483646';

  let lastSequence = 0;
  let chromeRevision = 0;
  let lastChromeKey = '';
  let latestUiCovers = [];
  let latestUiControls = [];
  let latestChromeCovers = [];
  let latestShareRect = null;
  let latestModalRect = null;
  const modalElMap = new Map();
  let queue = Promise.resolve();
  let cursorAt = -Infinity;
  let dispatchingHostAction = false;
  let measureRaf = 0;

  const postRoomReady = ready => {
    frame.contentWindow?.postMessage({ channel: CHANNEL, version: 1, kind: 'room-ready', ready }, ORIGIN);
  };
  const postControl = id => {
    frame.contentWindow?.postMessage({ channel: CHANNEL, version: 1, kind: 'control', id }, ORIGIN);
  };
  const status = (ok, text, sequence = 0) => {
    frame.dataset.status = text;
    if (frame.contentWindow !== null) {
      frame.contentWindow.postMessage({ channel: CHANNEL, version: 1, kind: 'status', ok, text, sequence }, ORIGIN);
    }
  };
  const safeNativeClick = el => {
    if (!el || !el.isConnected) return false;
    dispatchingHostAction = true;
    try {
      el.click();
      return true;
    } finally {
      dispatchingHostAction = false;
    }
  };

  // White cover panels sit above Excalidraw's chrome (z-index: 4) and below open .Modal / .ShareDialog (z-index: 50)
  // and our transparent app iframe (z-index: 2147483646).
  const styleEl = document.createElement('style');
  styleEl.id = 'vj-cover-css';
  styleEl.textContent = `
    .Modal, .ShareDialog { z-index: 50 !important; }
    .vj-cover-root {
      position: fixed !important;
      inset: 0 !important;
      pointer-events: none !important;
      z-index: 15 !important;
    }
    .vj-cover-panel {
      position: fixed !important;
      pointer-events: auto !important;
      box-sizing: border-box !important;
      background: var(--island-bg-color, #ffffff) !important;
      box-shadow: var(--shadow-island, 0 0 0 1px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.06)) !important;
      border-radius: var(--border-radius-lg, 10px) !important;
      margin: 0 !important;
      padding: 0 !important;
      cursor: default !important;
    }
    .vj-cover-panel.ui { z-index: 16 !important; }
    .vj-cover-panel.chrome { z-index: 15 !important; }
  `;
  (document.head || document.documentElement).append(styleEl);

  const coverRoot = document.createElement('div');
  coverRoot.className = 'vj-cover-root';
  coverRoot.setAttribute('aria-hidden', 'true');

  const hitContains = (r, x, y) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
  for (const evtType of ['pointerdown', 'mousedown', 'pointerup', 'click']) {
    coverRoot.addEventListener(evtType, e => {
      if (!(e.target instanceof Element) || !e.target.closest('.vj-cover-panel')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
      if (evtType === 'click') {
        for (const ctrl of latestUiControls) {
          if (hitContains(ctrl.rect, e.clientX, e.clientY)) {
            postControl(ctrl.id);
            return;
          }
        }
      }
    }, true);
  }

  // Defense-in-depth: block clicks on any Excalidraw button/link outside button.collab-button & open ShareDialog/Modal.
  for (const evtType of ['pointerdown', 'mousedown', 'pointerup', 'click']) {
    document.addEventListener(evtType, e => {
      if (dispatchingHostAction) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('.vj-cover-root')) return;
      if (target.closest('button.collab-button, .ShareDialog, .Modal')) return;
      if (target.closest('.excalidraw button, .excalidraw a, .excalidraw [role="button"], .App-toolbar, .layer-ui__wrapper')) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  }

  const hostContainer = () => document.querySelector('.excalidraw-container') || document.querySelector('.excalidraw') || document.body;
  function ensureCoverRootMounted() {
    const parent = hostContainer();
    if (parent && (!coverRoot.isConnected || coverRoot.parentElement !== parent)) {
      parent.append(coverRoot);
    }
  }

  const rectOf = el => {
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    return {
      x: Math.round(r.x * 10) / 10,
      y: Math.round(r.y * 10) / 10,
      width: Math.round(r.width * 10) / 10,
      height: Math.round(r.height * 10) / 10,
    };
  };

  const padRect = (r, pad, vw, vh) => {
    const x1 = Math.max(0, Math.floor(r.x - pad));
    const y1 = Math.max(0, Math.floor(r.y - pad));
    const x2 = Math.min(vw, Math.ceil(r.x + r.width + pad));
    const y2 = Math.min(vh, Math.ceil(r.y + r.height + pad));
    return x2 > x1 && y2 > y1 ? { x: x1, y: y1, width: x2 - x1, height: y2 - y1 } : null;
  };

  const rectsOverlap = (a, b) =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

  const rectContainedInAny = (r, list) => list.some(outer =>
    r.x >= outer.x && r.y >= outer.y && r.x + r.width <= outer.x + outer.width && r.y + r.height <= outer.y + outer.height);

  // Subtract `hole` horizontally from `r` so Share button stays completely uncovered even when adjacent buttons move.
  function subtractHoleX(r, hole) {
    if (!hole || !rectsOverlap(r, hole)) return [r];
    const out = [];
    if (r.x < hole.x) {
      out.push({ x: r.x, y: r.y, width: hole.x - r.x, height: r.height });
    }
    const holeRight = hole.x + hole.width;
    const rRight = r.x + r.width;
    if (rRight > holeRight) {
      out.push({ x: holeRight, y: r.y, width: rRight - holeRight, height: r.height });
    }
    return out.filter(p => p.width >= 4 && p.height >= 4);
  }

  function syncCoverPanels() {
    ensureCoverRootMounted();
    const desired = [];
    for (const r of latestUiCovers) desired.push({ rect: r, kind: 'ui' });
    for (const r of latestChromeCovers) {
      if (rectContainedInAny(r, latestUiCovers)) continue;
      if (latestModalRect && rectsOverlap(r, latestModalRect)) continue;
      desired.push({ rect: r, kind: 'chrome' });
    }
    while (coverRoot.children.length > desired.length) coverRoot.lastElementChild.remove();
    desired.forEach((item, idx) => {
      let el = coverRoot.children[idx];
      if (!el) {
        el = document.createElement('div');
        coverRoot.append(el);
      }
      el.className = `vj-cover-panel ${item.kind}`;
      el.style.left = `${item.rect.x}px`;
      el.style.top = `${item.rect.y}px`;
      el.style.width = `${item.rect.width}px`;
      el.style.height = `${item.rect.height}px`;
    });
  }

  function measureAndPostChrome() {
    measureRaf = 0;
    ensureCoverRootMounted();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (frame.style.width !== `${vw}px`) frame.style.width = `${vw}px`;
    if (frame.style.height !== `${vh}px`) frame.style.height = `${vh}px`;
    const shareEl = document.querySelector('button.collab-button');
    const shareRect = rectOf(shareEl);
    const shareHole = shareRect ? padRect(shareRect, 2, vw, vh) : null;

    const modalEl = document.querySelector('.Modal__content') || document.querySelector('.ShareDialog');
    const modalRect = rectOf(modalEl);
    modalElMap.clear();
    const modalTargets = [];
    if (modalEl && modalRect) {
      const candidates = [...modalEl.querySelectorAll('button, a[href], [role="button"], .Dialog__close')];
      let idx = 0;
      for (const btn of candidates) {
        const br = rectOf(btn);
        if (!br || br.width < 16 || br.height < 16) continue;
        const id = `host:modal:${idx++}`;
        modalElMap.set(id, btn);
        const label = (btn.getAttribute('aria-label') || btn.textContent || 'Dialog button').trim().slice(0, 64);
        modalTargets.push({ id, rect: br, label });
      }
    }

    const coverSelectors = [
      'button[data-testid="main-menu-trigger"]',
      '.App-toolbar-container',
      '.App-menu__left',
      'a.plus-banner',
      'button.sidebar-trigger__label-element',
      '.UserList',
      '.UserList-wrapper',
      '.layer-ui__wrapper__top-right [role="button"]',
      '.layer-ui__wrapper__footer-left',
      '.layer-ui__wrapper__footer-right',
      'a.encrypted-icon',
      '.dropdown-menu',
    ];
    const seen = new Set();
    const rawCovers = [];
    const pushCover = el => {
      if (!el || seen.has(el)) return;
      seen.add(el);
      if (shareEl && (el === shareEl || el.contains(shareEl))) return;
      const r = rectOf(el);
      if (!r) return;
      const padded = padRect(r, 4, vw, vh);
      if (!padded) return;
      for (const piece of subtractHoleX(padded, shareHole)) rawCovers.push(piece);
    };

    for (const sel of coverSelectors) {
      for (const el of document.querySelectorAll(sel)) pushCover(el);
    }
    // Cover any extra buttons/links inside top-right chrome other than Share button.
    for (const item of document.querySelectorAll('.excalidraw-ui-top-right button, .excalidraw-ui-top-right a, .layer-ui__wrapper__top-right button, .layer-ui__wrapper__top-right a')) {
      if (shareEl && (item === shareEl || item.contains(shareEl) || shareEl.contains(item))) continue;
      pushCover(item);
    }

    latestShareRect = shareRect;
    latestModalRect = modalRect;
    latestChromeCovers = rawCovers;
    syncCoverPanels();

    const viewport = { width: vw, height: vh };
    const key = JSON.stringify({ viewport, shareRect, modalRect, modalTargets, covers: rawCovers });
    if (key === lastChromeKey && frame.contentWindow === null) return;
    if (key !== lastChromeKey) {
      lastChromeKey = key;
      chromeRevision += 1;
    }
    frame.contentWindow?.postMessage({
      channel: CHANNEL,
      version: 1,
      kind: 'host-chrome',
      revision: chromeRevision,
      viewport,
      shareRect,
      modalRect,
      modalTargets,
      covers: rawCovers,
    }, ORIGIN);
  }

  function scheduleMeasure() {
    if (measureRaf !== 0) return;
    measureRaf = requestAnimationFrame(measureAndPostChrome);
  }

  frame.addEventListener('load', () => {
    lastSequence = 0;
    lastChromeKey = '';
    frame.style.pointerEvents = 'none';
    if (!AUTO_START_ROOM || (location.hash.startsWith('#room=') && !document.querySelector('.ShareDialog'))) {
      postRoomReady(true);
    }
    scheduleMeasure();
  });

  const finite = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 100000;
  const point = p => typeof p === 'object' && p !== null && finite(p.x) && finite(p.y);
  const path = p => p === undefined || (Array.isArray(p) && p.length > 0 && p.length <= 20000 && p.every(point));
  function validOperation(op) {
    return typeof op === 'object' && op !== null
      && typeof op.tool === 'string'
      && ['Line', 'Circle', 'Rect', 'Square', 'Free', 'Ellipse', 'Triangle'].includes(op.tool)
      && point(op.a) && point(op.b)
      && (op.tool !== 'Triangle' || (Array.isArray(op.vertices) && op.vertices.length >= 3))
      && typeof op.colour === 'string' && /^#[0-9a-f]{6}$/i.test(op.colour)
      && finite(op.widthPx) && op.widthPx > 0 && op.widthPx <= 64
      && path(op.points) && path(op.vertices);
  }
  const canvas = () => document.querySelector('canvas.excalidraw__canvas.interactive');
  const focus = () => document.querySelector('.excalidraw-container')?.focus({ preventScroll: true });
  function move(p) {
    canvas()?.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, clientX: p.x,
      clientY: p.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 0 }));
  }

  function convert(op, zoom) {
    let type, vertices, x, y, width, height;
    if (op.vertices?.length) {
      type = 'line';
      vertices = op.vertices;
    } else if (op.tool === 'Line') {
      type = 'line';
      vertices = [op.a, op.b];
    } else if (op.tool === 'Free') {
      type = 'freedraw';
      vertices = op.points ?? [op.a, op.b];
    } else if (op.tool === 'Ellipse') {
      type = 'ellipse';
      const rx = Math.abs(op.b.x - op.a.x);
      const ry = Math.abs(op.b.y - op.a.y);
      x = op.a.x - rx; y = op.a.y - ry;
      width = rx * 2; height = ry * 2;
    } else if (op.tool === 'Circle') {
      type = 'ellipse';
      const radius = Math.hypot(op.b.x - op.a.x, op.b.y - op.a.y);
      x = op.a.x - radius; y = op.a.y - radius;
      width = height = radius * 2;
    } else if (op.tool === 'Square') {
      type = 'rectangle';
      const half = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
      x = op.a.x - half; y = op.a.y - half;
      width = height = half * 2;
    } else {
      type = 'rectangle';
      x = Math.min(op.a.x, op.b.x); y = Math.min(op.a.y, op.b.y);
      width = Math.abs(op.b.x - op.a.x); height = Math.abs(op.b.y - op.a.y);
    }
    if (vertices) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const pt of vertices) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
      x = minX; y = minY;
      width = maxX - minX; height = maxY - minY;
    }
    const p0 = vertices ? vertices[0] : null;
    const isFreedraw = type === 'freedraw';
    const points = vertices ? vertices.map(p => [(p.x - p0.x) / zoom, (p.y - p0.y) / zoom]) : undefined;
    return {
      bbox: { x, y, width, height },
      center: { x: x + width / 2, y: y + height / 2 },
      element: {
        type,
        x: 0,
        y: 0,
        width: width / zoom,
        height: height / zoom,
        strokeColor: op.colour,
        strokeWidth: isFreedraw ? op.widthPx / (zoom * FREEDRAW_WIDTH_FACTOR) : op.widthPx / zoom,
        roughness: 0,
        backgroundColor: 'transparent',
        ...(points ? { points } : {}),
        ...(isFreedraw ? { simulatePressure: false, pressures: vertices.map(() => 0.5) } : {}),
      },
    };
  }

  function pickSafePastePoint(bbox, center) {
    const c = canvas();
    const allRects = [
      ...latestUiCovers,
      ...latestChromeCovers,
      ...(latestShareRect ? [latestShareRect] : []),
      ...(latestModalRect ? [latestModalRect] : []),
    ];
    const forbidden = allRects.map(r => ({
      x: r.x - PASTE_GATE_PAD_PX,
      y: r.y - PASTE_GATE_PAD_PX,
      width: r.width + 2 * PASTE_GATE_PAD_PX,
      height: r.height + 2 * PASTE_GATE_PAD_PX,
    }));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isFree = pt => pt.x >= 4 && pt.y >= 4 && pt.x <= vw - 4 && pt.y <= vh - 4
      && forbidden.every(r => !(pt.x >= r.x && pt.x < r.x + r.width && pt.y >= r.y && pt.y < r.y + r.height))
      && document.elementFromPoint(pt.x, pt.y) === c;
    if (isFree(center)) return center;
    const minX = Math.max(4, Math.ceil(bbox.x));
    const maxX = Math.min(vw - 4, Math.floor(bbox.x + bbox.width));
    const minY = Math.max(4, Math.ceil(bbox.y));
    const maxY = Math.min(vh - 4, Math.floor(bbox.y + bbox.height));
    let best = null;
    let bestDist = Infinity;
    for (let y = minY; y <= maxY; y += 8) {
      for (let x = minX; x <= maxX; x += 8) {
        const pt = { x, y };
        if (!isFree(pt)) continue;
        const d = Math.hypot(x - center.x, y - center.y);
        if (d < bestDist) { bestDist = d; best = pt; }
      }
    }
    return best;
  }

  async function apply(data) {
    if (!canvas()) throw new Error('Excalidraw canvas is not ready.');
    focus();
    if (data.kind === 'undo' || data.kind === 'redo') {
      const testId = data.kind === 'undo' ? 'button-undo' : 'button-redo';
      const btn = document.querySelector(`[data-testid="${testId}"]`);
      if (btn) {
        safeNativeClick(btn);
      } else {
        const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
        document.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'z',
          code: 'KeyZ',
          ctrlKey: !isMac,
          metaKey: isMac,
          shiftKey: data.kind === 'redo',
          bubbles: true,
        }));
      }
    } else {
      const zoomBtn = document.querySelector('button[data-testid="zoom-menu-trigger"]');
      const rawZoom = `${zoomBtn?.textContent ?? ''} ${zoomBtn?.getAttribute('aria-label') ?? ''}`;
      const zoomMatch = /(\d+(?:\.\d+)?)%/.exec(rawZoom);
      const zoom = zoomMatch ? parseFloat(zoomMatch[1]) / 100 : NaN;
      if (!Number.isFinite(zoom) || zoom <= 0) throw new Error('Zoom unavailable; shape was not sent.');
      const { bbox, center, element } = convert(data.operation, zoom);
      const safePoint = pickSafePastePoint(bbox, center);
      if (safePoint === null) {
        throw new Error('Paste point is covered by a cover panel or Excalidraw dialog; shape was not sent.');
      }
      move(safePoint);
      const transfer = new DataTransfer();
      transfer.setData('text/plain', JSON.stringify({ type: 'excalidraw/clipboard', elements: [element] }));
      canvas().dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer }));
    }
    await new Promise(resolve => setTimeout(resolve, 180));
    status(true, `Dispatched ${data.kind}`, data.sequence); // Dispatch acknowledgement, not server confirmation.
  }

  function handleHostClick(targetId) {
    if (targetId === 'host:share') {
      const shareBtn = document.querySelector('button.collab-button');
      return safeNativeClick(shareBtn);
    }
    if (targetId === 'host:modal:close') {
      const close = document.querySelector('.Dialog__close')
        ?? document.querySelector('button[aria-label="Close"]')
        ?? document.querySelector('.Modal__background');
      if (close && safeNativeClick(close)) return true;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      return true;
    }
    const targetEl = modalElMap.get(targetId);
    return safeNativeClick(targetEl);
  }

  window.addEventListener('message', event => {
    if (event.origin !== ORIGIN || frame.contentWindow === null || event.source !== frame.contentWindow) return;
    const d = event.data;
    if (typeof d !== 'object' || d === null) return;
    if (d.channel !== CHANNEL || d.version !== 1 || !Number.isSafeInteger(d.sequence) || d.sequence <= lastSequence) return;
    if (!['commit', 'cursor', 'undo', 'redo', 'interactive', 'ui-panels', 'host-click'].includes(d.kind)) return;
    if (d.kind === 'interactive') {
      if (typeof d.active !== 'boolean') return;
      lastSequence = d.sequence;
      frame.style.pointerEvents = d.active ? 'auto' : 'none';
      return;
    }
    if (d.kind === 'ui-panels') {
      lastSequence = d.sequence;
      latestUiCovers = Array.isArray(d.panels) ? d.panels : [];
      latestUiControls = Array.isArray(d.controls) ? d.controls : [];
      syncCoverPanels();
      return;
    }
    if (d.kind === 'host-click') {
      lastSequence = d.sequence;
      const ok = typeof d.targetId === 'string' ? handleHostClick(d.targetId) : false;
      status(ok, ok ? `Clicked ${d.targetId}` : `Target unavailable: ${d.targetId}`, d.sequence);
      scheduleMeasure();
      return;
    }
    if (d.kind === 'commit' && !validOperation(d.operation)) {
      lastSequence = d.sequence;
      status(false, 'Unsupported or invalid shape; shape was not sent.', d.sequence);
      return;
    }
    if (d.kind === 'cursor' && !point(d.point)) return;
    lastSequence = d.sequence;
    if (d.kind === 'cursor') {
      if (performance.now() - cursorAt >= 33) { move(d.point); cursorAt = performance.now(); }
      return;
    }
    queue = queue.then(() => apply(d)).catch(error => status(false, error.message, d.sequence));
  });

  document.body.append(frame);
  ensureCoverRootMounted();
  scheduleMeasure();

  const ro = new ResizeObserver(scheduleMeasure);
  ro.observe(document.documentElement);
  const mo = new MutationObserver(scheduleMeasure);
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  window.addEventListener('resize', scheduleMeasure);
  window.visualViewport?.addEventListener('resize', scheduleMeasure);

  if (AUTO_START_ROOM && !location.hash.startsWith('#room=')) {
    let attempts = 0;
    let shareClicked = false;
    let startClicked = false;
    const timer = setInterval(() => {
      if (location.hash.startsWith('#room=')) {
        const dialog = document.querySelector('.ShareDialog');
        if (!dialog) { clearInterval(timer); postRoomReady(true); scheduleMeasure(); return; }
        const close = document.querySelector('.Dialog__close')
          ?? document.querySelector('button[aria-label="Close"]')
          ?? document.querySelector('.Modal__background');
        safeNativeClick(close);
        if (++attempts > 40) {
          clearInterval(timer);
          postRoomReady(true);
          scheduleMeasure();
          status(false, 'Collaboration started, but Share dialog did not close.');
        }
        return;
      }
      const buttons = [...document.querySelectorAll('button')];
      const start = buttons.find(b => /start session/i.test(`${b.textContent} ${b.getAttribute('aria-label')}`));
      if (start && !startClicked) {
        startClicked = true;
        safeNativeClick(start);
      } else if (!shareClicked) {
        const share = buttons.find(b => /live collaboration/i.test(`${b.textContent} ${b.getAttribute('aria-label')}`));
        if (share) {
          shareClicked = true;
          safeNativeClick(share);
        }
      }
      if (++attempts > 40) {
        clearInterval(timer);
        postRoomReady(true);
        scheduleMeasure();
        status(false, 'Could not automatically start collaboration.');
      }
    }, 500);
  }
})();
