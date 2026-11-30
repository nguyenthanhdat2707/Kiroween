// Task 5.1 [test] - Noise_Floor and Voice_Gate.
// Property 9: Noise floor.   Validates: R4.2
// Property 10: Voice gate.   Validates: R4.3, R4.4, R4.7
// Interface: stepNoiseFloor(floorDb, energyDb, voicing, gateOpen, dtMs, params), stepVoiceGate(prevOpen, energyDb,
// voicing, floorDb, params) (packages/vj-dsp/src/gates.ts); GateParams in src/types.ts, defaults DEFAULT_GATE_PARAMS.
// Levels (revision 3 manifest): Entry_Level = floor + energyOpenDb (8 dB); Release_Level = floor + energyHoldDb (5 dB)
// = Entry_Level - (open - hold) because ENERGY_HYST_DB was removed and equals open - hold (tasks.md "Removed").
// The "never opens -> no candidate" half of Property 10 is asserted in command.test.ts.

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { DEFAULT_GATE_PARAMS, stepNoiseFloor, stepVoiceGate } from '../src/index.ts';
import type { GateParams } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const P: GateParams = DEFAULT_GATE_PARAMS;
const HOP_MS = 10;

const floorArb = fc.integer({ min: -90, max: -20 }); // integers keep Entry/Release arithmetic exact
const energyArb = fc.double({ min: -100, max: 0, noNaN: true }).map((v) => v + 0);
const voicingArb = fc.double({ min: 0, max: 1, noNaN: true }).map((v) => v + 0);

describe('Property 9: noise floor (Validates: R4.2)', () => {
  // Feature: vocal-joystick, Property 9: Noise floor
  it('property: frozen while the gate is open or voicing >= Yin_Open; falls at once; rises toward energy without overshoot', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            energy: energyArb,
            voicing: fc.oneof(voicingArb, fc.constantFrom(0, P.yinOpen, P.yinOpen - 1e-9, 1)),
            open: fc.boolean(),
            dt: fc.constantFrom(0, HOP_MS, 100, 1000),
          }),
          { minLength: 1, maxLength: 60 },
        ),
        floorArb,
        (steps, seed) => {
          let floor: number = seed;
          for (const s of steps) {
            const next = stepNoiseFloor(floor, s.energy, s.voicing, s.open, s.dt, P);
            expect(Number.isFinite(next)).toBe(true);
            if (s.open || s.voicing >= P.yinOpen) {
              expect(next).toBe(floor);
            } else if (s.energy < floor) {
              expect(next).toBe(s.energy);
            } else {
              expect(next).toBeGreaterThanOrEqual(floor);
              expect(next).toBeLessThanOrEqual(s.energy + 1e-9);
            }
            floor = next;
          }
          return true;
        },
      ),
      RUN,
    );
  });

  it('rise follows an exponential with time constant Floor_Rise_Ms: after one time constant 1 - 1/e of the gap is covered', () => {
    const next = stepNoiseFloor(-60, -40, 0.1, false, P.floorRiseMs, P);
    expect(next).toBeCloseTo(-60 + 20 * (1 - Math.exp(-1)), 6);
  });

  it('rise is monotone in dt and never reaches or passes the energy in finite time', () => {
    let prev = -60;
    for (const dt of [0, 10, 100, 500, 1000, 5000]) {
      const next = stepNoiseFloor(-60, -40, 0.1, false, dt, P);
      expect(next).toBeGreaterThanOrEqual(prev - 1e-12);
      expect(next).toBeLessThanOrEqual(-40);
      prev = next;
    }
    expect(stepNoiseFloor(-60, -40, 0.1, false, 0, P)).toBeCloseTo(-60, 12);
  });

  it('boundary: voicing exactly Yin_Open freezes the floor; just below it adapts', () => {
    expect(stepNoiseFloor(-60, -40, P.yinOpen, false, 1000, P)).toBe(-60);
    expect(stepNoiseFloor(-60, -40, P.yinOpen - 1e-6, false, 1000, P)).toBeGreaterThan(-60);
    expect(stepNoiseFloor(-60, -70, P.yinOpen - 1e-6, false, 10, P)).toBe(-70);
  });

  it('an open gate freezes the floor even for a very loud or very quiet frame', () => {
    expect(stepNoiseFloor(-60, -10, 0.1, true, 1000, P)).toBe(-60);
    expect(stepNoiseFloor(-60, -95, 0.1, true, 1000, P)).toBe(-60);
  });

  it('negative control: a floor that learns while the gate is open would drift toward the voice level', () => {
    const naive = (floor: number, energy: number, dt: number): number => floor + (energy - floor) * (1 - Math.exp(-dt / P.floorRiseMs));
    expect(naive(-60, -20, 1000)).toBeGreaterThan(-60); // naive adapts
    expect(stepNoiseFloor(-60, -20, 0.95, true, 1000, P)).toBe(-60); // spec: frozen
  });
});

