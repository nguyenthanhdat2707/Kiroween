// Task 7.4 [test] - Profile store, composite Profile validation and settings store.
// Validates: R1.9 (parameters only), R1.10 (round trip), R1.11 (discard unparsable / old schema, message),
// R1.12 (delete leaves none), R12.7 (only the Profile and interface settings are stored).
// Property P6 (design.md): "Profile round trip, parse errors, storage guard".
// Interface under test (design.md `ProfileStore`; apps/web/src/storage/{profile,store}.ts, task 6.7):
//   serializeWebProfile / parseWebProfile / isValidWebProfile, serializeSettings / parseSettings,
//   createProfileStore(storage), createSettingsStore(storage), PROFILE_KEY, SETTINGS_KEY.
// Storage is an injected in-memory StorageLike; no browser global is touched.
// Calibration controller (silence first, <80% face, one retry) and screens are tested in their own files.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@vj/dsp';
import type { Profile } from '../../src/model/index.ts';
import {
  DEFAULT_SETTINGS, isValidWebProfile, parseSettings, parseWebProfile, serializeSettings, serializeWebProfile,
} from '../../src/storage/profile.ts';
import {
  PROFILE_KEY, SETTINGS_KEY, createProfileStore, createSettingsStore,
} from '../../src/storage/store.ts';
import type { StorageLike } from '../../src/storage/store.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const { TEACH_BURSTS } = CONSTANTS.calibration;

// ---- arbitraries ------------------------------------------------------------------------------------

const noNegZero = (x: number): number => (Object.is(x, -0) ? 0 : x);
const real = fc.double({ min: -1000, max: 1000, noNaN: true, noDefaultInfinity: true }).map(noNegZero);
const unit = fc.double({ min: 0, max: 1, noNaN: true, noDefaultInfinity: true }).map(noNegZero);
const positive = fc.double({ min: 1e-6, max: 1000, noNaN: true, noDefaultInfinity: true });
const nonNegative = fc.double({ min: 0, max: 1000, noNaN: true, noDefaultInfinity: true }).map(noNegZero);
const mfcc12 = fc.tuple(real, real, real, real, real, real, real, real, real, real, real, real);
const posMfcc12 = fc.tuple(positive, positive, positive, positive, positive, positive, positive, positive, positive, positive, positive, positive);
const label = fc.string({ minLength: 1, maxLength: 12 }).filter((s) => s.trim().length > 0);
const mouth = fc.record({ jawOpen: unit, mouthStretch: unit, mouthPucker: unit });
const burstCount = fc.integer({ min: TEACH_BURSTS, max: 50 });

const profileArb: fc.Arbitrary<Profile> = fc.record({
  schemaVersion: fc.constant(2 as const),
  classes: fc.tuple(label, label, label).map(([a, b, c]) => [
    { command: 'PLACE' as const, label: a },
    { command: 'CLUTCH' as const, label: b },
    { command: 'CANCEL' as const, label: c },
  ]),
  model: fc.record({ means: fc.tuple(mfcc12, mfcc12, mfcc12), variance: posMfcc12 }),
  d2P95: fc.tuple(nonNegative, nonNegative, nonNegative),
  trainingBurstCounts: fc.tuple(burstCount, burstCount, burstCount),
  silenceLevelDb: real,
  lowSeparabilityFlag: fc.boolean(),
  neutralPose: fc.record({ yawDeg: real, pitchDeg: real }),
  mouthBaseline: mouth,
  comfortableAmplitude: mouth,
});

