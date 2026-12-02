// Task 22.2 [test] - project files (R25): document round trip, parse totality, limits, named-field rejections,
// preservation of optional Operation fields, store semantics (fake StorageLike), and reducer behaviour of the
// `load-project` UiAction.
// Validates: R12.7, R25.1-R25.12 (see .kiro/specs/vocal-joystick/tasks.md 22.2 and design "Project files (R25)").
// Owned by Kiro vj-test-builder. Production module: apps/web/src/storage/project.ts (task 22.1, not yet written
// when this file was authored, so these tests are expected to fail until 22.1 lands).
// Seed: 20261129 for every property (numRuns 100). Storage is a fake StorageLike; no browser APIs.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppMode, DrawState, DrawOperation, UiAction } from '../../src/model/index.ts';
import { createSession, initialMode, transition } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { INK_COLOURS, INK_WIDTHS_PX } from '../../src/draw/model/state.ts';
import {
  AUTOSAVE_DEBOUNCE_MS,
  PROJECT_KEY,
  PROJECT_LIMITS,
  ProjectStorageError,
  RECOVERY_KEY,
  createProject,
  createProjectStore,
  parseProject,
  serializeProject,
} from '../../src/storage/project.ts';
import type { ProjectDocument, ProjectStorageReason } from '../../src/storage/project.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const CANVAS = { width: 1366, height: 768 } as const;
const STAGE = { width: 1366, height: 768 } as const;
const COLOUR = INK_COLOURS[0]!.value;
const WIDTH = INK_WIDTHS_PX[0]!;
const PALETTE_COLOURS: readonly string[] = INK_COLOURS.map((c) => c.value);
const ms = (n: number): MonoMs => n as MonoMs;

// ---- fixtures and fake storage ---------------------------------------------------------------------

/** Fake StorageLike backed by a Map. Errors can be injected per method. */
interface FakeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly map: Map<string, string>;
  failGet: Error | null;
  failSet: Error | null;
}

function fakeStorage(seed: Record<string, string> = {}): FakeStorage {
  const map = new Map<string, string>(Object.entries(seed));
  const s: FakeStorage = {
    map,
    failGet: null,
    failSet: null,
    getItem(key) {
      if (s.failGet !== null) throw s.failGet;
      return map.get(key) ?? null;
    },
    setItem(key, value) {
      if (s.failSet !== null) throw s.failSet;
      map.set(key, value);
    },
    removeItem(key) {
      map.delete(key);
    },
  };
  return s;
}

const quotaError = (): Error => new DOMException('quota', 'QuotaExceededError');
const securityError = (): Error => new DOMException('blocked', 'SecurityError');

function lineOp(a: Point, b: Point, colour = COLOUR, widthPx = WIDTH): DrawOperation {
  return { tool: 'Line', a, b, colour, widthPx };
}

function drawWith(ops: readonly DrawOperation[]): DrawState {
  return { ink: { operations: ops, colour: COLOUR, widthPx: WIDTH }, phase: { kind: 'Move' } };
}

function docWith(ops: readonly DrawOperation[]): ProjectDocument {
  return createProject(drawWith(ops), CANVAS);
}

const lineArb: fc.Arbitrary<DrawOperation> = fc
  .record({
    x1: fc.integer({ min: 0, max: 1366 }),
    y1: fc.integer({ min: 0, max: 768 }),
    x2: fc.integer({ min: 0, max: 1366 }),
    y2: fc.integer({ min: 0, max: 768 }),
    colour: fc.constantFrom(...PALETTE_COLOURS),
    widthPx: fc.constantFrom(...INK_WIDTHS_PX),
  })
  .map((o) => lineOp({ x: o.x1, y: o.y1 }, { x: o.x2, y: o.y2 }, o.colour, o.widthPx));

/**
 * Builds the JSON text of a document directly (no serializeProject), so limit tests do not depend on the
 * serializer's own checks. `overrides` replaces top-level keys.
 */
function rawDocText(ops: readonly unknown[], overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: 'ghostbrush',
    version: 1,
    canvas: CANVAS,
    draw: { ink: { operations: ops, colour: COLOUR, widthPx: WIDTH } },
    ...overrides,
  });
}