describe('Property 10: voice gate (Validates: R4.3, R4.4, R4.7)', () => {
  const entry = (floor: number): number => floor + P.energyOpenDb;
  const release = (floor: number): number => floor + P.energyHoldDb;

  /** Reference model of R4.3 (open) and R4.3/R4.4 (hold, hysteresis). */
  function oracle(prev: boolean, energy: number, voicing: number, floor: number): boolean {
    if (!prev) return energy >= entry(floor) && voicing >= P.yinOpen;
    return energy >= release(floor) && voicing >= P.yinHold;
  }

  // Feature: vocal-joystick, Property 10: Voice gate
  it('property: the gate follows the open/hold rules for any (energy, voicing) sequence and starts closed', () => {
    fc.assert(
      fc.property(
        floorArb,
        fc.array(
          fc.record({
            dEnergy: fc.oneof(
              fc.double({ min: -30, max: 30, noNaN: true }).map((v) => v + 0),
              fc.constantFrom(P.energyOpenDb, P.energyHoldDb, P.energyOpenDb - 0.01, P.energyOpenDb + 0.01, P.energyHoldDb - 0.01, P.energyHoldDb + 0.01),
            ),
            voicing: fc.oneof(voicingArb, fc.constantFrom(P.yinHold, P.yinOpen, P.yinHold - 0.01, P.yinOpen - 0.01, 0.72, 0.82)),
          }),
          { minLength: 1, maxLength: 80 },
        ),
        (floor, steps) => {
          let open = false;
          for (const s of steps) {
            const energy = floor + s.dEnergy;
            const next = stepVoiceGate(open, energy, s.voicing, floor, P);
            expect(next).toBe(oracle(open, energy, s.voicing, floor));
            open = next;
          }
          return true;
        },
      ),
      RUN,
    );
  });

  it('property: inside the hysteresis band the previous state is kept (open stays open, closed stays closed)', () => {
    fc.assert(
      fc.property(floorArb, fc.integer({ min: 0, max: 99 }), fc.integer({ min: 0, max: 99 }), fc.boolean(), (floor, ke, kv, prev) => {
        const energy = release(floor) + ((entry(floor) - release(floor)) * ke) / 100; // [release, entry)
        const voicing = P.yinHold + ((P.yinOpen - P.yinHold) * kv) / 100; // [hold, open)
        expect(energy).toBeLessThan(entry(floor));
        expect(voicing).toBeLessThan(P.yinOpen);
        expect(stepVoiceGate(prev, energy, voicing, floor, P)).toBe(prev);
        return true;
      }),
      RUN,
    );
  });

  it.each([
    // [prev, dEnergy, voicing, expected, why]
    [false, P.energyOpenDb, P.yinOpen, true, 'closed opens exactly at Entry_Level and Yin_Open'],
    [false, P.energyOpenDb - 0.01, P.yinOpen, false, 'closed stays closed 0.01 dB under Entry_Level'],
    [false, P.energyOpenDb, P.yinOpen - 0.01, false, 'closed stays closed with voicing 0.01 under Yin_Open'],
    [true, P.energyHoldDb, P.yinHold, true, 'open holds exactly at Release_Level and Yin_Hold'],
    [true, P.energyHoldDb - 0.01, P.yinHold, false, 'open closes 0.01 dB under Release_Level'],
    [true, P.energyHoldDb, P.yinHold - 0.01, false, 'open closes with voicing 0.01 under Yin_Hold'],
    [true, P.energyOpenDb - 0.01, P.yinOpen - 0.01, true, 'open holds between the levels'],
  ] as const)('boundary: prev=%s dE=%s voicing=%s -> %s (%s)', (prev, dEnergy, voicing, expected) => {
    const floor = -50;
    expect(stepVoiceGate(prev, floor + dEnergy, voicing, floor, P)).toBe(expected);
  });

  it('levels move with the floor: the same dE gives the same decision at any floor', () => {
    for (const floor of [-80, -60, -45, -30]) {
      expect(stepVoiceGate(false, floor + P.energyOpenDb, P.yinOpen, floor, P)).toBe(true);
      expect(stepVoiceGate(false, floor + P.energyOpenDb - 0.5, P.yinOpen, floor, P)).toBe(false);
    }
  });

  it('property: a sequence that never reaches Entry_Level (or Yin_Open) never opens the gate (silence property)', () => {
    fc.assert(
      fc.property(
        floorArb,
        fc.array(
          fc.record({
            dEnergy: fc.double({ min: -40, max: P.energyOpenDb - 0.01, noNaN: true }).map((v) => v + 0),
            voicing: voicingArb,
          }),
          { minLength: 1, maxLength: 80 },
        ),
        (floor, steps) => {
          let open = false;
          for (const s of steps) {
            open = stepVoiceGate(open, floor + s.dEnergy, s.voicing, floor, P);
            expect(open).toBe(false);
          }
          return true;
        },
      ),
      RUN,
    );
  });

  // Negative control: a single-threshold gate (no hysteresis) disagrees with the oracle inside the band, so the
  // hysteresis property can fail.
  it('negative control: a gate without hysteresis differs from the oracle inside the band', () => {
    const noHysteresis = (energy: number, voicing: number, floor: number): boolean => energy >= entry(floor) && voicing >= P.yinOpen;
    const floor = -50;
    const energy = floor + (P.energyOpenDb + P.energyHoldDb) / 2;
    const voicing = (P.yinOpen + P.yinHold) / 2;
    expect(noHysteresis(energy, voicing, floor)).toBe(false);
    expect(oracle(true, energy, voicing, floor)).toBe(true);
  });
});
