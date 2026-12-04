import type { Bounds, Point, TargetId } from '@vj/contracts';
import { TUNABLES } from '@vj/dsp';
import type { AppEvent, AppMode, DrawOperation, DrawTool, LayoutSnapshot, Rect, TargetRect } from '../model/index.ts';
import { CONTROL, centreOf, colourTarget, contains, hitRect, hitTest, parseDockTarget, widthTarget, type Palette } from '../layout/index.ts';

export const HOST_CHANNEL = 'vj-excalidraw';
export const HOST_VERSION = 1;
export const HOST_ORIGIN = 'https://excalidraw.com';

export const HOSTED_CONTROL = Object.freeze({
  settings: 'control:settings' as TargetId,
  share: 'host:share' as TargetId,
} as const);

export const HOST_MODAL_PREFIX = 'host:modal:';
export const HOST_MODAL_CLOSE = `${HOST_MODAL_PREFIX}close` as TargetId;

// Hosted cover-mode magnet, hit padding & paste guard (tune from owner use).
// Buttons use Ghostbrush default sizes (70 px top bar, 62x48 left swatches/widths).
export const HOSTED_MAGNET = Object.freeze({
  CONTROL_PULL_PX: 28,
  CONTROL_LOCK_PX: 8,
  HOVER_EXIT_PX: 6,
  MIN_TOP_BTN_W_PX: 54,
  MAX_TOP_BTN_W_PX: 72,
  TOP_BTN_H_PX: 70,
  TOP_GAP_PX: 5,
  STOP_GUARD_PX: 20,
  LEFT_CELL_W_PX: 62,
  LEFT_CELL_H_PX: 48,
  LEFT_GAP_PX: 6,
  LEFT_GROUP_GAP_PX: 10,
  PANEL_PAD_PX: 6,
  SHARE_PAD_PX: 8,
  PASTE_GATE_PAD_PX: 4,
} as const);

const SUPPORTED: ReadonlySet<DrawTool> = new Set(['Line', 'Circle', 'Rect', 'Square', 'Free', 'Ellipse', 'Triangle']);
const VOICE_SHAPES: ReadonlySet<string> = new Set(['line', 'circle', 'rect', 'square']);
const BLOCKED: ReadonlySet<TargetId> = new Set([
  CONTROL.fill, CONTROL.edit, CONTROL.eraseShape, CONTROL.erasePen, CONTROL.shapes, CONTROL.export,
]);
const ALLOWED_HOSTED_CONTROLS: ReadonlySet<TargetId> = new Set([
  CONTROL.recentre, CONTROL.move, CONTROL.line, CONTROL.circle, CONTROL.rect, CONTROL.free,
  CONTROL.undo, CONTROL.redo, CONTROL.lock, CONTROL.pause, CONTROL.help, CONTROL.stop, HOSTED_CONTROL.settings,
]);

export type HostModalTarget = Readonly<{ id: TargetId; rect: Rect; label: string }>;

export type HostChromeState = Readonly<{
  revision: number;
  viewport: Bounds;
  shareRect: Rect | null;
  modalRect: Rect | null;
  modalTargets: readonly HostModalTarget[];
  covers: readonly Rect[];
}>;

export type UiPanelRects = Readonly<{
  topPanel: Rect;
  leftPanel: Rect;
  statusBand: Rect;
}>;

export type UiPanelsPayload = Readonly<{
  kind: 'ui-panels';
  panels: readonly Rect[];
  controls: readonly Readonly<{ id: TargetId; rect: Rect }>[];
}>;

export type HostOperation = Readonly<{
  tool: DrawOperation['tool'];
  a: Point;
  b: Point;
  points?: readonly Point[];
  vertices?: readonly Point[];
  colour: string;
  widthPx: number;
}>;

export type HostPayload =
  | Readonly<{ kind: 'commit'; operation: HostOperation }>
  | Readonly<{ kind: 'undo' | 'redo' }>
  | Readonly<{ kind: 'cursor'; point: Point }>
  | Readonly<{ kind: 'interactive'; active: boolean }>
  | Readonly<{ kind: 'host-click'; targetId: TargetId }>
  | UiPanelsPayload;

export type HostMessage = Readonly<{ channel: typeof HOST_CHANNEL; version: typeof HOST_VERSION; sequence: number }> & HostPayload;

