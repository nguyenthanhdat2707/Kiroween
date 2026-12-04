// Session reducer (task 6.2): one closed `transition(mode, event)` plus a DOM-free FIFO session.
// R7.2–R7.4, R8.1, R8.5–R8.8, R12.5, R13.5, R13.9. Day-1 scope: Start/Stop/Pause/Recentre, PLACE routing,
// fixed Line/Undo/Export controls sharing the native operations.
// Task 10.3 (extends 6.2): every command and native action is routed through the pure command table
// (core/commandTable.ts); undo, redo, History and back-to-mark share core/history.ts; CLUTCH holds/re-anchors.
import type { Bounds, CommandEvent, MonoMs, Point, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type {
  AppEffect, AppEvent, AppMode, DrawOperation, DrawState, LayoutSnapshot, Profile, Screen, Tag, TimerKind, Transition, UiAction,
} from '../model/index.ts';
import { initialDrawState, INK_COLOURS, INK_WIDTHS_PX, MOVE_PHASE } from '../draw/model/state.ts';
import {
  discardPreview, ERASE_HIT_TOLERANCE_PX, eraseTargetAt, isPathPen, placeDraw, selectDrawStyle, selectTool, topmostOperationAt,
} from '../draw/model/operations.ts';
import { candidateAt, EMPTY_CANDIDATE, fitPartialStroke, stepCandidate, stepDrawSnap, validateCandidateSnapshot } from '../draw/model/assist.ts';
import { GUIDES } from '../model/guideConstants.ts';
import { commitWithSymmetry } from '../draw/model/symmetry.ts';
import { historyFromOperations } from '../draw/model/history.ts';
import { moveHandle, pickEdit } from '../draw/model/edit.ts';
import { CONTROL, hitTest, layoutSnapshot, parseDockTarget, sameGeometry, type Palette } from '../layout/index.ts';
import { DAY2_CONTROL, parseOverlayTarget, resolve, tableState } from './commandTable.ts';
import type { CommandSource, Resolution } from './commandTable.ts';
import { colourValue, sizedShape } from '../draw/model/voiceShapes.ts';
import type { SpokenCommand } from '../model/index.ts';
import type { VoiceIntent } from '../model/voiceIntent.ts';
import {
  alreadyConsumed, backToMarkOp, closeOverlayOp, confirmHistoryOp, consume, correctionUndoPending, editShapeOp, eraseShapeOp, openHistoryOp, recordDraw, redoOp,
  setHistoryNOp, studioOf, undoOneOp, withStudio,
} from './history.ts';

const { MIN_TARGET_PX, SHAPE_MIN_PX, PNG_SAVED_MS } = CONSTANTS.ui;
const { RECENTRE_TIMEOUT_MS } = CONSTANTS.head;
/** Delay before Pencil / Eraser pen starts drawing after pen-down click or voice command (v9 section A). */
export const PEN_DOWN_DELAY_MS = 1000;

/** Timers the pipeline owns; the session only forwards them back (stale tags dropped). */
const PIPELINE_TIMERS: ReadonlySet<TimerKind> = new Set<TimerKind>([
  'face-lock', 'face-rest', 'audio-stall', 'work-zone', 'fusion-deadline', 'latch-clear',
]);

const NONE: readonly AppEffect[] = Object.freeze([]);

/** Colours and widths of the Voice Studio bottom row (debate v5); the shell passes the same palette on resize. */
export const PALETTE: Palette = Object.freeze({ colours: INK_COLOURS.map((c) => c.value), widths: INK_WIDTHS_PX });
const same = (mode: AppMode): Transition => ({ mode, effects: NONE });

export function sameTag(a: Tag | undefined, b: Tag): boolean {
  return a !== undefined && a.generation === b.generation && a.context === b.context && a.request === b.request;
}

const at = (tMs: MonoMs, delta: number): MonoMs => (tMs + delta) as MonoMs;

/** Initial mode: stopped, Tool Move, blank canvas, layout revision 0, context 0. */
export function initialMode(stage: Bounds, profile: Profile | null = null, screen?: Screen): AppMode {
  const s: Screen = screen ?? (profile === null ? 'Calibrate & Check' : 'Voice Studio');
  return {
    screen: s,
    inputMode: 'Voice',
    availability: 'stopped',
    pointer: { kind: 'Inactive' },
    overlay: { kind: 'None' },
    draw: initialDrawState(),
    profile,
    layout: layoutSnapshot(s, stage, MIN_TARGET_PX, 0, null, PALETTE),
    context: 0,
    generation: 0,
    pending: {},
  };
}

// ---- helpers -------------------------------------------------------------------------------------

type Pending = AppMode['pending'];
type PendingKey = keyof Pending;

function withPending(mode: AppMode, key: PendingKey, tag: Tag | null): AppMode {
  const pending: { -readonly [K in PendingKey]?: Tag } = { ...mode.pending };
  if (tag === null) delete pending[key];
  else pending[key] = tag;
  return { ...mode, pending };
}

/** Request ids only need to be unique per pending slot: monotonic time, bumped past the current slot. */
function newTag(mode: AppMode, key: PendingKey, tMs: MonoMs, generation = mode.generation): Tag {
  const prev = mode.pending[key]?.request ?? -1;
  return { generation, context: mode.context, request: Math.max(Math.floor(tMs), prev + 1) };
}

/** Advance the context: cancel this context's timers and sync the pipeline before more evidence. */
function advanceContext(mode: AppMode, tMs: MonoMs, layout: LayoutSnapshot = mode.layout): Transition {
  const context = mode.context + 1;
  return {
    mode: { ...mode, context, layout },
    effects: [
      { type: 'cancel-timers', context: mode.context },
      { type: 'sync-context', context, cutoff: tMs, layout },
    ],
  };
}

/** Point A in stage coordinates (Operations are canvas-local), the layout's snap point. */
const previewPoint = (d: DrawState, canvas: LayoutSnapshot['canvas']): Point | null =>
  d.phase.kind === 'Preview' ? { x: d.phase.a.x + canvas.x, y: d.phase.a.y + canvas.y } : null;

function clearPenDown(mode: AppMode): AppMode {
  if (mode.penDown == null && mode.pending.penDown === undefined) return mode;
  return withPending({ ...mode, penDown: undefined }, 'penDown', null);
}

/** Apply a new DrawState; a changed snap point (A) is a layout change and advances the context. */
function withDraw(mode: AppMode, draw: DrawState, tMs: MonoMs): Transition {
  mode = clearPenDown(mode);
  if (draw === mode.draw) return same(mode);
  if (draw.phase.kind === 'Preview' && draw.phase.tool === 'Free'
    && (mode.draw.phase.kind !== 'Preview' || mode.draw.phase.tool !== 'Free')) {
    draw = { ...draw, phase: { ...draw.phase, pointTimes: [tMs],
      candidateHistory: [{ tMs, candidate: null }], completion: EMPTY_CANDIDATE } };
  }
  const keepFillConfirm = draw.phase.kind === 'Armed' && draw.phase.tool === 'Fill'
    && draw.ink.operations === mode.draw.ink.operations;
  const next: AppMode = {
    ...mode,
    draw,
    ...(keepFillConfirm ? {} : { fillConfirm: undefined }),
    studio: recordDraw(mode, draw),
  } as AppMode;
  const snap = previewPoint(draw, mode.layout.canvas);
  const old = mode.layout.previewSnap;
  const changed = snap === null || old === null ? snap !== old : snap.x !== old.x || snap.y !== old.y;
  const appended = draw.ink.operations.length > mode.draw.ink.operations.length
    ? draw.ink.operations[draw.ink.operations.length - 1] : undefined;
  const correction: readonly AppEffect[] = appended?.assistName
    ? [{ type: 'voice-feedback', text: `Auto-corrected to ${appended.assistName} — Undo to keep hand stroke`, tone: 'ok' }] : NONE;
  if (!changed) return { mode: next, effects: correction };
  const layout: LayoutSnapshot = {
    ...mode.layout,
    revision: mode.layout.revision + 1,
    previewSnap: snap,
  };
  const result = advanceContext(next, tMs, layout);
  return { ...result, effects: [...result.effects, ...correction] };
}

function chain(t: Transition, f: (m: AppMode) => Transition): Transition {
  const n = f(t.mode);
  return { mode: n.mode, effects: t.effects.length === 0 ? n.effects : [...t.effects, ...n.effects] };
}

function relayout(mode: AppMode, screen: Screen, tMs: MonoMs): Transition {
  const draft = layoutSnapshot(screen, mode.layout.bounds, MIN_TARGET_PX, mode.layout.revision + 1, null, PALETTE);
  const layout: LayoutSnapshot = { ...draft, previewSnap: previewPoint(mode.draw, draft.canvas) };
  if (screen === mode.screen && sameGeometry(layout, mode.layout)) return same(mode);
  return advanceContext({ ...mode, screen }, tMs, layout);
}

// ---- native operations (shared by Fixed_Controls, keyboard/pointer and PLACE on a control) --------

function start(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability !== 'stopped') return same(mode);
  const generation = mode.generation + 1;
  const tag = newTag(mode, 'media', tMs, generation);
  const m = withPending({ ...mode, generation, availability: 'starting' }, 'media', tag);
  return { mode: m, effects: [{ type: 'start-media', tag }] };
}

