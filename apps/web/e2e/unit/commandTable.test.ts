// Task 14.1 [test] - the cd command table (task 10.3): every Pointer/Overlay/Draw state x `ah` (PLACE), `ee` (CLUTCH),
// `oo` (CANCEL) and the silent-mouth confirm (PLACE from source mouth) has exactly one result.
// Validates: R8.1-R8.4, R10.7, R?-command-table, R?-clutch, R?-undo-history (Properties 19, P?-command-table).
// Spec source: tasks.md 10.3 / 14.1; cd findings "Bang phan giai lenh"
// (kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md). Table reproduced in each test name.
//
// The table is exercised through the public closed `transition(mode, event)` on hand-built AppModes. Observables:
// `pointer.kind/position`, `overlay.kind`, `draw.phase`, `draw.ink.operations`, `layout.previewSnap`. A command
// that the table ignores ("-") must leave every observable field equal (a consumed-ID memory is not observable).
//
// ASSUMED (design.md does not fix the shape of `resolve`): `apps/web/src/core/commandTable.ts` exports a pure
// `resolve(state, command, source, target)`; the last block only checks that it exists, is deterministic, does not
// mutate a deep-frozen AppMode and returns a defined result for every cell, so it stays valid for any result shape.
// Pointer `Reanchor` carries no origin in the model: a Reanchor built here is the "Reanchor(Held)" cell.
// Cells that need 10.3 fail against the `// task 10.3` stubs in session.ts: expected-failing.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Command, MonoMs, Point, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AppEvent, AppMode, InputMode, UiAction } from '../../src/model/index.ts';
import { initialMode, transition } from '../../src/core/session.ts';
import { CONTROL, centreOf, layoutSnapshot } from '../../src/layout/index.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const { SHAPE_MIN_PX, MIN_TARGET_PX } = CONSTANTS.ui;
const STAGE = { width: 1366, height: 768 } as const;
const ms = (n: number): MonoMs => n as MonoMs;
const HELD_AT: Point = { x: 400, y: 300 };

// ---- state builders --------------------------------------------------------------------------------

type Row =
  | 'Move' | 'Armed' | 'Preview' | 'Menu' | 'MenuOverArmed' | 'History'
  | 'Held' | 'HeldPreview' | 'Reanchor' | 'SafetyHold' | 'Rest' | 'Inactive';
const ROWS: readonly Row[] = [
  'Move', 'Armed', 'Preview', 'Menu', 'MenuOverArmed', 'History',
  'Held', 'HeldPreview', 'Reanchor', 'SafetyHold', 'Rest', 'Inactive',
];

const apply = (mode: AppMode, e: AppEvent): AppMode => transition(mode, e).mode;
const act = (mode: AppMode, action: UiAction): AppMode => apply(mode, { type: 'native-action', tMs: ms(1000), action });
const canvasPoint = (m: AppMode, dx: number, dy: number): Point => ({ x: m.layout.canvas.x + dx, y: m.layout.canvas.y + dy });
const controlCentre = (m: AppMode, id: TargetId): Point => {
  const t = m.layout.targets.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return centreOf(t.rect);
};

let nextId = 1;
function cmdEvent(m: AppMode, command: Command, at: Point, source: 'voice' | 'mouth' = 'voice', id = nextId++,
  over: Partial<{ context: number; layoutRevision: number }> = {}): AppEvent {
  return {
    type: 'command', tMs: ms(5000),
    value: {
      id, context: over.context ?? m.context, layoutRevision: over.layoutRevision ?? m.layout.revision,
      tMs: ms(5000), onsetMs: ms(4950), command, source, rawPosition: at, latchedPosition: at, targetId: null,
    },
  };
}

