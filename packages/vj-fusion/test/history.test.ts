// Task 5.3 [test] - @vj/fusion causal latch (latchAt) over the pointer history ring.
// Validates: R14.6 (Latched_Position = position at onset - LATCH_LEAD_MS, missing sample rejects),
//            R5.8 (latch lead swept at 0/100/150 ms on one trace), R13.14 / R14.3 (invalid face defeats the latch).
// Property: P29 (latch part: "the Latched_Position is the sample at onset - LATCH_LEAD_MS").
// Interface source: packages/vj-fusion/src/{history,types}.ts, ARCHITECTURE-v2 section 2 "Join":
//   copy the latest sample at or before the lookup, requiring freshness, eligibility, context and layout match;
//   a newer invalid sample at or before the lookup defeats the latch (no fall back to an older one).
// Assumption stated for the implementer: freshness is lookup - sample.tMs against pointerFreshMs; the exact
// boundary (age == pointerFreshMs) is not asserted, only 119 (fresh) and 121 (stale).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { ContextId, MonoMs, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { latchAt } from '../src/history.ts';
import type { Latch, LatchConfig, PointerSample } from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const ms = (n: number): MonoMs => n as MonoMs;
const CTX: ContextId = 1;
const REV = 3;
const CFG: LatchConfig = {
  latchLeadMs: CONSTANTS.fusion.LATCH_LEAD_MS,
  pointerFreshMs: CONSTANTS.fusion.POINTER_FRESH_MS,
};
const withLead = (latchLeadMs: number): LatchConfig => ({ ...CFG, latchLeadMs });

interface SampleOptions {
  readonly context?: ContextId;
  readonly layoutRevision?: number;
  readonly eligible?: boolean;
  readonly targetId?: TargetId | null;
}
/** A pointer sample whose positions are unique per time, so the chosen sample is identifiable. */
function pointer(tMs: number, options: SampleOptions = {}): PointerSample {
  return {
    context: options.context ?? CTX,
    layoutRevision: options.layoutRevision ?? REV,
    tMs: ms(tMs),
    raw: { x: tMs / 10, y: tMs / 20 },
    aim: { x: tMs / 10 + 1, y: tMs / 20 + 1 },
    position: { x: tMs / 10 + 2, y: tMs / 20 + 2 },
    targetId: options.targetId === undefined ? 'canvas' : options.targetId,
    eligible: options.eligible ?? true,
  };
}
/** Samples every 33 ms from 1000: 1000, 1033, ... */
const ring = (n = 30): PointerSample[] => Array.from({ length: n }, (_, i) => pointer(1000 + i * 33));
function expectedLatch(sample: PointerSample, context = CTX, layoutRevision = REV): Latch {
  if (sample.aim === null || sample.position === null) throw new Error('test sample must have positions');
  return { context, layoutRevision, sampleMs: sample.tMs, aim: sample.aim, position: sample.position, targetId: sample.targetId };
}
const freezeAll = (history: readonly PointerSample[]): readonly PointerSample[] => Object.freeze(history.map((s) => Object.freeze({ ...s })));

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

