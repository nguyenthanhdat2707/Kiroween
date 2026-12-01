// Test task v6-T2 [test] - Voice teaching store (apps/web/src/storage/voiceTeachStore.ts), memory storage only.
// Validates: docs/build/v5/out-agyvoice.md ("localStorage store ghostbrush.voiceTeach persisting only rounded numeric MFCC
//   templates, speaker profile, speakerOnly flag, speakerMargin, with strict schema validation and delete()");
//   privacy.md (only numbers stay in the browser; the user can delete them).
// Properties:
//   VS1 round trip: load(save(x)) = x up to the 3-decimal rounding; flags survive.
//   VS2 schema validation: malformed JSON / version / template / profile data is rejected, never thrown on.
//   VS3 delete removes the key (and only that key); a null or throwing storage never throws.
//   VS4 only numbers: the saved JSON holds numbers, booleans and the 9 core command ids; unknown fields are dropped.
// Seeds: fast-check seed 42.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Mfcc12, SpeakerProfile } from '@vj/dsp';
import { buildSpeakerProfile, buildTaughtWordTemplate } from '@vj/dsp';
import { CORE_COMMAND_SET, CORE_VOICE_COMMANDS } from '../../src/model/voiceTeach.ts';
import type { CoreVoiceCommand, StoredTaughtTemplate, VoiceTeachData } from '../../src/model/voiceTeach.ts';
import { EMPTY_VOICE_TEACH, VOICE_TEACH_KEY, createVoiceTeachStore, rebuildSpeakerProfile } from '../../src/storage/voiceTeachStore.ts';
import { createMemoryStorage } from '../../src/storage/store.ts';
import type { StorageLike } from '../../src/storage/store.ts';

const FC = { numRuns: 60, seed: 42 } as const;
const TOL = 5.1e-4; // the store rounds to 3 decimals

// ---- fixtures -------------------------------------------------------------------------------------------

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
const frame = (v: readonly number[]): Mfcc12 => v as unknown as Mfcc12;
const seq = (seed: number, n = 12): readonly Mfcc12[] => {
  const r = lcg(seed);
  return Array.from({ length: n }, () => frame(Array.from({ length: 12 }, () => (r() - 0.5) * 20 + 0.123456)));
};
type Voiced = StoredTaughtTemplate['voicedTakes'];
const voicedOf = (seed: number): Voiced => [seq(seed, 8), seq(seed + 1, 8), seq(seed + 2, 8)] as unknown as Voiced;

function templateOf(command: CoreVoiceCommand, seed: number): StoredTaughtTemplate {
  const t = buildTaughtWordTemplate(command, [seq(seed), seq(seed + 1), seq(seed + 2)]);
  if (t === null) throw new Error('template');
  return { ...t, voicedTakes: voicedOf(seed) } as unknown as StoredTaughtTemplate;
}

function sampleData(): VoiceTeachData {
  const vi = [templateOf('place', 10), templateOf('hold', 20)];
  const en = [templateOf('undo', 30)];
  return {
    version: 1,
    templates: { vi, en },
    speakerProfile: rebuildSpeakerProfile({ vi, en }),
    speakerOnly: true,
    speakerMargin: 1.4,
  };
}

const near = (a: number, b: number): void => { expect(Math.abs(a - b)).toBeLessThanOrEqual(TOL); };
function expectSeqNear(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): void {
  expect(a).toHaveLength(b.length);
  a.forEach((f, i) => { expect(f).toHaveLength(12); f.forEach((v, c) => near(v, b[i]![c]!)); });
}
function expectTemplateNear(a: StoredTaughtTemplate, b: StoredTaughtTemplate): void {
  expect(a.command).toBe(b.command);
  expect(a.takes).toHaveLength(b.takes.length);
  a.takes.forEach((t, i) => expectSeqNear(t, b.takes[i]!));
  near(a.intraDistance, b.intraDistance);
  near(a.rejectThreshold, b.rejectThreshold);
  expect(a.voicedTakes).toHaveLength(b.voicedTakes.length);
  a.voicedTakes.forEach((t, i) => expectSeqNear(t, b.voicedTakes[i]!));
}
function expectProfileNear(a: SpeakerProfile | null, b: SpeakerProfile | null): void {
  if (a === null || b === null) { expect(a).toBe(b); return; }
  a.mean.forEach((v, c) => near(v, b.mean[c]!));
  a.variance.forEach((v, c) => near(v, b.variance[c]!));
  near(a.threshold, b.threshold);
  expect(a.takeCount).toBe(b.takeCount);
  expect(a.frameCount).toBe(b.frameCount);
}