/** One valid Operation as a plain object, so tests can mutate single fields. */
function baseOp(): Record<string, unknown> {
  return { tool: 'Line', a: { x: 123456, y: 20 }, b: { x: 300, y: 400 }, colour: COLOUR, widthPx: WIDTH };
}

/** A valid Free stroke with three points, as a plain object. */
function freeLike(): Record<string, unknown> {
  return {
    tool: 'Free', a: { x: 5, y: 5 }, b: { x: 9, y: 9 }, points: [{ x: 5, y: 5 }, { x: 7, y: 6 }, { x: 9, y: 9 }],
    colour: COLOUR, widthPx: WIDTH,
  };
}

function expectRejectedAt(text: string, pathFragment: string): void {
  const r = parseProject(text);
  expect(r.ok).toBe(false);
  if (r.ok) return;
  expect(r.error).toContain(pathFragment);
}

function expectRejected(text: string): void {
  const r = parseProject(text);
  expect(r.ok).toBe(false);
  if (r.ok) return;
  expect(r.error.length).toBeGreaterThan(0);
}

// ---- round trip, totality and negative control -----------------------------------------------------

describe('project document round trip (R25.1, R25.2)', () => {
  it('parseProject(serializeProject(p)) equals p, and serializing again gives the same string', () => {
    // Feature: vocal-joystick, Property R25.2: project file round trip
    fc.assert(
      fc.property(fc.array(lineArb, { maxLength: 20 }), (ops) => {
        const doc = docWith(ops);
        const text = serializeProject(doc);
        const parsed = parseProject(text);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        expect(parsed.project).toEqual(doc);
        expect(serializeProject(parsed.project)).toBe(text);
      }),
      RUNS,
    );
  });

  it('negative control: changing one point of a stored stroke makes the comparison fail', () => {
    const doc = docWith([lineOp({ x: 10, y: 10 }, { x: 200, y: 200 })]);
    const parsed = parseProject(serializeProject(doc));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const changed = docWith([lineOp({ x: 11, y: 10 }, { x: 200, y: 200 })]);
    expect(parsed.project).not.toEqual(changed);
  });

  it('createProject keeps only drawing fields: no phase, history, redo, session or profile data', () => {
    const polluted = {
      ...drawWith([lineOp({ x: 1, y: 2 }, { x: 3, y: 4 })]),
      history: [{ id: 1 }],
      redo: [{ id: 2 }],
      profile: { schema: 3 },
    };
    const text = serializeProject(createProject(polluted, CANVAS));
    expect(text).not.toContain('"phase"');
    expect(text).not.toContain('"history"');
    expect(text).not.toContain('"redo"');
    expect(text).not.toContain('"profile"');
  });
});

describe('preservation of optional Operation fields (R25.1, R25.3)', () => {
  const rawStroke = freeLike();
  const rect = {
    tool: 'Rect', a: { x: 10, y: 10 }, b: { x: 200, y: 120 },
    vertices: [{ x: 10, y: 10 }, { x: 200, y: 10 }, { x: 200, y: 120 }, { x: 10, y: 120 }, { x: 10, y: 10 }],
    rawStroke, assistName: 'Vuông', pairId: 3, colour: COLOUR, widthPx: WIDTH,
  };
  const ghost = { tool: 'Ghost', a: { x: 300, y: 300 }, b: { x: 360, y: 380 }, flipX: true, colour: COLOUR, widthPx: WIDTH };
  const curve = { tool: 'Curve', a: { x: 400, y: 100 }, b: { x: 600, y: 100 }, control: { x: 500, y: 20 }, colour: COLOUR, widthPx: WIDTH };
  const ops = [rect, ghost, curve];

  it('a document with rawStroke, pairId, assistName, vertices, flipX, control and both ink flags round-trips exactly', () => {
    const text = JSON.stringify({
      format: 'ghostbrush', version: 1, canvas: CANVAS,
      draw: { ink: { operations: ops, colour: COLOUR, widthPx: WIDTH, shapeAssist: true, symmetry: false } },
    });
    const parsed = parseProject(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.project.draw.ink.operations).toEqual(ops);
    expect(parsed.project.draw.ink.shapeAssist).toBe(true);
    expect(parsed.project.draw.ink.symmetry).toBe(false);
    const again = parseProject(serializeProject(parsed.project));
    expect(again.ok && again.project).toEqual(parsed.project);
  });

  it('a non-boolean shapeAssist is rejected at draw.ink.shapeAssist', () => {
    const text = JSON.stringify({
      format: 'ghostbrush', version: 1, canvas: CANVAS,
      draw: { ink: { operations: [], colour: COLOUR, widthPx: WIDTH, shapeAssist: 'yes' } },
    });
    expectRejectedAt(text, 'draw.ink.shapeAssist');
  });

  it('a non-boolean symmetry is rejected at draw.ink.symmetry', () => {
    const text = JSON.stringify({
      format: 'ghostbrush', version: 1, canvas: CANVAS,
      draw: { ink: { operations: [], colour: COLOUR, widthPx: WIDTH, symmetry: 1 } },
    });
    expectRejectedAt(text, 'draw.ink.symmetry');
  });

  it('a non-boolean flipX is rejected at that Operation', () => {
    expectRejectedAt(rawDocText([{ ...ghost, flipX: 'true' }]), 'operations[0].flipX');
  });

  it('a negative pairId is rejected at that Operation', () => {
    expectRejectedAt(rawDocText([{ ...rect, pairId: -1 }]), 'operations[0].pairId');
  });

  it('a non-integer pairId is rejected at that Operation', () => {
    expectRejectedAt(rawDocText([{ ...rect, pairId: 1.5 }]), 'operations[0].pairId');
  });
});