/** Stop advances the generation before disposing tracks (R12.5); pending evidence and A are dropped. */
function stop(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability === 'stopped' && mode.pending.media === undefined) return same(mode);
  const generation = mode.generation + 1;
  const tag = newTag(mode, 'media', tMs, generation);
  let m: AppMode = clearPenDown(withPending({ ...closeOverlayOp(mode), generation, availability: 'stopped', pointer: { kind: 'Inactive' } }, 'media', tag));
  m = withPending(m, 'centre', null);
  const stopped: Transition = { mode: m, effects: [{ type: 'stop-media', tag }] };
  return chain(chain(stopped, (x) => withDraw(x, discardPreview(x.draw), tMs)), (x) => advanceContext(x, tMs));
}

/** Pause enters Rest_State (R8.6): drop A, keep ink, cancel pending evidence. */
function pause(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability === 'stopped' || mode.availability === 'Rest') return same(mode);
  const p = mode.pointer;
  // A manual Pause releases a lock (agy v5 #4): the live cursor must be visible to aim at Tiếp tục.
  const pointer: AppMode['pointer'] = p.kind === 'Held' || p.kind === 'Reanchor'
    ? { kind: 'Tracking', position: p.position, offset: { x: 0, y: 0 } } : p;
  const rested = clearPenDown(withStudio(closeOverlayOp({ ...mode, availability: 'Rest', restKind: 'manual', pointer }), { reanchorFrom: null }));
  // A freehand stroke in progress is lifted and kept (like faceRest); a two-point draft drops A.
  const t = withDraw(rested, liftOrDiscard(mode.draw, canvasAxisX(mode)), tMs);
  return t.mode.context === mode.context ? chain(t, (x) => advanceContext(x, tMs)) : t;
}

/**
 * Lift an open freehand stroke where it is and keep it (debate v5): too short to keep → Move, so a later wink does not
 * start a new stroke (agy #4). Anything else is returned unchanged.
 */
function liftPen(d: DrawState, axisX?: number): DrawState {
  const ph = d.phase;
  if (ph.kind !== 'Preview' || !isPathPen(ph.tool)) return d;
  const pts = ph.points ?? [ph.a];
  const lifted = placeDraw({ ink: d.ink, phase: { ...ph, pointTimes: undefined, finishCandidate: ph.completion?.displayed ? null : undefined } }, pts[pts.length - 1]!, 0, axisX);
  return lifted.phase.kind === 'Preview' ? { ink: d.ink, phase: MOVE_PHASE } : lifted;
}

/** Pause: keep a freehand stroke drawn so far, drop a pending point A. */
const liftOrDiscard = (d: DrawState, axisX?: number): DrawState =>
  d.phase.kind === 'Preview' && isPathPen(d.phase.tool) ? liftPen(d, axisX) : discardPreview(d);

/**
 * Face lost or out of the work zone for FACE_REST_MS (agy v4 flows #3, #4). Unlike the explicit Pause, nothing the
 * user built is thrown away: a lock stays locked (a Reanchor in progress falls back to Held), point A of a two-point
 * shape is kept, and an open freehand stroke is lifted as drawn so far (a stroke too short to keep is dropped).
 */
/** v11 B: how long a lost face keeps the open stroke and the armed tool before Rest (counted from the face-rest decision). */
export const FACE_GRACE_MS = 3000;

function faceRest(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.faceGraceUntilMs != null) mode = { ...mode, faceGraceUntilMs: null };
  if (mode.availability === 'stopped' || mode.availability === 'Rest') return same(mode);
  const p = mode.pointer;
  const pointer: AppMode['pointer'] = p.kind === 'Reanchor' ? { kind: 'Held', position: p.position } : p;
  const rested = clearPenDown(withStudio(closeOverlayOp({ ...mode, availability: 'Rest', restKind: 'face', pointer }), { reanchorFrom: null }));
  const ph = mode.draw.phase;
  if (ph.kind !== 'Preview' || !isPathPen(ph.tool)) return advanceContext(rested, tMs);
  const t = withDraw({ ...rested, draftEndedMs: tMs }, liftPen(mode.draw, canvasAxisX(mode)), tMs);
  return t.mode.context === mode.context ? chain(t, (x) => advanceContext(x, tMs)) : t;
}

function resume(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability !== 'Rest') return same(mode);
  const p = mode.pointer;
  const pointer: AppMode['pointer'] = p.kind === 'Rest'
    ? { kind: 'Tracking', position: p.position ?? { x: mode.layout.bounds.width / 2, y: mode.layout.bounds.height / 2 }, offset: { x: 0, y: 0 } }
    : p;
  return advanceContext({ ...mode, availability: 'waiting', restKind: undefined, pointer }, tMs);
}

/** Recentre (R13.9): measure a centred aim for RECENTRE_HOLD_MS, bounded by RECENTRE_TIMEOUT_MS. */
function recentre(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability === 'stopped' || mode.availability === 'starting' || mode.pending.centre !== undefined) {
    return same(mode);
  }
  const tag = newTag(mode, 'centre', tMs);
  return {
    mode: withPending(mode, 'centre', tag),
    effects: [
      { type: 'measure-centre', tag, policy: 'screen-centre' },
      { type: 'schedule-timer', timer: 'centre-deadline', dueMs: at(tMs, RECENTRE_TIMEOUT_MS), tag },
    ],
  };
}

function exportInk(mode: AppMode, tMs: MonoMs): Transition {
  const tag = newTag(mode, 'export', tMs);
  const { width, height } = mode.layout.canvas;
  return {
    mode: withPending(mode, 'export', tag),
    effects: [{ type: 'export-ink', tag, operations: mode.draw.ink.operations, bounds: { width, height }, scale: 1 }],
  };
}

/** Undo the newest shape (shared by `oo` in Move, the Undo control and the native Undo action). */
function undoOne(mode: AppMode, tMs: MonoMs): Transition {
  return same(undoOneOp(mode, tMs).mode);
}

/**
 * The Undo control (debate v5): it reads "Hủy" while a draft exists (Armed tool, point A, open stroke) and then drops
 * the draft instead of deleting the last finished shape; otherwise it undoes one shape.
 */
function undoOrCancel(mode: AppMode, tMs: MonoMs, onsetMs?: MonoMs): Transition {
  if (mode.overlay.kind !== 'None') return same(closeOverlayOp(mode));
  if (mode.draw.phase.kind !== 'Move') return withDraw(mode, { ink: mode.draw.ink, phase: MOVE_PHASE }, tMs);
  // The draft this click was aimed at ended on its own meanwhile: nothing left to cancel, never undo a shape.
  if (onsetMs !== undefined && mode.draftEndedMs !== undefined && onsetMs <= mode.draftEndedMs) return same(mode);
  return undoOne(mode, tMs);
}

/** Left-eye Back: routed like the Undo/Hủy control, ordered by onset, never in Rest or stopped. */
function back(mode: AppMode, tMs: MonoMs, onsetMs?: MonoMs): Transition {
  if (mode.availability === 'stopped' || mode.availability === 'Rest') return same(mode);
  // Not while the cursor is held either (review v6 #3): the head moves freely then and nothing should change the ink.
  if (mode.pointer.kind === 'SafetyHold' || mode.pointer.kind === 'Reanchor' || mode.pointer.kind === 'Held') return same(mode);
  if (onsetMs !== undefined && mode.lastCommandOnsetMs !== undefined && onsetMs < mode.lastCommandOnsetMs) return same(mode);
  const t = undoOrCancel(mode, tMs, onsetMs);
  return onsetMs !== undefined && t.mode !== mode ? { ...t, mode: { ...t.mode, lastCommandOnsetMs: onsetMs } } : t;
}

/** The position a native CLUTCH locks at: the last displayed point. */
function displayedPoint(mode: AppMode): Point | null {
  const p = mode.pointer;
  return p.kind === 'Tracking' || p.kind === 'Held' || p.kind === 'Reanchor' ? p.position : null;
}

/** Apply one command-table result. Pointer changes are semantic: they advance the context. */
function applyResolution(mode: AppMode, r: Resolution, position: Point | null, tMs: MonoMs): Transition {
  const p = mode.pointer;
  switch (r.kind) {
    case 'none': return same(mode);
    case 'activate': return activate(mode, r.target, position ?? { x: 0, y: 0 }, tMs);
    case 'hold':
      if (position === null) return same(mode);
      return advanceContext(clearPenDown({ ...mode, pointer: { kind: 'Held', position: { x: position.x, y: position.y } } }), tMs);
    case 'reanchor':
      if (p.kind !== 'Held') return same(mode);
      return advanceContext(withStudio({ ...mode, pointer: { kind: 'Reanchor', position: p.position, startedMs: tMs, samples: [] } },
        { reanchorFrom: 'Held' }), tMs);
    case 'back-to-held':
      if (p.kind !== 'Reanchor') return same(mode);
      return advanceContext(withStudio({ ...mode, pointer: { kind: 'Held', position: p.position } }, { reanchorFrom: null }), tMs);
    case 'back-to-rest':
      if (p.kind !== 'Reanchor') return same(mode);
      return advanceContext(withStudio({ ...mode, pointer: { kind: 'Rest', position: p.position } }, { reanchorFrom: null }), tMs);
    case 'close-overlay': return same(closeOverlayOp(mode));
    case 'clear-draft': return withDraw(mode, { ink: mode.draw.ink, phase: MOVE_PHASE }, tMs);
    case 'undo-one': return undoOne(mode, tMs);
  }
}

