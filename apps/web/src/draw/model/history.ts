// Shape history (task 9.1, R9.8, R?-undo-history): two stacks, one entry per COMPLETED shape. Pure: no DOM, no clock.
// credit: re-implements the H4 bench (docs/experiments/h4/history.js), which takes its ideas (no code copied) from
//  · Excalidraw packages/excalidraw/history.ts (MIT): undo stack + redo stack, a new change clears redo, ephemeral work never recorded;
//  · tldraw HistoryManager marks / bailToMark (idea only): "back to a mark" removes everything after one point in one step.
// The live entry list IS the undo stack (shapes are only ever added); an undo of n shapes pushes ONE batch on the redo
// stack so one redo restores exactly that batch with the same ids and z-order. Previews, menus, style changes, clutch
// and pointer moves are never recorded: the caller commits only a finished shape (cd findings, "Undo và feedback").
// The highlight (what the next undo would remove) is a view of the tail; it is never part of the operations the PNG gets.
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { DrawOperation } from '../../model/index.ts';

const { UNDO_CHAIN_MS, HISTORY_THUMBS } = CONSTANTS.feedback;

export type ShapeId = number;
/** `restoreAt`: set only on a shape removed by Tẩy hình, the z-order index Redo puts it back at (review v6 #2). */
export type HistoryEntry = Readonly<{ id: ShapeId; op: DrawOperation; restoreAt?: number; replaceId?: ShapeId }>;
export type RedoBatch = readonly HistoryEntry[];

export interface HistoryState {
  /** Committed shapes, oldest first: the undo stack and the drawing (z-order). */
  readonly entries: readonly HistoryEntry[];
  /** The same shapes as plain Operations (what the canvas renders and the PNG exports). */
  readonly operations: readonly DrawOperation[];
  /** Removed batches, newest last; each batch keeps the original order. */
  readonly redo: readonly RedoBatch[];
  /** Bumped by every change of `entries` or `redo`; a History panel confirms only against its own revision. */
  readonly revision: number;
  readonly nextId: ShapeId;
  /** After a single-step undo, the next `oo` until this time continues the chain (it never removes anything itself). */
  readonly chainUntilMs: MonoMs | null;
}

const clampInt = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Math.floor(v)));

const opsOf = (entries: readonly HistoryEntry[]): readonly DrawOperation[] => entries.map((e) => e.op);

/** A blank history: no shapes, nothing to redo. */
export function createHistory(): HistoryState {
  return { entries: [], operations: [], redo: [], revision: 0, nextId: 1, chainUntilMs: null };
}

/** A history whose entries are `ops` (oldest first), with fresh ids and an empty redo stack. */
export function historyFromOperations(ops: readonly DrawOperation[]): HistoryState {
  const entries = ops.map((op, i): HistoryEntry => ({ id: i + 1, op }));
  return { entries, operations: opsOf(entries), redo: [], revision: 0, nextId: entries.length + 1, chainUntilMs: null };
}

/** The drawing as Operations (what the canvas renders and the PNG exports: never a highlight). */
export function operationsOf(h: HistoryState): readonly DrawOperation[] {
  return h.operations;
}

/** A finished shape gets an id and clears redo (a new branch of history); the chain ends. */
export function commit(h: HistoryState, op: DrawOperation): HistoryState {
  const entries = [...h.entries, { id: h.nextId, op }];
  return {
    entries,
    operations: opsOf(entries),
    redo: [],
    revision: h.revision + 1,
    nextId: h.nextId + 1,
    chainUntilMs: null,
  };
}

/**
 * Edit tool: the shape at `index` is replaced by its reshaped copy, which goes on top (z-order end) and remembers the
 * original, so one undo puts the original back at its own place. A new change clears redo.
 */
export function editShape(h: HistoryState, index: number, op: DrawOperation): HistoryState {
  const original = h.entries[index];
  if (original === undefined) return h;
  const moved: DrawOperation = { ...op, editFrom: { index, id: original.id, op: original.op } };
  const entries = [...h.entries.slice(0, index), ...h.entries.slice(index + 1), { id: h.nextId, op: moved }];
  return { entries, operations: opsOf(entries), redo: [], revision: h.revision + 1, nextId: h.nextId + 1, chainUntilMs: null };
}