export type HostStatus = Readonly<{ ok: boolean; text: string; sequence: number }>;

function queryParam(search: string, key: string): string | null {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  for (const part of raw.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const k = eq < 0 ? part : part.slice(0, eq);
    const v = eq < 0 ? '' : part.slice(eq + 1);
    try {
      if (decodeURIComponent(k.replace(/\+/g, ' ')) === key) return decodeURIComponent(v.replace(/\+/g, ' '));
    } catch {
      if (k === key) return v;
    }
  }
  return null;
}

export function excalidrawModeSearch(search: string): boolean {
  return queryParam(search, 'host') === 'excalidraw';
}

export function hostVoiceEnabledSearch(search: string): boolean {
  return !excalidrawModeSearch(search) || queryParam(search, 'voice') !== '0';
}

export interface HostedBlinkParams {
  readonly closedAbove: number;
  readonly openBelow: number;
  readonly minMs: number;
  readonly maxMs: number;
  readonly gapMs: number;
  readonly refractoryMs: number;
}

export interface HostedBlinkState {
  readonly closedSinceMs: number | null;
  readonly lastEndMs: number | null;
  readonly count: 0 | 1 | 2;
  readonly tooLong: boolean;
  readonly quietUntilMs: number;
}

export const INITIAL_HOSTED_BLINK_STATE: HostedBlinkState = Object.freeze({
  closedSinceMs: null,
  lastEndMs: null,
  count: 0,
  tooLong: false,
  quietUntilMs: -Infinity,
});

export type HostedBlinkFired = 'double' | 'triple' | null;

/**
 * Flush a pending 2-blink lock once `gapMs` elapses after the 2nd blink without starting a 3rd blink,
 * so a triple blink for Settings never also toggles Lock.
 */
export function flushHostedMultiBlink(
  state: HostedBlinkState,
  tMs: number,
  params: HostedBlinkParams,
): Readonly<{ state: HostedBlinkState; fired: HostedBlinkFired }> {
  if (state.count === 2 && state.closedSinceMs === null && state.lastEndMs !== null && tMs - state.lastEndMs > params.gapMs) {
    return {
      state: { closedSinceMs: null, lastEndMs: null, count: 0, tooLong: false, quietUntilMs: tMs + params.refractoryMs },
      fired: 'double',
    };
  }
  return { state, fired: null };
}

/**
 * Discriminate 2-blink Lock vs 3-blink Settings in hosted mode using the same per-blink thresholds (`minMs..maxMs`).
 * 2 valid blinks arm a pending Lock that fires only after `gapMs` elapses without a 3rd blink; a 3rd valid blink
 * within `gapMs` cancels the pending Lock and fires Settings immediately on open.
 */
export function stepHostedMultiBlink(
  state: HostedBlinkState,
  s: Readonly<{ tMs: number; left: number; right: number; usable: boolean }>,
  params: HostedBlinkParams,
): Readonly<{ state: HostedBlinkState; fired: HostedBlinkFired }> {
  const t = s.tMs;
  const flushed = flushHostedMultiBlink(state, t, params);
  if (flushed.fired !== null) return flushed;
  if (!s.usable) {
    const keepPendingLock = state.count === 2 && state.closedSinceMs === null;
    return {
      state: keepPendingLock
        ? { ...state, closedSinceMs: null, tooLong: false }
        : { ...INITIAL_HOSTED_BLINK_STATE, quietUntilMs: state.quietUntilMs },
      fired: null,
    };
  }
  const bothClosed = s.left > params.closedAbove && s.right > params.closedAbove;
  const eitherOpen = s.left < params.openBelow || s.right < params.openBelow;
  if (state.closedSinceMs === null) {
    const expired = state.lastEndMs !== null && t - state.lastEndMs > params.gapMs;
    const count: 0 | 1 | 2 = expired ? 0 : state.count;
    const lastEndMs = expired ? null : state.lastEndMs;
    if (!bothClosed || t < state.quietUntilMs) {
      return { state: { ...state, count, lastEndMs, tooLong: false }, fired: null };
    }
    return { state: { ...state, count, lastEndMs, closedSinceMs: t, tooLong: false }, fired: null };
  }
  const dur = t - state.closedSinceMs;
  if (!eitherOpen) {
    if (dur > params.maxMs && !state.tooLong) {
      return { state: { ...state, count: 0, lastEndMs: null, tooLong: true }, fired: null };
    }
    return { state, fired: null };
  }
  const openBase: HostedBlinkState = { ...state, closedSinceMs: null, tooLong: false };
  if (state.tooLong || dur > params.maxMs) {
    return { state: { ...openBase, count: 0, lastEndMs: null }, fired: null };
  }
  if (dur < params.minMs) {
    // Sub-threshold flicker breaks a pending sequence only after 2nd blink (don't turn partial 2+flicker into double).
    return {
      state: state.count >= 1 ? { ...openBase, count: 0, lastEndMs: null } : openBase,
      fired: null,
    };
  }
  if (state.count === 2) {
    return {
      state: { closedSinceMs: null, lastEndMs: null, count: 0, tooLong: false, quietUntilMs: t + params.refractoryMs },
      fired: 'triple',
    };
  }
  const nextCount: 0 | 1 | 2 = state.count === 0 ? 1 : 2;
  return { state: { ...openBase, count: nextCount, lastEndMs: t }, fired: null };
}