describe('latchAt: causal lookup at onset - LATCH_LEAD_MS (Validates: R14.6, R5.8; Property 29)', () => {
  it.each([
    [0, 1495],
    [100, 1396],
    [150, 1330],
  ] as const)('latch sweep: lead %i ms latches the latest sample at or before onset - lead (sample %i)', (lead, sampleMs) => {
    // Feature: vocal-joystick, Property 29: Latch, context change, lockout
    const history = ring();
    const latch = latchAt(history, ms(1500), CTX, REV, withLead(lead));
    const chosen = history.find((s) => s.tMs === sampleMs);
    expect(chosen).toBeDefined();
    if (chosen === undefined) return;
    expect(latch).toEqual(expectedLatch(chosen));
  });

  it('the three leads latch three different samples on one trace (the sweep is observable)', () => {
    const history = ring();
    const ms0 = latchAt(history, ms(1500), CTX, REV, withLead(0))?.sampleMs;
    const ms100 = latchAt(history, ms(1500), CTX, REV, withLead(100))?.sampleMs;
    const ms150 = latchAt(history, ms(1500), CTX, REV, withLead(150))?.sampleMs;
    expect(new Set([ms0, ms100, ms150]).size).toBe(3);
  });

  it('includes a sample exactly at the lookup time ("at or before")', () => {
    const history = [pointer(1300), pointer(1400), pointer(1450)];
    expect(latchAt(history, ms(1500), CTX, REV, withLead(100))?.sampleMs).toBe(1400);
  });

  it('is causal: samples after the lookup never change the result', () => {
    const base = ring(12);
    const lookupLatch = latchAt(base, ms(1500), CTX, REV, CFG);
    expect(lookupLatch?.sampleMs).toBe(1363);
    const future = [...base, pointer(1401), pointer(1450), pointer(1600)];
    expect(latchAt(future, ms(1500), CTX, REV, CFG)).toEqual(lookupLatch);
  });

  it('returns null for an empty history and when every sample is after the lookup', () => {
    expect(latchAt([], ms(1500), CTX, REV, CFG)).toBeNull();
    expect(latchAt([pointer(1450), pointer(1500)], ms(1500), CTX, REV, CFG)).toBeNull();
  });

  it('rejects a stale sample (age 121 ms) and accepts a fresh one (age 119 ms)', () => {
    expect(latchAt([pointer(1400 - 119)], ms(1500), CTX, REV, CFG)?.sampleMs).toBe(1281);
    expect(latchAt([pointer(1400 - 121)], ms(1500), CTX, REV, CFG)).toBeNull();
  });

  it('a newer ineligible sample at or before the lookup defeats the latch (no fall back to the older eligible one)', () => {
    const history = [pointer(1300), pointer(1330, { eligible: false })];
    expect(latchAt(history, ms(1480), CTX, REV, CFG)).toBeNull();
    const older = [pointer(1300, { eligible: false }), pointer(1330)];
    expect(latchAt(older, ms(1480), CTX, REV, CFG)?.sampleMs).toBe(1330);
  });

  it('rejects a context or layout revision that differs from the request', () => {
    expect(latchAt([pointer(1390, { context: 2 })], ms(1500), CTX, REV, CFG)).toBeNull();
    expect(latchAt([pointer(1390, { layoutRevision: REV + 1 })], ms(1500), CTX, REV, CFG)).toBeNull();
    expect(latchAt([pointer(1390)], ms(1500), 2, REV, CFG)).toBeNull();
    expect(latchAt([pointer(1390)], ms(1500), CTX, REV + 1, CFG)).toBeNull();
  });

  it('keeps the target id of the latched sample, including a control target and null', () => {
    expect(latchAt([pointer(1390, { targetId: 'control:undo' })], ms(1500), CTX, REV, CFG)?.targetId).toBe('control:undo');
    expect(latchAt([pointer(1390, { targetId: null })], ms(1500), CTX, REV, CFG)?.targetId).toBeNull();
  });

  it('does not mutate the history', () => {
    const history = freezeAll(ring());
    expect(() => latchAt(history, ms(1500), CTX, REV, CFG)).not.toThrow();
  });

  // Random rings: strictly increasing times, mixed eligibility, context and layout revision.
  const ringArb = fc
    .array(
      fc.record({
        dt: fc.constantFrom(16, 33, 50, 100),
        eligible: fc.boolean(),
        context: fc.constantFrom(1, 1, 1, 2),
        revision: fc.constantFrom(3, 3, 3, 4),
      }),
      { minLength: 0, maxLength: 40 },
    )
    .map((rows) => {
      let t = 1000;
      return rows.map((r) => {
        t += r.dt;
        return pointer(t, { eligible: r.eligible, context: r.context, layoutRevision: r.revision });
      });
    });
  const requestArb = fc.record({
    history: ringArb,
    onsetOffset: fc.integer({ min: 0, max: 800 }),
    lead: fc.constantFrom(0, 100, 150),
  });

  const canon = (l: Latch | null): string =>
    l === null
      ? 'null'
      : JSON.stringify([l.context, l.layoutRevision, l.sampleMs, l.aim.x, l.aim.y, l.position.x, l.position.y, l.targetId]);

  function oracle(history: readonly PointerSample[], onset: number, lead: number): Latch | null | 'skip' {
    const lookup = onset - lead;
    const last = history.filter((s) => s.tMs <= lookup).at(-1);
    if (last === undefined) return null;
    const age = lookup - last.tMs;
    if (age === CFG.pointerFreshMs) return 'skip';
    if (age > CFG.pointerFreshMs || !last.eligible || last.context !== CTX || last.layoutRevision !== REV) return null;
    return expectedLatch(last);
  }

  it('Property 29: for any history the latch is the latest valid sample at or before onset - lead, else null', () => {
    fc.assert(
      fc.property(requestArb, ({ history, onsetOffset, lead }) => {
        const onset = 1000 + onsetOffset + 200;
        const expected = oracle(history, onset, lead);
        fc.pre(expected !== 'skip');
        return canon(latchAt(history, ms(onset), CTX, REV, withLead(lead))) === canon(expected === 'skip' ? null : expected);
      }),
      FC,
    );
  });

  it('Property 29: a larger lead never latches a later sample than a smaller lead', () => {
    fc.assert(
      fc.property(requestArb, fc.integer({ min: 0, max: 800 }), ({ history }, onsetOffset) => {
        const onset = 1200 + onsetOffset;
        const a = latchAt(history, ms(onset), CTX, REV, withLead(0));
        const b = latchAt(history, ms(onset), CTX, REV, withLead(100));
        const c = latchAt(history, ms(onset), CTX, REV, withLead(150));
        if (a === null || b === null || c === null) return true;
        return b.sampleMs <= a.sampleMs && c.sampleMs <= b.sampleMs;
      }),
      FC,
    );
  });

  it('negative control: a non-causal mutant (nearest sample, even after the lookup) is caught', () => {
    const mutant = (history: readonly PointerSample[], onset: number, lead: number): number | null => {
      const lookup = onset - lead;
      let best: PointerSample | null = null;
      for (const s of history) {
        if (best === null || Math.abs(s.tMs - lookup) < Math.abs(best.tMs - lookup)) best = s;
      }
      return best === null ? null : best.tMs;
    };
    expect(
      isFalsified(requestArb, ({ history, onsetOffset, lead }) => {
        const onset = 1000 + onsetOffset + 200;
        const lookup = onset - lead;
        const causal = history.filter((s) => s.tMs <= lookup).at(-1)?.tMs ?? null;
        const got = mutant(history, onset, lead);
        // the oracle (causal) and the mutant must agree for every input; any disagreement is a caught mutant
        return got === causal || (causal === null && got === null);
      }),
    ).toBe(true);
  });
});