/** Two committed shapes in Tracking, then the row's state. */
function rowMode(row: Row, inputMode: InputMode = 'Voice'): AppMode {
  let m: AppMode = {
    ...initialMode(STAGE, null, 'Voice Studio'),
    availability: 'live', inputMode,
    pointer: { kind: 'Tracking', position: HELD_AT, offset: { x: 0, y: 0 } },
  };
  // two finished shapes through the real reducer path
  for (let i = 0; i < 2; i++) {
    m = act(m, { kind: 'select-tool', tool: 'Line' });
    const a = canvasPoint(m, 100 + 50 * i, 100);
    m = apply(m, cmdEvent(m, 'PLACE', a, inputMode === 'Voice' ? 'voice' : 'mouth'));
    m = apply(m, cmdEvent(m, 'PLACE', { x: a.x + 120, y: a.y + 10 }, inputMode === 'Voice' ? 'voice' : 'mouth'));
  }
  const arm = (x: AppMode): AppMode => act(x, { kind: 'select-tool', tool: 'Line' });
  const place = (x: AppMode): AppMode =>
    apply(x, cmdEvent(x, 'PLACE', canvasPoint(x, 300, 250), inputMode === 'Voice' ? 'voice' : 'mouth'));
  switch (row) {
    case 'Move': return m;
    case 'Armed': return arm(m);
    case 'Preview': return place(arm(m));
    case 'Menu': return { ...m, overlay: { kind: 'Menu', anchor: { x: 500, y: 300 } } };
    case 'MenuOverArmed': return { ...arm(m), overlay: { kind: 'Menu', anchor: { x: 500, y: 300 } } };
    case 'History': return { ...m, overlay: { kind: 'History', selectedIndex: null } };
    case 'Held': return { ...m, pointer: { kind: 'Held', position: HELD_AT } };
    case 'HeldPreview': return { ...place(arm(m)), pointer: { kind: 'Held', position: HELD_AT } };
    case 'Reanchor':
      return { ...m, pointer: { kind: 'Reanchor', position: HELD_AT, startedMs: ms(1), samples: [] } };
    case 'SafetyHold': return { ...m, pointer: { kind: 'SafetyHold', position: HELD_AT } };
    case 'Rest': return { ...m, pointer: { kind: 'Rest', position: HELD_AT } };
    case 'Inactive': return { ...m, pointer: { kind: 'Inactive' } };
  }
}

const fire = (m: AppMode, command: Command, at: Point = { x: 500, y: 350 }, source: 'voice' | 'mouth' = 'voice'): AppMode =>
  apply(m, cmdEvent(m, command, at, source));

const ops = (m: AppMode) => m.draw.ink.operations;
const FAR = (m: AppMode): Point => canvasPoint(m, 300 + SHAPE_MIN_PX + 60, 250);
const NEAR = (m: AppMode): Point => canvasPoint(m, 300 + SHAPE_MIN_PX - 10, 250);

/** The table's "-": nothing about the mode changes. */
const observable = (m: AppMode) => ({
  screen: m.screen, inputMode: m.inputMode, availability: m.availability, pointer: m.pointer, overlay: m.overlay,
  draw: m.draw, layout: m.layout, context: m.context,
});
/** (A consumed-ID memory inside the mode is not an observable change.) */
const ignored = (before: AppMode, after: AppMode): void => { expect(observable(after)).toEqual(observable(before)); };

// ---- Tracking / Move -------------------------------------------------------------------------------