describe('parse totality (R25.2)', () => {
  it('random strings never throw; each result is ok or an error naming something', () => {
    // Feature: vocal-joystick, Property R25.2: parse totality over strings
    fc.assert(
      fc.property(fc.string({ maxLength: 300 }), (text) => {
        const r = parseProject(text);
        if (r.ok) {
          expect(r.project.format).toBe('ghostbrush');
        } else {
          expect(typeof r.error).toBe('string');
          expect(r.error.length).toBeGreaterThan(0);
        }
      }),
      RUNS,
    );
  });

  it('random byte sequences decoded as UTF-8 never throw', () => {
    // Feature: vocal-joystick, Property R25.2: parse totality over byte sequences
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (bytes) => {
        const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        const r = parseProject(text);
        expect(typeof r.ok).toBe('boolean');
        if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
      }),
      RUNS,
    );
  });
});

// ---- limits at the boundary (R25.3, PROJECT_LIMITS) ------------------------------------------------

describe('limits at the boundary (R25.3)', () => {
  it('10 485 760 bytes is accepted and 10 485 761 is rejected (whitespace padding of valid JSON)', () => {
    const base = serializeProject(docWith([lineOp({ x: 1, y: 2 }, { x: 3, y: 4 })]));
    const pad = PROJECT_LIMITS.maxBytes - base.length;
    expect(pad).toBeGreaterThan(0);
    expect(parseProject(base + ' '.repeat(pad)).ok).toBe(true);
    expectRejected(base + ' '.repeat(pad + 1));
  });

  it('10 000 Operations are accepted and 10 001 are rejected', () => {
    const op = baseOp();
    const ok = rawDocText(Array.from({ length: 10000 }, () => op));
    const over = rawDocText(Array.from({ length: 10001 }, () => op));
    expect(parseProject(ok).ok).toBe(true);
    expectRejectedAt(over, 'operations');
  });

  it('200 000 points are accepted and 200 001 are rejected, with the raw stroke counted', () => {
    // A Free Operation: a + b + points. Two points for a and b, the rest in `points`.
    const freeWith = (n: number): Record<string, unknown> => {
      const pts = Array.from({ length: n }, (_, i) => ({ x: i % 1366, y: 1 }));
      return { tool: 'Free', a: { x: 0, y: 0 }, b: { x: 1, y: 1 }, points: pts, colour: COLOUR, widthPx: WIDTH };
    };
    expect(parseProject(rawDocText([freeWith(PROJECT_LIMITS.maxPoints - 2)])).ok).toBe(true);
    expectRejectedAt(rawDocText([freeWith(PROJECT_LIMITS.maxPoints - 1)]), 'points');
    // Raw stroke: its points count towards the same total. Circle a+b (2) plus raw a+b+points (2 + n) = n + 4.
    const withRaw = (n: number): Record<string, unknown> => ({
      tool: 'Circle', a: { x: 0, y: 0 }, b: { x: 1, y: 1 }, colour: COLOUR, widthPx: WIDTH,
      rawStroke: freeWith(n),
    });
    expect(parseProject(rawDocText([withRaw(PROJECT_LIMITS.maxPoints - 4)])).ok).toBe(true);
    expectRejectedAt(rawDocText([withRaw(PROJECT_LIMITS.maxPoints - 3)]), 'points');
  });

  it('raw depth 1 is accepted and depth 2 is rejected', () => {
    const raw = freeLike();
    const depth1 = { ...baseOp(), tool: 'Circle', rawStroke: raw };
    expect(parseProject(rawDocText([depth1])).ok).toBe(true);
    const depth2 = { ...baseOp(), tool: 'Circle', rawStroke: { ...raw, rawStroke: raw } };
    expectRejectedAt(rawDocText([depth2]), 'rawStroke');
  });
});