/** Storage with the JSON already placed under the voice-teach key. */
function withRaw(raw: string): { storage: StorageLike; store: ReturnType<typeof createVoiceTeachStore> } {
  const storage = createMemoryStorage();
  storage.setItem(VOICE_TEACH_KEY, raw);
  return { storage, store: createVoiceTeachStore(storage) };
}
/** The saved document, as plain JSON, to mutate into bad variants. */
function savedDoc(): Record<string, unknown> {
  const storage = createMemoryStorage();
  createVoiceTeachStore(storage).save(sampleData());
  return JSON.parse(storage.getItem(VOICE_TEACH_KEY)!) as Record<string, unknown>;
}
type Json = Record<string, unknown>;
const tplList = (d: Json, lang: 'vi' | 'en'): Json[] => (d['templates'] as Record<string, Json[]>)[lang]!;

// ---- VS1 round trip -------------------------------------------------------------------------------------

describe('round trip (VS1)', () => {
  it('uses the key ghostbrush.voiceTeach and writes nothing else', () => {
    expect(VOICE_TEACH_KEY).toBe('ghostbrush.voiceTeach');
    const keys: string[] = [];
    const base = createMemoryStorage();
    const spy: StorageLike = { getItem: (k) => base.getItem(k), setItem: (k, v) => { keys.push(k); base.setItem(k, v); }, removeItem: (k) => base.removeItem(k) };
    createVoiceTeachStore(spy).save(sampleData());
    expect(keys).toEqual([VOICE_TEACH_KEY]);
  });

  it('load(save(x)) returns the templates, profile, flag and margin (rounded to 3 decimals)', () => {
    const data = sampleData();
    const store = createVoiceTeachStore(createMemoryStorage());
    store.save(data);
    const back = store.load();
    expect(back.version).toBe(1);
    expect(back.templates.vi).toHaveLength(2);
    expect(back.templates.en).toHaveLength(1);
    back.templates.vi.forEach((t, i) => expectTemplateNear(t, data.templates.vi[i]!));
    back.templates.en.forEach((t, i) => expectTemplateNear(t, data.templates.en[i]!));
    expectProfileNear(back.speakerProfile, data.speakerProfile);
    expect(back.speakerOnly).toBe(true);
    near(back.speakerMargin, 1.4);
  });

  it('a second save overwrites the first (no growth, last write wins)', () => {
    const storage = createMemoryStorage();
    const store = createVoiceTeachStore(storage);
    store.save(sampleData());
    const first = storage.getItem(VOICE_TEACH_KEY)!;
    store.save({ ...EMPTY_VOICE_TEACH });
    expect(storage.getItem(VOICE_TEACH_KEY)!.length).toBeLessThan(first.length);
    expect(store.load().templates.vi).toHaveLength(0);
  });

  it('nothing saved: load gives the empty state (no templates, no profile, Only-My-Voice off, margin 1)', () => {
    const r = createVoiceTeachStore(createMemoryStorage()).load();
    expect(r).toEqual(EMPTY_VOICE_TEACH);
    expect(r.templates).toEqual({ vi: [], en: [] });
    expect(r.speakerProfile).toBeNull();
    expect(r.speakerOnly).toBe(false);
    expect(r.speakerMargin).toBe(1);
  });

  it('Only-My-Voice cannot be saved on without a profile', () => {
    const storage = createMemoryStorage();
    const store = createVoiceTeachStore(storage);
    store.save({ ...EMPTY_VOICE_TEACH, speakerOnly: true });
    expect(store.load().speakerOnly).toBe(false);
  });

  it('saved data can be rebuilt into a matching template again (templates are usable after load)', () => {
    const data = sampleData();
    const store = createVoiceTeachStore(createMemoryStorage());
    store.save(data);
    const t = store.load().templates.vi[0]!;
    expect(t.takes).toHaveLength(3);
    expect(t.rejectThreshold).toBeGreaterThan(0);
    expect(CORE_COMMAND_SET.has(t.command)).toBe(true);
  });

  it('property: random numeric templates and profiles survive a round trip within 0.0005 (seeded)', () => {
    const num = fc.double({ min: -60, max: 60, noNaN: true, noDefaultInfinity: true });
    const frameArb = fc.array(num, { minLength: 12, maxLength: 12 });
    const seqArb = fc.array(frameArb, { minLength: 1, maxLength: 4 });
    const posArb = fc.double({ min: 0.01, max: 50, noNaN: true, noDefaultInfinity: true });
    const cmdArb = fc.constantFrom(...CORE_VOICE_COMMANDS.map((c) => c.id));
    const tplArb = fc.record({
      command: cmdArb, takes: fc.array(seqArb, { minLength: 2, maxLength: 3 }), intraDistance: posArb,
      rejectThreshold: posArb, voicedTakes: fc.array(seqArb, { minLength: 0, maxLength: 2 }),
    });
    const profileArb = fc.record({
      mean: frameArb, variance: fc.array(posArb, { minLength: 12, maxLength: 12 }), threshold: posArb,
      takeCount: fc.integer({ min: 1, max: 9 }), frameCount: fc.integer({ min: 2, max: 500 }),
    });
    fc.assert(fc.property(
      fc.array(tplArb, { maxLength: 3 }), fc.array(tplArb, { maxLength: 3 }), fc.option(profileArb, { nil: null }),
      fc.boolean(), fc.double({ min: 0.6, max: 1.8, noNaN: true }),
      (vi, en, profile, only, margin) => {
        const data = {
          version: 1, templates: { vi, en }, speakerProfile: profile, speakerOnly: only, speakerMargin: margin,
        } as unknown as VoiceTeachData;
        const store = createVoiceTeachStore(createMemoryStorage());
        store.save(data);
        const back = store.load();
        expect(back.templates.vi).toHaveLength(vi.length);
        expect(back.templates.en).toHaveLength(en.length);
        back.templates.vi.forEach((t, i) => expectTemplateNear(t, vi[i] as unknown as StoredTaughtTemplate));
        back.templates.en.forEach((t, i) => expectTemplateNear(t, en[i] as unknown as StoredTaughtTemplate));
        expectProfileNear(back.speakerProfile, profile as unknown as SpeakerProfile | null);
        expect(back.speakerOnly).toBe(profile !== null && only);
        near(back.speakerMargin, margin);
      },
    ), FC);
  });
});

