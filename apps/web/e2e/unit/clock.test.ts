// Task 7.2 [test] - audio capture clock: anchor, drift, gap, backlog, regression.
// Validates: R3.6 (one event clock, logged anchor), R3.8 (gap/stall resets), R17.1 (anchor deltas and resets are logged).
// Spec: ARCHITECTURE-v2 section 2 "One event clock"; CONSTANTS.fusion AUDIO_* and SAMPLE_GAP_TOLERANCE.
//
// ASSUMED INTERFACE (apps/web/src/audio/clock.ts did not exist when this file was written; reconcile with 6.4):
//   createAudioClock(): AudioClock
//   AudioClock.observe({ aMs, bMs, currentTimeS })   // performance.now() before (a) and after (b) reading AudioContext.currentTime
//   AudioClock.acceptBlock(block: AudioBlock): { accepted: boolean; reason: 'ok'|'unarmed'|'gap'|'regress'|'backlog' }
//   AudioClock.timeOfSample(index): MonoMs | null     // null while disarmed
//   AudioClock.state(): { armed: boolean; epoch: number }
//   AudioClock.log(): readonly { kind: 'armed'|'refresh'|'reset'; epoch: number; cause?: 'gap'|'regress'|'backlog'|'drift'; deltaMs?: number }[]
// Mapping under test: timeOfSample(k) = (a+b)/2 - currentTime*1000 + 1000*k/SAMPLE_RATE_HZ with the smallest valid bracket
// (newest on ties). Expected-failing until the clock exists.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AudioBlock } from '../../src/model/index.ts';
import { createAudioClock } from '../../src/audio/clock.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const F = CONSTANTS.fusion;
const SR = CONSTANTS.dsp.SAMPLE_RATE_HZ;
const BLOCK = F.WORKLET_BATCH_SAMPLES;
const ms = (n: number): MonoMs => n as MonoMs;

interface Probe { readonly aMs: number; readonly bMs: number; readonly currentTimeS: number }

/** A probe whose offset estimate is exactly `offsetMs` (mid - currentTime*1000). */
function probe(offsetMs: number, currentTimeS: number, bracketMs: number): Probe {
  const mid = offsetMs + currentTimeS * 1000;
  return { aMs: mid - bracketMs / 2, bMs: mid + bracketMs / 2, currentTimeS };
}

function block(firstSample: number, receivedMs: number, generation = 1): AudioBlock {
  return { generation, firstSample, pcm: new Float32Array(BLOCK), receivedMs: ms(receivedMs) };
}

/** Arms a clock with AUDIO_ANCHOR_OBSERVATIONS good probes at 100 ms spacing starting at currentTime 1.0 s. */
function armed(offsetMs: number): ReturnType<typeof createAudioClock> {
  const clock = createAudioClock();
  for (let i = 0; i < F.AUDIO_ANCHOR_OBSERVATIONS; i += 1) clock.observe(probe(offsetMs, 1 + i * 0.1, 1));
  return clock;
}

describe('arming (ARCHITECTURE-v2 section 2, audio)', () => {
  it('maps nothing and drops PCM until AUDIO_ANCHOR_OBSERVATIONS advancing probes with a tight bracket', () => {
    const clock = createAudioClock();
    expect(clock.state().armed).toBe(false);
    expect(clock.timeOfSample(0)).toBeNull();
    expect(clock.acceptBlock(block(0, 0))).toMatchObject({ accepted: false, reason: 'unarmed' });
    for (let i = 0; i < F.AUDIO_ANCHOR_OBSERVATIONS - 1; i += 1) clock.observe(probe(500, 1 + i * 0.1, 1));
    expect(clock.state().armed).toBe(false);
    clock.observe(probe(500, 1.2, 1));
    expect(clock.state().armed).toBe(true);
    expect(clock.acceptBlock(block(0, 500 + 10))).toMatchObject({ accepted: true });
  });

  it('probes with a bracket above AUDIO_ANCHOR_BRACKET_MAX_MS or a non-advancing currentTime do not count', () => {
    const wide = createAudioClock();
    for (let i = 0; i < 6; i += 1) wide.observe(probe(0, 1 + i * 0.1, F.AUDIO_ANCHOR_BRACKET_MAX_MS + 0.01));
    expect(wide.state().armed).toBe(false);

    const frozen = createAudioClock();
    for (let i = 0; i < 6; i += 1) frozen.observe(probe(0, 1, 1));
    expect(frozen.state().armed).toBe(false);

    const edge = createAudioClock();
    for (let i = 0; i < F.AUDIO_ANCHOR_OBSERVATIONS; i += 1) edge.observe(probe(0, 1 + i * 0.1, F.AUDIO_ANCHOR_BRACKET_MAX_MS));
    expect(edge.state().armed).toBe(true);
  });
});

