// Task 14.1 [test] - Input_Mode exclusivity and mode changes (tasks 10.3, 11.3).
// Validates: R10.1, R10.2, R10.3, R10.7, R1.14, R?-command-table (Property 24).
// Spec source: design.md Property 24 ("a voice candidate is never accepted in Voice_Rest and a Jaw_Gesture never in
// Voice; with no valid Profile no Command_Event is emitted"), requirements R10.1/R10.2/R10.7, and the cd table
// header: "Khi Voice, bo qua ham cam. Khi VoiceRest, bo qua ba nhan co tieng."
//
// Scope: what the session reducer does with a CommandEvent of each `source` in each Input_Mode, mode switching
// as a context change that clears candidate history, and native controls in both modes. The jaw gesture machine
// itself (249/250/600/601 ms) is task 14.2; the missing-Voice_Rest-baseline lock (R10.3) lives in the composite
// Profile validation of task 11.3 and is not observable here without a full Profile, so it is not asserted.
// Tests that need 10.3 (CLUTCH, source filter) fail against the current stubs: expected-failing.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Command, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, AppMode, InputMode, UiAction } from '../../src/model/index.ts';
import { initialMode, transition } from '../../src/core/session.ts';
import { CONTROL, centreOf } from '../../src/layout/index.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const STAGE = { width: 1366, height: 768 } as const;
const ms = (n: number): MonoMs => n as MonoMs;
const MODES: readonly InputMode[] = ['Voice', 'Voice_Rest'];

let nextId = 1;
const cmd = (m: AppMode, command: Command, source: 'voice' | 'mouth', at: Point, id = nextId++): AppEvent => ({
  type: 'command', tMs: ms(5000),
  value: {
    id, context: m.context, layoutRevision: m.layout.revision, tMs: ms(5000), onsetMs: ms(4950),
    command, source, rawPosition: at, latchedPosition: at, targetId: null,
  },
});
const native = (action: UiAction, tMs = 6000): AppEvent => ({ type: 'native-action', tMs: ms(tMs), action });
const apply = (m: AppMode, e: AppEvent): AppMode => transition(m, e).mode;

/** Voice Studio, live, Tracking, two shapes already committed, in the given Input_Mode. */
function studio(inputMode: InputMode): AppMode {
  let m: AppMode = {
    ...initialMode(STAGE, null, 'Voice Studio'),
    availability: 'live', inputMode,
    pointer: { kind: 'Tracking', position: { x: 400, y: 300 }, offset: { x: 0, y: 0 } },
  };
  m = { ...m, draw: { ...m.draw, ink: { ...m.draw.ink, operations: [
    { tool: 'Line', a: { x: 10, y: 10 }, b: { x: 100, y: 10 }, colour: m.draw.ink.colour, widthPx: m.draw.ink.widthPx },
    { tool: 'Line', a: { x: 10, y: 50 }, b: { x: 100, y: 50 }, colour: m.draw.ink.colour, widthPx: m.draw.ink.widthPx },
  ] } } };
  return m;
}
const lineButton = (m: AppMode): Point => {
  const t = m.layout.targets.find((x) => x.id === CONTROL.line);
  if (t === undefined) throw new Error('no line control');
  return centreOf(t.rect);
};

/** Did the command change anything the user can observe? */
const changed = (a: AppMode, b: AppMode): boolean =>
  JSON.stringify([a.pointer, a.overlay, a.draw]) !== JSON.stringify([b.pointer, b.overlay, b.draw]);

// ---- Property 24: exclusivity ----------------------------------------------------------------------

