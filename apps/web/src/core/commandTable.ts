// Command table (task 10.3, R8.1–R8.4, R9.6, R10.7, R?-command-table, R?-clutch, R?-undo-history). Pure, no DOM.
// credit: the cd command table and `route` sketch (kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md,
// "Bảng phân giải lệnh"), re-implemented as one total function: every row × `ah` (PLACE, voice), `ee` (CLUTCH),
// `oo` (CANCEL) and the silent open–close confirm (PLACE, mouth) has exactly one result.
import type { Command, TargetId } from '@vj/contracts';
import { SHAPE_TOOLS } from '../model/index.ts';
import type { ShapeTool, AppMode, InputMode } from '../model/index.ts';
import type { StudioMode } from './history.ts';

/** Pointer row of the table. Reanchor remembers where it started: cancel goes back there. */
export type PointerRow = 'Tracking' | 'Held' | 'ReanchorHeld' | 'ReanchorRest' | 'SafetyHold' | 'Rest' | 'Inactive';
export type DrawRow = 'Move' | 'Armed' | 'Preview';
export type OverlayRow = 'None' | 'Menu' | 'History' | 'Shapes';
export type CommandSource = 'voice' | 'mouth' | 'native';

export type TableState = Readonly<{ pointer: PointerRow; draw: DrawRow; overlay: OverlayRow; inputMode: InputMode }>;

export type Resolution =
  /** "—": state and ink unchanged. */
  | Readonly<{ kind: 'none'; why: NoneReason }>
  /** Confirm the latched target: a canvas point (A or B), a control, or an overlay cell. */
  | Readonly<{ kind: 'activate'; target: TargetId }>
  /** Tracking → Held at the latched point; Draw (A, Armed) kept. */
  | Readonly<{ kind: 'hold' }>
  /** Held → Reanchor(Held): wait for a stable pose, then resume from the held point. */
  | Readonly<{ kind: 'reanchor' }>
  /** Reanchor(Held) → Held. */
  | Readonly<{ kind: 'back-to-held' }>
  /** Native cancel in Reanchor(Rest) → Rest. */
  | Readonly<{ kind: 'back-to-rest' }>
  /** Close Menu or History; Draw and ink kept. */
  | Readonly<{ kind: 'close-overlay' }>
  /** Armed → Move, or Preview → Move dropping A. */
  | Readonly<{ kind: 'clear-draft' }>
  /** Move: undo the newest shape (blank canvas: nothing, "no shape yet"). */
  | Readonly<{ kind: 'undo-one' }>;

export type NoneReason =
  | 'ignored-source' | 'not-tracking' | 'no-target' | 'background-target' | 'empty-canvas'
  | 'overlay-open' | 'held' | 'reanchoring';

const NONE = (why: NoneReason): Resolution => ({ kind: 'none', why });

// ---- overlay cells (shared with the toolbar/overlay UI, task 10.4) --------------------------------

export const OVERLAY_PREFIX = Object.freeze({ menu: 'control:menu:', history: 'control:history:', shapes: 'control:shapes:' } as const);

/** Fixed toolbar controls added on Day 2 (the Day-1 ones live in layout CONTROL). */
export const DAY2_CONTROL = Object.freeze({
  clutch: 'control:clutch',
  menu: 'control:menu',
  redo: 'control:redo',
  history: 'control:history',
} as const satisfies Record<string, TargetId>);

export type OverlayCell =
  | Readonly<{ overlay: 'Shapes'; cell: 'close' }>
  | Readonly<{ overlay: 'Shapes'; cell: 'tool'; tool: ShapeTool }>
  | Readonly<{ overlay: 'Menu'; cell: 'close' | 'history' | 'export' | 'recentre' }>
  | Readonly<{ overlay: 'Menu'; cell: 'tool'; tool: 'Line' | 'Circle' | 'Move' }>
  | Readonly<{ overlay: 'Menu'; cell: 'colour'; colour: string }>
  | Readonly<{ overlay: 'Menu'; cell: 'width'; widthPx: number }>
  | Readonly<{ overlay: 'History'; cell: 'close' | 'confirm' | 'redo' | 'all' }>
  | Readonly<{ overlay: 'History'; cell: 'n'; n: number }>
  | Readonly<{ overlay: 'History'; cell: 'mark'; index: number }>;

export function overlayTarget(c: OverlayCell): TargetId {
  if (c.overlay === 'Shapes') return `${OVERLAY_PREFIX.shapes}${c.cell === 'close' ? 'close' : c.tool}`;
  if (c.overlay === 'Menu') {
    switch (c.cell) {
      case 'tool': return `${OVERLAY_PREFIX.menu}tool:${c.tool}`;
      case 'colour': return `${OVERLAY_PREFIX.menu}colour:${c.colour}`;
      case 'width': return `${OVERLAY_PREFIX.menu}width:${c.widthPx}`;
      default: return `${OVERLAY_PREFIX.menu}${c.cell}`;
    }
  }
  switch (c.cell) {
    case 'n': return `${OVERLAY_PREFIX.history}n:${c.n}`;
    case 'mark': return `${OVERLAY_PREFIX.history}mark:${c.index}`;
    default: return `${OVERLAY_PREFIX.history}${c.cell}`;
  }
}

const intOf = (s: string): number | null => (/^-?\d+$/.test(s) ? Number(s) : null);