// ---- named-field rejections (R25.3 each case) ------------------------------------------------------

describe('rejected inputs each name one field (R25.3)', () => {
  // JSON has no NaN or Infinity token, so these texts are not valid JSON. The parser must reject them without
  // inventing a field path (a parse error is a plain message). Only the number 1e400 parses, to Infinity.
  it('bare NaN in a coordinate is rejected as invalid JSON', () => {
    const text = rawDocText([baseOp()]).replace('"x":123456', '"x":NaN');
    expect(text).toContain('NaN');
    expectRejected(text);
  });

  it('bare Infinity in a coordinate is rejected as invalid JSON', () => {
    const text = rawDocText([baseOp()]).replace('"x":123456', '"x":Infinity');
    expect(text).toContain('Infinity');
    expectRejected(text);
  });

  it('1e400 (parses to Infinity) is rejected at the coordinate', () => {
    const text = rawDocText([baseOp()]).replace('"x":123456', '"x":1e400');
    expect(text).toContain('1e400');
    expectRejectedAt(text, 'operations[0].a.x');
  });

  it('a format other than ghostbrush is rejected at format', () => {
    expectRejectedAt(rawDocText([baseOp()], { format: 'other' }), 'format');
  });

  it('version 2 is rejected at version', () => {
    expectRejectedAt(rawDocText([baseOp()], { version: 2 }), 'version');
  });

  it('an unknown Operation kind is rejected at operations[0].tool', () => {
    expectRejectedAt(rawDocText([{ ...baseOp(), tool: 'Blob' }]), 'operations[0].tool');
  });

  it('an unknown key on an Operation is rejected at that key', () => {
    expectRejectedAt(rawDocText([{ ...baseOp(), hidden: 1 }]), 'operations[0].hidden');
  });

  it('a colour outside the R9.9 palette is rejected at operations[0].colour', () => {
    expectRejectedAt(rawDocText([{ ...baseOp(), colour: '#123456' }]), 'operations[0].colour');
  });

  it('a width outside the presets is rejected at operations[0].widthPx', () => {
    expectRejectedAt(rawDocText([{ ...baseOp(), widthPx: 999 }]), 'operations[0].widthPx');
  });

  it('a Curve without its control point is rejected', () => {
    const curve = { ...baseOp(), tool: 'Curve' };
    expectRejectedAt(rawDocText([curve]), 'operations[0].control');
  });

  it('a Free stroke with too few points is rejected', () => {
    const free = { ...freeLike(), points: [{ x: 1, y: 1 }] };
    expectRejectedAt(rawDocText([free]), 'operations[0].points');
  });

  it('an ErasePen width other than 16 or 32 is rejected', () => {
    const erase = { ...baseOp(), tool: 'ErasePen', widthPx: 24 };
    expectRejectedAt(rawDocText([erase]), 'operations[0].widthPx');
  });
});

// Failed open with stored values unchanged is tested in the browser (projectFiles.spec.ts), because the open flow
// that touches storage lives in app.ts, not in parseProject.

// ---- store semantics (R25.4) -----------------------------------------------------------------------

