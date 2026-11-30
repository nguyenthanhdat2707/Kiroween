// Task 14.1 [test] - undo, redo and History routing through the session reducer (tasks 9.1, 10.3).
// Validates: R8.4, R9.8, R9.10, R?-undo-history, R?-command-table (Properties 22, P?-history).
// Spec source: tasks.md 9.1/10.3/14.1; cd findings "Bang phan giai lenh" and "Undo va feedback nguoi dung"
// (kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md).
//
// Drives the public `transition` on a hand-built Tracking mode (the session has no event that sets the pointer,
// so a Tracking pointer is part of the starting AppMode). Everything is observed through AppMode and AppEffect:
// `draw.ink.operations`, `draw.phase`, `overlay`. Native actions used: 'history', 'redo', 'back-to-mark', 'cancel',
// 'undo'.
//
// ASSUMED: the native 'back-to-mark' action carries `index` = the index of the newest shape that is KEPT
// (bench history.js `countAfter(k)`: shapes after k are removed as one batch) and confirms in a single action
// while the History overlay is open. Revision-guard behaviour is tested on the pure model in history.test.ts.
// Tests that need 10.3 (redo, History, CLUTCH) fail against the current `// task 10.3` stubs: expected-failing.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, Command, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, AppMode, UiAction } from '../../src/model/index.ts';
import { initialMode, transition } from '../../src/core/session.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

class Driver {
  mode: AppMode;
  fx: AppEffect[] = [];
  private t = 1000;
  private id = 0;

  constructor(mode?: AppMode) {
    this.mode = mode ?? {
      ...initialMode(STAGE, null, 'Voice Studio'),
      availability: 'live',
      pointer: { kind: 'Tracking', position: { x: 400, y: 300 }, offset: { x: 0, y: 0 } },
    };
  }

  private step(e: AppEvent): void {
    const r = transition(this.mode, e);
    this.mode = r.mode;
    this.fx.push(...r.effects);
  }

  action(action: UiAction): void {
    this.step({ type: 'native-action', tMs: ms((this.t += 10)), action });
  }

  /** A fresh-ID command built against the CURRENT context and layout revision. */
  command(command: Command, at: Point, source: 'voice' | 'mouth' = 'voice'): void {
    const tMs = ms((this.t += 10));
    this.step({
      type: 'command',
      tMs,
      value: {
        id: ++this.id, context: this.mode.context, layoutRevision: this.mode.layout.revision,
        tMs, onsetMs: ms(tMs - 50), command, source, rawPosition: at, latchedPosition: at, targetId: null,
      },
    });
  }

  get ops() { return this.mode.draw.ink.operations; }
  get phase() { return this.mode.draw.phase.kind; }
  get overlay() { return this.mode.overlay.kind; }
  inCanvas(dx: number, dy: number): Point {
    return { x: this.mode.layout.canvas.x + dx, y: this.mode.layout.canvas.y + dy };
  }

  /** One finished Line: tool choice, point A, point B (two PLACE commands). */
  commitShape(i: number): void {
    const a = this.inCanvas(100 + (i % 7) * 40, 100 + (i % 5) * 30);
    this.action({ kind: 'select-tool', tool: 'Line' });
    this.command('PLACE', a);
    this.command('PLACE', { x: a.x + 80 + i, y: a.y + 10 });
  }
}

const withShapes = (n: number): Driver => {
  const d = new Driver();
  for (let i = 0; i < n; i++) d.commitShape(i);
  return d;
};
const ANYWHERE: Point = { x: 500, y: 350 };

// ---- the cd counting scenario ----------------------------------------------------------------------

