// R25: editable drawing documents. No capture, calibration or session data is persisted here.
import type { Point } from '@vj/contracts';
import { STAMP_TOOLS, type DrawOperation, type DrawState, type VoiceDrawState } from '../model/index.ts';
import type { StorageLike } from './store.ts';

// Mirrors INK_COLOURS / INK_WIDTHS_PX in draw/model/state.ts. storage/ may only import model/ (imports.test.ts),
// so the presets are repeated here; update both together.
const PRESET_COLOURS: readonly string[] = ['#EA580C', '#7C3AED', '#16A34A', '#1B1B1F', '#DC2626', '#2563EB', '#CA8A04', '#DB2777'];
const PRESET_WIDTHS_PX: readonly number[] = [3, 8, 16, 32];
const isPresetColour = (colour: string): boolean => PRESET_COLOURS.includes(colour);
const isPresetWidth = (widthPx: number): boolean => PRESET_WIDTHS_PX.includes(widthPx);

export interface ProjectDocument {
  format: 'ghostbrush';
  version: 1;
  canvas: { width: number; height: number };
  draw: { ink: VoiceDrawState };
}
export type ProjectParseResult = { ok: true; project: ProjectDocument } | { ok: false; error: string };
export const PROJECT_KEY = 'ghostbrush.project';
export const RECOVERY_KEY = 'ghostbrush.project.previous';
// Engineer-proposed resource guards, not measurements of the owner's device.
export const PROJECT_LIMITS = Object.freeze({ maxBytes: 10485760, maxOperations: 10000, maxPoints: 200000, maxRawDepth: 1 });
export const AUTOSAVE_DEBOUNCE_MS = 500;
export type ProjectStorageReason = 'unavailable' | 'denied' | 'quota' | 'unreadable' | 'invalid';
export class ProjectStorageError extends Error {
  readonly reason: ProjectStorageReason;
  constructor(reason: ProjectStorageReason, detail?: string) {
    super(detail ? `${reason}: ${detail}` : reason);
    this.name = 'ProjectStorageError';
    this.reason = reason;
  }
}
export interface ProjectStore {
  load(): ProjectDocument | null;
  save(p: ProjectDocument): void;
  recover(p: ProjectDocument): void;
  previous(): ProjectDocument | null;
  discardUnreadable(): void;
}

const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const tools: ReadonlySet<string> = new Set(['Line', 'Circle', 'Rect', 'Square', 'Free', 'ErasePen', 'Fill', 'Curve', ...STAMP_TOOLS]);
const opKeys = new Set([
  'tool', 'a', 'b', 'control', 'points', 'vertices', 'spans', 'canvasSize',
  'rawStroke', 'assistName', 'flipX', 'pairId', 'colour', 'widthPx',
]);
function fail(path: string, reason: string): never { throw new Error(`${path}: ${reason}`); }