/** A fixed valid Profile for the example-based tests. */
const ZERO12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] as const;
const ONE12 = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] as const;
const FIXED: Profile = {
  schemaVersion: 2,
  classes: [
    { command: 'PLACE', label: 'ah' },
    { command: 'CLUTCH', label: 'ee' },
    { command: 'CANCEL', label: 'oo' },
  ],
  model: { means: [ZERO12, ONE12, [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]], variance: ONE12 },
  d2P95: [10, 11, 12],
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: -62,
  lowSeparabilityFlag: false,
  neutralPose: { yawDeg: 1.5, pitchDeg: -2 },
  mouthBaseline: { jawOpen: 0.02, mouthStretch: 0.01, mouthPucker: 0.03 },
  comfortableAmplitude: { jawOpen: 0.4, mouthStretch: 0.3, mouthPucker: 0.35 },
};

const PROFILE_KEYS = [
  'classes', 'comfortableAmplitude', 'd2P95', 'lowSeparabilityFlag', 'model', 'mouthBaseline',
  'neutralPose', 'schemaVersion', 'silenceLevelDb', 'trainingBurstCounts',
];

// ---- harness ----------------------------------------------------------------------------------------

interface Recorded extends StorageLike {
  readonly data: Map<string, string>;
  readonly writes: { key: string; value: string }[];
  readonly removed: string[];
}

function memory(initial: Readonly<Record<string, string>> = {}): Recorded {
  const data = new Map<string, string>(Object.entries(initial));
  const writes: { key: string; value: string }[] = [];
  const removed: string[] = [];
  return {
    data, writes, removed,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { writes.push({ key: k, value: v }); data.set(k, v); },
    removeItem: (k) => { removed.push(k); data.delete(k); },
  };
}

function parsed(json: string): Record<string, unknown> {
  const v: unknown = JSON.parse(json);
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('not an object');
  return v as Record<string, unknown>;
}

/** Serialised FIXED with `mutate` applied to the parsed object. */
function mutated(mutate: (o: Record<string, unknown>) => void): string {
  const o = parsed(serializeWebProfile(FIXED));
  mutate(o);
  return JSON.stringify(o);
}

function allKeys(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) { v.forEach((x) => allKeys(x, out)); return out; }
  if (typeof v === 'object' && v !== null) {
    for (const [k, x] of Object.entries(v)) { out.push(k); allKeys(x, out); }
  }
  return out;
}

// ---- P6: round trip ---------------------------------------------------------------------------------

describe('P6 Profile round trip (R1.10)', () => {
  it('P6: parse(serialize(p)) equals p for any valid Profile', () => {
    fc.assert(fc.property(profileArb, (p) => {
      const r = parseWebProfile(serializeWebProfile(p));
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.profile).toEqual(p);
    }), RUNS);
  });

  it('P6: serialize -> parse -> serialize is byte-identical (R1.10)', () => {
    fc.assert(fc.property(profileArb, (p) => {
      const once = serializeWebProfile(p);
      const r = parseWebProfile(once);
      expect(r.ok).toBe(true);
      if (r.ok) expect(serializeWebProfile(r.profile)).toBe(once);
    }), RUNS);
  });

  it('P6: every generated valid Profile passes isValidWebProfile (the save guard)', () => {
    fc.assert(fc.property(profileArb, (p) => { expect(isValidWebProfile(p)).toBe(true); }), RUNS);
  });

  it('P6: the store returns exactly what it saved (R1.9)', () => {
    fc.assert(fc.property(profileArb, (p) => {
      const store = createProfileStore(memory());
      store.save(p);
      expect(store.load()).toEqual(p);
      expect(store.lastIssue()).toBeNull();
    }), RUNS);
  });

  it('P6 negative control: a changed Profile does not equal the original after the round trip', () => {
    const r = parseWebProfile(serializeWebProfile({ ...FIXED, silenceLevelDb: -61 }));
    expect(r.ok && r.profile).not.toEqual(FIXED);
  });

  it('P6: the fixed example is valid (control for the mutation tests below)', () => {
    expect(parseWebProfile(serializeWebProfile(FIXED))).toEqual({ ok: true, profile: FIXED });
  });
});

// ---- P6: parse errors never throw ------------------------------------------------------------------