describe('command table: Tracking / Move', () => {
  // Feature: vocal-joystick, Property P?-command-table
  // Validates: R8.1, R8.4, R?-command-table, R?-clutch
  it('ah on a blank canvas: nothing (Tool Move draws nothing)', () => {
    const m = rowMode('Move');
    const after = fire(m, 'PLACE', canvasPoint(m, 400, 300));
    expect(ops(after)).toEqual(ops(m));
    expect(after.draw.phase.kind).toBe('Move');
  });

  it('ah on a button: that button acts (Line arms the Line tool)', () => {
    const m = rowMode('Move');
    const after = fire(m, 'PLACE', controlCentre(m, CONTROL.line));
    expect(after.draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
  });

  it('ee: Held at the latched point; the drawing and Armed/Preview state do not change', () => {
    const m = rowMode('Move');
    const at = canvasPoint(m, 321, 123);
    const after = fire(m, 'CLUTCH', at);
    expect(after.pointer.kind).toBe('Held');
    if (after.pointer.kind === 'Held') expect(after.pointer.position).toEqual(at);
    expect(after.draw).toEqual(m.draw);
    expect(after.overlay).toEqual(m.overlay);
  });

  it('oo: Undo one shape; Tracking continues', () => {
    const m = rowMode('Move');
    const after = fire(m, 'CANCEL');
    expect(ops(after)).toEqual(ops(m).slice(0, -1));
    expect(after.pointer.kind).toBe('Tracking');
  });

  it('oo on a blank canvas keeps the ink (nothing to undo)', () => {
    let m = rowMode('Move');
    m = { ...m, draw: { ...m.draw, ink: { ...m.draw.ink, operations: [] } } };
    expect(ops(fire(m, 'CANCEL'))).toEqual([]);
  });

  it('silent confirm (mouth PLACE in Voice_Rest) behaves as ah: Line button arms the tool', () => {
    const m = rowMode('Move', 'Voice_Rest');
    const after = fire(m, 'PLACE', controlCentre(m, CONTROL.line), 'mouth');
    expect(after.draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
  });
});

// ---- Tracking / Armed ------------------------------------------------------------------------------

describe('command table: Tracking / Armed', () => {
  // Validates: R8.1, R9.3, R?-command-table
  it('ah on a valid canvas point: Preview(A) at the latched position', () => {
    const m = rowMode('Armed');
    const a = canvasPoint(m, 250, 220);
    const after = fire(m, 'PLACE', a);
    expect(after.draw.phase.kind).toBe('Preview');
    expect(after.layout.previewSnap).toEqual(a);
  });

  it('ah on a button: the button acts and the canvas is not touched', () => {
    const m = rowMode('Armed');
    const after = fire(m, 'PLACE', controlCentre(m, CONTROL.line));
    expect(after.draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
    expect(ops(after)).toEqual(ops(m));
  });

  it('ee: Held; the Armed tool is kept', () => {
    const m = rowMode('Armed');
    const after = fire(m, 'CLUTCH', canvasPoint(m, 250, 220));
    expect(after.pointer.kind).toBe('Held');
    expect(after.draw).toEqual(m.draw);
  });

  it('oo: back to Move; no shape is undone', () => {
    const m = rowMode('Armed');
    const after = fire(m, 'CANCEL');
    expect(after.draw.phase.kind).toBe('Move');
    expect(ops(after)).toEqual(ops(m));
  });
});

// ---- Tracking / Preview ----------------------------------------------------------------------------

describe('command table: Tracking / Preview', () => {
  // Validates: R8.1, R9.5, R9.6, R8.4, R?-command-table
  it('ah at a valid B (>= SHAPE_MIN_PX): one shape is saved, then Move', () => {
    const m = rowMode('Preview');
    const after = fire(m, 'PLACE', FAR(m));
    expect(ops(after)).toHaveLength(ops(m).length + 1);
    expect(after.draw.phase.kind).toBe('Move');
  });

  it('ah at an invalid B (< SHAPE_MIN_PX): A is kept, nothing is saved', () => {
    const m = rowMode('Preview');
    const after = fire(m, 'PLACE', NEAR(m));
    expect(ops(after)).toEqual(ops(m));
    expect(after.draw.phase).toEqual(m.draw.phase);
  });

  it('ah on a button: the button acts', () => {
    const m = rowMode('Preview');
    const after = fire(m, 'PLACE', controlCentre(m, CONTROL.line));
    expect(ops(after)).toEqual(ops(m));
    expect(after.draw.phase.kind).not.toBe('Move');
  });

  it('ee: Held with Preview(A) intact (same A, same preview snap)', () => {
    const m = rowMode('Preview');
    const after = fire(m, 'CLUTCH', canvasPoint(m, 260, 240));
    expect(after.pointer.kind).toBe('Held');
    expect(after.draw).toEqual(m.draw);
    expect(after.layout.previewSnap).toEqual(m.layout.previewSnap);
  });

  it('oo: Move, A dropped, no shape undone (the draft is the first layer)', () => {
    const m = rowMode('Preview');
    const after = fire(m, 'CANCEL');
    expect(after.draw.phase.kind).toBe('Move');
    expect(after.layout.previewSnap).toBeNull();
    expect(ops(after)).toEqual(ops(m));
  });
});

// ---- Tracking / Menu and History -------------------------------------------------------------------

describe('command table: Tracking / Menu', () => {
  // Validates: R8.3, R8.4, R?-command-table
  it('ee: nothing (no Held while an Overlay is open)', () => {
    const m = rowMode('Menu');
    ignored(m, fire(m, 'CLUTCH', { x: 500, y: 300 }));
  });

  it('oo: the Menu closes and the drawing is kept', () => {
    const m = rowMode('MenuOverArmed');
    const after = fire(m, 'CANCEL');
    expect(after.overlay.kind).toBe('None');
    expect(after.draw).toEqual(m.draw);
    expect(after.pointer).toEqual(m.pointer);
  });

  it('ah on a background target (canvas) is disabled while the Menu is open', () => {
    const m = rowMode('MenuOverArmed');
    const after = fire(m, 'PLACE', canvasPoint(m, 300, 250));
    expect(after.draw).toEqual(m.draw);
    expect(after.overlay.kind).toBe('Menu');
  });
});

describe('command table: Tracking / History', () => {
  // Validates: R?-undo-history, R?-command-table
  it('ee: nothing', () => {
    const m = rowMode('History');
    ignored(m, fire(m, 'CLUTCH', { x: 500, y: 300 }));
  });

  it('oo: History closes and every shape stays', () => {
    const m = rowMode('History');
    const after = fire(m, 'CANCEL');
    expect(after.overlay.kind).toBe('None');
    expect(ops(after)).toEqual(ops(m));
  });

  it('ah on the canvas is disabled while History is open', () => {
    const m = rowMode('History');
    const after = fire(m, 'PLACE', canvasPoint(m, 300, 250));
    expect(after.draw).toEqual(m.draw);
    expect(after.overlay.kind).toBe('History');
  });
});

// ---- Held and Reanchor -----------------------------------------------------------------------------

describe('command table: Held', () => {
  // Validates: R?-clutch, R?-command-table, R13.6-R13.9
  it('ah: nothing (the held point is not hit-tested)', () => {
    const m = rowMode('Held');
    ignored(m, fire(m, 'PLACE', canvasPoint(m, 300, 250)));
    ignored(m, fire(m, 'PLACE', controlCentre(m, CONTROL.line)));
  });

  it('ee: Reanchor(Held); the held point and the drawing are kept', () => {
    const m = rowMode('HeldPreview');
    const after = fire(m, 'CLUTCH', { x: 700, y: 500 });
    expect(after.pointer.kind).toBe('Reanchor');
    if (after.pointer.kind === 'Reanchor') expect(after.pointer.position).toEqual(HELD_AT);
    expect(after.draw).toEqual(m.draw); // A kept
  });

  it('oo: Reanchor(Held), A and the history kept (no Undo, no discard)', () => {
    const m = rowMode('HeldPreview');
    const after = fire(m, 'CANCEL', { x: 700, y: 500 });
    expect(after.pointer.kind).toBe('Reanchor');
    expect(after.draw).toEqual(m.draw);
    expect(ops(after)).toEqual(ops(m));
  });

  it('silent confirm (mouth PLACE in Voice_Rest): Reanchor(Held)', () => {
    const m = rowMode('Held', 'Voice_Rest');
    const after = fire(m, 'PLACE', { x: 700, y: 500 }, 'mouth');
    expect(after.pointer.kind).toBe('Reanchor');
  });

  it('works without a hit-test or latch: a control command needs no target (targetId null)', () => {
    const m = rowMode('Held');
    const ev = cmdEvent(m, 'CLUTCH', { x: 0, y: 0 });
    expect(transition(m, ev).mode.pointer.kind).toBe('Reanchor');
  });
});

describe('command table: Reanchor(Held)', () => {
  // Validates: R?-clutch, R?-command-table
  it('ah and ee: nothing', () => {
    const m = rowMode('Reanchor');
    ignored(m, fire(m, 'PLACE', canvasPoint(m, 300, 250)));
    ignored(m, fire(m, 'CLUTCH', canvasPoint(m, 300, 250)));
  });

  it('oo: back to Held at the held point', () => {
    const m = rowMode('Reanchor');
    const after = fire(m, 'CANCEL');
    expect(after.pointer.kind).toBe('Held');
    if (after.pointer.kind === 'Held') expect(after.pointer.position).toEqual(HELD_AT);
    expect(after.draw).toEqual(m.draw);
  });

  it('silent confirm: nothing', () => {
    const m = rowMode('Reanchor', 'Voice_Rest');
    ignored(m, fire(m, 'PLACE', canvasPoint(m, 300, 250), 'mouth'));
  });
});

describe('command table: SafetyHold, Rest, Inactive', () => {
  // Validates: R?-command-table, R13.6, R13.7
  it.each(['SafetyHold', 'Rest', 'Inactive'] as const)('%s: every command and the silent confirm change nothing', (row) => {
    for (const [mode, source] of [['Voice', 'voice'], ['Voice_Rest', 'mouth']] as const) {
      const m = rowMode(row, mode);
      for (const c of ['PLACE', 'CLUTCH', 'CANCEL'] as const) {
        ignored(m, fire(m, c, canvasPoint(m, 300, 250), source));
      }
    }
  });
});

// ---- one result per cell ---------------------------------------------------------------------------

describe('command table: each cell has exactly one result', () => {
  // Feature: vocal-joystick, Property P?-command-table: for every state x command x source the result is
  // deterministic and changes at most one layer (Pointer, Overlay or Draw) - a command is one action.
  // Validates: R8.4, R?-command-table
  const layers = (a: AppMode, b: AppMode): number =>
    [a.pointer, a.overlay, a.draw].filter((x, i) => JSON.stringify(x) !== JSON.stringify([b.pointer, b.overlay, b.draw][i])).length;

  it('property: deterministic and at most one layer changes, for every row, command, source, mode and position', () => {
    fc.assert(fc.property(
      fc.constantFrom(...ROWS), fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'),
      fc.constantFrom<InputMode>('Voice', 'Voice_Rest'), fc.constantFrom<'voice' | 'mouth'>('voice', 'mouth'),
      fc.integer({ min: 0, max: 1300 }), fc.integer({ min: 0, max: 700 }),
      (row, command, inputMode, source, x, y) => {
        const m = rowMode(row, inputMode);
        const ev = cmdEvent(m, command, { x, y }, source, 9999);
        const r1 = transition(m, ev);
        const r2 = transition(m, ev);
        expect(r2).toEqual(r1);
        expect(layers(m, r1.mode)).toBeLessThanOrEqual(1);
      }), RUNS);
  });

  it('negative control: the layer counter does see a real change (Preview ah at a valid B changes Draw only)', () => {
    const m = rowMode('Preview');
    const after = fire(m, 'PLACE', FAR(m));
    expect(layers(m, after)).toBe(1);
  });

  it('every row accepts a command at most once per ID: the second delivery of the same event changes nothing', () => {
    fc.assert(fc.property(
      fc.constantFrom(...ROWS), fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'),
      (row, command) => {
        const m = rowMode(row);
        const ev = cmdEvent(m, command, canvasPoint(m, 300, 250), 'voice', 4242);
        const once = transition(m, ev).mode;
        const twice = transition(once, ev).mode;
        expect(twice).toEqual(once);
      }), RUNS);
  });
});

// ---- same ID twice ---------------------------------------------------------------------------------

describe('command table: the same Command ID acts once', () => {
  // Validates: R14.7, R?-command-table ("luu ID da tieu thu truoc khi phat hieu ung")
  it('oo with ID 5 delivered twice undoes one shape, not two', () => {
    const m = rowMode('Move');
    const ev = cmdEvent(m, 'CANCEL', { x: 500, y: 350 }, 'voice', 5);
    const once = transition(m, ev).mode;
    const twice = transition(once, ev).mode;
    expect(ops(once)).toHaveLength(ops(m).length - 1);
    expect(ops(twice)).toEqual(ops(once));
  });

  it('ee with the same ID twice locks once: Held, not Reanchor', () => {
    const m = rowMode('Move');
    const ev = cmdEvent(m, 'CLUTCH', canvasPoint(m, 200, 200), 'voice', 6);
    const once = transition(m, ev).mode;
    const twice = transition(once, ev).mode;
    expect(once.pointer.kind).toBe('Held');
    expect(twice.pointer.kind).toBe('Held');
  });

  it('negative control: two commands with different IDs both act', () => {
    let m = rowMode('Move');
    m = apply(m, cmdEvent(m, 'CANCEL', { x: 500, y: 350 }, 'voice', 7));
    m = apply(m, cmdEvent(m, 'CANCEL', { x: 500, y: 350 }, 'voice', 8));
    expect(ops(m)).toHaveLength(0);
  });
});

// ---- layout change between onset and settle --------------------------------------------------------

describe('command table: layout change between onset and settle', () => {
  // Validates: R14.7, R?-command-table ("Khi layout thuc su doi, huy ung vien")
  const resized = (m: AppMode) => layoutSnapshot('Voice Studio', { width: 1280, height: 720 }, MIN_TARGET_PX, m.layout.revision + 1, null);

  it.each(['PLACE', 'CLUTCH', 'CANCEL'] as const)('a %s built for the old layout never acts after a real resize', (command) => {
    const m = rowMode('Armed');
    const old = cmdEvent(m, command, canvasPoint(m, 300, 250)); // onset: old revision and context
    const after = apply(m, { type: 'layout-changed', tMs: ms(6000), layout: resized(m) });
    const settled = transition(after, old).mode;
    expect(settled.draw).toEqual(after.draw);
    expect(settled.pointer).toEqual(after.pointer);
    expect(settled.overlay).toEqual(after.overlay);
  });

  it('an equal-geometry resize does not invalidate the command: oo still undoes one shape', () => {
    const m = rowMode('Move');
    const old = cmdEvent(m, 'CANCEL', { x: 500, y: 350 });
    const same = { ...m.layout, revision: m.layout.revision + 3 };
    const after = apply(m, { type: 'layout-changed', tMs: ms(6000), layout: same });
    expect(ops(transition(after, old).mode)).toHaveLength(ops(m).length - 1);
  });

  it('a command built for the NEW layout acts after the resize', () => {
    const m = rowMode('Move');
    const after = apply(m, { type: 'layout-changed', tMs: ms(6000), layout: resized(m) });
    const fresh = cmdEvent(after, 'CANCEL', { x: 500, y: 350 });
    expect(ops(transition(after, fresh).mode)).toHaveLength(ops(m).length - 1);
  });

  it('a command with a wrong context or revision (either direction) never acts', () => {
    fc.assert(fc.property(
      fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'), fc.integer({ min: -3, max: 3 }).filter((d) => d !== 0),
      fc.boolean(),
      (command, delta, onContext) => {
        const m = rowMode('Armed');
        const ev = cmdEvent(m, command, canvasPoint(m, 300, 250), 'voice', nextId++,
          onContext ? { context: m.context + delta } : { layoutRevision: m.layout.revision + delta });
        ignored(m, transition(m, ev).mode);
      }), RUNS);
  });
});

// ---- native controls share the operations ----------------------------------------------------------

describe('command table: native controls share the operations (R8.5, R?-clutch)', () => {
  // Validates: R8.5, R?-clutch, R?-command-table
  it('native Lock from Tracking: Held at the last displayed point; again: Reanchor; Cancel: back to Held', () => {
    let m = rowMode('Move');
    m = act(m, { kind: 'clutch' });
    expect(m.pointer.kind).toBe('Held');
    if (m.pointer.kind === 'Held') expect(m.pointer.position).toEqual(HELD_AT);
    m = act(m, { kind: 'clutch' });
    expect(m.pointer.kind).toBe('Reanchor');
    m = act(m, { kind: 'cancel' });
    expect(m.pointer.kind).toBe('Held');
  });

  it('native Cancel in Held starts Reanchor and keeps A and the shapes', () => {
    const m = rowMode('HeldPreview');
    const after = act(m, { kind: 'cancel' });
    expect(after.pointer.kind).toBe('Reanchor');
    expect(after.draw).toEqual(m.draw);
  });

  it('native Lock needs Tracking and no Overlay: with Menu open or an inactive pointer it changes nothing', () => {
    ignored(rowMode('Menu'), act(rowMode('Menu'), { kind: 'clutch' }));
    ignored(rowMode('Inactive'), act(rowMode('Inactive'), { kind: 'clutch' }));
  });
});

// ---- Held keeps A, Rest drops A --------------------------------------------------------------------

describe('Held keeps A; Rest drops A and keeps the ink', () => {
  // Validates: R?-clutch, R8.6, R13.6
  it('face loss while Held (availability locked) keeps the held point, A and the shapes', () => {
    const m = rowMode('HeldPreview');
    const after = apply(m, {
      type: 'availability', tMs: ms(7000), state: 'locked',
      tag: { generation: m.generation, context: m.context, request: 1 },
    });
    expect(after.pointer.kind).toBe('Held');
    expect(after.draw).toEqual(m.draw);
  });

  it('Pause from Held enters Rest: A is dropped, the shapes stay', () => {
    const m = rowMode('HeldPreview');
    const after = act(m, { kind: 'pause' });
    expect(after.availability).toBe('Rest');
    expect(after.draw.phase.kind).not.toBe('Preview');
    expect(ops(after)).toEqual(ops(m));
  });
});

// ---- resolve() existence and purity (assumed interface) --------------------------------------------

describe('resolve(state, command, source, target) (assumed interface, src/core/commandTable.ts)', () => {
  // Validates: R?-command-table - "Pure `resolve(state, command, source, target)` implementing the cd table".
  type Resolve = (state: AppMode, command: Command, source: 'voice' | 'mouth', target: TargetId | null) => unknown;
  async function bind(): Promise<Resolve> {
    let mod: Record<string, unknown>;
    try {
      mod = await import('../../src/core/commandTable.ts') as Record<string, unknown>;
    } catch (cause) {
      throw new Error('apps/web/src/core/commandTable.ts is not implemented yet (task 10.3): expected-failing', { cause });
    }
    if (typeof mod['resolve'] !== 'function') throw new Error('commandTable.ts does not export resolve() (task 10.3): expected-failing');
    return mod['resolve'] as Resolve;
  }
  const freeze = <T,>(v: T): T => {
    if (typeof v === 'object' && v !== null && !Object.isFrozen(v)) {
      Object.freeze(v);
      for (const k of Object.keys(v)) freeze((v as Record<string, unknown>)[k]);
    }
    return v;
  };

  it('every row x command x source has a defined, deterministic result and does not mutate its input', async () => {
    const resolve = await bind();
    for (const row of ROWS) {
      for (const inputMode of ['Voice', 'Voice_Rest'] as const) {
        const m = freeze(structuredClone(rowMode(row, inputMode)));
        for (const c of ['PLACE', 'CLUTCH', 'CANCEL'] as const) {
          for (const s of ['voice', 'mouth'] as const) {
            for (const target of [null, 'canvas', CONTROL.line] as const) {
              const a = resolve(m, c, s, target);
              expect(a, `${row}/${inputMode}/${c}/${s}/${String(target)}`).toBeDefined();
              expect(resolve(m, c, s, target)).toEqual(a);
            }
          }
        }
      }
    }
  });
});
