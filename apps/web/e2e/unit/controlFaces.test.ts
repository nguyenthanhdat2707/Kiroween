// v5-T2 [test] - controlFaces: what each head-pointer target shows (pure function of the session mode).
// Validates: debate v5 (docs/spec-debate/v5/DECISION.md) §1 (selected tool, colour and width are drawn as selected,
//            "outline + text, not colour alone": `pressed` plus a label), §3 (Undo reads "Cancel" while a draft exists),
//            §5 (Lock button shows its unlock state), §6 (the Pause target becomes Resume in Rest), R7.3 (every
//            target of the layout that the shell draws has a face).
// Interface source: apps/web/src/app.ts (controlFaces, exported), layout/index.ts, core/session.ts (PALETTE).
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, TargetId } from '@vj/contracts';
import type { AppMode, UiAction } from '../../src/model/index.ts';
import { controlFaces } from '../../src/app.ts';
import { createSession, PALETTE } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { CONTROL, STUDIO_TOOLBAR, colourTarget, widthTarget } from '../../src/layout/index.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

const COLOUR_IDS: readonly TargetId[] = PALETTE.colours.map(colourTarget);
const WIDTH_IDS: readonly TargetId[] = PALETTE.widths.map(widthTarget);
const TOOL_IDS = {
  Move: CONTROL.move, Line: CONTROL.line, Circle: CONTROL.circle, Rect: CONTROL.rect, Free: CONTROL.free,
} as const;
type ToolName = keyof typeof TOOL_IDS;

interface Rig { readonly s: Session; act(a: UiAction): void; mode(): AppMode }

function rig(): Rig {
  const s = createSession(STAGE, true);
  let t = 1000;
  let tag: { generation: number; context: number; request: number } | null = null;
  s.effects((e) => { if (e.type === 'start-media') tag = e.tag; });
  const act = (action: UiAction): void => { s.dispatch({ type: 'native-action', tMs: ms((t += 10)), action }); };
  act({ kind: 'start' });
  if (tag === null) throw new Error('no start-media effect');
  s.dispatch({ type: 'media-result', tMs: ms((t += 10)), tag, result: { ok: true, value: 'started' } });
  return { s, act, mode: () => s.state() };
}

const faceOf = (m: AppMode, id: TargetId, words = false) => {
  const f = controlFaces(m, words).get(id);
  if (f === undefined) throw new Error(`no face for ${id}`);
  return f;
};
const pressedIds = (m: AppMode, ids: readonly TargetId[]): TargetId[] =>
  ids.filter((id) => faceOf(m, id).pressed === true);

describe('coverage', () => {
  // Validates: debate v5 §1 (every tool, action, colour and width is a target the shell must draw)
  it('every STUDIO_TOOLBAR id, Stop and every palette cell has a face (property over mode and Words)', () => {
    fc.assert(fc.property(fc.boolean(), fc.constantFrom('stopped', 'live', 'rest'), (words, where) => {
      const r = rig();
      if (where === 'stopped') r.act({ kind: 'stop' });
      if (where === 'rest') r.act({ kind: 'pause' });
      const faces = controlFaces(r.mode(), words);
      for (const id of [...STUDIO_TOOLBAR, CONTROL.stop, ...COLOUR_IDS, ...WIDTH_IDS]) {
        const f = faces.get(id);
        expect(f, id).toBeDefined();
        expect(f!.label.length, id).toBeGreaterThan(0);
      }
    }), FC);
  });

  it('every target of the Voice Studio layout except the canvas has a face', () => {
    const r = rig();
    const faces = controlFaces(r.mode());
    for (const t of r.mode().layout.targets) {
      if (t.id === 'canvas') continue;
      expect(faces.has(t.id), t.id).toBe(true);
    }
  });

  it('colour cells carry a swatch and width cells a stroke sample, so colour is not the only cue', () => {
    const m = rig().mode();
    PALETTE.colours.forEach((c, i) => expect(faceOf(m, COLOUR_IDS[i]!).swatch).toBe(c));
    PALETTE.widths.forEach((w, i) => expect(faceOf(m, WIDTH_IDS[i]!).stroke).toBe(w));
  });
});

