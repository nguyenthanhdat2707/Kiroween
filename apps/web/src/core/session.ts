// Session reducer (task 6.2): one closed `transition(mode, event)` plus a DOM-free FIFO session.
// R7.2–R7.4, R8.1, R8.5–R8.8, R12.5, R13.5, R13.9. Day-1 scope: Start/Stop/Pause/Recentre, PLACE routing,
// fixed Line/Undo/Export controls sharing the native operations. CLUTCH, redo and history arrive with 10.3.
import type { Bounds, CommandEvent, MonoMs, Point, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type {
  AppEffect, AppEvent, AppMode, DrawState, LayoutSnapshot, Profile, Screen, Tag, TimerKind, Transition, UiAction,
} from '../model/index.ts';
import { initialDrawState } from '../draw/model/state.ts';
import {
  discardPreview, placeDraw, selectDrawStyle, selectTool, undoDraw,
} from '../draw/model/operations.ts';
import { CONTROL, hitTest, layoutSnapshot, sameGeometry } from '../layout/index.ts';

const { MIN_TARGET_PX, SHAPE_MIN_PX, PNG_SAVED_MS } = CONSTANTS.ui;
const { RECENTRE_TIMEOUT_MS } = CONSTANTS.head;

/** Timers the pipeline owns; the session only forwards them back (stale tags dropped). */
const PIPELINE_TIMERS: ReadonlySet<TimerKind> = new Set<TimerKind>([
  'face-lock', 'face-rest', 'audio-stall', 'work-zone', 'fusion-deadline', 'latch-clear',
]);

const NONE: readonly AppEffect[] = Object.freeze([]);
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
    layout: layoutSnapshot(s, stage, MIN_TARGET_PX, 0, null),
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

/** Apply a new DrawState; a changed snap point (A) is a layout change and advances the context. */
function withDraw(mode: AppMode, draw: DrawState, tMs: MonoMs): Transition {
  if (draw === mode.draw) return same(mode);
  const next: AppMode = { ...mode, draw };
  const snap = previewPoint(draw, mode.layout.canvas);
  const old = mode.layout.previewSnap;
  const changed = snap === null || old === null ? snap !== old : snap.x !== old.x || snap.y !== old.y;
  if (!changed) return same(next);
  const layout: LayoutSnapshot = {
    ...mode.layout,
    revision: mode.layout.revision + 1,
    previewSnap: snap,
  };
  return advanceContext(next, tMs, layout);
}

function chain(t: Transition, f: (m: AppMode) => Transition): Transition {
  const n = f(t.mode);
  return { mode: n.mode, effects: t.effects.length === 0 ? n.effects : [...t.effects, ...n.effects] };
}

function relayout(mode: AppMode, screen: Screen, tMs: MonoMs): Transition {
  const draft = layoutSnapshot(screen, mode.layout.bounds, MIN_TARGET_PX, mode.layout.revision + 1, null);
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
  let m: AppMode = withPending({ ...mode, generation, availability: 'stopped', pointer: { kind: 'Inactive' } }, 'media', tag);
  m = withPending(m, 'centre', null);
  const stopped: Transition = { mode: m, effects: [{ type: 'stop-media', tag }] };
  return chain(chain(stopped, (x) => withDraw(x, discardPreview(x.draw), tMs)), (x) => advanceContext(x, tMs));
}

/** Pause enters Rest_State (R8.6): drop A, keep ink, cancel pending evidence. */
function pause(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability === 'stopped' || mode.availability === 'Rest') return same(mode);
  const t = withDraw({ ...mode, availability: 'Rest' }, discardPreview(mode.draw), tMs);
  return t.mode.context === mode.context ? chain(t, (x) => advanceContext(x, tMs)) : t;
}

function resume(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.availability !== 'Rest') return same(mode);
  return advanceContext({ ...mode, availability: 'waiting' }, tMs);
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

/** CANCEL: close the overlay, else discard the preview, else one Undo (R8.4 priority). */
function cancel(mode: AppMode, tMs: MonoMs): Transition {
  if (mode.overlay.kind !== 'None') return same({ ...mode, overlay: { kind: 'None' } });
  if (mode.draw.phase.kind === 'Preview') return withDraw(mode, discardPreview(mode.draw), tMs);
  return withDraw(mode, undoDraw(mode.draw), tMs);
}

/** Canvas-local coordinates of a stage point. */
function toCanvas(mode: AppMode, p: Point): Point {
  return { x: p.x - mode.layout.canvas.x, y: p.y - mode.layout.canvas.y };
}