export function isHostClickTarget(id: TargetId): boolean {
  return id === HOSTED_CONTROL.share || id.startsWith(HOST_MODAL_PREFIX);
}

export function isAllowedHostedControl(id: TargetId): boolean {
  return ALLOWED_HOSTED_CONTROLS.has(id) || parseDockTarget(id) !== null || isHostClickTarget(id);
}

const finiteNum = (v: unknown, min = -10000, max = 100000): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

function parseRect(raw: unknown): Rect | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!finiteNum(r['x']) || !finiteNum(r['y']) || !finiteNum(r['width'], 1) || !finiteNum(r['height'], 1)) return null;
  return { x: r['x'], y: r['y'], width: r['width'], height: r['height'] };
}

export function parseHostChrome(data: unknown): HostChromeState | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d['channel'] !== HOST_CHANNEL || d['version'] !== HOST_VERSION || d['kind'] !== 'host-chrome') return null;
  if (typeof d['revision'] !== 'number' || !Number.isSafeInteger(d['revision']) || d['revision'] < 0) return null;
  const vp = d['viewport'] as Record<string, unknown> | undefined;
  if (typeof vp !== 'object' || vp === null || !finiteNum(vp['width'], 1) || !finiteNum(vp['height'], 1)) return null;
  const shareRect = d['shareRect'] == null ? null : parseRect(d['shareRect']);
  const modalRect = d['modalRect'] == null ? null : parseRect(d['modalRect']);
  const modalTargets: HostModalTarget[] = [];
  if (Array.isArray(d['modalTargets'])) {
    const seen = new Set<TargetId>();
    for (const raw of d['modalTargets'].slice(0, 32)) {
      if (typeof raw !== 'object' || raw === null) continue;
      const rec = raw as Record<string, unknown>;
      const id = rec['id'];
      const rect = parseRect(rec['rect']);
      if (typeof id !== 'string' || !id.startsWith(HOST_MODAL_PREFIX) || seen.has(id as TargetId) || rect === null) continue;
      seen.add(id as TargetId);
      const label = typeof rec['label'] === 'string' ? rec['label'].slice(0, 64) : 'Dialog button';
      modalTargets.push({ id: id as TargetId, rect, label });
    }
  }
  const covers: Rect[] = [];
  if (Array.isArray(d['covers'])) {
    for (const c of d['covers'].slice(0, 64)) {
      const rect = parseRect(c);
      if (rect !== null) covers.push(rect);
    }
  }
  return {
    revision: d['revision'],
    viewport: { width: vp['width'], height: vp['height'] },
    shareRect,
    modalRect,
    modalTargets,
    covers,
  };
}

export function parseHostControl(data: unknown): TargetId | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d['channel'] !== HOST_CHANNEL || d['version'] !== HOST_VERSION || d['kind'] !== 'control') return null;
  const id = d['id'];
  return typeof id === 'string' && isAllowedHostedControl(id as TargetId) ? id as TargetId : null;
}

const clampRectToBounds = (r: Rect, bounds: Bounds): Rect => {
  const x1 = Math.max(0, Math.min(bounds.width, r.x));
  const y1 = Math.max(0, Math.min(bounds.height, r.y));
  const x2 = Math.max(x1, Math.min(bounds.width, r.x + r.width));
  const y2 = Math.max(y1, Math.min(bounds.height, r.y + r.height));
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
};