describe('selected ink', () => {
  // Validates: debate v5 §1 (selected colour and width drawn as selected)
  it('exactly one colour cell and one width cell are pressed: the current ink (property)', () => {
    fc.assert(fc.property(
      fc.nat().map((n) => n % PALETTE.colours.length), fc.nat().map((n) => n % PALETTE.widths.length),
      (ci, wi) => {
        const r = rig();
        r.act({ kind: 'select-colour', colour: PALETTE.colours[ci]! });
        r.act({ kind: 'select-width', widthPx: PALETTE.widths[wi]! });
        expect(pressedIds(r.mode(), COLOUR_IDS)).toEqual([COLOUR_IDS[ci]]);
        expect(pressedIds(r.mode(), WIDTH_IDS)).toEqual([WIDTH_IDS[wi]]);
        expect(r.mode().draw.ink.colour).toBe(PALETTE.colours[ci]);
        expect(r.mode().draw.ink.widthPx).toBe(PALETTE.widths[wi]);
      },
    ), FC);
  });

  it('exactly one of each is pressed in the initial mode too', () => {
    const m = rig().mode();
    expect(pressedIds(m, COLOUR_IDS)).toEqual([colourTarget(m.draw.ink.colour)]);
    expect(pressedIds(m, WIDTH_IDS)).toEqual([widthTarget(m.draw.ink.widthPx)]);
  });
});

describe('selected tool', () => {
  // Validates: debate v5 §1 (selected tool drawn as selected)
  it('only the active tool is pressed in Move, Armed and Preview (property)', () => {
    const tools: readonly ToolName[] = ['Move', 'Line', 'Circle', 'Rect', 'Free'];
    fc.assert(fc.property(fc.constantFrom(...tools), fc.constantFrom('select', 'armed', 'point'), (tool, step) => {
      const r = rig();
      r.act({ kind: 'select-tool', tool });
      const canvas = r.mode().layout.canvas;
      if (step === 'point' && tool !== 'Move') r.act({ kind: 'place', position: { x: canvas.x + 200, y: canvas.y + 150 } });
      expect(pressedIds(r.mode(), Object.values(TOOL_IDS))).toEqual([TOOL_IDS[tool]]);
    }), FC);
  });

  it('a fresh studio has Move pressed', () => {
    expect(pressedIds(rig().mode(), Object.values(TOOL_IDS))).toEqual([CONTROL.move]);
  });
});

describe('Undo face', () => {
  const canvasPoint = (r: Rig, dx: number, dy: number) => ({ x: r.mode().layout.canvas.x + dx, y: r.mode().layout.canvas.y + dy });

  // Validates: debate v5 §3 (Cancel iff a draft exists; v9 D: English labels)
  it('reads "Cancel" iff a draft exists: Armed, a pen-down countdown and Preview yes, Move and a committed shape no (property)', () => {
    fc.assert(fc.property(fc.constantFrom<'Line' | 'Circle' | 'Rect' | 'Free'>('Line', 'Circle', 'Rect', 'Free'), (tool) => {
      const r = rig();
      const label = () => faceOf(r.mode(), CONTROL.undo).label;
      expect(label()).not.toBe('Cancel');
      r.act({ kind: 'select-tool', tool });
      expect(r.mode().draw.phase.kind).toBe('Armed');
      expect(label()).toBe('Cancel');
      r.act({ kind: 'place', position: canvasPoint(r, 100, 100) });
      if (tool === 'Free') {
        // v9 A: the click starts the pen-down countdown; the pen is still Armed (a draft) until PEN_DOWN_DELAY_MS passes.
        expect(r.mode().draw.phase.kind).toBe('Armed');
        expect(r.mode().penDown).toBeTruthy();
      } else {
        expect(r.mode().draw.phase.kind).toBe('Preview');
      }
      expect(label()).toBe('Cancel');
      if (tool !== 'Free') {
        r.act({ kind: 'place', position: canvasPoint(r, 420, 280) });
        expect(r.mode().draw.ink.operations).toHaveLength(1);
        expect(r.mode().draw.phase.kind).toBe('Move');
        expect(label()).not.toBe('Cancel');
      } else {
        r.act({ kind: 'select-tool', tool: 'Move' });
        expect(label()).not.toBe('Cancel');
      }
    }), FC);
  });

  it('the Undo face shows how many operations an undo would remove', () => {
    const r = rig();
    expect(faceOf(r.mode(), CONTROL.undo).label).toContain('0');
    r.act({ kind: 'select-tool', tool: 'Line' });
    r.act({ kind: 'place', position: canvasPoint(r, 100, 100) });
    r.act({ kind: 'place', position: canvasPoint(r, 420, 280) });
    expect(faceOf(r.mode(), CONTROL.undo).label).toContain('1');
  });
});