/** Total parser: construct a fresh allowlisted document only after all geometry is validated. */
export function parseProject(json: string): ProjectParseResult {
  try {
    if (json.length > PROJECT_LIMITS.maxBytes || new TextEncoder().encode(json).byteLength > PROJECT_LIMITS.maxBytes) {
      return { ok: false, error: 'bytes: project exceeds 10 MiB' };
    }
    let root: unknown;
    try { root = JSON.parse(json); } catch { return { ok: false, error: 'JSON: invalid project document' }; }
    if (!record(root)) return { ok: false, error: 'project: expected an object' };
    if (root.format !== 'ghostbrush') return { ok: false, error: 'format: expected ghostbrush' };
    if (root.version !== 1) return { ok: false, error: 'version: only version 1 is supported' };
    const canvas = root.canvas;
    if (!record(canvas) || !finite(canvas.width) || canvas.width <= 0 || !finite(canvas.height) || canvas.height <= 0) {
      return { ok: false, error: 'canvas: expected finite positive width and height' };
    }
    if (!record(root.draw) || !record(root.draw.ink)) return { ok: false, error: 'draw.ink: expected drawing content' };
    const ink = root.draw.ink;
    if (typeof ink.colour !== 'string' || !isPresetColour(ink.colour)) fail('draw.ink.colour', 'unknown colour');
    if (!finite(ink.widthPx) || !isPresetWidth(ink.widthPx)) fail('draw.ink.widthPx', 'unknown width');
    if (!Array.isArray(ink.operations)) fail('draw.ink.operations', 'expected an array');
    for (const flag of ['shapeAssist', 'symmetry']) {
      if (ink[flag] !== undefined && typeof ink[flag] !== 'boolean') fail(`draw.ink.${flag}`, 'expected a boolean');
    }
    let operationCount = 0;
    let pointCount = 0;
    const point = (v: unknown, path: string): Point => {
      if (++pointCount > PROJECT_LIMITS.maxPoints) fail(`${path} points`, 'point limit exceeded');
      if (!record(v)) fail(path, 'expected a point');
      if (!finite(v.x)) fail(`${path}.x`, 'expected a finite number');
      if (!finite(v.y)) fail(`${path}.y`, 'expected a finite number');
      return { x: v.x, y: v.y };
    };
    const operation = (v: unknown, path: string, depth: number): DrawOperation => {
      if (++operationCount > PROJECT_LIMITS.maxOperations) fail('draw.ink.operations', 'operation limit exceeded');
      if (!record(v)) fail(path, 'expected an operation');
      for (const key of Object.keys(v)) if (!opKeys.has(key)) fail(`${path}.${key}`, 'unknown operation field');
      if (typeof v.tool !== 'string' || !tools.has(v.tool)) fail(`${path}.tool`, 'unsupported tool');
      if (typeof v.colour !== 'string' || !isPresetColour(v.colour)) fail(`${path}.colour`, 'unknown colour');
      if (!finite(v.widthPx) || !isPresetWidth(v.widthPx)
        || (v.tool === 'ErasePen' && v.widthPx !== 16 && v.widthPx !== 32)) fail(`${path}.widthPx`, 'unknown width');
      const op: DrawOperation = {
        tool: v.tool as DrawOperation['tool'], a: point(v.a, `${path}.a`), b: point(v.b, `${path}.b`),
        colour: v.colour, widthPx: v.widthPx,
      };
      const extras: { control?: Point; points?: Point[]; vertices?: Point[]; spans?: number[];
        canvasSize?: { width: number; height: number }; rawStroke?: DrawOperation;
        assistName?: string; flipX?: boolean; pairId?: number } = {};
      if (v.tool === 'Curve' || v.control !== undefined) extras.control = point(v.control, `${path}.control`);
      for (const key of ['points', 'vertices'] as const) {
        const required = key === 'points' && (v.tool === 'Free' || v.tool === 'ErasePen');
        if (!required && v[key] === undefined) continue;
        const list = v[key];
        if (!Array.isArray(list) || list.length < 3) fail(`${path}.${key}`, 'expected at least three points');
        if (list.length + pointCount > PROJECT_LIMITS.maxPoints) fail(`${path}.${key}`, 'point limit exceeded');
        extras[key] = list.map((p: unknown, i: number) => point(p, `${path}.${key}[${i}]`));
      }
      if (v.tool === 'Fill' || v.spans !== undefined) {
        const spans = v.spans;
        if (!Array.isArray(spans) || spans.length % 3 !== 0) fail(`${path}.spans`, 'expected flat triples [y, x0, x1]');
        const clean: number[] = [];
        for (let i = 0; i < spans.length; i += 3) {
          const y = spans[i]; const x0 = spans[i + 1]; const x1 = spans[i + 2];
          if (!finite(y) || !Number.isSafeInteger(y) || y < 0
            || !finite(x0) || !Number.isSafeInteger(x0) || x0 < 0
            || !finite(x1) || !Number.isSafeInteger(x1) || x1 < x0) {
            fail(`${path}.spans`, 'expected non-negative integer triples [y, x0, x1] with x0 <= x1');
          }
          clean.push(y, x0, x1);
        }
        extras.spans = clean;
      }
      if (v.tool === 'Fill' || v.canvasSize !== undefined) {
        const cs = v.canvasSize;
        if (!record(cs) || !finite(cs.width) || cs.width <= 0 || !finite(cs.height) || cs.height <= 0) {
          fail(`${path}.canvasSize`, 'expected finite positive width and height');
        }
        extras.canvasSize = { width: cs.width, height: cs.height };
      }
      if (v.rawStroke !== undefined) {
        if (depth >= PROJECT_LIMITS.maxRawDepth) fail(`${path}.rawStroke`, 'nesting limit exceeded');
        extras.rawStroke = operation(v.rawStroke, `${path}.rawStroke`, depth + 1);
      }
      if (v.assistName !== undefined) {
        if (typeof v.assistName !== 'string') fail(`${path}.assistName`, 'expected text');
        extras.assistName = v.assistName;
      }
      if (v.flipX !== undefined) {
        if (typeof v.flipX !== 'boolean') fail(`${path}.flipX`, 'expected a boolean');
        extras.flipX = v.flipX;
      }
      if (v.pairId !== undefined) {
        if (!finite(v.pairId) || !Number.isSafeInteger(v.pairId) || v.pairId < 0) fail(`${path}.pairId`, 'expected a non-negative integer');
        extras.pairId = v.pairId;
      }
      return { ...op, ...extras };
    };
    if (ink.operations.length > PROJECT_LIMITS.maxOperations) fail('draw.ink.operations', 'operation limit exceeded');
    const operations = ink.operations.map((v: unknown, i: number) => operation(v, `draw.ink.operations[${i}]`, 0));
    return { ok: true, project: {
      format: 'ghostbrush', version: 1, canvas: { width: canvas.width, height: canvas.height },
      draw: { ink: { operations, colour: ink.colour, widthPx: ink.widthPx,
        ...(typeof ink.shapeAssist === 'boolean' ? { shapeAssist: ink.shapeAssist } : {}),
        ...(typeof ink.symmetry === 'boolean' ? { symmetry: ink.symmetry } : {}) } },
    } };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'project: invalid content' }; }
}

