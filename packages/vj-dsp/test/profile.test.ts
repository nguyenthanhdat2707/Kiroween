// Task 5.2 [test] - Profile serialization (schema 2) and parse validation.
// Property 6: Profile round trip, parse errors (the DSP half; the ProfileStore guard is tested with the web tests 7.4).
// Validates: R1.10 (parse(serialize(p)) equals p, serialize-parse-serialize is stable), R1.11 (corrupt or
//            unsupported-schema profile is rejected, never throws), R12.7 (only parameters are stored: no samples).
// Interface: serializeProfile(profile): string, parseProfile(json): ProfileResult (src/profile.ts), AudioProfile (src/types.ts).

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { parseProfile, serializeProfile } from '../src/index.ts';
import type { AudioProfile, Mfcc12 } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;

const asMfcc = (a: readonly number[]): Mfcc12 => a as unknown as Mfcc12;
const num = (lo: number, hi: number) => fc.double({ min: lo, max: hi, noNaN: true }).map((v) => v + 0); // +0 turns -0 into 0
const vecArb = (lo: number, hi: number) => fc.array(num(lo, hi), { minLength: 12, maxLength: 12 }).map(asMfcc);
const labelArb = fc.stringMatching(/^[a-z]{1,8}$/);

const profileArb: fc.Arbitrary<AudioProfile> = fc
  .record({
    labels: fc.tuple(labelArb, labelArb, labelArb),
    means: fc.tuple(vecArb(-50, 50), vecArb(-50, 50), vecArb(-50, 50)),
    variance: vecArb(0.001, 100),
    d2P95: fc.tuple(num(0.001, 500), num(0.001, 500), num(0.001, 500)),
    counts: fc.tuple(fc.integer({ min: 0, max: 40 }), fc.integer({ min: 0, max: 40 }), fc.integer({ min: 0, max: 40 })),
    silenceLevelDb: num(-100, 0),
    low: fc.boolean(),
  })
  .map(
    (r): AudioProfile => ({
      schemaVersion: 2,
      classes: [
        { command: 'PLACE', label: r.labels[0] },
        { command: 'CLUTCH', label: r.labels[1] },
        { command: 'CANCEL', label: r.labels[2] },
      ],
      model: { means: [r.means[0], r.means[1], r.means[2]], variance: r.variance },
      d2P95: [r.d2P95[0], r.d2P95[1], r.d2P95[2]],
      trainingBurstCounts: [r.counts[0], r.counts[1], r.counts[2]],
      silenceLevelDb: r.silenceLevelDb,
      lowSeparabilityFlag: r.low,
    }),
  );

const v1 = asMfcc(Array.from({ length: 12 }, () => 1));
const VALID: AudioProfile = {
  schemaVersion: 2,
  classes: [
    { command: 'PLACE', label: 'ah' },
    { command: 'CLUTCH', label: 'ee' },
    { command: 'CANCEL', label: 'oo' },
  ],
  model: { means: [asMfcc(Array.from({ length: 12 }, () => 0)), asMfcc(Array.from({ length: 12 }, () => 5)), asMfcc(Array.from({ length: 12 }, () => -5))], variance: v1 },
  d2P95: [4, 5, 6],
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: -62.5,
  lowSeparabilityFlag: false,
};

/** Runs fn and reports whether it threw (used to prove that "never throws" is observable). */
function throws(fn: () => unknown): boolean {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
}

function mutate(edit: (o: Record<string, unknown>) => void): string {
  const o = JSON.parse(serializeProfile(VALID)) as Record<string, unknown>;
  edit(o);
  return JSON.stringify(o);
}

describe('Property 6: Profile round trip (Validates: R1.10)', () => {
  // Feature: vocal-joystick, Property 6: Profile round trip, parse errors, storage guard
  it('property: parse(serialize(p)) equals p and serialize-parse-serialize is stable', () => {
    fc.assert(
      fc.property(profileArb, (p) => {
        const json = serializeProfile(p);
        const parsed = parseProfile(json);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return false;
        expect(parsed.profile).toEqual(p);
        expect(serializeProfile(parsed.profile)).toBe(json);
        return true;
      }),
      RUN,
    );
  });

  it('the serialized form is JSON with schemaVersion 2 and only parameters (no sample arrays, no media)', () => {
    const o = JSON.parse(serializeProfile(VALID)) as Record<string, unknown>;
    expect(o.schemaVersion).toBe(2);
    expect(Object.keys(o).sort()).toEqual(Object.keys(VALID).sort());
    expect(serializeProfile(VALID).length).toBeLessThan(4096);
  });

  it('a known-good profile parses', () => {
    const r = parseProfile(serializeProfile(VALID));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.profile).toEqual(VALID);
  });
});