describe('Property 24: Input_Mode exclusivity', () => {
  // Feature: vocal-joystick, Property 24: Input_Mode exclusivity and calibration lock
  // Validates: R10.2, R10.7, R?-command-table
  function probe(command: Command): { m: AppMode; at: Point } {
    const m = studio('Voice');
    return { m, at: command === 'PLACE' ? lineButton(m) : { x: 500, y: 350 } };
  }

  it('property: a command acts iff (Voice, voice) or (Voice_Rest, mouth, PLACE); every other pairing changes nothing', () => {
    fc.assert(fc.property(
      fc.constantFrom(...MODES), fc.constantFrom<'voice' | 'mouth'>('voice', 'mouth'),
      fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'),
      (mode, source, command) => {
        const { m: base, at } = probe(command);
        const m: AppMode = { ...base, inputMode: mode };
        const after = apply(m, cmd(m, command, source, at));
        const accepted = (mode === 'Voice' && source === 'voice') || (mode === 'Voice_Rest' && source === 'mouth' && command === 'PLACE');
        expect(changed(m, after)).toBe(accepted);
      }), RUNS);
  });

  it('R10.2: in Voice_Rest a voice PLACE, CLUTCH or CANCEL is ignored (the microphone is only a veto)', () => {
    const m = studio('Voice_Rest');
    for (const c of ['PLACE', 'CLUTCH', 'CANCEL'] as const) {
      const after = apply(m, cmd(m, c, 'voice', c === 'PLACE' ? lineButton(m) : { x: 500, y: 350 }));
      expect(after.pointer).toEqual(m.pointer);
      expect(after.overlay).toEqual(m.overlay);
      expect(after.draw).toEqual(m.draw);
    }
  });

  it('R10.2: in Voice a mouth PLACE (jaw gesture) is ignored', () => {
    const m = studio('Voice');
    const after = apply(m, cmd(m, 'PLACE', 'mouth', lineButton(m)));
    expect(after.draw).toEqual(m.draw);
  });

  it('R10.2: in Voice_Rest a mouth PLACE is the confirm: it arms the Line tool on the Line button', () => {
    const m = studio('Voice_Rest');
    const after = apply(m, cmd(m, 'PLACE', 'mouth', lineButton(m)));
    expect(after.draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
  });

  it('negative control: the same PLACE from the matching source in Voice does act', () => {
    const m = studio('Voice');
    expect(apply(m, cmd(m, 'PLACE', 'voice', lineButton(m))).draw.phase.kind).toBe('Armed');
  });

  it('R1.14: on Calibrate & Check (no Profile) no Command_Event of either source acts, in either mode', () => {
    fc.assert(fc.property(
      fc.constantFrom(...MODES), fc.constantFrom<'voice' | 'mouth'>('voice', 'mouth'),
      fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'),
      (mode, source, command) => {
        const m: AppMode = { ...initialMode(STAGE, null, 'Calibrate & Check'), availability: 'live', inputMode: mode };
        const after = apply(m, cmd(m, command, source, { x: 100, y: 100 }));
        expect(changed(m, after)).toBe(false);
      }), RUNS);
  });
});

// ---- switching -------------------------------------------------------------------------------------

describe('Input_Mode switching', () => {
  // Feature: vocal-joystick, Property 24
  // Validates: R10.1, R10.7
  it('R10.1: exactly one mode is active; selecting the active mode again is a no-op without effects', () => {
    for (const mode of MODES) {
      const m = studio(mode);
      const r = transition(m, native({ kind: 'set-input-mode', mode }));
      expect(r.mode).toBe(m);
      expect(r.effects).toHaveLength(0);
    }
  });

  it('R10.1: selecting the other mode makes it the only active mode', () => {
    for (const [from, to] of [['Voice', 'Voice_Rest'], ['Voice_Rest', 'Voice']] as const) {
      const after = apply(studio(from), native({ kind: 'set-input-mode', mode: to }));
      expect(after.inputMode).toBe(to);
      expect(MODES).toContain(after.inputMode);
    }
  });

  it('R10.7: a mode change advances the context, cancels the old context timers and syncs the pipeline (candidate history cleared)', () => {
    for (const [from, to] of [['Voice', 'Voice_Rest'], ['Voice_Rest', 'Voice']] as const) {
      const m = studio(from);
      const r = transition(m, native({ kind: 'set-input-mode', mode: to }, 7777));
      expect(r.mode.context).toBe(m.context + 1);
      expect(r.effects).toContainEqual({ type: 'cancel-timers', context: m.context });
      const sync = r.effects.find((e): e is Extract<AppEffect, { type: 'sync-context' }> => e.type === 'sync-context');
      expect(sync).toBeDefined();
      expect(sync?.context).toBe(m.context + 1);
      expect(sync?.cutoff).toBe(7777); // evidence before the change never counts
    }
  });

  it('R10.7: Pause also clears the candidate history (context advance + sync)', () => {
    for (const mode of MODES) {
      const m = studio(mode);
      const r = transition(m, native({ kind: 'pause' }, 7777));
      expect(r.mode.context).toBeGreaterThan(m.context);
      expect(r.effects.some((e) => e.type === 'sync-context' && e.cutoff === 7777)).toBe(true);
    }
  });

  it('R10.7/R14.7: a command made before the mode change never acts after it', () => {
    fc.assert(fc.property(fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'), (command) => {
      const m = studio('Voice');
      const old = cmd(m, command, 'voice', command === 'PLACE' ? lineButton(m) : { x: 500, y: 350 });
      const switched = apply(m, native({ kind: 'set-input-mode', mode: 'Voice_Rest' }));
      const back = apply(switched, native({ kind: 'set-input-mode', mode: 'Voice' })); // even back in the original mode
      for (const state of [switched, back]) {
        const after = apply(state, old);
        expect(after.pointer).toEqual(state.pointer);
        expect(after.draw).toEqual(state.draw);
        expect(after.overlay).toEqual(state.overlay);
      }
    }), RUNS);
  });

  it('a mode change keeps the drawing and a pending point A (only evidence is cleared)', () => {
    const base = studio('Voice');
    let m = apply(base, native({ kind: 'select-tool', tool: 'Line' }));
    m = apply(m, cmd(m, 'PLACE', 'voice', { x: m.layout.canvas.x + 200, y: m.layout.canvas.y + 200 }));
    expect(m.draw.phase.kind).toBe('Preview');
    const after = apply(m, native({ kind: 'set-input-mode', mode: 'Voice_Rest' }));
    expect(after.draw.ink.operations).toEqual(m.draw.ink.operations);
  });
});

// ---- Fixed controls in both modes ------------------------------------------------------------------

describe('Fixed_Controls provide MENU, Undo and CANCEL in Voice_Rest (R10.7, R8.5)', () => {
  // Validates: R10.7, R8.5
  it.each(MODES)('%s: native Menu opens, Cancel closes it, Undo removes exactly one shape', (mode) => {
    let m = studio(mode);
    m = apply(m, native({ kind: 'menu', position: { x: 500, y: 300 } }));
    expect(m.overlay.kind).toBe('Menu');
    m = apply(m, native({ kind: 'cancel' }));
    expect(m.overlay.kind).toBe('None');
    const n = m.draw.ink.operations.length;
    m = apply(m, native({ kind: 'undo' }));
    expect(m.draw.ink.operations).toHaveLength(n - 1);
  });

  it('native controls act the same whichever mode is active', () => {
    const results = MODES.map((mode) => {
      let m = studio(mode);
      m = apply(m, native({ kind: 'select-tool', tool: 'Line' }));
      return m.draw.phase;
    });
    expect(results[0]).toEqual(results[1]);
  });
});
