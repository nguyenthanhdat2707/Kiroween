// Task 14.3 [test] - Room floor ring of idle hops (task 12.2).
// Property P?-sfm-relative (floor half): the Noise_Floor is the p70 of a ring of idle hops, falls to a lower target at
// once, rises with the FLOOR_RISE_MS EMA without overshoot, never learns from held/voiced hops, and keeps the latest value
// when samples are missing.
// Validates: R1.4, R1.15, R4.2, R4.9 (R?-rain-segmentation; cd/findings.md "Nền").
//
// Interfaces (packages/vj-dsp/src/noiseFloor.ts): percentileNearestRank, isNoiseHop(frame, gate),
//   seedRoomFloor(silenceHops, gate) -> dB or NaN, createRoomNoiseFloor(seedDb, gate) ->
//   { floorDb, update(hop, idle), sfmBaseline(atSample), reset(seed?) }.
// The caller decides `idle` (no active/pending/quarantined run, 60 ms since the last held hop); the ring keeps a hop only
// when idle AND its YIN hold score is under YIN_HOLD (isNoiseHop).
// Direct module imports: src/index.ts is being extended by other tasks while this suite is written.

import { describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, DEFAULT_GATE_PARAMS } from '../src/constants.ts';
import { createRoomNoiseFloor, isNoiseHop, percentileNearestRank, seedRoomFloor } from '../src/noiseFloor.ts';
import type { NoiseHop } from '../src/noiseFloor.ts';

vi.setConfig({ testTimeout: 60_000 }); // the machine is shared with other workers

const RUN = { numRuns: 100, seed: 20261129 } as const;
const HOP = 160;
const { NOISE_MIN_SAMPLES, NOISE_RING_HOPS, NOISE_WINDOW_MS, NOISE_UPDATE_MS, FLOOR_RISE_MS, FLOOR_SEED_PERCENTILE } = CONSTANTS.gate;
const GATE = DEFAULT_GATE_PARAMS;

function hop(index: number, energyDb: number, extra: Partial<NoiseHop> = {}): NoiseHop {
  return { startSample: index * HOP, energyDb, voicing: 0.1, voicingHold: 0.1, flatness: 0.7, ...extra };
}
const voiced = (index: number, energyDb: number): NoiseHop => hop(index, energyDb, { voicing: 0.95, voicingHold: 0.95, flatness: 0.2 });

describe('constants the floor ring relies on (guards the fixtures)', () => {
  it('2 s window = 200 hops, 100 ms update = 10 hops, 100 hops minimum, p70, 1 s rise', () => {
    expect(NOISE_WINDOW_MS).toBe(2000);
    expect(NOISE_RING_HOPS).toBe(200);
    expect(NOISE_UPDATE_MS).toBe(100);
    expect(NOISE_MIN_SAMPLES).toBe(100);
    expect(FLOOR_SEED_PERCENTILE).toBe(0.7);
    expect(FLOOR_RISE_MS).toBe(1000);
  });
});

describe('percentileNearestRank (Validates: R1.4, R4.2)', () => {
  it('p70 of 0..9 is 6 and of 0..199 is 139 (rank ceil(0.7 n))', () => {
    expect(percentileNearestRank([...Array(10).keys()], 0.7)).toBe(6);
    expect(percentileNearestRank([...Array(200).keys()], 0.7)).toBe(139);
  });

  // Feature: vocal-joystick, Property P?-sfm-relative: floor percentile
  it('property: the p70 is a member, covers at least 70% of the values, and ignores order', () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: -90, max: 0, noNaN: true }), { minLength: 1, maxLength: 300 }), (values) => {
        const p = percentileNearestRank(values, 0.7);
        expect(values).toContain(p);
        expect(values.filter((v) => v <= p).length).toBeGreaterThanOrEqual(0.7 * values.length - 1e-9);
        expect(values.filter((v) => v < p).length).toBeLessThan(0.7 * values.length);
        expect(percentileNearestRank(values.slice().reverse(), 0.7)).toBe(p);
      }),
      RUN,
    );
  });

  it('negative control: a different percentile gives a different value on a ramp', () => {
    const ramp = [...Array(100).keys()];
    expect(percentileNearestRank(ramp, 0.5)).not.toBe(percentileNearestRank(ramp, 0.7));
  });
});