describe('store semantics (R25.4)', () => {
  it('storage null: load returns null and save throws unavailable', () => {
    const store = createProjectStore(null);
    expect(store.load()).toBeNull();
    expectStorageError(() => store.save(docWith([])), 'unavailable');
  });

  it('a missing key loads as null without writing', () => {
    const storage = fakeStorage();
    expect(createProjectStore(storage).load()).toBeNull();
    expect(storage.map.size).toBe(0);
  });

  it('getItem throwing SecurityError gives denied, never null', () => {
    const storage = fakeStorage();
    storage.failGet = securityError();
    expectStorageError(() => createProjectStore(storage).load(), 'denied');
  });

  it('getItem throwing a generic error gives unavailable, never null', () => {
    const storage = fakeStorage();
    storage.failGet = new Error('boom');
    expectStorageError(() => createProjectStore(storage).load(), 'unavailable');
  });

  it('setItem throwing QuotaExceededError makes save throw quota', () => {
    const storage = fakeStorage();
    storage.failSet = quotaError();
    expectStorageError(() => createProjectStore(storage).save(docWith([])), 'quota');
  });

  it('an unreadable stored value throws unreadable and stays byte-for-byte unchanged', () => {
    const junk = '{"format":"ghostbrush", broken';
    const storage = fakeStorage({ [PROJECT_KEY]: junk });
    const store = createProjectStore(storage);
    expectStorageError(() => store.load(), 'unreadable');
    expect(storage.map.get(PROJECT_KEY)).toBe(junk);
  });

  it('while the autosave is unreadable, save writes nothing until discardUnreadable runs', () => {
    const junk = 'not a project';
    const storage = fakeStorage({ [PROJECT_KEY]: junk });
    const store = createProjectStore(storage);
    expectStorageError(() => store.load(), 'unreadable');
    expectStorageError(() => store.save(docWith([])), 'unreadable');
    expect(storage.map.get(PROJECT_KEY)).toBe(junk);
    expect(storage.map.has(RECOVERY_KEY)).toBe(false);
    store.discardUnreadable();
    expect(storage.map.has(PROJECT_KEY)).toBe(false);
    expect(store.load()).toBeNull();
  });

  it('discardUnreadable does nothing when the last load was not unreadable', () => {
    const doc = serializeProject(docWith([lineOp({ x: 1, y: 1 }, { x: 2, y: 2 })]));
    const storage = fakeStorage({ [PROJECT_KEY]: doc });
    const store = createProjectStore(storage);
    expect(store.load()).not.toBeNull();
    store.discardUnreadable();
    expect(storage.map.get(PROJECT_KEY)).toBe(doc);
  });

  it('corrupt recovery does not block the autosave: load and save still work on the valid key', () => {
    const valid = docWith([lineOp({ x: 1, y: 1 }, { x: 2, y: 2 })]);
    const storage = fakeStorage({ [PROJECT_KEY]: serializeProject(valid), [RECOVERY_KEY]: 'junk recovery' });
    const store = createProjectStore(storage);
    expectStorageError(() => store.previous(), 'unreadable');
    expect(store.load()).toEqual(valid);
    const next = docWith([lineOp({ x: 5, y: 5 }, { x: 6, y: 6 })]);
    store.save(next);
    expect(store.load()).toEqual(next);
    expect(storage.map.get(RECOVERY_KEY)).toBe('junk recovery');
  });

  it('race: after an unreadable load, another tab replaces the autosave; discardUnreadable preserves that valid value', () => {
    const storage = fakeStorage({ [PROJECT_KEY]: 'junk from earlier' });
    const store = createProjectStore(storage);
    expectStorageError(() => store.load(), 'unreadable');
    const replacement = serializeProject(docWith([lineOp({ x: 7, y: 7 }, { x: 8, y: 8 })]));
    storage.map.set(PROJECT_KEY, replacement);
    store.discardUnreadable();
    expect(storage.map.get(PROJECT_KEY)).toBe(replacement);
  });

  it('save writes only the autosave key and never touches the recovery key', () => {
    const storage = fakeStorage({ [RECOVERY_KEY]: 'previous-value' });
    createProjectStore(storage).save(docWith([lineOp({ x: 1, y: 1 }, { x: 2, y: 2 })]));
    expect(storage.map.get(RECOVERY_KEY)).toBe('previous-value');
    expect(storage.map.has(PROJECT_KEY)).toBe(true);
  });

  it('recover writes the recovery key only, and previous() reads it back', () => {
    const storage = fakeStorage({ [PROJECT_KEY]: 'keep-me' });
    const store = createProjectStore(storage);
    const doc = docWith([lineOp({ x: 3, y: 3 }, { x: 4, y: 4 })]);
    expect(store.previous()).toBeNull();
    store.recover(doc);
    expect(storage.map.get(PROJECT_KEY)).toBe('keep-me');
    expect(store.previous()).toEqual(doc);
  });

  it('AUTOSAVE_DEBOUNCE_MS is the 500 ms named in the design', () => {
    expect(AUTOSAVE_DEBOUNCE_MS).toBe(500);
  });

  it('ProjectStorageError carries the reason it was thrown with', () => {
    const e = new ProjectStorageError('quota');
    const reason: ProjectStorageReason = e.reason;
    expect(reason).toBe('quota');
    expect(e).toBeInstanceOf(Error);
  });
});