describe('P6 parse errors (R1.11)', () => {
  it('P6: any string gives ok:false without throwing', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      const r = parseWebProfile(s);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    }), RUNS);
  });

  it('P6: any valid JSON of the wrong shape gives ok:false without throwing', () => {
    fc.assert(fc.property(fc.json(), (j) => {
      expect(parseWebProfile(j).ok).toBe(false);
    }), RUNS);
  });

  it('P6: truncated valid JSON gives ok:false', () => {
    fc.assert(fc.property(profileArb, fc.double({ min: 0, max: 0.99, noNaN: true }), (p, frac) => {
      const s = serializeWebProfile(p);
      expect(parseWebProfile(s.slice(0, Math.floor(s.length * frac))).ok).toBe(false);
    }), RUNS);
  });

  it('P6: any schemaVersion other than 2 is rejected (old schema, R1.11)', () => {
    fc.assert(fc.property(
      fc.oneof(fc.integer({ min: -5, max: 10 }).filter((n) => n !== 2), fc.string(), fc.constant(null), fc.constant('2')),
      (v) => { expect(parseWebProfile(mutated((o) => { o.schemaVersion = v; })).ok).toBe(false); },
    ), RUNS);
    expect(parseWebProfile(mutated((o) => { delete o.schemaVersion; })).ok).toBe(false);
  });

  const MISSING = [
    'classes', 'model', 'd2P95', 'trainingBurstCounts', 'silenceLevelDb', 'lowSeparabilityFlag',
    'neutralPose', 'mouthBaseline', 'comfortableAmplitude',
  ] as const;
  it.each(MISSING)('P6: a Profile without %s is rejected', (key) => {
    expect(parseWebProfile(mutated((o) => { delete o[key]; })).ok).toBe(false);
  });

  it('P6: wrong-typed fields are rejected', () => {
    const cases: Array<[string, (o: Record<string, unknown>) => void]> = [
      ['null silenceLevelDb (NaN serialises to null)', (o) => { o.silenceLevelDb = null; }],
      ['string silenceLevelDb', (o) => { o.silenceLevelDb = '-62'; }],
      ['non-boolean lowSeparabilityFlag', (o) => { o.lowSeparabilityFlag = 'no'; }],
      ['two classes', (o) => { o.classes = (o.classes as unknown[]).slice(0, 2); }],
      ['empty label', (o) => { o.classes = [{ command: 'PLACE', label: ' ' }, { command: 'CLUTCH', label: 'ee' }, { command: 'CANCEL', label: 'oo' }]; }],
      ['swapped commands', (o) => { o.classes = [{ command: 'CLUTCH', label: 'ah' }, { command: 'PLACE', label: 'ee' }, { command: 'CANCEL', label: 'oo' }]; }],
      ['11 variance entries', (o) => { o.model = { means: [ZERO12, ONE12, ONE12], variance: ONE12.slice(0, 11) }; }],
      ['2 mean vectors', (o) => { o.model = { means: [ZERO12, ONE12], variance: ONE12 }; }],
      ['zero variance', (o) => { o.model = { means: [ZERO12, ONE12, ONE12], variance: [0, ...ONE12.slice(1)] }; }],
      ['negative variance', (o) => { o.model = { means: [ZERO12, ONE12, ONE12], variance: [-1, ...ONE12.slice(1)] }; }],
      ['negative d2P95', (o) => { o.d2P95 = [-1, 1, 1]; }],
      ['training count below TEACH_BURSTS', (o) => { o.trainingBurstCounts = [TEACH_BURSTS - 1, 5, 5]; }],
      ['fractional training count', (o) => { o.trainingBurstCounts = [5.5, 5, 5]; }],
      ['neutralPose missing pitch', (o) => { o.neutralPose = { yawDeg: 0 }; }],
      ['neutralPose as array', (o) => { o.neutralPose = [0, 0]; }],
      ['jawOpen above 1', (o) => { o.mouthBaseline = { jawOpen: 1.2, mouthStretch: 0, mouthPucker: 0 }; }],
      ['negative comfortable amplitude', (o) => { o.comfortableAmplitude = { jawOpen: -0.1, mouthStretch: 0.3, mouthPucker: 0.3 }; }],
      ['mouthBaseline missing mouthPucker', (o) => { o.mouthBaseline = { jawOpen: 0, mouthStretch: 0 }; }],
    ];
    for (const [name, mutate] of cases) {
      expect(parseWebProfile(mutated(mutate)).ok, name).toBe(false);
    }
  });

  it('P6: replacing any top-level field with a wrong-typed value is rejected without throwing', () => {
    // No booleans: `false`/`true` are valid values for lowSeparabilityFlag.
    const junk = fc.oneof(fc.constant(null), fc.string(), fc.array(fc.integer(), { maxLength: 3 }), fc.constant({}));
    fc.assert(fc.property(fc.constantFrom(...PROFILE_KEYS), junk, (key, v) => {
      const r = parseWebProfile(mutated((o) => { o[key] = v; }));
      expect(r.ok).toBe(false);
    }), RUNS);
  });
});