describe('isNoiseHop: only unvoiced hops can describe the room (Validates: R4.2)', () => {
  it('a hop with hold score under YIN_HOLD (0.72) is room; 0.72 and above is not', () => {
    expect(isNoiseHop(hop(0, -50, { voicingHold: 0.71 }), GATE)).toBe(true);
    expect(isNoiseHop(hop(0, -50, { voicingHold: 0.72 }), GATE)).toBe(false);
  });

  it('without a hold score the open score is used; a missing score or a non-finite energy is not room', () => {
    expect(isNoiseHop({ startSample: 0, energyDb: -50, voicing: 0.3, flatness: 0.7 }, GATE)).toBe(true);
    expect(isNoiseHop({ startSample: 0, energyDb: -50, voicing: 0.9, flatness: 0.7 }, GATE)).toBe(false);
    expect(isNoiseHop({ startSample: 0, energyDb: -50, voicing: null, flatness: 0.7 }, GATE)).toBe(false);
    expect(isNoiseHop(hop(0, Number.NaN), GATE)).toBe(false);
    expect(isNoiseHop(hop(0, Number.NEGATIVE_INFINITY), GATE)).toBe(false);
  });
});

describe('seedRoomFloor: the p70 of the idle hops of the 2 s silence (Validates: R1.4, R1.15)', () => {
  it('200 idle hops give their p70', () => {
    const hops = Array.from({ length: 200 }, (_, i) => hop(i, -60 + i / 10));
    expect(seedRoomFloor(hops, GATE)).toBe(percentileNearestRank(hops.map((h) => h.energyDb), 0.7));
  });

  it('fewer than NOISE_MIN_SAMPLES idle hops give NaN so the wizard asks for 2 s of quiet again; exactly the minimum gives a number', () => {
    const make = (n: number) => Array.from({ length: n }, (_, i) => hop(i, -50));
    expect(Number.isNaN(seedRoomFloor(make(NOISE_MIN_SAMPLES - 1), GATE))).toBe(true);
    expect(seedRoomFloor(make(NOISE_MIN_SAMPLES), GATE)).toBe(-50);
  });

  // Feature: vocal-joystick, Property P?-sfm-relative: the seed never learns from voiced hops
  it('property: voiced hops mixed into the silence do not move the seed', () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: -70, max: -30, noNaN: true }), { minLength: 120, maxLength: 200 }),
        fc.array(fc.double({ min: -30, max: 0, noNaN: true }), { minLength: 0, maxLength: 60 }),
        (room, speech) => {
          const idle = room.map((e, i) => hop(i, e));
          const mixed = [...idle, ...speech.map((e, i) => voiced(room.length + i, e))];
          expect(seedRoomFloor(mixed, GATE)).toBe(seedRoomFloor(idle, GATE));
        },
      ),
      RUN,
    );
  });

  it('a stretch of rain that reaches -43 dB seeds -43 dB (the owner log floor)', () => {
    const hops = Array.from({ length: 200 }, (_, i) => hop(i, -46 + 3 * Math.sin(i / 7)));
    const seed = seedRoomFloor(hops, GATE);
    expect(seed).toBeGreaterThan(-46);
    expect(seed).toBeLessThanOrEqual(-43);
  });
});