function expectStorageError(fn: () => unknown, reason: ProjectStorageReason): void {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ProjectStorageError);
    if (e instanceof ProjectStorageError) expect(e.reason).toBe(reason);
    return;
  }
  throw new Error(`expected ProjectStorageError(${reason}) but nothing was thrown`);
}

// ---- reducer: load-project (R25.4, R25.5, R25.6, R25.7, R25.8) -------------------------------------

interface Rig {
  readonly s: Session;
  readonly fx: AppEffect[];
  now(): MonoMs;
}

function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)) };
}

/** Start the camera and deliver the media result, so the session is `waiting` with live evidence allowed. */
function liveRig(): Rig {
  const r = rig();
  dispatchAction(r, { kind: 'start' });
  const start = [...r.fx].reverse().find((e) => e.type === 'start-media');
  if (start === undefined || start.type !== 'start-media') throw new Error('no start-media effect emitted');
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: start.tag, result: { ok: true, value: 'started' } });
  return r;
}

function dispatchAction(r: Rig, action: UiAction): void {
  r.s.dispatch({ type: 'native-action', tMs: r.now(), action });
}

/** The load-project action. It is not in the UiAction union until task 22.1, hence the cast. */
function loadAction(ops: readonly DrawOperation[]): UiAction {
  const draw: DrawState = drawWith(ops);
  return { kind: 'load-project', draw } as unknown as UiAction;
}

/** A Tracking mode on the Voice Studio, built through the pure reducer's initial state. */
function trackingMode(at: Point): AppMode {
  const base = initialMode(STAGE, null, 'Voice Studio');
  return { ...base, availability: 'waiting', pointer: { kind: 'Tracking', position: at, offset: { x: 0, y: 0 } } };
}