// ---- P6: ProfileStore.load never throws -------------------------------------------------------------

describe('P6 ProfileStore.load (R1.11)', () => {
  it('P6: load returns null for any stored string and does not throw', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      const store = createProfileStore(memory({ [PROFILE_KEY]: s }));
      expect(store.load()).toBeNull();
    }), RUNS);
  });

  it('P6: load returns null for any stored wrong-shape JSON', () => {
    fc.assert(fc.property(fc.json(), (j) => {
      expect(createProfileStore(memory({ [PROFILE_KEY]: j })).load()).toBeNull();
    }), RUNS);
  });

  it('R1.11: an unparsable Profile is removed and reported as discarded with a reason', () => {
    const st = memory({ [PROFILE_KEY]: '{not json' });
    const store = createProfileStore(st);
    expect(store.load()).toBeNull();
    expect(st.data.has(PROFILE_KEY)).toBe(false);
    const issue = store.lastIssue();
    expect(issue?.kind).toBe('discarded');
    if (issue?.kind === 'discarded') expect(issue.reason.length).toBeGreaterThan(0);
    expect(store.load()).toBeNull();
    expect(store.lastIssue()).toBeNull();
  });

  it('R1.11: a schema-version-1 Profile is discarded and the next load finds none', () => {
    const st = memory({ [PROFILE_KEY]: mutated((o) => { o.schemaVersion = 1; }) });
    const store = createProfileStore(st);
    expect(store.load()).toBeNull();
    expect(store.lastIssue()?.kind).toBe('discarded');
    expect(st.data.has(PROFILE_KEY)).toBe(false);
    expect(createProfileStore(st).load()).toBeNull();
  });

  it('R1.11: an audio-only (DSP) Profile without head and mouth parameters is discarded', () => {
    const o = parsed(serializeWebProfile(FIXED));
    delete o.neutralPose; delete o.mouthBaseline; delete o.comfortableAmplitude;
    const store = createProfileStore(memory({ [PROFILE_KEY]: JSON.stringify(o) }));
    expect(store.load()).toBeNull();
    expect(store.lastIssue()?.kind).toBe('discarded');
  });

  it('R1.11: no stored Profile is "none", not an issue', () => {
    const store = createProfileStore(memory());
    expect(store.load()).toBeNull();
    expect(store.lastIssue()).toBeNull();
  });

  it('R1.11 negative control: a valid stored Profile loads and clears any earlier issue', () => {
    const st = memory({ [PROFILE_KEY]: '[]' });
    const store = createProfileStore(st);
    expect(store.load()).toBeNull();
    expect(store.lastIssue()).not.toBeNull();
    store.save(FIXED);
    expect(store.load()).toEqual(FIXED);
    expect(store.lastIssue()).toBeNull();
  });

  it('R1.11: a throwing getItem (blocked storage) gives null, "unavailable", no throw', () => {
    const blocked: StorageLike = {
      getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('SecurityError'); },
      removeItem: () => { throw new Error('SecurityError'); },
    };
    const store = createProfileStore(blocked);
    expect(store.load()).toBeNull();
    expect(store.lastIssue()).toEqual({ kind: 'unavailable' });
    expect(() => { store.delete(); }).not.toThrow();
  });

  it('R1.11: null storage (no browser storage) gives null and "unavailable"', () => {
    const store = createProfileStore(null);
    expect(store.load()).toBeNull();
    expect(store.lastIssue()).toEqual({ kind: 'unavailable' });
  });
});