// ---- VS2 schema validation ------------------------------------------------------------------------------

describe('schema validation (VS2)', () => {
  // Validates: out-agyvoice.md "strict schema validation". Bad documents give the empty state and are removed.
  it.each([
    ['not JSON', '{oops'], ['an array', '[]'], ['null', 'null'], ['a number', '42'], ['a string', '"hi"'],
    ['wrong version', JSON.stringify({ ...savedDoc(), version: 2 })],
    ['no version', JSON.stringify({ ...savedDoc(), version: undefined })],
    ['no templates', JSON.stringify({ ...savedDoc(), templates: undefined })],
    ['templates is a string', JSON.stringify({ ...savedDoc(), templates: 'x' })],
  ])('%s: load gives the empty state and removes the bad value', (_name, raw) => {
    const { storage, store } = withRaw(raw);
    expect(store.load()).toEqual(EMPTY_VOICE_TEACH);
    expect(storage.getItem(VOICE_TEACH_KEY)).toBeNull();
  });

  const badTemplates: readonly (readonly [string, (t: Json) => void])[] = [
    ['unknown command', (t) => { t['command'] = 'launch-missiles'; }],
    ['command is a number', (t) => { t['command'] = 7; }],
    ['only one take', (t) => { t['takes'] = (t['takes'] as unknown[]).slice(0, 1); }],
    ['an empty take', (t) => { (t['takes'] as unknown[])[0] = []; }],
    ['an 11-coefficient frame', (t) => { ((t['takes'] as number[][][])[0]![0]!).pop(); }],
    ['a 13-coefficient frame', (t) => { ((t['takes'] as number[][][])[0]![0]!).push(0); }],
    ['a string instead of a number', (t) => { ((t['takes'] as unknown[][][])[0]![0]![0]) = 'x'; }],
    ['a null (what JSON makes of NaN)', (t) => { ((t['takes'] as unknown[][][])[0]![0]![0]) = null; }],
    ['rejectThreshold 0', (t) => { t['rejectThreshold'] = 0; }],
    ['rejectThreshold negative', (t) => { t['rejectThreshold'] = -1; }],
    ['rejectThreshold missing', (t) => { delete t['rejectThreshold']; }],
    ['intraDistance a string', (t) => { t['intraDistance'] = '1'; }],
    ['takes not an array', (t) => { t['takes'] = 'abc'; }],
  ];
  it.each(badTemplates)('a template with %s is dropped; the good ones are kept', (_name, damage) => {
    const doc = savedDoc();
    damage(tplList(doc, 'vi')[0]!);
    const { store } = withRaw(JSON.stringify(doc));
    const back = store.load();
    expect(back.templates.vi.map((t) => t.command)).toEqual(['hold']);
    expect(back.templates.en.map((t) => t.command)).toEqual(['undo']);
  });

  it('a template that is not an object is dropped', () => {
    const doc = savedDoc();
    tplList(doc, 'en').push(5 as unknown as Json, null as unknown as Json, 'x' as unknown as Json);
    const { store } = withRaw(JSON.stringify(doc));
    expect(store.load().templates.en).toHaveLength(1);
  });

  it('bad voicedTakes entries are filtered out, the template stays', () => {
    const doc = savedDoc();
    const t = tplList(doc, 'vi')[0]!;
    (t['voicedTakes'] as unknown[]).push([[1, 2, 3]], 'x');
    const { store } = withRaw(JSON.stringify(doc));
    const back = store.load();
    expect(back.templates.vi[0]!.voicedTakes).toHaveLength(3);
  });

  const badProfiles: readonly (readonly [string, (p: Json) => void])[] = [
    ['mean of 11 numbers', (p) => { (p['mean'] as number[]).pop(); }],
    ['variance with a zero', (p) => { (p['variance'] as number[])[3] = 0; }],
    ['variance with a negative', (p) => { (p['variance'] as number[])[0] = -0.5; }],
    ['threshold 0', (p) => { p['threshold'] = 0; }],
    ['threshold a string', (p) => { p['threshold'] = '2'; }],
    ['takeCount missing', (p) => { delete p['takeCount']; }],
    ['frameCount null', (p) => { p['frameCount'] = null; }],
    ['a mean entry that is a string', (p) => { (p['mean'] as unknown[])[2] = 'x'; }],
  ];
  it.each(badProfiles)('a speaker profile with %s is rejected and Only-My-Voice is forced off', (_name, damage) => {
    const doc = savedDoc();
    expect(doc['speakerOnly']).toBe(true);
    damage(doc['speakerProfile'] as Json);
    const { store } = withRaw(JSON.stringify(doc));
    const back = store.load();
    expect(back.speakerProfile).toBeNull();
    expect(back.speakerOnly).toBe(false);
    expect(back.templates.vi).toHaveLength(2); // the rest of the document is still used
  });

  it('speakerOnly true without a profile is forced off; a non-boolean flag is off', () => {
    const doc = savedDoc();
    doc['speakerProfile'] = null;
    expect(withRaw(JSON.stringify(doc)).store.load().speakerOnly).toBe(false);
    const doc2 = savedDoc();
    doc2['speakerOnly'] = 'yes';
    expect(withRaw(JSON.stringify(doc2)).store.load().speakerOnly).toBe(false);
  });

  it('speakerMargin outside 0.4..3 or not a number falls back to 1; inside is kept', () => {
    for (const bad of [0, 0.39, 3.01, 100, -1, 'x', null]) {
      const doc = savedDoc();
      doc['speakerMargin'] = bad;
      expect(withRaw(JSON.stringify(doc)).store.load().speakerMargin, String(bad)).toBe(1);
    }
    for (const ok of [0.4, 0.6, 1, 1.8, 3]) {
      const doc = savedDoc();
      doc['speakerMargin'] = ok;
      expect(withRaw(JSON.stringify(doc)).store.load().speakerMargin).toBe(ok);
    }
  });

  it('property: arbitrary JSON values never make load() throw and always give a well-formed document (seeded)', () => {
    fc.assert(fc.property(fc.jsonValue(), (value) => {
      const { store } = withRaw(JSON.stringify(value));
      const r = store.load();
      expect(r.version).toBe(1);
      expect(Array.isArray(r.templates.vi)).toBe(true);
      expect(Array.isArray(r.templates.en)).toBe(true);
      expect(r.speakerOnly && r.speakerProfile === null).toBe(false);
      expect(r.speakerMargin).toBeGreaterThanOrEqual(0.4);
      expect(r.speakerMargin).toBeLessThanOrEqual(3);
    }), FC);
  });
});