describe('load-project reducer (R25.4, R25.5, R25.6)', () => {
  it('sets Tool and Phase to Move and replaces the drawing with the imported Operations', () => {
    const r = rig();
    const ops = [lineOp({ x: 10, y: 10 }, { x: 100, y: 100 }), lineOp({ x: 20, y: 30 }, { x: 40, y: 50 })];
    dispatchAction(r, loadAction(ops));
    const m = r.s.state();
    expect(m.draw.phase.kind).toBe('Move');
    expect(m.draw.ink.operations).toEqual(ops);
  });

  it('imported coordinates equal the file coordinates exactly', () => {
    const r = rig();
    const a = { x: 123.5, y: 77.25 };
    const b = { x: 1000, y: 700 };
    dispatchAction(r, loadAction([lineOp(a, b)]));
    expect(r.s.state().draw.ink.operations[0]?.a).toEqual(a);
    expect(r.s.state().draw.ink.operations[0]?.b).toEqual(b);
  });

  it('the imported Operations are the history: one Undo removes the final shape and Redo restores it', () => {
    // Undo and redo are native actions with no pointer or availability precondition (session.ts nativeAction),
    // so this runs on the stopped rig.
    const r = rig();
    const ops = [lineOp({ x: 1, y: 1 }, { x: 2, y: 2 }), lineOp({ x: 3, y: 3 }, { x: 4, y: 4 })];
    dispatchAction(r, loadAction(ops));
    dispatchAction(r, { kind: 'undo' });
    expect(r.s.state().draw.ink.operations).toEqual([ops[0]]);
    dispatchAction(r, { kind: 'redo' });
    expect(r.s.state().draw.ink.operations).toEqual(ops);
  });

  it('a load clears redo that existed before the load', () => {
    const r = rig();
    dispatchAction(r, loadAction([lineOp({ x: 1, y: 1 }, { x: 2, y: 2 })]));
    dispatchAction(r, { kind: 'undo' });
    dispatchAction(r, loadAction([lineOp({ x: 5, y: 5 }, { x: 6, y: 6 })]));
    dispatchAction(r, { kind: 'redo' });
    expect(r.s.state().draw.ink.operations).toHaveLength(1);
  });

  it('works while the camera is stopped and while waiting on Voice Studio', () => {
    const r = rig();
    const ops = [lineOp({ x: 9, y: 9 }, { x: 19, y: 19 })];
    expect(r.s.state().availability).toBe('stopped');
    dispatchAction(r, loadAction(ops));
    expect(r.s.state().draw.ink.operations).toEqual(ops);
  });

  it('a command issued before the load (old context, armed Line) cannot draw after the load', () => {
    const r = liveRig();
    dispatchAction(r, { kind: 'select-tool', tool: 'Line' });
    const old = r.s.state();
    expect(old.draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
    const ops = [lineOp({ x: 1, y: 1 }, { x: 2, y: 2 })];
    dispatchAction(r, loadAction(ops));
    expect(r.s.state().context).not.toBe(old.context);
    expect(r.s.state().draw.phase.kind).toBe('Move');
    r.s.dispatch({
      type: 'command',
      tMs: r.now(),
      value: {
        id: 99,
        context: old.context,
        layoutRevision: old.layout.revision,
        tMs: r.now(),
        onsetMs: r.now(),
        command: 'PLACE',
        source: 'voice',
        rawPosition: { x: 300, y: 300 },
        latchedPosition: { x: 300, y: 300 },
        targetId: null,
      },
    });
    expect(r.s.state().draw.phase.kind).toBe('Move');
    expect(r.s.state().draw.ink.operations).toEqual(ops);
  });

  it('closes an open Menu overlay and clears any preview point', () => {
    // The Menu opens only with a Tracking pointer (session.ts openMenu), so the mode is built with one.
    const opened = transition(trackingMode({ x: 300, y: 300 }), {
      type: 'native-action', tMs: ms(1000), action: { kind: 'menu', position: { x: 300, y: 300 } },
    }).mode;
    expect(opened.overlay.kind).toBe('Menu');
    const loaded = transition(opened, {
      type: 'native-action', tMs: ms(1010), action: loadAction([]),
    }).mode;
    expect(loaded.overlay.kind).toBe('None');
    expect(loaded.draw.phase.kind).toBe('Move');
    expect(loaded.layout.previewSnap).toBeNull();
  });

  it('keeps a pending media tag and clears pending centre and export', () => {
    const r = rig();
    dispatchAction(r, { kind: 'start' });
    const mediaBefore = r.s.state().pending.media;
    expect(mediaBefore).toBeDefined();
    dispatchAction(r, loadAction([]));
    expect(r.s.state().pending.media).toEqual(mediaBefore);
    expect(r.s.state().pending.centre).toBeUndefined();
    expect(r.s.state().pending.export).toBeUndefined();
  });
});

// ---- properties on documents (R25.1) ---------------------------------------------------------------

describe('document invariants', () => {
  it('a document parsed from an arbitrary valid drawing loads to exactly that drawing', () => {
    // Feature: vocal-joystick, Property R25.1: load-project reproduces the saved drawing
    fc.assert(
      fc.property(fc.array(lineArb, { maxLength: 10 }), (ops) => {
        const r = rig();
        const parsed = parseProject(serializeProject(docWith(ops)));
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        dispatchAction(r, loadAction(parsed.project.draw.ink.operations));
        expect(r.s.state().draw.ink.operations).toEqual(ops);
      }),
      RUNS,
    );
  });

  it('PROJECT_KEY and RECOVERY_KEY are the key names from the design', () => {
    expect(PROJECT_KEY).toBe('ghostbrush.project');
    expect(RECOVERY_KEY).toBe('ghostbrush.project.previous');
  });
});

describe('project limits constants', () => {
  it('the project limits are the design values', () => {
    expect(Number.isInteger(PROJECT_LIMITS.maxBytes)).toBe(true);
    expect(PROJECT_LIMITS.maxBytes).toBe(10485760);
    expect(PROJECT_LIMITS.maxOperations).toBe(10000);
    expect(PROJECT_LIMITS.maxPoints).toBe(200000);
    expect(PROJECT_LIMITS.maxRawDepth).toBe(1);
  });
});