const TOP_DRAW_ORDER: readonly TargetId[] = [
  CONTROL.move, CONTROL.line, CONTROL.circle, CONTROL.rect, CONTROL.free, CONTROL.undo, CONTROL.redo,
];
const TOP_SYSTEM_ORDER: readonly TargetId[] = [
  CONTROL.recentre, CONTROL.lock, CONTROL.pause, CONTROL.help, HOSTED_CONTROL.settings,
];

/**
 * Own Ghostbrush cover UI layout:
 * - Compact top bar along top edge (drawing/edit controls + system group + guard gap + Stop), default button size (~70 px)
 * - Short left column below top bar (2x4 colour swatches + 2x2 stroke widths)
 * - Open Share button + live modal buttons as head/eye targets when mounted
 */
export function hostedCoverPanelsGeometry(viewport: Bounds, shareRect: Rect | null): UiPanelRects {
  const w = Math.max(640, viewport.width);
  const h = Math.max(480, viewport.height);
  const pad = HOSTED_MAGNET.PANEL_PAD_PX;
  const gap = HOSTED_MAGNET.TOP_GAP_PX;
  const guard = HOSTED_MAGNET.STOP_GUARD_PX;
  const count = TOP_DRAW_ORDER.length + TOP_SYSTEM_ORDER.length + 1; // 13 buttons
  const maxRight = shareRect !== null && shareRect.y < 100
    ? Math.max(760, shareRect.x - 10)
    : w - 160;
  const availInner = maxRight - 8 - 2 * pad - (count - 2) * gap - guard;
  const btnW = Math.max(HOSTED_MAGNET.MIN_TOP_BTN_W_PX, Math.min(HOSTED_MAGNET.MAX_TOP_BTN_W_PX, Math.floor(availInner / count)));
  const topW = 2 * pad + count * btnW + (count - 2) * gap + guard;
  const topPanel: Rect = { x: 8, y: 6, width: topW, height: HOSTED_MAGNET.TOP_BTN_H_PX + 2 * pad };

  const leftW = 2 * pad + 2 * HOSTED_MAGNET.LEFT_CELL_W_PX + HOSTED_MAGNET.LEFT_GAP_PX;
  const leftH = 2 * pad + 4 * HOSTED_MAGNET.LEFT_CELL_H_PX + 3 * HOSTED_MAGNET.LEFT_GAP_PX
    + HOSTED_MAGNET.LEFT_GROUP_GAP_PX + 2 * HOSTED_MAGNET.LEFT_CELL_H_PX + HOSTED_MAGNET.LEFT_GAP_PX;
  const leftPanel: Rect = { x: 8, y: topPanel.y + topPanel.height + 8, width: leftW, height: leftH };

  const bandW = Math.max(240, w - 440);
  const statusBand: Rect = { x: Math.round((w - bandW) / 2), y: h - 48, width: bandW, height: 36 };
  return { topPanel, leftPanel, statusBand };
}