function activate(mode: AppMode, target: TargetId, p: Point, tMs: MonoMs): Transition {
  switch (target) {
    case 'canvas':
      return withDraw(mode, placeDraw(mode.draw, toCanvas(mode, p), SHAPE_MIN_PX), tMs);
    case CONTROL.start: return start(mode, tMs);
    case CONTROL.line: return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, 'Line'), tMs);
    case CONTROL.undo: return withDraw(mode, undoDraw(mode.draw), tMs);
    case CONTROL.export: return exportInk(mode, tMs);
    case CONTROL.pause: return pause(mode, tMs);
    case CONTROL.recentre: return recentre(mode, tMs);
    case CONTROL.stop: return stop(mode, tMs);
    default: return same(mode); // unknown control: leave drawing unchanged (R9.11)
  }
}

/** PLACE acts only on the target containing the position in the current layout (R8.1). */
function place(mode: AppMode, p: Point, tMs: MonoMs): Transition {
  const target = hitTest(p, mode.layout);
  return target === null ? same(mode) : activate(mode, target, p, tMs);
}

function nativeAction(mode: AppMode, a: UiAction, tMs: MonoMs): Transition {
  switch (a.kind) {
    case 'start': return start(mode, tMs);
    case 'stop': return stop(mode, tMs);
    case 'pause': return pause(mode, tMs);
    case 'resume': return resume(mode, tMs);
    case 'recentre': return recentre(mode, tMs);
    case 'undo': return withDraw(mode, undoDraw(mode.draw), tMs);
    case 'export': return exportInk(mode, tMs);
    case 'cancel': return cancel(mode, tMs);
    case 'place': return place(mode, a.position, tMs);
    case 'menu':
      return mode.overlay.kind === 'None'
        ? same({ ...mode, overlay: { kind: 'Menu', anchor: { x: a.position.x, y: a.position.y } } })
        : same(mode);
    case 'select-tool': return withDraw({ ...mode, overlay: { kind: 'None' } }, selectTool(mode.draw, a.tool), tMs);
    case 'select-colour': return withDraw(mode, selectDrawStyle(mode.draw, a.colour), tMs);
    case 'select-width': return withDraw(mode, selectDrawStyle(mode.draw, undefined, a.widthPx), tMs);
    case 'set-input-mode':
      return a.mode === mode.inputMode ? same(mode) : advanceContext({ ...mode, inputMode: a.mode }, tMs);
    case 'clutch': case 'redo': case 'history': case 'back-to-mark':
      return same(mode); // task 10.3
  }
}

function command(mode: AppMode, e: CommandEvent, tMs: MonoMs): Transition {
  // Stale evidence: another context or layout revision never acts (R14.7).
  if (e.context !== mode.context || e.layoutRevision !== mode.layout.revision) return same(mode);
  if (mode.availability === 'stopped' || mode.screen !== 'Voice Studio') return same(mode);
  switch (e.command) {
    case 'PLACE': return place(mode, e.latchedPosition, tMs);
    case 'CANCEL': return cancel(mode, tMs);
    case 'CLUTCH': return same(mode); // task 10.3
  }
}

// ---- the closed transition ----------------------------------------------------------------------

export function transition(mode: AppMode, e: AppEvent): Transition {
  const tMs = e.tMs;
  switch (e.type) {
    case 'command': return command(mode, e.value, tMs);
    case 'native-action': return nativeAction(mode, e.action, tMs);
    case 'availability': {
      if (e.tag.generation !== mode.generation || mode.availability === 'stopped') return same(mode);
      if (e.state === mode.availability) return same(mode);
      if (e.state === 'Rest') return pause(mode, tMs);
      return same({ ...mode, availability: e.state });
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
      return same(mode); // png-status: the shell hides "Saved"; nothing in the mode changes
    }
    case 'media-result': {
      if (!sameTag(mode.pending.media, e.tag)) {
        // Free a late open from an older request (R12.5).
        return e.result.ok && e.result.value === 'started' ? { mode, effects: [{ type: 'stop-media', tag: e.tag }] } : same(mode);
      }
      const m = withPending(mode, 'media', null);
      if (!e.result.ok) return same({ ...m, availability: 'stopped', pointer: { kind: 'Inactive' } });
      return same({ ...m, availability: e.result.value === 'started' ? 'waiting' : 'stopped' });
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
  }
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