/** Parse an overlay cell id; anything else is null. */
export function parseOverlayTarget(id: TargetId | null): OverlayCell | null {
  if (id === null) return null;
  if (id.startsWith(OVERLAY_PREFIX.shapes)) {
    const rest = id.slice(OVERLAY_PREFIX.shapes.length);
    if (rest === 'close') return { overlay: 'Shapes', cell: 'close' };
    const tool = SHAPE_TOOLS.find((t) => t === rest);
    return tool === undefined ? null : { overlay: 'Shapes', cell: 'tool', tool };
  }
  if (id.startsWith(OVERLAY_PREFIX.menu)) {
    const rest = id.slice(OVERLAY_PREFIX.menu.length);
    if (rest === 'close' || rest === 'history' || rest === 'export' || rest === 'recentre') {
      return { overlay: 'Menu', cell: rest };
    }
    const [k, v] = [rest.slice(0, rest.indexOf(':')), rest.slice(rest.indexOf(':') + 1)];
    if (k === 'tool' && (v === 'Line' || v === 'Circle' || v === 'Move')) return { overlay: 'Menu', cell: 'tool', tool: v };
    if (k === 'colour' && v.length > 0) return { overlay: 'Menu', cell: 'colour', colour: v };
    const w = intOf(v);
    if (k === 'width' && w !== null) return { overlay: 'Menu', cell: 'width', widthPx: w };
    return null;
  }
  if (id.startsWith(OVERLAY_PREFIX.history)) {
    const rest = id.slice(OVERLAY_PREFIX.history.length);
    if (rest === 'close' || rest === 'confirm' || rest === 'redo' || rest === 'all') return { overlay: 'History', cell: rest };
    const [k, v] = [rest.slice(0, rest.indexOf(':')), rest.slice(rest.indexOf(':') + 1)];
    const n = intOf(v);
    if (k === 'n' && n !== null) return { overlay: 'History', cell: 'n', n };
    if (k === 'mark' && n !== null) return { overlay: 'History', cell: 'mark', index: n };
    return null;
  }
  return null;
}

// ---- the table -----------------------------------------------------------------------------------

/** Voice ignores the silent confirm; Voice-Rest ignores the three voiced labels; native is always heard. */
function heard(mode: InputMode, source: CommandSource): boolean {
  if (source === 'native') return true;
  return mode === 'Voice' ? source === 'voice' : source === 'mouth';
}

/** Confirm (`ah`, silent open–close, PLACE on a control) in Tracking. */
function confirm(s: TableState, target: TargetId | null): Resolution {
  if (target === null) return NONE('no-target');
  if (s.overlay !== 'None') {
    if (s.overlay === 'Shapes' && target === 'control:stop-camera-mic') return { kind: 'activate', target };
    // Every background target is inert while an overlay is open; only that overlay's cells act.
    const cell = parseOverlayTarget(target);
    return cell !== null && cell.overlay === s.overlay ? { kind: 'activate', target } : NONE('background-target');
  }
  if (parseOverlayTarget(target) !== null) return NONE('background-target'); // a cell of a closed overlay
  if (target === 'canvas' && s.draw === 'Move') return NONE('empty-canvas'); // empty canvas in Move stays Move
  return { kind: 'activate', target };
}

// ---- table rows from a mode ----------------------------------------------------------------------

/** The pointer row: stopped is Inactive, Rest availability is Rest; Reanchor's origin comes from `studio.reanchorFrom`. */
export function pointerRow(mode: StudioMode): PointerRow {
  if (mode.availability === 'stopped') return 'Inactive';
  if (mode.availability === 'Rest') return 'Rest';
  switch (mode.pointer.kind) {
    case 'Tracking': return 'Tracking';
    case 'Held': return 'Held';
    case 'Reanchor': return mode.studio?.reanchorFrom === 'Rest' ? 'ReanchorRest' : 'ReanchorHeld';
    case 'SafetyHold': return 'SafetyHold';
    case 'Rest': return 'Rest';
    case 'Inactive': return 'Inactive';
  }
}

export function tableState(mode: StudioMode): TableState {
  return { pointer: pointerRow(mode), draw: mode.draw.phase.kind, overlay: mode.overlay.kind, inputMode: mode.inputMode };
}

/**
 * Resolve one fused (or native) command against the current rows (or a whole mode). Total: one result per cell.
 * `oo` layers: Reanchor(Held) → Held, Held → Reanchor, overlay, draft (Armed/Preview → Move), undo one.
 */
export function resolve(
  state: TableState | AppMode, command: Command, source: CommandSource, target: TargetId | null,
): Resolution {
  const s: TableState = 'layout' in state ? tableState(state) : state;
  if (!heard(s.inputMode, source)) return NONE('ignored-source');
  // A silent open–close is a confirm; it is only ever a PLACE.
  if (source === 'mouth' && command !== 'PLACE') return NONE('ignored-source');

  switch (s.pointer) {
    case 'ReanchorHeld':
      return command === 'CANCEL' ? { kind: 'back-to-held' } : NONE('reanchoring');
    case 'ReanchorRest':
      return command === 'CANCEL' && source === 'native' ? { kind: 'back-to-rest' } : NONE('not-tracking');
    case 'Held':
      // `ee`, `oo` and the silent confirm release toward Reanchor(Held); `ah` does nothing (A and history kept).
      if (command === 'CLUTCH' || command === 'CANCEL') return { kind: 'reanchor' };
      return source === 'mouth' ? { kind: 'reanchor' } : NONE('held');
    case 'SafetyHold': case 'Rest': case 'Inactive':
      return NONE('not-tracking');
    case 'Tracking':
      break;
  }

  switch (command) {
    case 'PLACE': return confirm(s, target);
    case 'CLUTCH': return s.overlay === 'None' ? { kind: 'hold' } : NONE('overlay-open');
    case 'CANCEL':
      if (s.overlay !== 'None') return { kind: 'close-overlay' };
      if (s.draw !== 'Move') return { kind: 'clear-draft' };
      return { kind: 'undo-one' };
  }
}
