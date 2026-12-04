// v9-T[test] - voice words for the settings / teach windows: "select", "ok", "okay" act only in a modal; threshold and teach words.
// Validates: docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md
//   B.2 select the focused item by voice "select" / "ok" (the item's own name still works). The words must not act anywhere
//       else, so ordinary speech cannot place a point or start a stroke: the session ignores the `modal-select` intent
//       (only app.ts acts on it, while settings or Teach voice is open);
//   C.1 the exact words shown next to the items parse: "teach voice", "threshold", "higher" / "lower", "start teaching";
//   C.3 "higher" / "lower" step the threshold (intents threshold-up / threshold-down).
// Interface source: apps/web/src/model/voiceIntent.ts (parseVoiceCommand, 'modal-select'), core/session.ts (spokenAct).
// The `place` word "click" keeps placing: it is the control case. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, Availability, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';
import { describeIntent } from '../../src/ui/wordsCard.ts';

const FC = { numRuns: 50, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

const kindOf = (text: string, lang: 'en' | 'vi' = 'en'): string | null => {
  const p = parseVoiceCommand(text, lang);
  return p.ok ? p.intent.kind : null;
};

describe('B.2 parsing "select" / "ok" / "okay"', () => {
  // Validates: v9 B.2 (voice "select" / "ok")
  it('"select", "ok" and "okay" parse to the modal-select intent in English', () => {
    for (const word of ['select', 'ok', 'okay']) expect(kindOf(word), word).toBe('modal-select');
  });

  it('the intent reads "select" in the heard card', () => {
    expect(describeIntent({ kind: 'modal-select' })).toBe('select');
  });

  it('"select" tolerates the usual filler before and after the word', () => {
    expect(kindOf('please select')).toBe('modal-select');
    expect(kindOf('select please')).toBe('modal-select');
  });

  it('"select" inside a longer command is not a modal-select', () => {
    expect(kindOf('select circle')).not.toBe('modal-select');
    expect(kindOf('circle select')).not.toBe('modal-select');
  });

  it('"click" still parses to place, so the two words are different intents', () => {
    expect(kindOf('click')).toBe('place');
    expect(kindOf('ok')).not.toBe('place');
  });
});

describe('C.1 / C.3 the words shown next to Teach voice and the threshold', () => {
  // Validates: v9 C.1 ("say: teach voice", "say: threshold", "say: higher / lower"), C.2 ("say start teaching")
  it('each phrase parses to its intent', () => {
    const table: ReadonlyArray<readonly [string, string]> = [
      ['teach voice', 'set-teach'], ['threshold', 'set-threshold'], ['voice match threshold', 'set-threshold'],
      ['higher', 'threshold-up'], ['lower', 'threshold-down'], ['start teaching', 'teach-start'],
      ['only my voice', 'set-speaker'], ['scroll down', 'settings-down'], ['scroll up', 'settings-up'],
    ];
    for (const [text, kind] of table) expect(kindOf(text), text).toBe(kind);
  });
});

// ---- session: the word never acts outside a modal -------------------------------------------------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; t: number }
function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  return { s, fx, t: 1000 };
}
const step = (r: Rig, dt = 10): MonoMs => { r.t += dt; return ms(r.t); };
const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: step(r), action }); };
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  const start = [...r.fx].reverse().find((e): e is Extract<AppEffect, { type: 'start-media' }> => e.type === 'start-media');
  if (start === undefined) throw new Error('no start-media effect');
  r.s.dispatch({ type: 'media-result', tMs: step(r), tag: start.tag, result: { ok: true, value: 'started' } });
  const m = r.s.state();
  const state: Availability = 'live';
  const tag: Tag = { generation: m.generation, context: m.context, request: 0 };
  r.s.dispatch({ type: 'availability', tMs: step(r), state, tag });
  return r;
}
const say = (r: Rig, text: string, at: Point | null): void => {
  const event: AppEvent = {
    type: 'spoken', tMs: step(r),
    value: { text, parse: parseVoiceCommand(text, 'en'), latchedPosition: at, onsetMs: ms(r.t) },
  };
  r.s.dispatch(event);
};
const inCanvas = (r: Rig, dx: number, dy: number): Point => {
  const c = r.s.state().layout.canvas;
  return { x: c.x + dx, y: c.y + dy };
};

describe('B.2 the session ignores the modal-select words', () => {
  // Validates: v9 B.2 ("ok/okay/select act only in a modal")
  it('in the studio "select", "ok" and "okay" change nothing and emit no effect, wherever the cursor is', () => {
    fc.assert(fc.property(
      fc.constantFrom('select', 'ok', 'okay'),
      fc.constantFrom<Point | null>(null, { x: 2, y: 2 }, { x: 600, y: 5 }),
      (word, at) => {
        const r = live();
        const before = r.s.state();
        r.fx.length = 0;
        say(r, word, at ?? inCanvas(r, 300, 200));
        say(r, word, at);
        expect(r.s.state()).toBe(before);
        expect(r.fx).toEqual([]);
      },
    ), FC);
  });

  it('with Pencil armed on the canvas they start no pen-down countdown and place nothing', () => {
    for (const tool of ['Free', 'ErasePen', 'Line'] as const) {
      const r = live();
      act(r, { kind: 'select-tool', tool });
      const before = r.s.state();
      r.fx.length = 0;
      for (const word of ['select', 'ok', 'okay']) say(r, word, inCanvas(r, 300, 200));
      expect(r.s.state(), tool).toBe(before);
      expect(r.s.state().penDown ?? null, tool).toBeNull();
      expect(r.s.state().draw.phase, tool).toEqual({ kind: 'Armed', tool });
      expect(r.fx, tool).toEqual([]);
    }
  });

  it('with a two-point tool half drawn they do not place point B', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    const before = r.s.state();
    say(r, 'ok', inCanvas(r, 400, 200));
    expect(r.s.state()).toBe(before);
    expect(r.s.state().draw.ink.operations).toHaveLength(0);
  });

  it('control: the word "click" does act (it places point B)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    say(r, 'click', inCanvas(r, 400, 200));
    expect(r.s.state().draw.ink.operations).toHaveLength(1);
  });

  it('in Rest they change nothing either', () => {
    const r = live();
    act(r, { kind: 'pause' });
    const before = r.s.state();
    say(r, 'ok', inCanvas(r, 300, 200));
    expect(r.s.state()).toBe(before);
  });
});