export function serializeProject(project: ProjectDocument): string {
  let json: string;
  try { json = JSON.stringify(project); } catch { throw new ProjectStorageError('invalid', 'project cannot be serialized'); }
  const parsed = parseProject(json);
  if (!parsed.ok) throw new ProjectStorageError('invalid', parsed.error);
  // Re-serialize the allowlisted result so attached session/capture data can never leak into a file.
  return JSON.stringify(parsed.project);
}

export function createProject(draw: DrawState, canvas: { width: number; height: number }): ProjectDocument {
  const project: ProjectDocument = { format: 'ghostbrush', version: 1,
    canvas: { width: canvas.width, height: canvas.height }, draw: { ink: draw.ink } };
  let json: string;
  try { json = JSON.stringify(project); } catch { throw new ProjectStorageError('invalid', 'project cannot be serialized'); }
  const result = parseProject(json);
  if (!result.ok) throw new ProjectStorageError('invalid', result.error);
  return result.project;
}

function storageError(e: unknown): ProjectStorageError {
  if (e instanceof ProjectStorageError) return e;
  const name = record(e) ? e.name : e instanceof Error ? e.name : '';
  return new ProjectStorageError(name === 'QuotaExceededError' ? 'quota' : name === 'SecurityError' ? 'denied' : 'unavailable');
}

export function createProjectStore(storage: StorageLike | null): ProjectStore {
  let unreadable = false;
  const read = (key: string): ProjectDocument | null => {
    if (storage === null) return null;
    try {
      const text = storage.getItem(key);
      if (text === null) { if (key === PROJECT_KEY) unreadable = false; return null; }
      const parsed = parseProject(text);
      if (!parsed.ok) {
        if (key === PROJECT_KEY) unreadable = true;
        throw new ProjectStorageError('unreadable', parsed.error);
      }
      if (key === PROJECT_KEY) unreadable = false;
      return parsed.project;
    } catch (e) { throw storageError(e); }
  };
  const write = (key: string, p: ProjectDocument): void => {
    if (storage === null) throw new ProjectStorageError('unavailable');
    const text = serializeProject(p);
    try { storage.setItem(key, text); } catch (e) { throw storageError(e); }
  };
  return {
    load: () => read(PROJECT_KEY),
    previous: () => read(RECOVERY_KEY),
    save(p) { if (storage === null) throw new ProjectStorageError('unavailable'); read(PROJECT_KEY); write(PROJECT_KEY, p); },
    recover: (p) => write(RECOVERY_KEY, p),
    discardUnreadable() {
      if (!unreadable || storage === null) return;
      // Do not remove another tab's valid replacement between the warning and confirmation.
      try { read(PROJECT_KEY); return; } catch (e) { if (!(e instanceof ProjectStorageError) || e.reason !== 'unreadable') throw e; }
      try { storage.removeItem(PROJECT_KEY); unreadable = false; } catch (e) { throw storageError(e); }
    },
  };
}