describe('Property 6: parse errors never throw (Validates: R1.11)', () => {
  // Feature: vocal-joystick, Property 6: Profile round trip, parse errors, storage guard
  it('property: any string yields ok:false with a message and never throws', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.string({ unit: 'binary' }), fc.json(), fc.constantFrom('', ' ', 'null', '[]', '{}', '0', '"x"', 'true', '{"schemaVersion":2}')), (s) => {
        let result: ReturnType<typeof parseProfile> | undefined;
        expect(() => {
          result = parseProfile(s);
        }).not.toThrow();
        expect(result?.ok).toBe(false);
        if (result && !result.ok) expect(result.error.length).toBeGreaterThan(0);
        return true;
      }),
      RUN,
    );
  });

  it('property: any JSON value of the wrong shape yields ok:false without throwing', () => {
    fc.assert(
      fc.property(fc.anything({ maxDepth: 3 }), (value) => {
        let text: string;
        try {
          text = JSON.stringify(value) ?? 'null';
        } catch {
          return true;
        }
        let result: ReturnType<typeof parseProfile> | undefined;
        expect(() => {
          result = parseProfile(text);
        }).not.toThrow();
        expect(result?.ok).toBe(false);
        return true;
      }),
      RUN,
    );
  });

  it.each([
    ['schemaVersion 1', (o: Record<string, unknown>) => { o.schemaVersion = 1; }],
    ['schemaVersion 3', (o: Record<string, unknown>) => { o.schemaVersion = 3; }],
    ['schemaVersion as a string', (o: Record<string, unknown>) => { o.schemaVersion = '2'; }],
    ['schemaVersion missing', (o: Record<string, unknown>) => { delete o.schemaVersion; }],
    ['classes missing', (o: Record<string, unknown>) => { delete o.classes; }],
    ['only two classes', (o: Record<string, unknown>) => { o.classes = (o.classes as unknown[]).slice(0, 2); }],
    ['unknown command', (o: Record<string, unknown>) => { (o.classes as { command: string }[])[0].command = 'MENU'; }],
    ['model missing', (o: Record<string, unknown>) => { delete o.model; }],
    ['two class means', (o: Record<string, unknown>) => { (o.model as { means: unknown[] }).means.pop(); }],
    ['11 coefficients in a mean', (o: Record<string, unknown>) => { ((o.model as { means: number[][] }).means[1]).pop(); }],
    ['11 variance entries', (o: Record<string, unknown>) => { (o.model as { variance: number[] }).variance.pop(); }],
    ['null in the variance', (o: Record<string, unknown>) => { (o.model as { variance: (number | null)[] }).variance[3] = null; }],
    ['zero variance', (o: Record<string, unknown>) => { (o.model as { variance: number[] }).variance[0] = 0; }],
    ['negative variance', (o: Record<string, unknown>) => { (o.model as { variance: number[] }).variance[0] = -1; }],
    ['d2P95 with two entries', (o: Record<string, unknown>) => { (o.d2P95 as number[]).pop(); }],
    ['d2P95 as a string', (o: Record<string, unknown>) => { o.d2P95 = '4,5,6'; }],
    ['trainingBurstCounts missing', (o: Record<string, unknown>) => { delete o.trainingBurstCounts; }],
    ['silenceLevelDb as a string', (o: Record<string, unknown>) => { o.silenceLevelDb = 'loud'; }],
    ['lowSeparabilityFlag as a number', (o: Record<string, unknown>) => { o.lowSeparabilityFlag = 1; }],
  ])('rejects a profile with %s', (_name, edit) => {
    const text = mutate(edit);
    let result: ReturnType<typeof parseProfile> | undefined;
    expect(() => {
      result = parseProfile(text);
    }).not.toThrow();
    expect(result?.ok).toBe(false);
    if (result && !result.ok) expect(result.error.length).toBeGreaterThan(0);
  });

  it('truncated JSON of a valid profile is rejected at every cut point', () => {
    const json = serializeProfile(VALID);
    for (let cut = 0; cut < json.length; cut += 7) {
      const r = parseProfile(json.slice(0, cut));
      expect(r.ok).toBe(false);
    }
  });

  // Negative controls: `throws` sees a throwing parser, and the mutation helper really changes the profile.
  it('negative control: JSON.parse alone throws on corrupt text, so "never throws" is an observable guarantee', () => {
    expect(throws(() => JSON.parse('{not json'))).toBe(true);
    expect(throws(() => parseProfile('{not json'))).toBe(false);
  });

  it('negative control: the mutated profile text differs from the valid one', () => {
    expect(mutate((o) => { o.schemaVersion = 1; })).not.toBe(serializeProfile(VALID));
  });
});