/** Put back the originals of reshaped copies being removed (newest first), each at its own z-order index. */
function restoreEdited(kept: readonly HistoryEntry[], removed: readonly HistoryEntry[]): readonly HistoryEntry[] {
  let out = kept;
  for (let i = removed.length - 1; i >= 0; i--) {
    const from = removed[i]!.op.editFrom;
    if (from === undefined || out.some((e) => e.id === from.id)) continue;
    const at = Math.min(from.index, out.length);
    out = [...out.slice(0, at), { id: from.id, op: from.op }, ...out.slice(at)];
  }
  return out;
}

/**
 * Remove the newest `n` shapes as one batch (clamped to what exists). A stale `revision` (the caller previewed an
 * older history) changes nothing. Undo on a blank canvas changes nothing. A single-step undo at `tMs` opens the chain.
 */
export function undoBatch(h: HistoryState, n: number, revision: number, tMs: MonoMs | null = null): HistoryState {
  if (revision !== h.revision) return h;
  const k = clampInt(n, 0, h.entries.length);
  if (k === 0) return h;
  const cut = h.entries.length - k;
  const batch = h.entries.slice(cut);
  const entries = restoreEdited(h.entries.slice(0, cut), batch);
  const chainUntilMs = k === 1 && tMs !== null ? (tMs + UNDO_CHAIN_MS) as MonoMs : null;
  return { ...h, entries, operations: opsOf(entries), redo: [...h.redo, batch], revision: h.revision + 1, chainUntilMs };
}

/** One step: undo the newest shape (or symmetry pair) against the current revision. */
export function undoOne(h: HistoryState, tMs: MonoMs | null = null): HistoryState {
  const len = h.entries.length;
  const last = h.entries[len - 1];
  if (last === undefined) return h;
  const prev = len >= 2 ? h.entries[len - 2] : undefined;
  const paired = last.op.pairId !== undefined && prev?.op.pairId === last.op.pairId;
  if (paired && (last.op.rawStroke !== undefined || prev.op.rawStroke !== undefined)) {
    const entries = [
      ...h.entries.slice(0, -2),
      { id: prev.id, op: prev.op.rawStroke ?? prev.op },
      { id: last.id, op: last.op.rawStroke ?? last.op },
    ];
    return {
      ...h,
      entries,
      operations: opsOf(entries),
      redo: [...h.redo, [{ ...prev, replaceId: prev.id }, { ...last, replaceId: last.id }]],
      revision: h.revision + 1,
      chainUntilMs: null,
    };
  }
  if (last.op.rawStroke) {
    const entries = [...h.entries.slice(0, -1), { id: last.id, op: last.op.rawStroke }];
    return { ...h, entries, operations: opsOf(entries),
      redo: [...h.redo, [{ ...last, replaceId: last.id }]], revision: h.revision + 1, chainUntilMs: null };
  }
  return undoBatch(h, paired ? 2 : 1, h.revision, tMs);
}

/** Remove the shape at `index` (Tẩy hình) and push it onto `redo` as one step so Redo restores it. */
export function removeAt(h: HistoryState, index: number): HistoryState {
  if (index < 0 || index >= h.entries.length) return h;
  const entry = h.entries[index]!;
  const entries = [...h.entries.slice(0, index), ...h.entries.slice(index + 1)];
  return { ...h, entries, operations: opsOf(entries), redo: [...h.redo, [{ ...entry, restoreAt: index }]], revision: h.revision + 1, chainUntilMs: null };
}

/** Restore the last removed batch at the end, same ids and order; nothing to redo changes nothing. */
export function redo(h: HistoryState): HistoryState {
  const batch = h.redo[h.redo.length - 1];
  if (batch === undefined) return h;
  // Restore assisted shapes (single or symmetry pair) in place when undoing restored their raw strokes.
  if (batch.length > 0 && batch.every((item) => item.replaceId !== undefined)) {
    const byId = new Map(batch.map((item) => [item.replaceId!, item]));
    if ([...byId.keys()].some((id) => !h.entries.some((e) => e.id === id))) return h;
    const entries = h.entries.map((e) => {
      const rep = byId.get(e.id);
      return rep ? { id: rep.id, op: rep.op } : e;
    });
    return { ...h, entries, operations: opsOf(entries), redo: h.redo.slice(0, -1), revision: h.revision + 1, chainUntilMs: null };
  }
  // A shape erased by Tẩy hình goes back to its own place in the z-order, not on top of newer shapes or erasers.
  const one = batch.length === 1 ? batch[0]! : null;
  const entries = one !== null && one.restoreAt !== undefined
    ? [...h.entries.slice(0, Math.min(one.restoreAt, h.entries.length)), { id: one.id, op: one.op },
      ...h.entries.slice(Math.min(one.restoreAt, h.entries.length))]
    : [...h.entries.filter((e) => !batch.some((b) => b.op.editFrom?.id === e.id)), ...batch];
  return { ...h, entries, operations: opsOf(entries), redo: h.redo.slice(0, -1), revision: h.revision + 1, chainUntilMs: null };
}