export function hostedCoverLayout(
  viewport: Bounds,
  palette: Palette,
  chrome: HostChromeState | null,
  revision: number,
  previewSnap: Point | null,
): { layout: LayoutSnapshot; panels: UiPanelRects } {
  const w = Math.max(640, viewport.width);
  const h = Math.max(480, viewport.height);
  const shareRect = chrome?.shareRect ?? null;
  const panels = hostedCoverPanelsGeometry({ width: w, height: h }, shareRect);
  const pad = HOSTED_MAGNET.PANEL_PAD_PX;
  const gap = HOSTED_MAGNET.TOP_GAP_PX;
  const guard = HOSTED_MAGNET.STOP_GUARD_PX;
  const topAll = [...TOP_DRAW_ORDER, ...TOP_SYSTEM_ORDER, CONTROL.stop];
  const btnW = Math.floor((panels.topPanel.width - 2 * pad - (topAll.length - 2) * gap - guard) / topAll.length);
  const btnH = HOSTED_MAGNET.TOP_BTN_H_PX;
  const btnY = panels.topPanel.y + pad;

  const targets: TargetRect[] = [];
  let cursorX = panels.topPanel.x + pad;
  topAll.forEach((id, i) => {
    if (i > 0) cursorX += id === CONTROL.stop ? guard : gap;
    const rect: Rect = { x: cursorX, y: btnY, width: btnW, height: btnH };
    cursorX += btnW;
    if (id === CONTROL.stop) {
      targets.push({ id, rect, hit: rect });
      return;
    }
    const left = i === 0 ? 0 : rect.x - gap / 2;
    const nextIsStop = topAll[i + 1] === CONTROL.stop;
    const right = nextIsStop ? rect.x + rect.width + gap / 2 : rect.x + rect.width + gap / 2;
    const top = 0;
    const bottom = rect.y + rect.height + gap / 2;
    targets.push({ id, rect, hit: clampRectToBounds({ x: left, y: top, width: right - left, height: bottom - top }, { width: w, height: h }) });
  });

  // Left column: 2x4 colour swatches + 2x2 width presets.
  const cw = HOSTED_MAGNET.LEFT_CELL_W_PX;
  const ch = HOSTED_MAGNET.LEFT_CELL_H_PX;
  const lGap = HOSTED_MAGNET.LEFT_GAP_PX;
  const gGap = HOSTED_MAGNET.LEFT_GROUP_GAP_PX;
  const lx0 = panels.leftPanel.x + pad;
  const ly0 = panels.leftPanel.y + pad;

  palette.colours.slice(0, 8).forEach((colour, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rect: Rect = { x: lx0 + col * (cw + lGap), y: ly0 + row * (ch + lGap), width: cw, height: ch };
    const hitLeft = col === 0 ? 0 : rect.x - lGap / 2;
    const hitRight = rect.x + rect.width + lGap / 2;
    const hitTop = row === 0 ? rect.y - lGap / 2 : rect.y - lGap / 2;
    const hitBottom = row === 3 ? rect.y + rect.height + gGap / 2 : rect.y + rect.height + lGap / 2;
    targets.push({
      id: colourTarget(colour),
      rect,
      hit: clampRectToBounds({ x: hitLeft, y: hitTop, width: hitRight - hitLeft, height: hitBottom - hitTop }, { width: w, height: h }),
    });
  });

  const widthY0 = ly0 + 4 * ch + 3 * lGap + gGap;
  palette.widths.slice(0, 4).forEach((px, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rect: Rect = { x: lx0 + col * (cw + lGap), y: widthY0 + row * (ch + lGap), width: cw, height: ch };
    const hitLeft = col === 0 ? 0 : rect.x - lGap / 2;
    const hitRight = rect.x + rect.width + lGap / 2;
    const hitTop = row === 0 ? rect.y - gGap / 2 : rect.y - lGap / 2;
    const hitBottom = rect.y + rect.height + lGap;
    targets.push({
      id: widthTarget(px),
      rect,
      hit: clampRectToBounds({ x: hitLeft, y: hitTop, width: hitRight - hitLeft, height: hitBottom - hitTop }, { width: w, height: h }),
    });
  });

  // Expose Excalidraw's Share button and open ShareDialog buttons as eye/dwell targets (only exception).
  const modalTargets = chrome?.modalTargets ?? [];
  if (modalTargets.length > 0) {
    modalTargets.forEach((mt) => {
      const r = clampRectToBounds(mt.rect, { width: w, height: h });
      const sPad = 4;
      targets.push({
        id: mt.id,
        rect: r,
        hit: clampRectToBounds({ x: r.x - sPad, y: r.y - sPad, width: r.width + 2 * sPad, height: r.height + 2 * sPad }, { width: w, height: h }),
      });
    });
  } else if (shareRect !== null) {
    const r = clampRectToBounds(shareRect, { width: w, height: h });
    const sPad = HOSTED_MAGNET.SHARE_PAD_PX;
    targets.push({
      id: HOSTED_CONTROL.share,
      rect: r,
      hit: clampRectToBounds({ x: Math.max(panels.topPanel.x + panels.topPanel.width + 4, r.x - sPad), y: 0, width: r.width + 2 * sPad, height: r.y + r.height + sPad }, { width: w, height: h }),
    });
  }

  targets.push({ id: 'canvas', rect: { x: 0, y: 0, width: w, height: h } });

  const blockers: Rect[] = [
    panels.topPanel,
    panels.leftPanel,
    panels.statusBand,
    ...(chrome?.covers ?? []),
    ...(chrome?.modalRect ? [chrome.modalRect] : []),
    ...(shareRect ? [shareRect] : []),
  ].map((r) => clampRectToBounds(r, { width: w, height: h }));

  return {
    layout: {
      revision,
      bounds: { width: w, height: h },
      targets,
      blockers,
      canvas: { x: 0, y: 0, width: w, height: h },
      previewSnap: previewSnap === null ? null : { x: previewSnap.x, y: previewSnap.y },
    },
    panels,
  };
}