describe('Lock face', () => {
  // Validates: debate v5 §5 (Lock button shows its unlock state while Held); v9 D (English UI):
  // "Lock" when free, "Release" (pressed) while Held.
  it('shows "Release" (pressed) while Held and "Lock" otherwise', () => {
    const r = rig();
    const before = faceOf(r.mode(), CONTROL.lock);
    expect(before.label).toBe('Lock');
    expect(before.pressed).not.toBe(true);
    r.act({ kind: 'clutch' });
    expect(r.mode().pointer.kind).toBe('Held');
    const held = faceOf(r.mode(), CONTROL.lock);
    expect(held.label).toBe('Release');
    expect(held.pressed).toBe(true);
    expect(held.label).not.toBe(before.label);
  });

  it('shows "Release" in Held for both Words and sound hints', () => {
    for (const words of [false, true]) {
      const r = rig();
      r.act({ kind: 'clutch' });
      expect(faceOf(r.mode(), CONTROL.lock, words).label).toBe('Release');
    }
  });
});

describe('Pause face', () => {
  // Validates: debate v5 §6 (the Pause target becomes Resume and accepts a wink in Rest)
  it('is "Resume" in Rest and not in any other state', () => {
    const r = rig();
    expect(faceOf(r.mode(), CONTROL.pause).label).not.toBe('Resume');
    r.act({ kind: 'pause' });
    expect(r.mode().availability).toBe('Rest');
    expect(faceOf(r.mode(), CONTROL.pause).label).toBe('Resume');
    expect(faceOf(r.mode(), CONTROL.pause).disabled).not.toBe(true);
    r.act({ kind: 'resume' });
    expect(faceOf(r.mode(), CONTROL.pause).label).not.toBe('Resume');
  });

  it('Resume stays enabled for Words and sound hints alike (property)', () => {
    fc.assert(fc.property(fc.boolean(), (words) => {
      const r = rig();
      r.act({ kind: 'pause' });
      const f = faceOf(r.mode(), CONTROL.pause, words);
      expect(f.label).toBe('Resume');
      expect(f.disabled).not.toBe(true);
    }), FC);
  });
});

// ---- v5-T5: on-screen guide (owner 2026-12-01) -----------------------------------------------------------------

/** A mode before Start: availability 'stopped', so the Start face is the primary action. */
const stoppedMode = (): AppMode => createSession(STAGE, true).state();
const ALL_MODES = ['stopped', 'live', 'rest', 'held'] as const;
function modeAt(where: (typeof ALL_MODES)[number]): AppMode {
  if (where === 'stopped') return stoppedMode();
  const r = rig();
  if (where === 'rest') r.act({ kind: 'pause' });
  if (where === 'held') r.act({ kind: 'clutch' });
  return r.mode();
}

describe('Help face (guide on/off)', () => {
  // Validates: owner request 2026-12-01 (guide switch is a head target): label, hint and pressed follow the guide flag
  it('guide on (the default): label "Guide", hint "on", pressed', () => {
    const m = rig().mode();
    for (const f of [faceOf(m, CONTROL.help), controlFaces(m, false, true).get(CONTROL.help)!]) {
      expect(f.label).toBe('Guide');
      expect(f.hint).toBe('on');
      expect(f.pressed).toBe(true);
    }
  });

  it('guide off: label "Guide", hint "off", not pressed', () => {
    const f = controlFaces(rig().mode(), false, false).get(CONTROL.help)!;
    expect(f.label).toBe('Guide');
    expect(f.hint).toBe('off');
    expect(f.pressed).not.toBe(true);
  });

  it('Help is never disabled and is the last STUDIO_TOOLBAR id (property over mode, Words and guide)', () => {
    expect(STUDIO_TOOLBAR.at(-1)).toBe(CONTROL.help);
    fc.assert(fc.property(fc.constantFrom(...ALL_MODES), fc.boolean(), fc.boolean(), (where, words, guide) => {
      const f = controlFaces(modeAt(where), words, guide).get(CONTROL.help)!;
      expect(f.disabled).not.toBe(true);
      expect(f.pressed === true).toBe(guide);
      expect(f.hint).toBe(guide ? 'on' : 'off');
    }), FC);
  });

  it('every target of the Voice Studio layout still has a face with guide off', () => {
    const m = rig().mode();
    const faces = controlFaces(m, false, false);
    for (const t of m.layout.targets) if (t.id !== 'canvas') expect(faces.has(t.id), t.id).toBe(true);
  });
});