/** Route a command through the table (R8.1–R8.4, R10.7, R?-command-table). */
function route(
  mode: AppMode, command: CommandEvent['command'], source: CommandSource, target: TargetId | null,
  position: Point | null, tMs: MonoMs,
): Transition {
  return applyResolution(mode, resolve(tableState(mode), command, source, target), position, tMs);
}

/** CANCEL from a native control: the same layers as `oo`. */
function cancel(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.overlay.kind === 'Shapes') return same(closeOverlayOp(mode));
  return route(mode, 'CANCEL', 'native', null, displayedPoint(mode), tMs);
}

function openMenu(mode: AppMode, p: Point): Transition {
  if (mode.overlay.kind !== 'None' || tableState(mode).pointer !== 'Tracking') return same(mode);
  return same({ ...mode, overlay: { kind: 'Menu', anchor: { x: p.x, y: p.y } } });
}

function openShapes(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.overlay.kind !== 'None' || mode.pointer.kind !== 'Tracking' || mode.availability === 'Rest' || mode.availability === 'stopped') return same(mode);
  return chain(withDraw(clearPenDown(mode), liftPen(mode.draw, canvasAxisX(mode)), tMs), (m) => same({ ...m, overlay: { kind: 'Shapes' } }));
}

function redoAction(mode: AppMode): Transition {
  const r = redoOp(mode);
  if (r.batch === null) return same(mode);
  // A redo inside History changes the history the panel previewed: close it (no stale confirm possible).
  return same(r.mode.overlay.kind === 'History' ? closeOverlayOp(r.mode) : r.mode);
}

/** An overlay cell (Menu or History); background targets never reach here while an overlay is open. */
function activateCell(mode: AppMode, target: TargetId, tMs: MonoMs): Transition {
  const c = parseOverlayTarget(target);
  if (c === null || c.overlay !== mode.overlay.kind) return same(mode);
  if (c.overlay === 'Shapes') {
    return c.cell === 'close' ? same(closeOverlayOp(mode))
      : withDraw(closeOverlayOp(mode), selectTool(mode.draw, c.tool), tMs);
  }
  if (c.overlay === 'Menu') {
    switch (c.cell) {
      case 'close': return same(closeOverlayOp(mode));
      case 'tool': return withDraw(closeOverlayOp(mode), selectTool(mode.draw, c.tool), tMs);
      case 'colour': return withDraw(mode, selectDrawStyle(mode.draw, c.colour), tMs);
      case 'width': return withDraw(mode, selectDrawStyle(mode.draw, undefined, c.widthPx), tMs);
      case 'history': return same(openHistoryOp(closeOverlayOp(mode)));
      case 'export': return exportInk(closeOverlayOp(mode), tMs);
      case 'recentre': return recentre(closeOverlayOp(mode), tMs);
    }
  }
  switch (c.cell) {
    case 'close': return same(closeOverlayOp(mode));
    case 'confirm': return same(confirmHistoryOp(mode).mode);
    case 'redo': return redoAction(mode);
    case 'all': return same(setHistoryNOp(mode, 'all'));
    case 'n': return same(setHistoryNOp(mode, c.n));
    case 'mark': return same(backToMarkOp(mode, c.index, tMs).mode);
  }
}

/** Canvas-local coordinates of a stage point. */
function toCanvas(mode: AppMode, p: Point): Point {
  return { x: p.x - mode.layout.canvas.x, y: p.y - mode.layout.canvas.y };
}

/** Vertical mirror axis (canvas-local x at canvas centre). */
const canvasAxisX = (mode: AppMode): number => mode.layout.canvas.width / 2;


function drawAtOnset(mode: AppMode, onsetMs?: number): DrawState {
  const ph = mode.draw.phase;
  if (onsetMs === undefined || ph.kind === 'Move' || !ph.snapHistory) return mode.draw;
  const snapshot = [...ph.snapHistory].reverse().find((s) => s.tMs <= onsetMs);
  return { ...mode.draw, phase: { ...ph, snap: snapshot?.snap } };
}

const FILL_CONFIRM_MS = 4000;
const FILL_CONFIRM_RADIUS_PX = 48;

function requestFill(mode: AppMode, point: Point, tMs: MonoMs): Transition {
  const { width, height } = mode.layout.canvas;
  if (width <= 0 || height <= 0) return same(mode);
  const pending = mode.fillConfirm;
  const rev = studioOf(mode).history.revision;
  const validPending = pending != null
    && tMs - pending.atMs >= 0
    && tMs - pending.atMs <= FILL_CONFIRM_MS
    && pending.historyLength === mode.draw.ink.operations.length
    && pending.historyRevision === rev
    && pending.canvas.width === width
    && pending.canvas.height === height;
  const confirmRegion = validPending ? pending.region : undefined;
  const allowLarge = validPending && confirmRegion === undefined
    && Math.hypot(point.x - pending.point.x, point.y - pending.point.y) <= FILL_CONFIRM_RADIUS_PX;
  const tag = newTag(mode, 'fill', tMs);
  return {
    mode: withPending(mode, 'fill', tag),
    effects: [{
      type: 'fill-region',
      tag,
      point,
      operations: mode.draw.ink.operations,
      bounds: { width, height },
      colour: mode.draw.ink.colour,
      widthPx: mode.draw.ink.widthPx,
      allowLarge,
      ...(confirmRegion !== undefined ? { confirmRegion } : {}),
    }],
  };
}

function startPenDown(mode: AppMode, tool: 'Free' | 'ErasePen' | 'Curve', stagePos: Point, tMs: MonoMs): Transition {
  if (mode.penDown?.tool === tool) return same(mode);
  const armed = mode.draw.phase.kind === 'Armed' && mode.draw.phase.tool === tool
    ? same(clearPenDown(mode))
    : withDraw(mode, selectTool(liftPen(mode.draw, canvasAxisX(mode)), tool), tMs);
  const tag = newTag(armed.mode, 'penDown', tMs);
  const penDown = { tool, startedMs: tMs, dueMs: at(tMs, PEN_DOWN_DELAY_MS), cursor: toCanvas(armed.mode, stagePos) };
  const next = withPending({ ...armed.mode, penDown }, 'penDown', tag);
  return {
    mode: next,
    effects: [...armed.effects, { type: 'schedule-timer', timer: 'pen-down', dueMs: penDown.dueMs, tag }],
  };
}

function commitPenDown(mode: AppMode, tMs: MonoMs): Transition {
  const pd = mode.penDown;
  if (pd == null) return same(mode);
  const base = clearPenDown(mode);
  if (base.availability !== 'live' || base.pointer.kind !== 'Tracking' || base.overlay.kind !== 'None') {
    return same(base);
  }
  const start = pd.cursor;
  const pen: DrawState = {
    ink: base.draw.ink,
    phase: pd.tool === 'Curve' ? { kind: 'Preview', tool: 'Curve', a: start } : { kind: 'Preview', tool: pd.tool, a: start, points: [start] },
  };
  return withDraw(base, pen, tMs);
}

/** Edit tool, first click: grab the handle (end, bend point, corner) of the shape under the cursor nearest to it. */
function grabHandle(mode: AppMode, local: Point, tMs: MonoMs): Transition {
  const ops = mode.draw.ink.operations;
  const pick = pickEdit(ops, local);
  if (pick === null) return same(mode);
  return withDraw(mode, {
    ink: mode.draw.ink,
    phase: { kind: 'Preview', tool: 'Edit', a: pick.handle.point,
      edit: { index: pick.index, handle: pick.handle.id, original: ops[pick.index]! } },
  }, tMs);
}

/** Edit tool, second click: put the grabbed handle at `local` as one undoable step and stay in Edit. */
function dropHandle(mode: AppMode, local: Point, tMs: MonoMs): Transition {
  const ph = mode.draw.phase;
  if (ph.kind !== 'Preview' || ph.edit === undefined) return same(mode);
  const armed: DrawState = { ink: mode.draw.ink, phase: { kind: 'Armed', tool: 'Edit' } };
  const { index, handle, original } = ph.edit;
  if (mode.draw.ink.operations[index] !== original) return withDraw(mode, armed, tMs); // the drawing changed meanwhile
  const out = editShapeOp(mode, index, moveHandle(original, handle, local));
  if (out.mode === mode) return withDraw(mode, armed, tMs);
  return withDraw(out.mode, { ink: out.mode.draw.ink, phase: armed.phase }, tMs);
}

