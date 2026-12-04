// Session-level history and clutch bookkeeping (task 10.3, R9.8, R?-undo-history, R?-clutch). Pure, no DOM.
// The shape history (draw/model/history.ts) and the extra per-session facts the closed AppMode has no field for ride on an
// optional `studio` field: any AppMode is a StudioMode, object spreads in the reducer carry it along, and a missing or
// out-of-sync value is rebuilt from `draw.ink.operations` (the drawing stays the single visible truth).
// Native controls and voice commands call the same functions here.
import type { CandidateId, MonoMs } from '@vj/contracts';
import type { AppMode, DrawOperation, DrawState } from '../model/index.ts';
import {
  commit, confirmPanel, countAfter, editShape, historyFromOperations, lastRedoBatch, openPanel, operationsOf, redo, removeAt, setPanelN, undoBatch,
  undoOne,
} from '../draw/model/history.ts';
import type { HistoryPanel, HistoryState, RedoBatch } from '../draw/model/history.ts';

export interface StudioExtras {
  readonly history: HistoryState;
  /** The open History panel (n, revision); mirrors `overlay.kind === 'History'`. */
  readonly panel: HistoryPanel | null;
  /** Where the current Reanchor started (the vision Pointer type does not say). */
  readonly reanchorFrom: 'Held' | 'Rest' | null;
  /** Command ids already acted on in the current context (same id twice acts once). */
  readonly consumedContext: number;
  readonly consumed: readonly CandidateId[];
}

export type StudioMode = AppMode & Readonly<{ studio?: StudioExtras }>;

function inSync(h: HistoryState, ops: DrawState['ink']['operations']): boolean {
  if (h.entries.length !== ops.length) return false;
  for (let i = 0; i < ops.length; i++) if (h.entries[i]!.op !== ops[i]) return false;
  return true;
}

/** The studio facts of a mode, rebuilt from the drawing when absent or stale. */
export function studioOf(mode: StudioMode): StudioExtras {
  const s = mode.studio;
  const ops = mode.draw.ink.operations;
  if (s !== undefined && inSync(s.history, ops)) return s;
  return {
    history: historyFromOperations(ops),
    panel: null,
    reanchorFrom: s?.reanchorFrom ?? null,
    consumedContext: s?.consumedContext ?? mode.context,
    consumed: s?.consumed ?? [],
  };
}

export function withStudio<M extends StudioMode>(mode: M, patch: Partial<StudioExtras>): M {
  return { ...mode, studio: { ...studioOf(mode), ...patch } };
}

/** Replace the history and mirror it into the drawing's operations (A, tool and style untouched). */
export function withHistory<M extends StudioMode>(mode: M, history: HistoryState): M {
  const ink = { ...mode.draw.ink, operations: operationsOf(history) };
  const draw: DrawState = { ink, phase: mode.draw.phase };
  return { ...withStudio(mode, { history }), draw };
}

/**
 * Record a drawing change made by a draw operation: appended Operations (one, or a symmetry pair) are committed in
 * order (clears redo); anything else that changed the list is adopted as a fresh history.
 */
export function recordDraw(before: StudioMode, draw: DrawState): StudioExtras {
  const s = studioOf(before);
  const ops = draw.ink.operations;
  if (ops === before.draw.ink.operations) return s;
  const n = s.history.entries.length;
  if (ops.length > n && inSync(s.history, ops.slice(0, n))) {
    let next = s.history;
    for (let i = n; i < ops.length; i++) next = commit(next, ops[i]!);
    return { ...s, history: next, panel: null };
  }
  return { ...s, history: historyFromOperations(ops), panel: null };
}

// ---- undo / redo / panel operations (shared by native controls and commands) ----------------------

export type HistoryOutcome<M> = Readonly<{ mode: M; batch: RedoBatch | null }>;

/** A correction can be restored by voice cancel; an already raw stroke requires explicit Undo. */
export function correctionUndoPending(mode: StudioMode): boolean {
  const h = studioOf(mode).history;
  const last = h.entries[h.entries.length - 1];
  return last?.op.rawStroke !== undefined;
}

export function undoOneOp<M extends StudioMode>(mode: M, tMs: MonoMs): HistoryOutcome<M> {
  const h = studioOf(mode).history;
  const next = undoOne(h, tMs);
  return next === h ? { mode, batch: null } : { mode: withHistory(mode, next), batch: lastRedoBatch(next) };
}

export function redoOp<M extends StudioMode>(mode: M): HistoryOutcome<M> {
  const h = studioOf(mode).history;
  const batch = lastRedoBatch(h);
  const next = redo(h);
  return next === h ? { mode, batch: null } : { mode: withHistory(mode, next), batch };
}