describe('sample-to-time mapping', () => {
  it('uses the smallest bracket (newest on ties) and 1000*k/16000 per sample', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -100_000, max: 100_000 }),
        fc.array(fc.tuple(fc.integer({ min: -20, max: 20 }), fc.constantFrom(0.5, 1, 1.5, 2)), {
          minLength: F.AUDIO_ANCHOR_OBSERVATIONS,
          maxLength: F.AUDIO_ANCHOR_OBSERVATIONS,
        }),
        fc.integer({ min: 0, max: 5_000_000 }),
        (offset, jitters, k) => {
          const clock = createAudioClock();
          const estimates = jitters.map(([jitterTenthsMs, width], i) => ({
            width,
            offset: offset + jitterTenthsMs / 10,
            t: 1 + i * 0.1,
          }));
          for (const e of estimates) clock.observe(probe(e.offset, e.t, e.width));
          const minWidth = Math.min(...estimates.map((e) => e.width));
          const chosen = [...estimates].reverse().find((e) => e.width === minWidth);
          if (chosen === undefined) throw new Error('unreachable');
          const mapped = clock.timeOfSample(k);
          expect(mapped).not.toBeNull();
          expect(Math.abs((mapped as number) - (chosen.offset + (1000 * k) / SR))).toBeLessThan(1e-6);
        },
      ),
      RUNS,
    );
  });

  it('is replay-deterministic: the same probes and blocks give the same log', () => {
    const run = (): string => {
      const clock = armed(250);
      clock.acceptBlock(block(0, 260));
      clock.acceptBlock(block(BLOCK + 5, 280));
      clock.observe(probe(250 + 12, 2.5, 1));
      return JSON.stringify(clock.log());
    };
    expect(run()).toBe(run());
  });
});

describe('gap and regression (R3.8, SAMPLE_GAP_TOLERANCE = 0)', () => {
  it('accepts a contiguous block and rejects any positive skip as a gap, disarming into a new epoch', () => {
    expect(F.SAMPLE_GAP_TOLERANCE).toBe(0);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3000 }), fc.integer({ min: 0, max: 1_000_000 }), (skip, start) => {
        const clock = armed(100);
        const first = clock.acceptBlock(block(start, 100 + (1000 * (start + BLOCK)) / SR + 5));
        expect(first.accepted).toBe(true);
        const epoch = clock.state().epoch;
        const nextStart = start + BLOCK + skip;
        const verdict = clock.acceptBlock(block(nextStart, 100 + (1000 * (nextStart + BLOCK)) / SR + 5));
        if (skip === 0) {
          expect(verdict.accepted).toBe(true);
          expect(clock.state()).toEqual({ armed: true, epoch });
        } else {
          expect(verdict).toMatchObject({ accepted: false, reason: 'gap' });
          expect(clock.state()).toEqual({ armed: false, epoch: epoch + 1 });
          expect(clock.timeOfSample(nextStart)).toBeNull();
          expect(clock.log().some((e) => e.kind === 'reset' && e.cause === 'gap')).toBe(true);
          expect(clock.acceptBlock(block(nextStart + BLOCK, 0))).toMatchObject({ accepted: false, reason: 'unarmed' });
        }
      }),
      RUNS,
    );
  });

  it('rejects a block that starts before the expected index as a regression', () => {
    const clock = armed(100);
    clock.acceptBlock(block(1000, 100 + (1000 * (1000 + BLOCK)) / SR + 5));
    const verdict = clock.acceptBlock(block(1000 + BLOCK - 1, 500));
    expect(verdict).toMatchObject({ accepted: false, reason: 'regress' });
    expect(clock.timeOfSample(1000 + BLOCK - 1)).toBeNull();
  });
});