function activate(mode: AppMode, target: TargetId, p: Point, tMs: MonoMs, onsetMs?: MonoMs): Transition {
  if (mode.overlay.kind === 'Shapes' && target !== CONTROL.stop && parseOverlayTarget(target)?.overlay !== 'Shapes') return same(mode);
  if (parseOverlayTarget(target) !== null) return activateCell(mode, target, tMs);
  if (target === 'canvas') {
    if (mode.draw.phase.kind === 'Armed' && mode.draw.phase.tool === 'EraseShape') {
      const idx = eraseTargetAt(mode.draw.ink.operations, toCanvas(mode, p), ERASE_HIT_TOLERANCE_PX);
      if (idx === null) return same(mode);
      const erased = eraseShapeOp(mode, idx);
      return withDraw(erased.mode, { ink: erased.mode.draw.ink, phase: MOVE_PHASE }, tMs);
    }
    if (mode.draw.phase.kind === 'Armed' && mode.draw.phase.tool === 'Edit') return grabHandle(mode, toCanvas(mode, p), tMs);
    if (mode.draw.phase.kind === 'Preview' && mode.draw.phase.tool === 'Edit') return dropHandle(mode, toCanvas(mode, p), tMs);
    if (mode.draw.phase.kind === 'Armed' && mode.draw.phase.tool === 'Fill') {
      return requestFill(mode, toCanvas(mode, p), tMs);
    }
    if (mode.draw.phase.kind === 'Armed' && isPathPen(mode.draw.phase.tool)) {
      return startPenDown(mode, mode.draw.phase.tool as 'Free' | 'ErasePen', p, tMs);
    }
    if (mode.draw.phase.kind === 'Armed' && mode.draw.phase.tool === 'Curve') return startPenDown(mode, 'Curve', p, tMs);
    if (mode.draw.phase.kind === 'Preview' && isPathPen(mode.draw.phase.tool)) return finishPath(mode, tMs, onsetMs, toCanvas(mode, p));
    return withDraw(mode, placeDraw(drawAtOnset(mode, onsetMs), toCanvas(mode, p), SHAPE_MIN_PX, canvasAxisX(mode), mode.layout.canvas), tMs);
  }
  // The guide toggle lives in the shell; it never changes the drawing (not even lifting the pen).
  if (target === CONTROL.help) return same(mode);
  // Debate v5: a control reached while the freehand pen is down lifts the pen first and keeps the stroke; only
  // Hủy (the Undo control during a draft) drops it.
  const ph = mode.draw.phase;
  if (target !== CONTROL.undo && ph.kind === 'Preview' && isPathPen(ph.tool)) {
    return chain(withDraw(mode, liftPen(mode.draw, canvasAxisX(mode)), tMs), (m) => activate(m, target, p, tMs, onsetMs));
  }
  const dock = parseDockTarget(target);
  if (dock !== null) {
    return 'colour' in dock
      ? withDraw(mode, selectDrawStyle(mode.draw, dock.colour), tMs)
      : withDraw(mode, selectDrawStyle(mode.draw, undefined, dock.widthPx), tMs);
  }
  switch (target) {
    case CONTROL.start: return start(mode, tMs);
    case CONTROL.line: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Line'), tMs);
    case CONTROL.move: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Move'), tMs);
    case CONTROL.circle: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Circle'), tMs);
    case CONTROL.rect: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Rect'), tMs);
    case CONTROL.free: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Free'), tMs);
    case CONTROL.fill: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Fill'), tMs);
    case CONTROL.edit: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Edit'), tMs);
    case CONTROL.eraseShape: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'EraseShape'), tMs);
    case CONTROL.erasePen: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'ErasePen'), tMs);
    case CONTROL.shapes: return openShapes(mode, tMs);
    case CONTROL.undo: return undoOrCancel(mode, tMs, onsetMs);
    case CONTROL.export: return exportInk(mode, tMs);
    case CONTROL.pause: return pause(mode, tMs);
    case CONTROL.recentre: return recentre(mode, tMs);
    case CONTROL.stop: return stop(mode, tMs);
    // Lock at the activation point (Codex v5 #5): the session's Tracking position is not updated every frame.
    case DAY2_CONTROL.clutch: return route(mode, 'CLUTCH', 'native', null, p, tMs);
    case DAY2_CONTROL.menu: return openMenu(mode, p);
    case DAY2_CONTROL.redo: return redoAction(mode);
    case DAY2_CONTROL.history: return same(openHistoryOp(mode));
    default: return same(mode); // unknown control: leave drawing unchanged (R9.11)
  }
}

/**
 * An eye click or dwell on a point (debate v5). Rest: only the Resume target acts. Held: the Lock target unlocks and
 * another control under the parked cursor is activated (Codex/agy v5 #1); a control is otherwise routed as PLACE.
 * With `onsetMs` it is ordered against spoken commands: an older one arriving later is dropped (Codex v5 #4).
 */
function placeByAction(mode: AppMode, p: Point, tMs: MonoMs, onsetMs?: MonoMs): Transition {
  if (onsetMs !== undefined && mode.lastCommandOnsetMs !== undefined && onsetMs < mode.lastCommandOnsetMs) return same(mode);
  const target = hitTest(p, mode.layout);
  let t: Transition;
  if (mode.availability === 'Rest') t = target === CONTROL.pause ? resume(mode, tMs) : same(mode);
  else if (mode.pointer.kind === 'Held' || mode.pointer.kind === 'Reanchor') {
    if (target === DAY2_CONTROL.clutch) t = route(mode, 'CLUTCH', 'native', null, p, tMs);
    else if (target !== null && target !== 'canvas' && target !== CONTROL.stop && mode.pointer.kind === 'Held') t = activate(mode, target, p, tMs, onsetMs);
    else t = same(mode);
  } else {
    const r = resolve(tableState(mode), 'PLACE', 'native', target);
    t = r.kind === 'activate' ? activate(mode, r.target, p, tMs, onsetMs) : applyResolution(mode, r, p, tMs);
  }
  return onsetMs !== undefined && t.mode !== mode ? { ...t, mode: { ...t.mode, lastCommandOnsetMs: onsetMs } } : t;
}

/** PLACE acts only on the target containing the position in the current layout (R8.1), through the table. */
function place(mode: AppMode, p: Point, tMs: MonoMs, source: CommandSource = 'native'): Transition {
  const target = hitTest(p, mode.layout);
  return route(mode, 'PLACE', source, target, p, tMs);
}

function nativeAction(mode: AppMode, a: UiAction, tMs: MonoMs): Transition {
  if (a.kind === 'load-project') {
    // Opening a local file must not require starting a camera or entering sound calibration.
    if (mode.screen !== 'Voice Studio') return chain(relayout(mode, 'Voice Studio', tMs), (m) => nativeAction(m, a, tMs));
    const draw: DrawState = { ink: a.draw.ink, phase: MOVE_PHASE };
    const next = withStudio({ ...mode, draw, overlay: { kind: 'None' } as const,
      penDown: undefined,
      lastCommandOnsetMs: tMs, draftEndedMs: tMs,
      pending: { ...(mode.pending.media ? { media: mode.pending.media } : {}),
        ...(mode.pending.profile ? { profile: mode.pending.profile } : {}) } },
    { history: historyFromOperations(draw.ink.operations), panel: null, consumed: [], reanchorFrom: null });
    return advanceContext(next, tMs, { ...mode.layout, previewSnap: null, revision: mode.layout.revision + 1 });
  }
  if (a.kind === 'set-shape-assist' || a.kind === 'set-suggestions' || a.kind === 'set-dot-grid') {
    const key = a.kind === 'set-shape-assist' ? 'shapeAssist' : a.kind === 'set-suggestions' ? 'suggestions' : 'dotGrid';
    return withDraw(mode, { ...mode.draw, ink: { ...mode.draw.ink, [key]: a.enabled } }, tMs);
  }
  if (a.kind === 'set-symmetry') return withDraw(mode, { ...mode.draw, ink: { ...mode.draw.ink, symmetry: a.enabled } }, tMs);
  if (mode.overlay.kind === 'Shapes' && !['place', 'stop', 'cancel', 'undo', 'back'].includes(a.kind)) return same(mode);
  switch (a.kind) {
    case 'start': return start(mode, tMs);
    case 'stop': return stop(mode, tMs);
    case 'pause': return pause(mode, tMs);
    case 'resume': return resume(mode, tMs);
    case 'recentre': return recentre(mode, tMs);
    case 'undo': return mode.overlay.kind === 'Shapes' ? same(closeOverlayOp(mode)) : undoOne(mode, tMs);
    case 'back': return back(mode, tMs, a.onsetMs);
    case 'shapes': return openShapes(mode, tMs);
    case 'export': return exportInk(mode, tMs);
    case 'cancel': return cancel(mode, tMs);
    case 'place': return placeByAction(mode, a.position, tMs, a.onsetMs);
    case 'menu': return openMenu(mode, a.position);
    case 'select-tool': return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, a.tool), tMs);
    case 'select-colour': return withDraw(mode, selectDrawStyle(mode.draw, a.colour), tMs);
    case 'select-width': return withDraw(mode, selectDrawStyle(mode.draw, undefined, a.widthPx), tMs);
    case 'set-input-mode':
      return a.mode === mode.inputMode ? same(mode) : advanceContext({ ...mode, inputMode: a.mode }, tMs);
    case 'clutch': return route(mode, 'CLUTCH', 'native', null, displayedPoint(mode), tMs);
    case 'redo': return redoAction(mode);
    case 'history': return same(openHistoryOp(mode));
    case 'back-to-mark': return same(backToMarkOp(mode, a.index, tMs).mode);
    case 'lift-pen': {
      const d = liftPen(mode.draw, canvasAxisX(mode));
      return d === mode.draw ? same(mode) : withDraw({ ...mode, draftEndedMs: tMs }, d, tMs);
    }
    case 'words-only': {
      // Words mode needs no sound profile: open Voice Studio and start the devices; the shell requests Recentre
      // once the face is live (app.ts, autoCentre), so the session's media flow is unchanged.
      const studio = mode.screen === 'Voice Studio' ? same(mode) : relayout(mode, 'Voice Studio', tMs);
      return chain(studio, (m) => start(m, tMs));
    }
  }
}