describe('createRoomNoiseFloor: ring, fall, rise (Validates: R4.2)', () => {
  function feed(floor: ReturnType<typeof createRoomNoiseFloor>, from: number, count: number, energyDb: number, idle = true): number[] {
    const trace: number[] = [];
    for (let i = from; i < from + count; i++) {
      floor.update(hop(i, energyDb), idle);
      trace.push(floor.floorDb);
    }
    return trace;
  }

  it('starts at the seed and keeps it until the ring holds NOISE_MIN_SAMPLES idle hops', () => {
    const floor = createRoomNoiseFloor(-40, GATE);
    expect(floor.floorDb).toBe(-40);
    const trace = feed(floor, 0, NOISE_MIN_SAMPLES - 1, -60);
    expect(new Set(trace)).toEqual(new Set([-40]));
  });

  it('falls to a lower target at once (not by EMA): a calm room after a loud seed lands exactly on the new p70', () => {
    const floor = createRoomNoiseFloor(-30, GATE);
    const trace = feed(floor, 0, NOISE_MIN_SAMPLES + 2 * NOISE_UPDATE_MS / 10, -50);
    expect(trace[trace.length - 1]).toBe(-50);
  });

  // Feature: vocal-joystick, Property P?-sfm-relative: rise is an EMA that never overshoots
  it('property: for a constant louder room the floor is non-decreasing and never above the room level', () => {
    fc.assert(
      fc.property(fc.double({ min: -80, max: -40, noNaN: true }), fc.double({ min: 0.5, max: 30, noNaN: true }), (seed, delta) => {
        const target = seed + delta;
        const floor = createRoomNoiseFloor(seed, GATE);
        const trace = feed(floor, 0, 300, target);
        for (let i = 1; i < trace.length; i++) expect(trace[i]).toBeGreaterThanOrEqual(trace[i - 1] - 1e-12);
        for (const v of trace) expect(v).toBeLessThanOrEqual(target + 1e-9);
        expect(trace[trace.length - 1]).toBeGreaterThan(seed);
      }),
      RUN,
    );
  });

  it('rise follows the FLOOR_RISE_MS time constant: after 1 s of updates the floor has covered about 63% of the gap', () => {
    const floor = createRoomNoiseFloor(-60, GATE);
    // The ring needs 100 hops before updates act; then count 100 hops (1 s of 10 updates).
    feed(floor, 0, NOISE_MIN_SAMPLES, -40);
    const before = floor.floorDb;
    feed(floor, NOISE_MIN_SAMPLES, 100, -40);
    const covered = (floor.floorDb - -60) / 20;
    expect(before).toBeLessThan(floor.floorDb);
    expect(covered).toBeGreaterThan(0.55);
    expect(covered).toBeLessThan(0.75);
  });

  it('converges: after 6 s the floor is within 0.5 dB of the room level', () => {
    const floor = createRoomNoiseFloor(-60, GATE);
    const trace = feed(floor, 0, 600, -40);
    expect(Math.abs(trace[trace.length - 1] - -40)).toBeLessThan(0.5);
  });

  it('updates at most once per NOISE_UPDATE_MS: at most one change per 10 hops', () => {
    const floor = createRoomNoiseFloor(-60, GATE);
    const trace = feed(floor, 0, 300, -40);
    const changes = trace.filter((v, i) => i > 0 && v !== trace[i - 1]).length;
    expect(changes).toBeLessThanOrEqual(300 / (NOISE_UPDATE_MS / 10));
    expect(changes).toBeGreaterThan(5);
  });

  it('hops that are not idle never enter the ring: 300 loud/quiet hops flagged non-idle leave the floor at the seed', () => {
    const floor = createRoomNoiseFloor(-43, GATE);
    expect(new Set(feed(floor, 0, 300, -80, false))).toEqual(new Set([-43]));
    expect(new Set(feed(floor, 300, 300, -20, false))).toEqual(new Set([-43]));
  });

  it('voiced hops never enter the ring even when flagged idle (the floor does not learn from the speaker)', () => {
    const floor = createRoomNoiseFloor(-43, GATE);
    for (let i = 0; i < 400; i++) floor.update(voiced(i, -10), true);
    expect(floor.floorDb).toBe(-43);
    expect(floor.sfmBaseline(400 * HOP).count).toBe(0);
  });

  it('surges that happen while a run is active (non-idle) do not lift the floor, idle surges lift it only through the EMA', () => {
    const calm = createRoomNoiseFloor(-43, GATE);
    const surged = createRoomNoiseFloor(-43, GATE);
    for (let i = 0; i < 200; i++) {
      calm.update(hop(i, -43), true);
      surged.update(hop(i, -43), true);
    }
    for (let i = 200; i < 300; i++) {
      calm.update(hop(i, -30), false);
      surged.update(hop(i, -30), true);
    }
    expect(calm.floorDb).toBe(-43);
    expect(surged.floorDb).toBeGreaterThan(-43);
    expect(surged.floorDb).toBeLessThan(-30);
  });

  it('the ring holds at most NOISE_RING_HOPS hops (2 s) and ages samples out by timestamp', () => {
    const floor = createRoomNoiseFloor(-50, GATE);
    for (let i = 0; i < 500; i++) floor.update(hop(i, -50, { flatness: 0.7 }), true);
    const count = floor.sfmBaseline(500 * HOP).count;
    expect(count).toBeLessThanOrEqual(NOISE_RING_HOPS);
    expect(count).toBeGreaterThanOrEqual(NOISE_RING_HOPS - 10);
    // 5 s later nothing is left inside the 2 s window.
    expect(floor.sfmBaseline(500 * HOP + 5 * 16000).count).toBe(0);
  });

  it('keeps the latest floor when samples are missing (no jump to NaN or the seed)', () => {
    const floor = createRoomNoiseFloor(-60, GATE);
    feed(floor, 0, 600, -40);
    const latest = floor.floorDb;
    // 3 s without a single idle hop: the 2 s window empties, the floor must stay where it was.
    const trace = feed(floor, 600, 300, -90, false);
    for (const v of trace) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Math.abs(v - latest)).toBeLessThan(0.2); // the EMA may still finish its approach to -40 dB
    }
    expect(new Set(trace.slice(-100)).size).toBe(1); // after the window empties it is frozen
  });

  it('reset() restores the seed (or a new one) and empties the ring', () => {
    const floor = createRoomNoiseFloor(-60, GATE);
    feed(floor, 0, 300, -40);
    floor.reset();
    expect(floor.floorDb).toBe(-60);
    expect(floor.sfmBaseline(300 * HOP).count).toBe(0);
    floor.reset(-35);
    expect(floor.floorDb).toBe(-35);
  });

  it('negative control: the ring floor is not the minimum of the room (a few quiet hops do not pull the p70 down)', () => {
    const floor = createRoomNoiseFloor(-30, GATE);
    for (let i = 0; i < 300; i++) floor.update(hop(i, i % 10 === 0 ? -80 : -45), true);
    expect(floor.floorDb).toBe(-45);
  });
});