// ---- storage guard ----------------------------------------------------------------------------------

describe('P6 storage guard (R12.7)', () => {
  it('P6: save of a Profile that fails validation throws and writes nothing', () => {
    const bad: Profile[] = [
      { ...FIXED, silenceLevelDb: Number.NaN },
      { ...FIXED, neutralPose: { yawDeg: Number.POSITIVE_INFINITY, pitchDeg: 0 } },
      { ...FIXED, mouthBaseline: { jawOpen: 2, mouthStretch: 0, mouthPucker: 0 } },
      { ...FIXED, model: { ...FIXED.model, variance: ZERO12 } },
      { ...FIXED, trainingBurstCounts: [TEACH_BURSTS - 1, 5, 5] },
      { ...FIXED, classes: FIXED.classes.slice(0, 2) },
    ];
    for (const p of bad) {
      const st = memory();
      expect(isValidWebProfile(p)).toBe(false);
      expect(() => { createProfileStore(st).save(p); }).toThrow();
      expect(st.writes).toEqual([]);
    }
  });

  it('P6: a failed save leaves an earlier valid Profile intact', () => {
    const st = memory();
    const store = createProfileStore(st);
    store.save(FIXED);
    expect(() => { store.save({ ...FIXED, silenceLevelDb: Number.NaN }); }).toThrow();
    expect(store.load()).toEqual(FIXED);
  });

  it('P6: a refused write (quota) throws so the caller can report it, and stores nothing', () => {
    const full: StorageLike = {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceededError'); },
      removeItem: () => undefined,
    };
    const store = createProfileStore(full);
    expect(() => { store.save(FIXED); }).toThrow();
    expect(store.load()).toBeNull();
  });

  it('P6: save without browser storage throws (the caller keeps the in-memory Profile)', () => {
    expect(() => { createProfileStore(null).save(FIXED); }).toThrow();
  });

  it('R12.7: the store writes only its own key, and only a value that parses as that key\'s shape', () => {
    fc.assert(fc.property(profileArb, fc.boolean(), (p, reduced) => {
      const st = memory();
      createProfileStore(st).save(p);
      createSettingsStore(st).save({ reducedMotion: reduced });
      expect(st.writes.map((w) => w.key).sort()).toEqual([PROFILE_KEY, SETTINGS_KEY].sort());
      for (const w of st.writes) {
        if (w.key === PROFILE_KEY) expect(parseWebProfile(w.value).ok).toBe(true);
        else expect(parseSettings(w.value)).toEqual({ reducedMotion: reduced });
      }
      expect([...st.data.keys()].sort()).toEqual([PROFILE_KEY, SETTINGS_KEY].sort());
    }), RUNS);
  });

  it('R12.7: the two storage keys differ and a Profile value is not accepted as settings or vice versa', () => {
    expect(PROFILE_KEY).not.toBe(SETTINGS_KEY);
    expect(parseSettings(serializeWebProfile(FIXED))).toBeNull();
    expect(parseWebProfile(serializeSettings({ reducedMotion: true })).ok).toBe(false);
  });
});

// ---- no raw samples kept ---------------------------------------------------------------------------