describe('history through the session: cd scenario 5 -> 5 -> 4 -> 4 -> 1 -> 4 -> 3 -> 4', () => {
  // Feature: vocal-joystick, Property P?-history / P?-command-table
  // Validates: R8.4, R9.8, R?-undo-history, R?-command-table
  it('five numbered shapes: cancel draft and Menu, Undo, History view and cancel, batch Undo, Redo, Undo, new shape', () => {
    const d = withShapes(5);
    const five = [...d.ops];
    expect(five).toHaveLength(5);
    const counts: number[] = [d.ops.length];

    // draft: tool armed, point A placed, then oo -> the draft goes, the five shapes stay
    d.action({ kind: 'select-tool', tool: 'Line' });
    d.command('PLACE', d.inCanvas(300, 250));
    expect(d.phase).toBe('Preview');
    d.command('CANCEL', ANYWHERE);
    expect(d.phase).toBe('Move');
    expect(d.mode.layout.previewSnap).toBeNull();
    // Menu: oo closes it and nothing else
    d.action({ kind: 'menu', position: { x: 500, y: 300 } });
    expect(d.overlay).toBe('Menu');
    d.command('CANCEL', ANYWHERE);
    expect(d.overlay).toBe('None');
    counts.push(d.ops.length);

    // oo at Move: Undo one
    d.command('CANCEL', ANYWHERE);
    counts.push(d.ops.length);
    const four = [...d.ops];
    expect(four).toEqual(five.slice(0, 4));

    // History: view the newest 3, then close without confirming
    d.action({ kind: 'history' });
    expect(d.overlay).toBe('History');
    d.command('CANCEL', ANYWHERE);
    expect(d.overlay).toBe('None');
    counts.push(d.ops.length);
    expect(d.ops).toEqual(four);

    // History again, one confirmed "back to mark": keep shape 0, remove the three after it
    d.action({ kind: 'history' });
    d.action({ kind: 'back-to-mark', index: 0 });
    counts.push(d.ops.length);
    expect(d.ops).toEqual(four.slice(0, 1));

    // Redo restores exactly that batch of three, same order
    d.action({ kind: 'redo' });
    counts.push(d.ops.length);
    expect(d.ops).toEqual(four);

    d.command('CANCEL', ANYWHERE);
    counts.push(d.ops.length);

    d.commitShape(9);
    counts.push(d.ops.length);
    expect(counts).toEqual([5, 5, 4, 4, 1, 4, 3, 4]);

    // the new shape cleared Redo
    const afterNew = [...d.ops];
    d.action({ kind: 'redo' });
    expect(d.ops).toEqual(afterNew);
  });
});

// ---- native undo / redo ----------------------------------------------------------------------------

describe('undo and redo share one implementation (R8.5)', () => {
  // Feature: vocal-joystick, Property 22: Undo
  // Validates: R9.8, R?-undo-history
  it('property: n commits then n voice or native Undos show the blank canvas', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 6 }), fc.array(fc.boolean(), { minLength: 6, maxLength: 6 }),
      (n, viaVoice) => {
        const d = withShapes(n);
        for (let k = 0; k < n; k++) {
          const before = [...d.ops];
          if (viaVoice[k]) d.command('CANCEL', ANYWHERE); else d.action({ kind: 'undo' });
          expect(d.ops).toEqual(before.slice(0, -1));
        }
        expect(d.ops).toHaveLength(0);
      }), RUNS);
  });

  it('Undo then Redo restores the exact shape; a second Redo is a no-op', () => {
    const d = withShapes(3);
    const before = [...d.ops];
    d.action({ kind: 'undo' });
    expect(d.ops).toHaveLength(2);
    d.action({ kind: 'redo' });
    expect(d.ops).toEqual(before);
    d.action({ kind: 'redo' });
    expect(d.ops).toEqual(before);
  });

  it('three single Undos need three Redos', () => {
    const d = withShapes(4);
    const before = [...d.ops];
    for (let i = 0; i < 3; i++) d.action({ kind: 'undo' });
    for (let i = 1; i <= 3; i++) {
      d.action({ kind: 'redo' });
      expect(d.ops).toHaveLength(1 + i);
    }
    expect(d.ops).toEqual(before);
  });

  it('a new shape clears Redo; colour, width and Menu changes keep it', () => {
    const d = withShapes(3);
    d.action({ kind: 'undo' });
    d.action({ kind: 'menu', position: ANYWHERE });
    d.action({ kind: 'select-colour', colour: '#7C3AED' });
    d.action({ kind: 'select-width', widthPx: 8 });
    d.action({ kind: 'cancel' });
    d.action({ kind: 'redo' });
    expect(d.ops).toHaveLength(3); // redo survived style changes and Menu

    const e = withShapes(3);
    e.action({ kind: 'undo' });
    e.commitShape(11);
    const now = [...e.ops];
    e.action({ kind: 'redo' });
    expect(e.ops).toEqual(now);
  });

  it('negative control: Redo with nothing undone changes nothing at all', () => {
    const d = withShapes(2);
    const before = d.mode;
    d.action({ kind: 'redo' });
    expect(d.mode.draw).toEqual(before.draw);
    expect(d.ops).toHaveLength(2);
  });
});