describe('guide off clears hints', () => {
  const TOP: readonly TargetId[] = [...STUDIO_TOOLBAR, CONTROL.stop];

  // Validates: owner request 2026-12-01 ("with guide = false every face except Help and Start has hint ''")
  it('every top-row face except Help, and Stop, has hint "" with guide off (property over mode and Words)', () => {
    fc.assert(fc.property(fc.constantFrom(...ALL_MODES), fc.boolean(), (where, words) => {
      const faces = controlFaces(modeAt(where), words, false);
      for (const id of TOP) {
        if (id === CONTROL.help) continue;
        expect(faces.get(id)!.hint, id).toBe('');
      }
    }), FC);
  });

  it('guide on gives a non-empty hint to every top-row face (so "off" is a real change) (property)', () => {
    fc.assert(fc.property(fc.constantFrom(...ALL_MODES), fc.boolean(), (where, words) => {
      const faces = controlFaces(modeAt(where), words, true);
      for (const id of TOP) expect(faces.get(id)!.hint, id).not.toBe('');
    }), FC);
  });

  it('the Start face keeps its hint with guide off, stopped ("camera + mic") and running ("running")', () => {
    expect(controlFaces(stoppedMode(), false, false).get(CONTROL.start)!.hint).toBe('camera + mic');
    expect(controlFaces(rig().mode(), false, false).get(CONTROL.start)!.hint).toBe('running');
  });

  it('guide off changes hints only: labels, pressed and disabled of every other face equal the guide-on faces (property)', () => {
    fc.assert(fc.property(fc.constantFrom(...ALL_MODES), fc.boolean(), (where, words) => {
      const m = modeAt(where);
      const on = controlFaces(m, words, true);
      const off = controlFaces(m, words, false);
      expect([...off.keys()]).toEqual([...on.keys()]);
      for (const [id, f] of on) {
        if (id === CONTROL.help) continue; // Help's own state (hint, pressed) is the guide flag itself
        const g = off.get(id)!;
        expect(g.label, id).toBe(f.label);
        expect(g.pressed, id).toBe(f.pressed);
        expect(g.disabled, id).toBe(f.disabled);
        expect(g.icon, id).toBe(f.icon);
      }
    }), FC);
  });

  // The implementation clears hints before it builds the colour and width cells, so those keep theirs. Their hints
  // ("active", "<n> px") state the current ink rather than explain a control; this pins that behaviour.
  it('colour and width cells keep their hints with guide off (they show the current ink, not a guide)', () => {
    const m = rig().mode();
    const on = controlFaces(m, false, true);
    const off = controlFaces(m, false, false);
    for (const id of [...COLOUR_IDS, ...WIDTH_IDS]) expect(off.get(id)!.hint, id).toBe(on.get(id)!.hint);
  });
});

describe('Stop face', () => {
  // Validates: owner request 2026-12-01 (short label "Stop", hint "camera + mic")
  it('label "Stop", hint "camera + mic" with the guide on, in every mode (property)', () => {
    fc.assert(fc.property(fc.constantFrom(...ALL_MODES), fc.boolean(), (where, words) => {
      const f = controlFaces(modeAt(where), words, true).get(CONTROL.stop)!;
      expect(f.label).toBe('Stop');
      expect(f.hint).toBe('camera + mic');
    }), FC);
  });

  it('keeps the label "Stop" with the guide off (the hint is cleared)', () => {
    const f = controlFaces(rig().mode(), false, false).get(CONTROL.stop)!;
    expect(f.label).toBe('Stop');
    expect(f.hint).toBe('');
  });
});

describe('Lock face hint in Words mode', () => {
  // Validates: owner request 2026-12-01 (Words mode names the gesture); v9 D: the English wording "close 2 eyes"
  // (both eyes closed, docs/INTERACTION-FROZEN.md "Lock / unlock the cursor").
  it('is "close 2 eyes" in Words mode, locked or not; the sound hint "ee" otherwise', () => {
    for (const where of ['live', 'held'] as const) {
      const m = modeAt(where);
      expect(controlFaces(m, true, true).get(CONTROL.lock)!.hint).toBe('close 2 eyes');
      expect(controlFaces(m, false, true).get(CONTROL.lock)!.hint).toBe('ee');
    }
  });
});