/** Exact union area percentage left uncovered by chrome/UI panels within `viewport` (0..100). */
export function hostedFreeCanvasPct(viewport: Bounds, occupied: readonly Rect[]): number {
  const vw = Math.max(1, viewport.width);
  const vh = Math.max(1, viewport.height);
  const clipped = occupied
    .map((r) => clampRectToBounds(r, { width: vw, height: vh }))
    .filter((r) => r.width > 0 && r.height > 0);
  if (clipped.length === 0) return 100;
  const xs = Array.from(new Set([0, vw, ...clipped.flatMap((r) => [r.x, r.x + r.width])])).sort((a, b) => a - b);
  let covered = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i]!;
    const x1 = xs[i + 1]!;
    const dx = x1 - x0;
    if (dx <= 0) continue;
    const intervals = clipped
      .filter((r) => r.x <= x0 && r.x + r.width >= x1)
      .map((r) => [r.y, r.y + r.height] as const)
      .sort((a, b) => a[0] - b[0]);
    let curStart = -1;
    let curEnd = -1;
    for (const [y0, y1] of intervals) {
      if (y0 > curEnd) {
        if (curEnd > curStart) covered += dx * (curEnd - curStart);
        curStart = y0;
        curEnd = y1;
      } else if (y1 > curEnd) {
        curEnd = y1;
      }
    }
    if (curEnd > curStart) covered += dx * (curEnd - curStart);
  }
  const free = Math.max(0, vw * vh - covered);
  return Math.round((free / (vw * vh)) * 1000) / 10;
}

/** Mapped controls win, blockers/covers return null (inert), and open canvas returns 'canvas'. */
export function hostedHitTest(p: Point, layout: LayoutSnapshot): TargetId | null {
  for (const t of layout.targets) if (t.id !== 'canvas' && contains(hitRect(t), p)) return t.id;
  for (const b of layout.blockers) if (contains(b, p)) return null;
  return contains(layout.canvas, p) ? 'canvas' : null;
}

export function hostedStickyHit(
  p: Point, layout: LayoutSnapshot, prev: TargetId | null, exitPx: number = HOSTED_MAGNET.HOVER_EXIT_PX,
): TargetId | null {
  const direct = hostedHitTest(p, layout);
  if (direct !== null && direct !== 'canvas') return direct;
  if (prev !== null && prev !== 'canvas' && prev !== CONTROL.stop) {
    const t = layout.targets.find((x) => x.id === prev);
    if (t !== undefined) {
      const r = hitRect(t);
      const grown: Rect = { x: r.x - exitPx, y: r.y - exitPx, width: r.width + 2 * exitPx, height: r.height + 2 * exitPx };
      if (contains(grown, p)) return prev;
    }
  }
  return direct;
}

const rectGap = (p: Point, r: Rect): number => {
  const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.width));
  const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.height));
  return Math.hypot(dx, dy);
};

export function hostedMagnetSnap(
  p: Point,
  layout: LayoutSnapshot,
  magnetPx: number,
  penDown: boolean,
  frozenPullPx: number,
  frozenLockPx: number,
): Point {
  if (penDown) return p;
  const reach = Math.min(Math.max(magnetPx, 0), TUNABLES.MAGNET_PX.max);
  if (layout.previewSnap !== null && Math.hypot(layout.previewSnap.x - p.x, layout.previewSnap.y - p.y) <= reach) {
    return { x: layout.previewSnap.x, y: layout.previewSnap.y };
  }
  if (reach <= 0) return p;
  let best: TargetRect | null = null;
  let bestGap = Infinity;
  let secondGap = Infinity;
  for (const t of layout.targets) {
    if (t.id === 'canvas' || t.id === CONTROL.stop) continue;
    const gap = rectGap(p, hitRect(t));
    if (gap < bestGap) {
      secondGap = bestGap;
      bestGap = gap;
      best = t;
    } else if (gap < secondGap) {
      secondGap = gap;
    }
  }
  const pullCap = Math.min(frozenPullPx, HOSTED_MAGNET.CONTROL_PULL_PX);
  if (best === null || bestGap > pullCap) return p;
  const c = centreOf(best.rect);
  if (bestGap === 0) return c;
  const lockCap = Math.min(frozenLockPx, HOSTED_MAGNET.CONTROL_LOCK_PX, Math.max(0, (bestGap + secondGap) / 2 - 1));
  const w = bestGap <= lockCap ? 1 : (() => {
    const span = Math.max(1, pullCap - lockCap);
    const u = Math.max(0, Math.min(1, 1 - (bestGap - lockCap) / span));
    return u * u * (3 - 2 * u);
  })();
  return { x: p.x + (c.x - p.x) * w, y: p.y + (c.y - p.y) * w };
}