/** The batch the last undo pushed (what one redo restores), or null. */
export function lastRedoBatch(h: HistoryState): RedoBatch | null {
  return h.redo[h.redo.length - 1] ?? null;
}

export const canUndo = (h: HistoryState): boolean => h.entries.length > 0;
export const canRedo = (h: HistoryState): boolean => h.redo.length > 0;
/** Size of the batch the next redo restores. */
export const redoSize = (h: HistoryState): number => h.redo[h.redo.length - 1]?.length ?? 0;

/** The `n` newest shapes without removing them (what an undo of n would take away). */
export function tail(h: HistoryState, n: number): readonly HistoryEntry[] {
  return h.entries.slice(h.entries.length - clampInt(n, 0, h.entries.length));
}

/** "Back to mark": how many shapes lie after the shape at `index` (−1 = everything). */
export function countAfter(h: HistoryState, index: number): number {
  return clampInt(h.entries.length - 1 - index, 0, h.entries.length);
}

/** Whether a single-step undo chain is still open at `tMs`. */
export function chainActive(h: HistoryState, tMs: MonoMs): boolean {
  return h.chainUntilMs !== null && h.entries.length > 0 && tMs < h.chainUntilMs;
}

/** Remaining chain fraction in [0, 1] for the countdown bar (0 when no chain). */
export function chainRemaining(h: HistoryState, tMs: MonoMs): number {
  if (!chainActive(h, tMs) || h.chainUntilMs === null) return 0;
  return Math.min(1, (h.chainUntilMs - tMs) / UNDO_CHAIN_MS);
}

// ---- History panel (confirm-once batch undo) and strip --------------------------------------------

/** An open History panel: how many newest shapes the confirmed undo removes, and the revision it previewed. */
export type HistoryPanel = Readonly<{ n: number; revision: number }>;

/** Open on the current revision with N = 1; nothing to undo opens nothing. */
export function openPanel(h: HistoryState): HistoryPanel | null {
  return h.entries.length === 0 ? null : { n: 1, revision: h.revision };
}

/** Change N, clamped to [1, undoable]. `'all'` selects every shape. */
export function setPanelN(h: HistoryState, p: HistoryPanel, n: number | 'all'): HistoryPanel {
  const max = Math.max(1, h.entries.length);
  const next = n === 'all' ? max : clampInt(n, 1, max);
  return next === p.n ? p : { n: next, revision: p.revision };
}

export type PanelConfirm =
  | Readonly<{ kind: 'undone'; state: HistoryState }>
  | Readonly<{ kind: 'stale'; panel: HistoryPanel }>
  | Readonly<{ kind: 'nothing' }>;

/** Confirm "undo N": acts only on the previewed revision; a stale panel is refreshed and needs a new confirmation. */
export function confirmPanel(h: HistoryState, p: HistoryPanel): PanelConfirm {
  if (p.revision !== h.revision) {
    return { kind: 'stale', panel: { n: clampInt(p.n, 1, Math.max(1, h.entries.length)), revision: h.revision } };
  }
  const state = p.n === 1 ? undoOne(h) : undoBatch(h, p.n, p.revision);
  return state === h ? { kind: 'nothing' } : { kind: 'undone', state };
}

export type StripChip = Readonly<{ id: ShapeId; index: number; tool: DrawOperation['tool']; next: boolean }>;
export type HistoryStrip = Readonly<{ chips: readonly StripChip[]; hiddenOlder: number; total: number; redoSize: number }>;

/** The strip: the `HISTORY_THUMBS` newest shapes (oldest first), `next` marks the one Undo 1 removes. */
export function stripModel(h: HistoryState, thumbs: number = HISTORY_THUMBS): HistoryStrip {
  const total = h.entries.length;
  const first = Math.max(0, total - Math.max(0, Math.floor(thumbs)));
  const chips = h.entries.slice(first).map((e, k): StripChip => ({
    id: e.id, index: first + k, tool: e.op.tool, next: first + k === total - 1,
  }));
  return { chips, hiddenOlder: first, total, redoSize: redoSize(h) };
}

/** Ids drawn highlighted (dashed, overlay canvas only): the panel's N, or one during a chain or hover. */
export function highlightIds(h: HistoryState, n: number): readonly ShapeId[] {
  return tail(h, n).map((e) => e.id);
}