describe('R1.9 / R12.7 parameters only, no raw samples', () => {
  const RAW_NAMES = ['samples', 'pcm', 'audio', 'frames', 'landmarks', 'video', 'mfccs', 'voicedMfccs', 'headSamples'];

  it('R1.9: the stored JSON has exactly the schema-2 key set at every level', () => {
    fc.assert(fc.property(profileArb, (p) => {
      const o = parsed(serializeWebProfile(p));
      expect(Object.keys(o).sort()).toEqual(PROFILE_KEYS);
      expect(Object.keys(o.model as object).sort()).toEqual(['means', 'variance']);
      expect(Object.keys(o.neutralPose as object).sort()).toEqual(['pitchDeg', 'yawDeg']);
      expect(Object.keys(o.mouthBaseline as object).sort()).toEqual(['jawOpen', 'mouthPucker', 'mouthStretch']);
      expect(Object.keys(o.comfortableAmplitude as object).sort()).toEqual(['jawOpen', 'mouthPucker', 'mouthStretch']);
    }), RUNS);
  });

  it('R1.9: extra raw-data keys attached to a Profile object are not written to storage', () => {
    const raw = new Float32Array(16000);
    const dirty = {
      ...FIXED,
      samples: raw, pcm: Array.from(raw.slice(0, 8)), audio: raw, frames: [[1, 2, 3]], landmarks: [{ x: 1 }],
      video: 'blob:x', mfccs: [ZERO12], voicedMfccs: [ONE12], headSamples: [{ yawDeg: 1 }],
      model: { ...FIXED.model, frames: [ZERO12] },
      neutralPose: { ...FIXED.neutralPose, history: [1, 2, 3] },
      mouthBaseline: { ...FIXED.mouthBaseline, raw: [0.1] },
    } as Profile;
    const st = memory();
    createProfileStore(st).save(dirty);
    const stored = st.data.get(PROFILE_KEY) ?? '';
    const keys = allKeys(JSON.parse(stored));
    for (const name of [...RAW_NAMES, 'history', 'raw']) expect(keys, name).not.toContain(name);
    expect(Object.keys(parsed(stored)).sort()).toEqual(PROFILE_KEYS);
    expect(stored.length).toBeLessThan(4000);
  });

  it('R1.9: extra keys already present in stored JSON are dropped on load', () => {
    const st = memory({
      [PROFILE_KEY]: mutated((o) => {
        o.samples = [0.1, 0.2]; o.landmarks = [{ x: 1 }];
        (o.model as Record<string, unknown>).frames = [[1]];
        (o.neutralPose as Record<string, unknown>).history = [1];
      }),
    });
    const p = createProfileStore(st).load();
    expect(p).toEqual(FIXED);
    expect(allKeys(p)).not.toContain('samples');
    expect(allKeys(p)).not.toContain('frames');
    expect(allKeys(p)).not.toContain('history');
  });

  it('R1.9 negative control: the key walk sees a planted raw key', () => {
    expect(allKeys(JSON.parse(mutated((o) => { o.samples = [1]; })))).toContain('samples');
  });

  it('R1.9: stored size does not grow with the amount of audio behind the Profile', () => {
    const small = serializeWebProfile(FIXED).length;
    const big = serializeWebProfile({ ...FIXED, samples: new Float32Array(480000) } as Profile).length;
    expect(big).toBe(small);
  });
});

// ---- delete -----------------------------------------------------------------------------------------