/** Find a free canvas point inside `bbox` (closest to `center`) clear of padded forbidden rects; null if none exists. */
export function findFreePastePoint(
  bbox: Rect,
  center: Point,
  forbidden: readonly Rect[],
  viewport: Bounds,
  padPx: number = HOSTED_MAGNET.PASTE_GATE_PAD_PX,
): Point | null {
  const padded = forbidden.map((r) => ({
    x: r.x - padPx, y: r.y - padPx, width: r.width + 2 * padPx, height: r.height + 2 * padPx,
  }));
  const free = (pt: Point): boolean =>
    pt.x >= 4 && pt.y >= 4 && pt.x <= viewport.width - 4 && pt.y <= viewport.height - 4
    && padded.every((r) => !contains(r, pt));
  if (free(center)) return center;
  const minX = Math.max(4, Math.ceil(bbox.x));
  const maxX = Math.min(viewport.width - 4, Math.floor(bbox.x + bbox.width));
  const minY = Math.max(4, Math.ceil(bbox.y));
  const maxY = Math.min(viewport.height - 4, Math.floor(bbox.y + bbox.height));
  let best: Point | null = null;
  let bestD = Infinity;
  const step = 8;
  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      const pt = { x, y };
      if (!free(pt)) continue;
      const d = Math.hypot(x - center.x, y - center.y);
      if (d < bestD) { bestD = d; best = pt; }
    }
  }
  return best;
}

/** Explicit allowlist: never serialize an event, transcript, raw stroke history, or media object. */
export function viewportOperation(op: DrawOperation, offset: Point): HostOperation {
  const p = (v: Point): Point => ({ x: v.x + offset.x, y: v.y + offset.y });
  return {
    tool: op.tool,
    a: p(op.a),
    b: p(op.b),
    colour: op.colour,
    widthPx: op.widthPx,
    ...(op.points ? { points: op.points.map(p) } : {}),
    ...(op.vertices ? { vertices: op.vertices.map(p) } : {}),
  };
}

export function hostEventAllowed(e: AppEvent, mode: AppMode): boolean {
  if (e.type === 'native-action') {
    const a = e.action;
    if (a.kind === 'select-tool') return a.tool === 'Move' || SUPPORTED.has(a.tool);
    if (['shapes', 'load-project', 'history', 'back-to-mark', 'export'].includes(a.kind)) return false;
    if (a.kind === 'place') {
      const hit = hitTest(a.position, mode.layout);
      if (hit !== null && BLOCKED.has(hit)) return false;
    }
  }
  if (e.type === 'command') {
    const target = e.value.command === 'PLACE'
      ? hitTest(e.value.latchedPosition, mode.layout)
      : e.value.targetId;
    if (target !== null && BLOCKED.has(target)) return false;
  }
  if (e.type === 'spoken' && e.value.parse.ok) {
    const intent = e.value.parse.intent;
    if (intent.kind === 'shape' && !VOICE_SHAPES.has(intent.shape)) return false;
    if (['fill', 'edit', 'erase-shape', 'erase-pen', 'shapes', 'send-telegram', 'export'].includes(intent.kind)) return false;
    if (intent.kind === 'place' && mode.overlay.kind === 'None' && mode.draw.phase.kind === 'Move') {
      const at = mode.pointer.kind === 'Held' ? mode.pointer.position : e.value.latchedPosition;
      if (at !== null) {
        const hit = hitTest(at, mode.layout);
        if (hit !== null && BLOCKED.has(hit)) return false;
      }
    }
  }
  return true;
}