/** Delete the shape at `index` (Tẩy hình) onto the redo stack so Redo restores it. */
export function eraseShapeOp<M extends StudioMode>(mode: M, index: number): HistoryOutcome<M> {
  const h = studioOf(mode).history;
  const next = removeAt(h, index);
  return next === h ? { mode, batch: null } : { mode: withHistory(mode, next), batch: lastRedoBatch(next) };
}

/** Edit tool: replace the shape at `index` by its reshaped copy (one undo step). */
export function editShapeOp<M extends StudioMode>(mode: M, index: number, op: DrawOperation): HistoryOutcome<M> {
  const h = studioOf(mode).history;
  const next = editShape(h, index, op);
  return next === h ? { mode, batch: null } : { mode: withHistory(mode, next), batch: lastRedoBatch(next) };
}

/**
 * History opens only from Move while Tracking (never with Held/Reanchor: a hold and an overlay never coexist), with no
 * overlay and at least one shape; N = 1 on the current revision.
 */
export function openHistoryOp<M extends StudioMode>(mode: M): M {
  if (mode.overlay.kind !== 'None' || mode.draw.phase.kind !== 'Move') return mode;
  if (mode.availability === 'stopped' || mode.availability === 'Rest' || mode.pointer.kind !== 'Tracking') return mode;
  const s = studioOf(mode);
  const panel = openPanel(s.history);
  if (panel === null) return mode;
  return { ...withStudio(mode, { panel }), overlay: { kind: 'History', selectedIndex: s.history.entries.length - panel.n } };
}

export function closeOverlayOp<M extends StudioMode>(mode: M): M {
  if (mode.overlay.kind === 'None') return mode;
  return { ...withStudio(mode, { panel: null }), overlay: { kind: 'None' } };
}

/** Change N in the open panel (clamped); the highlight follows, nothing is removed. */
export function setHistoryNOp<M extends StudioMode>(mode: M, n: number | 'all'): M {
  const s = studioOf(mode);
  if (mode.overlay.kind !== 'History' || s.panel === null) return mode;
  const panel = setPanelN(s.history, s.panel, n);
  if (panel === s.panel) return mode;
  return { ...withStudio(mode, { panel }), overlay: { kind: 'History', selectedIndex: s.history.entries.length - panel.n } };
}

/**
 * Confirm "undo N" once. A stale panel (history changed since it was previewed) is refreshed and needs a new
 * confirmation; a confirmed batch closes the panel and one redo restores it.
 */
export function confirmHistoryOp<M extends StudioMode>(mode: M): HistoryOutcome<M> {
  const s = studioOf(mode);
  if (mode.overlay.kind !== 'History' || s.panel === null) return { mode, batch: null };
  const c = confirmPanel(s.history, s.panel);
  if (c.kind === 'stale') {
    const m = { ...withStudio(mode, { panel: c.panel }), overlay: { kind: 'History', selectedIndex: s.history.entries.length - c.panel.n } } as M;
    return { mode: m, batch: null };
  }
  if (c.kind === 'nothing') return { mode, batch: null };
  const m = withHistory(mode, c.state);
  return { mode: { ...withStudio(m, { panel: null }), overlay: { kind: 'None' } }, batch: lastRedoBatch(c.state) };
}

/**
 * "Back to mark": remove every shape after `index` as one batch, confirmed once, only from the open History panel.
 * It acts only on the panel's revision (stale → refreshed, nothing removed); with History closed nothing happens.
 */
export function backToMarkOp<M extends StudioMode>(mode: M, index: number, tMs: MonoMs | null = null): HistoryOutcome<M> {
  if (mode.overlay.kind !== 'History') return { mode, batch: null };
  const s = studioOf(mode);
  const revision = s.panel?.revision ?? s.history.revision;
  if (revision !== s.history.revision) {
    const panel: HistoryPanel = { n: s.panel?.n ?? 1, revision: s.history.revision };
    return { mode: withStudio(mode, { panel }), batch: null };
  }
  const n = countAfter(s.history, index);
  const next = n === 1 ? undoOne(s.history, tMs) : undoBatch(s.history, n, revision);
  if (next === s.history) return { mode, batch: null };
  const m = withHistory(mode, next);
  return { mode: { ...withStudio(m, { panel: null }), overlay: { kind: 'None' } }, batch: lastRedoBatch(next) };
}

// ---- command bookkeeping ---------------------------------------------------------------------------

/** Whether a command id was already acted on in this context. */
export function alreadyConsumed(mode: StudioMode, id: CandidateId): boolean {
  const s = studioOf(mode);
  return s.consumedContext === mode.context && s.consumed.includes(id);
}

/** Record a command id; the list resets when the context advanced (stale-context commands never act anyway). */
export function consume<M extends StudioMode>(mode: M, id: CandidateId): M {
  const s = studioOf(mode);
  const consumed = s.consumedContext === mode.context ? [...s.consumed, id] : [id];
  return withStudio(mode, { consumed, consumedContext: mode.context });
}