describe('R1.12 delete-profile leaves none', () => {
  it('R1.12: after delete, load is null, storage holds no Profile, and a fresh store (next page load) finds none', () => {
    fc.assert(fc.property(profileArb, (p) => {
      const st = memory();
      const store = createProfileStore(st);
      store.save(p);
      expect(store.load()).not.toBeNull();
      store.delete();
      expect(store.load()).toBeNull();
      expect(store.lastIssue()).toBeNull();
      expect(st.data.has(PROFILE_KEY)).toBe(false);
      expect(st.data.size).toBe(0);
      expect(createProfileStore(st).load()).toBeNull();
    }), RUNS);
  });

  it('R1.12: delete with no Profile is a no-op and does not throw', () => {
    const st = memory();
    expect(() => { createProfileStore(st).delete(); }).not.toThrow();
    expect(st.data.size).toBe(0);
  });

  it('R1.12: delete removes the Profile key only, and keeps interface settings', () => {
    const st = memory();
    createSettingsStore(st).save({ reducedMotion: true });
    const store = createProfileStore(st);
    store.save(FIXED);
    store.delete();
    expect([...st.data.keys()]).toEqual([SETTINGS_KEY]);
    expect(createSettingsStore(st).load()).toEqual({ reducedMotion: true });
  });

  it('R1.12: delete clears a pending "discarded" issue', () => {
    const store = createProfileStore(memory({ [PROFILE_KEY]: 'x' }));
    store.load();
    expect(store.lastIssue()).not.toBeNull();
    store.delete();
    expect(store.lastIssue()).toBeNull();
  });

  it('R1.12 negative control: without delete the Profile is still there on the next load', () => {
    const st = memory();
    createProfileStore(st).save(FIXED);
    expect(createProfileStore(st).load()).toEqual(FIXED);
  });

  it('R1.12: delete with a throwing removeItem does not throw', () => {
    const st: StorageLike = { getItem: () => null, setItem: () => undefined, removeItem: () => { throw new Error('blocked'); } };
    expect(() => { createProfileStore(st).delete(); }).not.toThrow();
  });
});

// ---- settings ---------------------------------------------------------------------------------------

describe('R12.7 interface settings: reducedMotion only', () => {
  it('R12.7: settings round trip and hold only reducedMotion', () => {
    fc.assert(fc.property(fc.boolean(), (b) => {
      const json = serializeSettings({ reducedMotion: b });
      expect(Object.keys(parsed(json))).toEqual(['reducedMotion']);
      expect(parseSettings(json)).toEqual({ reducedMotion: b });
      const st = memory();
      createSettingsStore(st).save({ reducedMotion: b });
      expect(createSettingsStore(st).load()).toEqual({ reducedMotion: b });
    }), RUNS);
  });

  it('R12.7: extra keys (tuning values, ink) are not stored', () => {
    const st = memory();
    createSettingsStore(st).save({ reducedMotion: true, tuning: { gate: 3 }, ink: [1, 2] } as never);
    expect(Object.keys(parsed(st.data.get(SETTINGS_KEY) ?? '{}'))).toEqual(['reducedMotion']);
    expect(parseSettings('{"reducedMotion":true,"tuning":{"a":1}}')).toEqual({ reducedMotion: true });
  });

  it('R12.7: missing, corrupt, wrong-typed or throwing storage gives the defaults', () => {
    expect(DEFAULT_SETTINGS).toEqual({ reducedMotion: false });
    expect(createSettingsStore(memory()).load()).toEqual(DEFAULT_SETTINGS);
    fc.assert(fc.property(fc.string(), (s) => {
      const r = parseSettings(s);
      expect(r === null || typeof r.reducedMotion === 'boolean').toBe(true);
      expect(createSettingsStore(memory({ [SETTINGS_KEY]: s })).load().reducedMotion).toBe(r?.reducedMotion ?? false);
    }), RUNS);
    expect(parseSettings('{"reducedMotion":"yes"}')).toBeNull();
    expect(parseSettings('[]')).toBeNull();
    const blocked: StorageLike = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    };
    const s = createSettingsStore(blocked);
    expect(s.load()).toEqual(DEFAULT_SETTINGS);
    expect(() => { s.save({ reducedMotion: true }); }).not.toThrow();
    expect(createSettingsStore(null).load()).toEqual(DEFAULT_SETTINGS);
  });
});