// ---- VS3 delete and unavailable storage -----------------------------------------------------------------

describe('delete and unavailable storage (VS3)', () => {
  // Validates: privacy.md ("can be deleted by the user"); out-agyvoice.md "delete()" and the "Xoá tất cả mẫu giọng" button.
  it('delete removes the saved data; load then gives the empty state', () => {
    const storage = createMemoryStorage();
    const store = createVoiceTeachStore(storage);
    store.save(sampleData());
    expect(storage.getItem(VOICE_TEACH_KEY)).not.toBeNull();
    store.delete();
    expect(storage.getItem(VOICE_TEACH_KEY)).toBeNull();
    expect(store.load()).toEqual(EMPTY_VOICE_TEACH);
  });

  it('delete leaves other keys (profile, settings) alone, and deleting nothing is fine', () => {
    const storage = createMemoryStorage();
    storage.setItem('ghostbrush.profile', '{"p":1}');
    storage.setItem('ghostbrush.settings', '{"s":1}');
    const store = createVoiceTeachStore(storage);
    store.delete();
    store.save(sampleData());
    store.delete();
    expect(storage.getItem('ghostbrush.profile')).toBe('{"p":1}');
    expect(storage.getItem('ghostbrush.settings')).toBe('{"s":1}');
  });

  it('a custom key is honoured for save, load and delete', () => {
    const storage = createMemoryStorage();
    const store = createVoiceTeachStore(storage, 'test.voice');
    store.save(sampleData());
    expect(storage.getItem('test.voice')).not.toBeNull();
    expect(storage.getItem(VOICE_TEACH_KEY)).toBeNull();
    expect(store.load().templates.vi).toHaveLength(2);
    store.delete();
    expect(storage.getItem('test.voice')).toBeNull();
  });

  it('null storage (private mode): load is empty, save and delete do nothing and do not throw', () => {
    const store = createVoiceTeachStore(null);
    expect(() => store.save(sampleData())).not.toThrow();
    expect(() => store.delete()).not.toThrow();
    expect(store.load()).toEqual(EMPTY_VOICE_TEACH);
  });

  it('a storage that throws (quota, security error) never makes the store throw', () => {
    const boom = (): never => { throw new Error('denied'); };
    const store = createVoiceTeachStore({ getItem: boom, setItem: boom, removeItem: boom });
    expect(() => store.save(sampleData())).not.toThrow();
    expect(() => store.delete()).not.toThrow();
    expect(store.load()).toEqual(EMPTY_VOICE_TEACH);
  });

  it('EMPTY_VOICE_TEACH is not changed by load/save/delete cycles', () => {
    const snapshot = JSON.stringify(EMPTY_VOICE_TEACH);
    const store = createVoiceTeachStore(createMemoryStorage());
    store.save(sampleData());
    store.load();
    store.delete();
    store.load();
    expect(JSON.stringify(EMPTY_VOICE_TEACH)).toBe(snapshot);
  });
});