function command(mode: AppMode, e: CommandEvent, tMs: MonoMs): Transition {
  // Stale evidence: another context or layout revision never acts (R14.7).
  if (e.context !== mode.context || e.layoutRevision !== mode.layout.revision) return same(mode);
  if (mode.availability === 'stopped' || mode.screen !== 'Voice Studio') return same(mode);
  // Same id twice acts once: an id that acted is recorded with the result, before its effects are emitted.
  if (alreadyConsumed(mode, e.id)) return same(mode);
  // PLACE acts on the target under the latched position in the current layout (R8.1); CLUTCH locks there.
  const target = e.command === 'PLACE' ? hitTest(e.latchedPosition, mode.layout) : e.targetId;
  const t = route(mode, e.command, e.source, target, e.latchedPosition, tMs);
  if (t.mode === mode && t.effects.length === 0) return t; // "—": nothing changes, not even the id record
  // A command that advanced the context cannot recur: its context is now stale and drops it (R14.7).
  if (t.mode.context !== mode.context) return t;
  return { mode: consume(t.mode, e.id), effects: t.effects };
}

// ---- spoken commands (interaction v3 §2, §4) -------------------------------------------------------

const REFUSAL_TEXT: Record<string, string> = {
  empty: 'Did not hear clearly.',
  unknown: 'Not a command — ignored.',
  ambiguous: 'Ambiguous command',
  'missing-dimension': 'Missing dimension',
  'bad-number': 'Unclear number.',
};

function feedback(mode: AppMode, text: string, tone: 'ok' | 'info' | 'bad'): Transition {
  return { mode, effects: [{ type: 'voice-feedback', text, tone }] };
}

function withFeedback(t: Transition, text: string, tone: 'ok' | 'info' | 'bad'): Transition {
  if (t.effects.some((e) => e.type === 'voice-feedback' && e.text.startsWith('Auto-corrected to '))) return t;
  return { mode: t.mode, effects: [...t.effects, { type: 'voice-feedback', text, tone }] };
}

/**
 * Validated execution of one parsed utterance through the same operations as the toolbar. The parser never acts;
 * this function decides, using the latched position (Tracking) or the held point (Held). Every shape is one undo step.
 */
function spoken(mode: AppMode, c: SpokenCommand, tMs: MonoMs): Transition {
  if (mode.availability === 'stopped' || mode.screen !== 'Voice Studio') return same(mode);
  if (mode.inputMode !== 'Voice') return same(mode); // Voice-Rest: ASR results never act (R10.2)
  const heard = `“${c.text}”`;
  // A command that started before one that already acted is stale (slow ASR result vs. a newer wink): drop it.
  if (c.parse.ok && mode.lastCommandOnsetMs !== undefined && c.onsetMs < mode.lastCommandOnsetMs) {
    return feedback(mode, `${heard}: ignored (older than a newer command)`, 'info');
  }
  const t = spokenAct(mode, c, tMs, heard);
  return c.parse.ok && t.mode !== mode ? { ...t, mode: { ...t.mode, lastCommandOnsetMs: c.onsetMs } } : t;
}

/** Whether a bare spoken shape name (no size) names the displayed suggestion; circle and ellipse both name a round one. */
function namesSuggestion(intent: Extract<VoiceIntent, { kind: 'shape' }>, family: 'line' | 'circle' | 'ellipse' | 'rectangle'): boolean {
  const sized = Object.keys(intent).some((k) => k !== 'kind' && k !== 'shape');
  if (sized) return false;
  switch (intent.shape) {
    case 'line': return family === 'line';
    case 'circle': case 'ellipse': return family === 'circle' || family === 'ellipse';
    case 'rect': case 'square': return family === 'rectangle';
    default: return false;
  }
}

function spokenAct(mode: AppMode, c: SpokenCommand, tMs: MonoMs, heard: string): Transition {
  if (!c.parse.ok) {
    const base = REFUSAL_TEXT[c.parse.reason] ?? 'Not understood.';
    return c.parse.reason === 'unknown' || c.parse.reason === 'empty'
      ? same(mode) // normal conversation: stay silent, never act
      : feedback(mode, `${heard}: ${base}${c.parse.detail ? ` (${c.parse.detail})` : ''}`, 'bad');
  }
  const intent = c.parse.intent;
  // Owner 2026-12-04: while the pencil shows a suggestion, "ok" or the suggested shape's name accepts it (the same as
  // click), instead of starting a new shape at the cursor.
  const sph = mode.draw.phase;
  const suggested = sph.kind === 'Preview' && sph.tool === 'Free' ? sph.completion?.displayed ?? null : null;
  if (suggested !== null && mode.overlay.kind === 'None' && mode.availability !== 'Rest'
    && (intent.kind === 'modal-select' || (intent.kind === 'shape' && namesSuggestion(intent, suggested.family)))) {
    const live = mode.pointer.kind === 'Tracking' || mode.pointer.kind === 'Held';
    const at = mode.pointer.kind === 'Held' ? mode.pointer.position : c.latchedPosition;
    const t = finishPreview(mode, c, at, live, tMs, heard);
    return t.mode === mode ? t : withFeedback(t, `${heard}: suggestion accepted`, 'ok');
  }
  if (intent.kind === 'modal-select') return same(mode);
  if (mode.overlay.kind === 'Shapes' && !['cancel', 'place', 'shapes'].includes(intent.kind)) {
    return feedback(mode, `${heard}: choose a shape from the panel or say “cancel” to close`, 'info');
  }
  // In Rest only "resume" acts (debate v5): the recogniser stays on so the user can resume by voice.
  if (mode.availability === 'Rest' && intent.kind !== 'resume') return same(mode);
  const pointer = mode.pointer;
  const live = pointer.kind === 'Tracking' || pointer.kind === 'Held';
  const at = pointer.kind === 'Held' ? pointer.position : c.latchedPosition;
  switch (intent.kind) {
    case 'shapes': return withFeedback(openShapes(mode, tMs), `${heard}: aim at a shape and hold the click eye (or dwell)`, 'info');
    case 'undo': return withFeedback(undoOne(mode, tMs), `${heard}: undo`, 'ok');
    case 'redo': return withFeedback(redoAction(mode), `${heard}: redo`, 'ok');
    case 'cancel':
      if (mode.draw.phase.kind === 'Move' && mode.overlay.kind === 'None' && pointer.kind === 'Tracking'
        && correctionUndoPending(mode)) {
        return withFeedback(undoOne(mode, tMs), `${heard}: kept hand stroke`, 'ok');
      }
      // A short word that chatter can produce (agy v4 flows #7): by voice it only drops a draft, closes an overlay
      // or releases a lock; it never deletes a finished shape. "undo" stays the explicit undo.
      if (mode.draw.phase.kind === 'Move' && mode.overlay.kind === 'None' && pointer.kind === 'Tracking') {
        return feedback(mode, `${heard}: nothing to cancel (to delete the last shape, say “undo”)`, 'info');
      }
      return withFeedback(cancel(mode, tMs), `${heard}: cancel`, 'ok');
    case 'colour': {
      const value = colourValue(intent.colour);
      if (value === null) return feedback(mode, `${heard}: color not available`, 'bad');
      return withFeedback(withDraw(mode, selectDrawStyle(mode.draw, value), tMs), `${heard}: color changed`, 'ok');
    }
    case 'place': {
      if (mode.overlay.kind !== 'None') return at === null ? same(mode) : place(mode, at, tMs, 'voice');
      if (mode.draw.phase.kind === 'Preview') return finishPreview(mode, c, at, live, tMs, heard);
      if (!live || at === null) return feedback(mode, `${heard}: cursor not ready`, 'bad');
      const t = place(mode, at, tMs, 'voice');
      if (mode.draw.phase.kind === 'Armed' && (mode.draw.phase.tool === 'EraseShape' || mode.draw.phase.tool === 'Edit') && t.mode === mode) {
        return feedback(mode, `${heard}: no shape near cursor`, 'info');
      }
      return t;
    }
    case 'recentre':
      if (mode.pending.centre !== undefined) return same(mode);
      return withFeedback(recentre(mode, tMs), `${heard}: look at the center of the screen and hold still`, 'info');
    case 'width-thin':
    case 'width-medium':
    case 'width-thick':
    case 'width-extra': {
      const i = { 'width-thin': 0, 'width-medium': 1, 'width-thick': 2, 'width-extra': 3 }[intent.kind];
      const widthPx = INK_WIDTHS_PX[Math.min(i, INK_WIDTHS_PX.length - 1)]!;
      return withFeedback(withDraw(mode, selectDrawStyle(mode.draw, undefined, widthPx), tMs),
        `${heard}: width ${widthPx} px`, 'ok');
    }
    case 'rest':
      if (mode.availability === 'Rest') return same(mode);
      return withFeedback(pause(mode, tMs), `${heard}: resting — say “resume” or click Resume`, 'info');
    case 'resume':
      if (mode.availability !== 'Rest') return same(mode);
      return withFeedback(resume(mode, tMs), `${heard}: resumed`, 'ok');
    case 'freehand': {
      if (!live || at === null) return feedback(mode, `${heard}: cursor not ready`, 'bad');
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      if (hitTest(at, mode.layout) !== 'canvas') return feedback(mode, `${heard}: point at the canvas first`, 'bad');
      return withFeedback(startPenDown(mode, 'Free', at, tMs), `${heard}: pen down in 1 s — aim where to start`, 'info');
    }
    case 'move': {
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      const lifted = liftPen(mode.draw, canvasAxisX(mode));
      return withFeedback(withDraw(mode, selectTool(lifted, 'Move'), tMs), `${heard}: move (no drawing)`, 'ok');
    }
    case 'fill': {
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      const lifted = liftPen(mode.draw, canvasAxisX(mode));
      return withFeedback(
        withDraw(mode, selectTool(lifted, 'Fill'), tMs),
        `${heard}: fill — aim inside a closed region and hold the right eye or say “click”`,
        'info',
      );
    }
    case 'export':
      return withFeedback(exportInk(mode, tMs), `${heard}: export PNG`, 'ok');
    case 'edit': {
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      const lifted = liftPen(mode.draw, canvasAxisX(mode));
      return withFeedback(
        withDraw(mode, selectTool(lifted, 'Edit'), tMs),
        `${heard}: edit — click near a shape's end or bend point, move, click again`,
        'info',
      );
    }
    case 'erase-shape': {
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      const lifted = liftPen(mode.draw, canvasAxisX(mode));
      return withFeedback(
        withDraw(mode, selectTool(lifted, 'EraseShape'), tMs),
        `${heard}: erase shape — aim at a shape and hold the right eye or say “click”`,
        'info',
      );
    }
    case 'erase-pen': {
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      const lifted = liftPen(mode.draw, canvasAxisX(mode));
      if (!live || at === null || hitTest(at, mode.layout) !== 'canvas') {
        return withFeedback(
          withDraw(mode, selectTool(lifted, 'ErasePen'), tMs),
          `${heard}: eraser pen — point at the canvas and click to start erasing`,
          'info',
        );
      }
      return withFeedback(startPenDown(mode, 'ErasePen', at, tMs), `${heard}: eraser down in 1 s — aim where to start`, 'info');
    }
    case 'confirm':
      if (mode.draw.phase.kind !== 'Preview') return same(mode);
      return finishPreview(mode, c, at, live, tMs, heard);
    case 'hold':
    case 'release': {
      // CLUTCH is a toggle; the words are not: "hold" only holds, "release" only releases.
      const holding = pointer.kind === 'Held';
      if ((intent.kind === 'hold') === holding) return same(mode);
      // Lock at the latched cursor (the session's own Tracking position is not updated every frame).
      const t = route(mode, 'CLUTCH', 'voice', null, intent.kind === 'hold' ? at ?? displayedPoint(mode) : displayedPoint(mode), tMs);
      return withFeedback(t, intent.kind === 'hold'
        ? `${heard}: cursor locked — move head freely; say “release” to unlock`
        : `${heard}: hold head still for a moment to resume from the lock point`, 'info');
    }
    case 'shape': {
      if (!live || at === null) return feedback(mode, `${heard}: cursor not ready`, 'bad');
      if (mode.overlay.kind !== 'None') return feedback(mode, `${heard}: close menu first (say “cancel”)`, 'bad');
      if (hitTest(at, mode.layout) !== 'canvas') return feedback(mode, `${heard}: point at the canvas first`, 'bad');
      const centre = toCanvas(mode, at);
      const canvas = { width: mode.layout.canvas.width, height: mode.layout.canvas.height };
      const r = sizedShape(intent, centre, canvas, mode.draw.ink);
      if (r.kind === 'rejected') {
        const why = r.reason === 'too-small' ? `smaller than ${r.limitCm} cm`
          : r.reason === 'too-large' ? `larger than ${r.limitCm} cm` : 'center is outside the canvas';
        return feedback(mode, `${heard}: invalid size (${why})`, 'bad');
      }
      if (r.kind === 'arm') {
        // No size: start the two-point tool with A at the latched point; the next PLACE ("click") sets B.
        const armed = placeDraw({ ink: mode.draw.ink, phase: { kind: 'Armed', tool: r.tool } }, centre, SHAPE_MIN_PX, undefined, mode.layout.canvas);
        return withFeedback(withDraw(mode, armed, tMs), r.tool === 'Curve' ? `${heard}: choose the end point, then the bend point` : `${heard}: move head to the second point and say “click”`, 'info');
      }
      const drawn: DrawState = {
        ink: {
          ...mode.draw.ink,
          operations: commitWithSymmetry(mode.draw.ink.operations, r.op, mode.draw.ink.symmetry === true, canvasAxisX(mode)),
        },
        phase: MOVE_PHASE,
      };
      return withFeedback(withDraw(mode, drawn, tMs), `${heard}: drawn`, 'ok');
    }
    case 'symmetry-on':
    case 'symmetry-off': {
      const enabled = intent.kind === 'symmetry-on';
      return withFeedback(
        withDraw(mode, { ...mode.draw, ink: { ...mode.draw.ink, symmetry: enabled } }, tMs),
        enabled ? `${heard}: symmetry on` : `${heard}: symmetry off`,
        'ok',
      );
    }
    default:
      return feedback(mode, `${heard}: command not supported here`, 'info');
  }
}