describe('queue backlog (AUDIO_BACKLOG_MAX_MS)', () => {
  it('accepts a queue of exactly the limit and resets above it', () => {
    const offset = 40;
    const start = 8000;
    const endTime = offset + (1000 * (start + BLOCK)) / SR;
    const atLimit = armed(offset);
    expect(atLimit.acceptBlock(block(start, endTime + F.AUDIO_BACKLOG_MAX_MS)).accepted).toBe(true);

    const over = armed(offset);
    const epoch = over.state().epoch;
    const verdict = over.acceptBlock(block(start, endTime + F.AUDIO_BACKLOG_MAX_MS + 0.01));
    expect(verdict).toMatchObject({ accepted: false, reason: 'backlog' });
    expect(over.state().armed).toBe(false);
    expect(over.state().epoch).toBe(epoch + 1);
    expect(over.log().some((e) => e.kind === 'reset' && e.cause === 'backlog')).toBe(true);
  });
});

describe('drift on refresh (AUDIO_ANCHOR_REFRESH_MS, AUDIO_ANCHOR_MAX_DELTA_MS)', () => {
  const refreshAt = 1.2 + F.AUDIO_ANCHOR_REFRESH_MS / 1000 + 0.05;

  it.each([
    { delta: 0, resets: false },
    { delta: F.AUDIO_ANCHOR_MAX_DELTA_MS, resets: false },
    { delta: -F.AUDIO_ANCHOR_MAX_DELTA_MS, resets: false },
    { delta: F.AUDIO_ANCHOR_MAX_DELTA_MS + 0.01, resets: true },
    { delta: -(F.AUDIO_ANCHOR_MAX_DELTA_MS + 0.01), resets: true },
  ])('a refresh that moves the offset by $delta ms resets: $resets', ({ delta, resets }) => {
    const base = 300;
    const clock = armed(base);
    const before = clock.timeOfSample(16000);
    const epoch = clock.state().epoch;
    clock.observe(probe(base + delta, refreshAt, 1));
    const loggedDelta = clock.log().find((e) => e.deltaMs !== undefined)?.deltaMs;
    expect(loggedDelta).toBeDefined();
    expect(loggedDelta as number).toBeCloseTo(delta, 6); // signed
    if (resets) {
      expect(clock.state()).toEqual({ armed: false, epoch: epoch + 1 });
      expect(clock.timeOfSample(16000)).toBeNull();
      expect(clock.log().some((e) => e.kind === 'reset' && e.cause === 'drift')).toBe(true);
    } else {
      expect(clock.state()).toEqual({ armed: true, epoch });
      expect(clock.timeOfSample(16000)).toBe(before); // offset is fixed within an epoch
    }
  });

  it('a probe earlier than AUDIO_ANCHOR_REFRESH_MS after the anchor does not refresh', () => {
    const clock = armed(300);
    const logLength = clock.log().length;
    clock.observe(probe(300 + 500, 1.2 + (F.AUDIO_ANCHOR_REFRESH_MS / 1000) * 0.5, 1));
    expect(clock.state().armed).toBe(true);
    expect(clock.log()).toHaveLength(logLength);
  });

  it('after a reset, three fresh probes arm a new epoch with the new offset', () => {
    const clock = armed(300);
    const epoch = clock.state().epoch;
    clock.observe(probe(340, refreshAt, 1));
    expect(clock.state().armed).toBe(false);
    for (let i = 0; i < F.AUDIO_ANCHOR_OBSERVATIONS; i += 1) clock.observe(probe(340, refreshAt + 0.1 * (i + 1), 1));
    expect(clock.state()).toEqual({ armed: true, epoch: epoch + 1 });
    expect(clock.timeOfSample(0)).toBeCloseTo(340, 6);
  });
});