// ---- VS4 only numbers ----------------------------------------------------------------------------------

describe('only numbers are stored (VS4)', () => {
  // Validates: privacy.md; out-agyvoice.md "Privacy: No raw audio or text leaves the browser; only numeric MFCC
  // templates/profiles and UI flags are saved".
  const CORE_IDS = new Set(CORE_VOICE_COMMANDS.map((c) => c.id));

  function leaves(value: unknown, path: string, out: { path: string; value: unknown }[]): void {
    if (Array.isArray(value)) value.forEach((v, i) => leaves(v, `${path}[${i}]`, out));
    else if (typeof value === 'object' && value !== null) {
      for (const [k, v] of Object.entries(value)) leaves(v, `${path}.${k}`, out);
    } else out.push({ path, value });
  }

  it('every leaf of the saved JSON is a number, a boolean or a core command id', () => {
    const storage = createMemoryStorage();
    createVoiceTeachStore(storage).save(sampleData());
    const out: { path: string; value: unknown }[] = [];
    leaves(JSON.parse(storage.getItem(VOICE_TEACH_KEY)!), '$', out);
    expect(out.length).toBeGreaterThan(100);
    for (const { path, value } of out) {
      if (typeof value === 'string') {
        expect(path.endsWith('.command'), path).toBe(true);
        expect(CORE_IDS.has(value), `${path}=${value}`).toBe(true);
      } else {
        expect(['number', 'boolean'], path).toContain(typeof value);
        if (typeof value === 'number') expect(Number.isFinite(value), path).toBe(true);
      }
    }
  });

  it('numbers are rounded to at most 3 decimals', () => {
    const storage = createMemoryStorage();
    createVoiceTeachStore(storage).save(sampleData());
    const out: { path: string; value: unknown }[] = [];
    leaves(JSON.parse(storage.getItem(VOICE_TEACH_KEY)!), '$', out);
    for (const { path, value } of out) {
      if (typeof value === 'number') {
        const decimals = (String(value).split('.')[1] ?? '').length;
        expect(decimals, `${path}=${value}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it('the document has exactly the known fields; extra fields on the input (text, audio) are not written', () => {
    const data = sampleData();
    const dirty = {
      ...data,
      transcript: 'secret words',
      audio: [0.1, 0.2],
      templates: {
        vi: data.templates.vi.map((t) => ({ ...t, transcript: 'secret words', pcm: [1, 2, 3] })),
        en: data.templates.en.map((t) => ({ ...t, label: 'secret words' })),
      },
      speakerProfile: { ...data.speakerProfile!, name: 'secret words' },
    } as unknown as VoiceTeachData;
    const storage = createMemoryStorage();
    createVoiceTeachStore(storage).save(dirty);
    const raw = storage.getItem(VOICE_TEACH_KEY)!;
    expect(raw).not.toContain('secret');
    expect(raw).not.toContain('pcm');
    expect(raw).not.toContain('audio');
    const doc = JSON.parse(raw) as Json;
    expect(Object.keys(doc).sort()).toEqual(['speakerMargin', 'speakerOnly', 'speakerProfile', 'templates', 'version']);
    expect(Object.keys(tplList(doc, 'vi')[0]!).sort()).toEqual(['command', 'intraDistance', 'rejectThreshold', 'takes', 'voicedTakes']);
    expect(Object.keys(doc['speakerProfile'] as Json).sort()).toEqual(['frameCount', 'mean', 'takeCount', 'threshold', 'variance']);
  });

  it('property: whatever strings the caller puts in extra fields, none reach storage (seeded)', () => {
    fc.assert(fc.property(fc.string({ minLength: 1, maxLength: 20 }).map((s) => `JUNK${s}`), (junk) => {
      const data = sampleData();
      const dirty = { ...data, note: junk, templates: { vi: data.templates.vi.map((t) => ({ ...t, note: junk })), en: [] } } as unknown as VoiceTeachData;
      const storage = createMemoryStorage();
      createVoiceTeachStore(storage).save(dirty);
      expect(storage.getItem(VOICE_TEACH_KEY)!).not.toContain('JUNK');
    }), FC);
  });
});

describe('rebuildSpeakerProfile', () => {
  // Validates: out-agyvoice.md ("recompute the speaker profile from all saved teaching takes across both languages").
  it('equals the profile built from every voiced take of every template in both languages', () => {
    const vi = [templateOf('place', 1), templateOf('hold', 2)];
    const en = [templateOf('undo', 3)];
    const all = [...vi, ...en].flatMap((t) => t.voicedTakes);
    const expected = buildSpeakerProfile(all)!;
    const got = rebuildSpeakerProfile({ vi, en })!;
    expect(got.frameCount).toBe(expected.frameCount);
    expect(got.takeCount).toBe(9);
    expect(got.mean).toEqual(expected.mean);
    expect(got.threshold).toBe(expected.threshold);
  });

  it('is null when no template has voiced takes, and shrinks when a language is cleared', () => {
    expect(rebuildSpeakerProfile({ vi: [], en: [] })).toBeNull();
    const noVoiced = { ...templateOf('place', 5), voicedTakes: [] } as StoredTaughtTemplate;
    expect(rebuildSpeakerProfile({ vi: [noVoiced], en: [] })).toBeNull();
    const vi = [templateOf('place', 1)];
    const both = rebuildSpeakerProfile({ vi, en: [templateOf('undo', 3)] })!;
    const onlyVi = rebuildSpeakerProfile({ vi, en: [] })!;
    expect(onlyVi.frameCount).toBeLessThan(both.frameCount);
  });
});