/**
 * Finish the pending two-point shape or freehand stroke ("click", "done", wink). Goes straight to the draw model, not
 * through the command table, so it also works while the cursor is Held (Codex v4 #5) and never hits a control.
 * Freehand: points recorded after the command's onset (head moving while speaking) are cut (Codex v4 #3).
 */
function finishPreview(
  mode: AppMode, c: SpokenCommand, at: Point | null, live: boolean, tMs: MonoMs, heard: string,
): Transition {
  const ph = mode.draw.phase;
  if (ph.kind !== 'Preview') return same(mode);
  if (isPathPen(ph.tool)) {
    const result = finishPath(mode, tMs, c.onsetMs);
    if (result.mode === mode || result.effects.some((e) => e.type === 'voice-feedback')) return result;
    return withFeedback(result, ph.tool === 'ErasePen' ? `${heard}: erased stroke` : `${heard}: stroke finished`, 'ok');
  }
  if (!live || at === null) return feedback(mode, `${heard}: cursor not ready`, 'bad');
  if (hitTest(at, mode.layout) !== 'canvas') return feedback(mode, `${heard}: second point must be inside the canvas`, 'bad');
  if (ph.tool === 'Edit') return withFeedback(dropHandle(mode, toCanvas(mode, at), tMs), `${heard}: shape edited`, 'ok');
  const done = placeDraw(drawAtOnset(mode, c.onsetMs), toCanvas(mode, at), SHAPE_MIN_PX, canvasAxisX(mode), mode.layout.canvas);
  if (done === mode.draw) return feedback(mode, `${heard}: shape too small — move further and click again`, 'bad');
  return withDraw(mode, done, tMs);
}

/** Shared finish for mouse, eye, voice and dwell. Only exact onset geometry can be accepted. */
function finishPath(mode: AppMode, tMs: MonoMs, onsetMs?: number, endpoint?: Point): Transition {
  const ph = mode.draw.phase;
  if (ph.kind !== 'Preview' || !isPathPen(ph.tool)) return same(mode);
  const points = ph.points ?? [ph.a]; const times = ph.pointTimes;
  const keep = onsetMs !== undefined && times?.length === points.length
    ? points.filter((_, i) => i === 0 || times[i]! <= onsetMs) : points;
  const last = keep[keep.length - 1]!;
  const path = onsetMs === undefined && endpoint && (endpoint.x !== last.x || endpoint.y !== last.y) ? [...keep, endpoint] : keep;
  const raw = { tool: ph.tool, a: ph.a, b: path[path.length - 1]!, points: path,
    colour: mode.draw.ink.colour, widthPx: mode.draw.ink.widthPx };
  const completionOn = ph.tool === 'Free' && mode.draw.ink.shapeAssist !== false && mode.draw.ink.suggestions !== false;
  const shown = ph.completionHold && (onsetMs === undefined || ph.completionHold.onsetMs === onsetMs)
    ? ph.completionHold.candidate : Object.values(ph.completionHolds ?? {}).find((h) => h.onsetMs === onsetMs)?.candidate
      ?? candidateAt(ph.candidateHistory ?? [], onsetMs ?? tMs);
  const involved = completionOn && shown != null;
  const valid = shown != null && validateCandidateSnapshot(shown, raw, {
    width: mode.layout.canvas.width, height: mode.layout.canvas.height,
    boundaryContact: ph.boundaryTimes?.some((t) => t <= (onsetMs ?? tMs)),
  });
  const finishCandidate = involved ? valid ? shown!.operation : null : undefined;
  const trimmed: DrawState = { ink: mode.draw.ink, phase: { ...ph, points: path, pointTimes: undefined, finishCandidate } };
  const done = placeDraw(trimmed, raw.b, 0, canvasAxisX(mode));
  if (done === trimmed) return feedback(mode, 'Stroke too short — move and try again', 'bad');
  const result = withDraw(mode, done, tMs);
  return involved && !valid ? withFeedback(result, 'Suggestion at click start is no longer valid — kept hand stroke', 'info') : result;
}

function completionOptions(mode: AppMode, boundaryContact = false) {
  return { width: mode.layout.canvas.width, height: mode.layout.canvas.height,
    gridEnabled: mode.draw.ink.dotGrid === true, boundaryContact };
}