export function parseHostStatus(data: unknown): HostStatus | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d['channel'] === HOST_CHANNEL && d['version'] === HOST_VERSION && d['kind'] === 'status'
    && typeof d['ok'] === 'boolean' && typeof d['text'] === 'string') {
    const seq = d['sequence'];
    const sequence = typeof seq === 'number' && Number.isSafeInteger(seq) && seq >= 0 ? seq : 0;
    return { ok: d['ok'], text: d['text'].slice(0, 240), sequence };
  }
  return null;
}

export function parseHostRoomReady(data: unknown): boolean | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d['channel'] === HOST_CHANNEL && d['version'] === HOST_VERSION && d['kind'] === 'room-ready'
    && typeof d['ready'] === 'boolean') {
    return d['ready'];
  }
  return null;
}

export interface ExcalidrawBridge {
  observe(before: readonly DrawOperation[], after: readonly DrawOperation[], offset: Point): void;
  cursor(point: Point | null, tMs: number): void;
  interactive(active: boolean): void;
  hostClick(targetId: TargetId): void;
  uiPanels(panels: readonly Rect[], controls: readonly Readonly<{ id: TargetId; rect: Rect }>[]): void;
  onStatus(status: HostStatus): void;
}

export function createExcalidrawBridge(
  post: (message: HostMessage) => void,
  status: (text: string) => void,
): ExcalidrawBridge {
  let sequence = 0;
  let lastCursorMs = -Infinity;
  let lastInteractive: boolean | null = null;
  let lastPanelsKey = '';
  const redo: DrawOperation[] = [];
  const pendingCommits = new Map<number, DrawOperation>();
  const rejectedOps = new Set<DrawOperation>();
  const send = (payload: HostPayload): number => {
    const seq = ++sequence;
    post({ channel: HOST_CHANNEL, version: HOST_VERSION, sequence: seq, ...payload });
    return seq;
  };
  return {
    observe(before: readonly DrawOperation[], after: readonly DrawOperation[], offset: Point): void {
      if (before === after) return;
      const prefix = Math.min(before.length, after.length);
      if (!before.slice(0, prefix).every((op, i) => op === after[i])) {
        status('Excalidraw PoC: correction/edit history is not synchronized.');
        return;
      }
      if (after.length < before.length) {
        for (const op of before.slice(after.length).reverse()) {
          if (!SUPPORTED.has(op.tool)) continue;
          if (rejectedOps.has(op)) {
            rejectedOps.delete(op);
            status('Removed unsent shape locally; Excalidraw drawing unchanged.');
            continue;
          }
          redo.push(op);
          send({ kind: 'undo' });
        }
      } else {
        for (const op of after.slice(before.length)) {
          if (!SUPPORTED.has(op.tool)) { status('This tool is not supported in Excalidraw mode.'); continue; }
          if (redo.at(-1) === op) {
            redo.pop();
            send({ kind: 'redo' });
          } else {
            redo.length = 0;
            rejectedOps.delete(op);
            const seq = send({ kind: 'commit', operation: viewportOperation(op, offset) });
            pendingCommits.set(seq, op);
          }
        }
      }
    },
    cursor(point: Point | null, tMs: number): void {
      if (point === null || tMs - lastCursorMs < 33) return;
      lastCursorMs = tMs;
      send({ kind: 'cursor', point: { x: point.x, y: point.y } });
    },
    interactive(active: boolean): void {
      if (active === lastInteractive) return;
      lastInteractive = active;
      send({ kind: 'interactive', active });
    },
    hostClick(targetId: TargetId): void {
      send({ kind: 'host-click', targetId });
    },
    uiPanels(panels: readonly Rect[], controls: readonly Readonly<{ id: TargetId; rect: Rect }>[]): void {
      const key = JSON.stringify({ panels, controls });
      if (key === lastPanelsKey) return;
      lastPanelsKey = key;
      send({ kind: 'ui-panels', panels, controls });
    },
    onStatus(msg: HostStatus): void {
      const op = pendingCommits.get(msg.sequence);
      if (op !== undefined) pendingCommits.delete(msg.sequence);
      if (msg.ok) return;
      if (op !== undefined) {
        rejectedOps.add(op);
        status(`Shape was not sent to Excalidraw (${msg.text}); Undo will remove it locally only.`);
      } else {
        status(msg.text);
      }
    },
  };
}