// ---- History overlay -------------------------------------------------------------------------------

describe('History overlay', () => {
  // Validates: R?-undo-history, R?-command-table (History row: oo closes and keeps the shapes; ee does nothing)
  it('opens only from Move: not in Armed, not in Preview (the draft is untouched)', () => {
    const armed = withShapes(2);
    armed.action({ kind: 'select-tool', tool: 'Line' });
    armed.action({ kind: 'history' });
    expect(armed.overlay).toBe('None');

    const preview = withShapes(2);
    preview.action({ kind: 'select-tool', tool: 'Line' });
    preview.command('PLACE', preview.inCanvas(300, 250));
    preview.action({ kind: 'history' });
    expect(preview.overlay).toBe('None');
    expect(preview.phase).toBe('Preview');
  });

  it('never opens in Held: cd "Khong the dong thoi Held va co Overlay" (same rule as the Menu)', () => {
    for (const kind of ['history', 'menu'] as const) {
      const held = withShapes(2);
      held.mode = { ...held.mode, pointer: { kind: 'Held', position: { x: 400, y: 300 } } };
      held.action(kind === 'menu' ? { kind, position: { x: 500, y: 300 } } : { kind });
      expect(held.overlay, `${kind} in Held`).toBe('None');
    }
  });

  it('background targets are disabled while it is open: PLACE on the canvas and CLUTCH change nothing', () => {
    const d = withShapes(2);
    d.action({ kind: 'history' });
    expect(d.overlay).toBe('History');
    const before = d.mode;
    d.command('PLACE', d.inCanvas(200, 200));
    d.command('CLUTCH', d.inCanvas(200, 200));
    expect(d.mode.draw).toEqual(before.draw);
    expect(d.mode.pointer).toEqual(before.pointer);
    expect(d.overlay).toBe('History');
  });

  it('oo closes it and keeps every shape; the shapes stay for the PNG', () => {
    const d = withShapes(3);
    const before = [...d.ops];
    d.action({ kind: 'history' });
    d.command('CANCEL', ANYWHERE);
    expect(d.overlay).toBe('None');
    expect(d.ops).toEqual(before);
  });

  it('property: back-to-mark at index k keeps exactly shapes 0..k and one Redo restores the rest in order', () => {
    fc.assert(fc.property(fc.integer({ min: 2, max: 6 }), fc.nat(), (n, raw) => {
      const k = raw % (n - 1); // keep 1..n-1 shapes, remove at least one
      const d = withShapes(n);
      const all = [...d.ops];
      d.action({ kind: 'history' });
      d.action({ kind: 'back-to-mark', index: k });
      expect(d.ops).toEqual(all.slice(0, k + 1));
      d.action({ kind: 'redo' });
      expect(d.ops).toEqual(all);
    }), RUNS);
  });

  it('the highlight is not an Operation: export while the panel is open carries exactly the committed shapes (R9.10)', () => {
    const d = withShapes(3);
    d.action({ kind: 'history' });
    d.fx.length = 0;
    d.action({ kind: 'export' });
    const ex = d.fx.find((e) => e.type === 'export-ink');
    expect(ex).toBeDefined();
    if (ex !== undefined && ex.type === 'export-ink') expect(ex.operations).toEqual(d.ops);
  });

  it('one confirmed back-to-mark is one history step: the Undo count is the batch size, not repeated Undos', () => {
    const d = withShapes(5);
    const all = [...d.ops];
    d.action({ kind: 'history' });
    d.action({ kind: 'back-to-mark', index: 1 });
    expect(d.ops).toEqual(all.slice(0, 2));
    expect(d.overlay).toBe('None'); // confirming closes the panel
    d.action({ kind: 'redo' });
    expect(d.ops).toEqual(all);
  });
});