function clearCompletion(mode: AppMode, tMs: number): AppMode {
  const ph = mode.draw.phase;
  if (ph.kind === 'Move') return mode;
  if (ph.kind === 'Armed' || ph.tool !== 'Free') {
    if (ph.snap === undefined && ph.snapHistory === undefined) return mode;
    return { ...mode, draw: { ...mode.draw, phase: { ...ph, snap: undefined, snapHistory: undefined } } };
  }
  const clean = (ph.completion === undefined || (ph.completion.displayed === null && ph.completion.pending === null))
    && ph.completionHold === undefined && ph.completionHolds === undefined;
  if (clean) return mode;
  return { ...mode, draw: { ...mode.draw, phase: { ...ph, completion: EMPTY_CANDIDATE,
    completionHold: undefined, completionHolds: undefined, candidateHistory: [{ tMs, candidate: null }],
    evidenceStart: ph.points?.length ?? 1 } } };
}

function completionHold(mode: AppMode, e: Extract<AppEvent, { type: 'completion-hold' }>): Transition {
  const ph = mode.draw.phase;
  if (ph.kind !== 'Preview' || ph.tool !== 'Free' || mode.draw.ink.shapeAssist === false
    || mode.draw.ink.suggestions === false || mode.availability !== 'live' || mode.overlay.kind !== 'None'
    || mode.pointer.kind !== 'Tracking') return same(mode);
  const holds = { ...ph.completionHolds };
  if (e.onsetMs === null) {
    if (!holds[e.source]) return same(mode);
    delete holds[e.source];
  } else {
    if (e.source === 'eye' && (e.progress ?? 0) < GUIDES.eyeFreezeProgress) return same(mode);
    if (holds[e.source]?.onsetMs === e.onsetMs) return same(mode);
    holds[e.source] = { source: e.source, onsetMs: e.onsetMs, candidate: candidateAt(ph.candidateHistory ?? [], e.onsetMs) ?? null };
  }
  const hold = holds.dwell ?? holds.eye;
  const raw = { tool: ph.tool, a: ph.a, b: ph.points?.[ph.points.length - 1] ?? ph.a, points: ph.points,
    colour: mode.draw.ink.colour, widthPx: mode.draw.ink.widthPx };
  const displayed = hold ? hold.candidate && validateCandidateSnapshot(hold.candidate, raw,
    completionOptions(mode, (ph.boundaryTimes?.length ?? 0) > 0)) ? hold.candidate : null : ph.completion?.displayed ?? null;
  const changed = displayed !== ph.completion?.displayed;
  return same({ ...mode, draw: { ...mode.draw, phase: { ...ph,
    completion: { displayed, pending: null, sinceMs: e.tMs }, completionHolds: holds, completionHold: hold,
    candidateHistory: changed ? [...(ph.candidateHistory ?? []), { tMs: e.tMs, candidate: displayed }] : ph.candidateHistory } } });
}

/** Advance prediction before the distance gate so a held head can establish stability without adding samples. */
function strokePoint(mode: AppMode, p: Point, tMs: MonoMs, boundaryContact = false): Transition {
  if (mode.penDown != null) {
    if (mode.availability === 'stopped' || mode.availability === 'locked' || mode.availability === 'Rest') return same(mode);
    if (hitTest(p, mode.layout) !== 'canvas') return same(clearPenDown(mode));
    const updated: AppMode = { ...mode, penDown: { ...mode.penDown, cursor: toCanvas(mode, p) } };
    return tMs >= mode.penDown.dueMs ? commitPenDown(updated, tMs) : same(updated);
  }
  const ph = mode.draw.phase;
  if (ph.kind === 'Move') return same(mode);
  if (mode.availability === 'stopped' || mode.availability === 'locked' || mode.availability === 'Rest') return same(mode);
  if (hitTest(p, mode.layout) !== 'canvas') return same(mode);
  const q = toCanvas(mode, p);
  if (ph.kind === 'Armed' || !isPathPen(ph.tool)) {
    const snap = stepDrawSnap(ph, q, mode.draw.ink.operations, mode.draw.ink.shapeAssist !== false,
      { enabled: mode.draw.ink.dotGrid === true, width: mode.layout.canvas.width, height: mode.layout.canvas.height });
    const old = ph.snap?.target; const target = snap.target;
    const sameTarget = ph.snap !== undefined && (old === target || (old && target && old.kind === target.kind
      && old.point.x === target.point.x && old.point.y === target.point.y
      && (old.kind !== 'anchor' || (target.kind === 'anchor' && old.anchor.owner === target.anchor.owner
        && old.anchor.index === target.anchor.index))));
    return same({ ...mode, draw: { ...mode.draw, phase: { ...ph, snap,
      snapHistory: sameTarget ? ph.snapHistory : [...(ph.snapHistory ?? []), { tMs, snap }] } } });
  }
  const pts = ph.points ?? [ph.a]; const last = pts[pts.length - 1]!;
  const append = Math.hypot(q.x - last.x, q.y - last.y) >= 2;
  const points = append ? [...pts, q] : pts;
  const times = ph.pointTimes ?? pts.map(() => tMs);
  const pointTimes = append ? [...times, tMs] : times;
  const boundaryTimes = boundaryContact ? [...(ph.boundaryTimes ?? []), tMs] : ph.boundaryTimes;
  if (ph.tool !== 'Free' || mode.draw.ink.shapeAssist === false || mode.draw.ink.suggestions === false
    || mode.availability !== 'live' || mode.pointer.kind !== 'Tracking' || mode.overlay.kind !== 'None') {
    return append ? withDraw(mode, { ink: mode.draw.ink, phase: { ...ph, points, pointTimes, boundaryTimes } }, tMs) : same(mode);
  }
  const evidence = points;
  const fresh = points.length > (ph.evidenceStart ?? 0);
  const raw = { tool: ph.tool, a: evidence[0]!, b: evidence[evidence.length - 1]!, points: evidence,
    colour: mode.draw.ink.colour, widthPx: mode.draw.ink.widthPx };
  const options = completionOptions(mode, (boundaryTimes?.length ?? 0) > 0);
  const previous = ph.completion ?? EMPTY_CANDIDATE;
  const completion = stepCandidate(previous, !fresh || ph.completionHold ? null : !append && !boundaryContact
    ? previous.pending ?? previous.displayed : fitPartialStroke(raw, mode.draw.ink.operations, options), raw, tMs, options,
    ph.completionHold !== undefined);
  const changed = completion.displayed !== previous.displayed;
  const candidateHistory = changed ? [...(ph.candidateHistory ?? [{ tMs, candidate: null }]),
    { tMs, candidate: completion.displayed }] : ph.candidateHistory;
  // Display retracts immediately; the immutable onset snapshot is validated against the trimmed finish path.
  const hold = ph.completionHold;
  const completionHold = hold;
  return withDraw(mode, { ink: mode.draw.ink, phase: { ...ph, points, pointTimes, boundaryTimes,
    completion, candidateHistory, completionHold } }, tMs);
}

// ---- the closed transition ----------------------------------------------------------------------

function reduceTransition(mode: AppMode, e: AppEvent): Transition {
  const tMs = e.tMs;
  switch (e.type) {
    case 'command': return command(mode, e.value, tMs);
    case 'spoken': return spoken(mode, e.value, tMs);
    case 'stroke-point': return strokePoint(mode, e.point, tMs, e.boundaryContact);
    case 'completion-hold': return completionHold(mode, e);
    case 'clear-completion': return same(clearCompletion(mode, tMs));
    case 'lock-event': {
      const p = mode.pointer;
      if (p.kind !== 'Reanchor') return same(mode);
      const pointer: AppMode['pointer'] = e.event === 'reanchored'
        ? { kind: 'Tracking', position: { ...e.position }, offset: { x: 0, y: 0 } }
        : { kind: 'Held', position: { ...e.position } };
      return advanceContext(withStudio({ ...mode, pointer }, { reanchorFrom: null }), tMs);
    }
    case 'native-action': return nativeAction(mode, e.action, tMs);
    case 'availability': {
      if (e.tag.generation !== mode.generation || mode.availability === 'stopped') return same(mode);
      // A manual Pause is ended only by Resume (wink or dwell on Tiếp tục, "tiếp tục", the button): face events never
      // end it, so a flicker, a still head or a turned head that the tracker still reports cannot (Codex v5 #6).
      if (mode.availability === 'Rest' && mode.restKind === 'manual') return same(mode);
      if (e.state === mode.availability) return same(mode);
      if (e.state === 'Rest') {
        // v11 B: a lost face while a tool is armed or a stroke is open does not rest at once. Cursor frozen, stroke open.
        const armed = mode.screen === 'Voice Studio' && mode.draw.phase.kind !== 'Move' && mode.availability !== 'Rest';
        if (armed && mode.faceGraceUntilMs == null) {
          // Counted from the last valid face, not from this Rest event (which comes FACE_REST_MS later).
          const lostAt = e.lastFaceMs !== undefined && e.lastFaceMs <= tMs ? e.lastFaceMs : tMs;
          const until = (lostAt + FACE_GRACE_MS) as MonoMs;
          if (until <= tMs) return faceRest(mode, tMs);
          return { mode: { ...clearPenDown(mode), availability: 'locked', faceGraceUntilMs: until },
            effects: [{ type: 'schedule-timer', timer: 'face-grace', dueMs: until, tag: e.tag }] };
        }
        if (armed && mode.faceGraceUntilMs != null) return same(mode); // inside the grace; the timer ends it
        return faceRest(mode, tMs);
      }
      const graced = mode.faceGraceUntilMs != null && e.state !== 'live' ? mode : mode.faceGraceUntilMs != null ? { ...mode, faceGraceUntilMs: null } : mode;
      if (mode.faceGraceUntilMs != null && e.state !== 'live') return same(mode); // still lost: keep waiting inside the grace
      const nextMode = e.state !== 'live' ? clearPenDown(graced) : graced;
      // Face back after Rest (Codex v4 #1): a pointer parked in Rest (e.g. it was Held when the face was lost) would
      // otherwise stay there for good; resume tracking from where it stopped.
      if (nextMode.pointer.kind === 'Rest') {
        const p = nextMode.pointer;
        const at = p.position ?? { x: nextMode.layout.bounds.width / 2, y: nextMode.layout.bounds.height / 2 };
        return advanceContext({ ...nextMode, availability: e.state, restKind: undefined, pointer: { kind: 'Tracking', position: at, offset: { x: 0, y: 0 } } }, tMs);
      }
      return same({ ...nextMode, availability: e.state, restKind: undefined });
    }
    case 'layout-changed': {
      if (sameGeometry(e.layout, mode.layout)) return same(mode); // equal geometry is a no-op
      const layout: LayoutSnapshot = { ...e.layout, revision: Math.max(e.layout.revision, mode.layout.revision + 1) };
      return advanceContext(mode, tMs, layout);
    }
    case 'profile-result': {
      if (e.tag.generation !== mode.generation) return same(mode);
      if (mode.pending.profile !== undefined && !sameTag(mode.pending.profile, e.tag)) return same(mode);
      const m = withPending({ ...mode, profile: e.profile }, 'profile', null);
      const screen: Screen = e.profile === null ? 'Calibrate & Check' : 'Voice Studio';
      const t = relayout(m, screen, tMs);
      return t.mode.context === mode.context ? chain(t, (x) => advanceContext(x, tMs)) : t;
    }
    case 'timer-request': {
      if (e.tag.generation !== mode.generation || e.tag.context !== mode.context) return same(mode);
      return { mode, effects: [{ type: 'schedule-timer', timer: e.timer, dueMs: e.dueMs, tag: e.tag }] };
    }
    case 'timer': {
      if (e.tag.generation !== mode.generation || e.tag.context !== mode.context) return same(mode); // stale tag
      if (PIPELINE_TIMERS.has(e.timer)) return { mode, effects: [{ type: 'pipeline-timer', timer: e.timer, tag: e.tag, tMs }] };
      if (e.timer === 'centre-deadline' && sameTag(mode.pending.centre, e.tag)) return same(withPending(mode, 'centre', null));
      if (e.timer === 'face-grace') {
        if (mode.faceGraceUntilMs == null || tMs + 25 < mode.faceGraceUntilMs) return same(mode); // the face came back (or a stale timer)
        return faceRest(mode, tMs);
      }
      if (e.timer === 'pen-down' && sameTag(mode.pending.penDown, e.tag)) return commitPenDown(mode, tMs);
      return same(mode); // png-status: the shell hides "Saved"; nothing in the mode changes
    }
    case 'media-result': {
      if (!sameTag(mode.pending.media, e.tag)) {
        // Free a late open from an older request (R12.5).
        return e.result.ok && e.result.value === 'started' ? { mode, effects: [{ type: 'stop-media', tag: e.tag }] } : same(mode);
      }
      const m = withPending(mode, 'media', null);
      if (!e.result.ok) return same({ ...m, availability: 'stopped', pointer: { kind: 'Inactive' } });
      if (e.result.value !== 'started') return same({ ...m, availability: 'stopped', pointer: { kind: 'Inactive' } });
      // Started media make the pointer live: Tracking from the stage centre until the pipeline reports a position.
      const { width, height } = m.layout.bounds;
      const pointer: AppMode['pointer'] = m.pointer.kind === 'Inactive'
        ? { kind: 'Tracking', position: { x: width / 2, y: height / 2 }, offset: { x: 0, y: 0 } }
        : m.pointer;
      return same({ ...m, availability: 'waiting', pointer });
    }
    case 'centre-result': {
      if (!sameTag(mode.pending.centre, e.tag)) return same(mode);
      const m = withPending(mode, 'centre', null);
      if (!e.result.ok) return same(m);
      const pose = e.result.value;
      return chain({ mode: m, effects: [{ type: 'set-neutral', pose, tag: e.tag }] }, (x) => advanceContext(x, tMs));
    }
    case 'export-result': {
      if (!sameTag(mode.pending.export, e.tag)) return same(mode);
      const m = withPending(mode, 'export', null);
      if (!e.result.ok) return same(m);
      const tag: Tag = { ...e.tag, context: mode.context };
      return { mode: m, effects: [{ type: 'schedule-timer', timer: 'png-status', dueMs: at(tMs, PNG_SAVED_MS), tag }] };
    }
    case 'fill-result': {
      if (!sameTag(mode.pending.fill, e.tag)) return same(mode);
      const m = withPending(mode, 'fill', null);
      if (m.draw.phase.kind !== 'Armed' || m.draw.phase.tool !== 'Fill') {
        return same({ ...m, fillConfirm: undefined });
      }
      if (e.result.ok) {
        const op: DrawOperation = {
          tool: 'Fill',
          a: e.point,
          b: e.point,
          spans: e.result.spans,
          canvasSize: e.bounds,
          colour: e.colour,
          widthPx: e.widthPx,
        };
        const nextDraw: DrawState = {
          ink: { ...m.draw.ink, operations: [...m.draw.ink.operations, op] },
          phase: { kind: 'Armed', tool: 'Fill' },
        };
        return withFeedback(withDraw({ ...m, fillConfirm: undefined }, nextDraw, tMs), 'Filled region', 'ok');
      }
      if (e.result.reason === 'leak') {
        return feedback(
          {
            ...m,
            fillConfirm: {
              point: e.point,
              atMs: tMs,
              historyLength: m.draw.ink.operations.length,
              historyRevision: studioOf(m).history.revision,
              canvas: e.bounds,
              ...(e.region !== undefined ? { region: e.region } : {}),
            },
          },
          'This region is very large and may have a gap. Close the gap first, or click again within 4 s to fill the background.',
          'bad',
        );
      }
      if (e.result.reason === 'on-line') {
        return feedback({ ...m, fillConfirm: undefined }, 'Aim inside a region, not on a stroke.', 'bad');
      }
      return feedback({ ...m, fillConfirm: undefined }, 'Point inside the canvas.', 'bad');
    }
  }
}

/** Opening/closing the shape panel changes the actual pointing surface and invalidates pending evidence. */
export function transition(mode: AppMode, e: AppEvent): Transition {
  let result = reduceTransition(mode, e);
  const n = result.mode;
  const unavailable = n.availability !== 'live' || n.pointer.kind !== 'Tracking' || n.overlay.kind !== 'None';
  const settingsChanged = n.draw.ink.shapeAssist !== mode.draw.ink.shapeAssist
    || n.draw.ink.suggestions !== mode.draw.ink.suggestions || n.draw.ink.dotGrid !== mode.draw.ink.dotGrid;
  if ((unavailable && (n !== mode || e.type === 'stroke-point')) || settingsChanged || e.type === 'layout-changed') {
    result = { ...result, mode: clearCompletion(n, e.tMs) };
  }
  const fc = result.mode.fillConfirm;
  if (fc != null && (
    result.mode.draw.phase.kind !== 'Armed' || result.mode.draw.phase.tool !== 'Fill'
    || result.mode.draw.ink.operations.length !== fc.historyLength
    || studioOf(result.mode).history.revision !== fc.historyRevision
    || result.mode.layout.canvas.width !== fc.canvas.width
    || result.mode.layout.canvas.height !== fc.canvas.height
    || result.mode.availability === 'stopped' || result.mode.availability === 'Rest'
  )) {
    result = { ...result, mode: { ...result.mode, fillConfirm: undefined } };
  }
  const opened = mode.overlay.kind === 'Shapes';
  const next = result.mode;
  const isOpen = next.overlay.kind === 'Shapes';
  if (opened === isOpen && !(isOpen && e.type === 'layout-changed')) return result;
  const layout = layoutSnapshot(next.screen, next.layout.bounds, MIN_TARGET_PX, next.layout.revision + 1,
    isOpen ? null : previewPoint(next.draw, next.layout.canvas), PALETTE, next.overlay);
  if (opened === isOpen && sameGeometry(layout, next.layout)) return result;
  return chain(result, (m) => advanceContext(m, e.tMs, layout));
}

// ---- DOM-free session with one FIFO queue for reentrant dispatch ----------------------------------

export interface Session {
  dispatch(e: AppEvent): void;
  state(): AppMode;
  effects(listener: (e: AppEffect) => void): () => void;
}

export function createSession(stage: Bounds, hasProfile: boolean, profile: Profile | null = null): Session {
  let mode = initialMode(stage, profile, hasProfile ? 'Voice Studio' : 'Calibrate & Check');
  const listeners = new Set<(e: AppEffect) => void>();
  const queue: AppEvent[] = [];
  let draining = false;
  return {
    dispatch(e) {
      queue.push(e);
      if (draining) return;
      draining = true;
      try {
        for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
          const t = transition(mode, next);
          mode = t.mode;
          for (const fx of t.effects) for (const l of [...listeners]) l(fx);
        }
      } finally {
        draining = false;
        queue.length = 0;
      }
    },
    state: () => mode,
    effects(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
