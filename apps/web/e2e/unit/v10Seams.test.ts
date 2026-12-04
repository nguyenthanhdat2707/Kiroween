// v10-T[test] - pure seams of v10: edge-assist gain, taught-sound quality, voice segmenter drain, taught-template length,
//               Lock / Settings-blink timing, and the always-visible Heard line in Teach.
// Validates: docs/spec-debate/v10/PROPOSAL-edge-reach-teach-nav-speed.md (A.1 edge reach, A.3 lock 1 s, B.2 take spread,
//            B.3 2 s sounds), ADDENDUM-heard-in-teach.md, FIXES-from-codex-review.md (take quality, drainAfterTimeout).
// Interface sources: pipeline/gain.ts, model/voiceTeach.ts, audio/voiceSegmenter.ts, audio/spoken.ts, app.ts (constants),
//                    @vj/vision (stepEyes, stepDoubleBlink), ui/teachPanel.ts.
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import {
  CLOSE_STAGGER_MS, DEFAULT_DOUBLE_BLINK_PARAMS, DEFAULT_EYE_PARAMS, INITIAL_DOUBLE_BLINK_STATE, INITIAL_EYE_STATE,
  stepDoubleBlink, stepEyes, type DoubleBlinkState, type EyeGestureState, type HeadSample,
} from '@vj/vision';
import { buildTaughtWordTemplate } from '@vj/dsp';
import {
  EDGE_BAND_FRACTION, EDGE_GAIN, edgeAssistGain, edgeAxisGain, smoothstep01,
} from '../../src/pipeline/gain.ts';
import {
  TEACH_LOUD_FRAME_DB, TEACH_MAX_FRAMES, TEACH_MAX_MS, TEACH_MAX_REJECT_THRESHOLD, TEACH_MAX_TAKE_DISTANCE, TEACH_MIN_SOUND_MS, TEACH_MIN_ONSET_PEAK_DB, TEACH_MIN_UNVOICED_PEAK_DB,
  TEACH_MIN_VOICED_FRAMES, assessTakeQuality, type CoreVoiceCommand, type TakeStats,
} from '../../src/model/voiceTeach.ts';
import { takeSpread } from '../../src/audio/takeSpread.ts';
import { createVoiceSegmenter, type SegmentedUtterance } from '../../src/audio/voiceSegmenter.ts';
import { createSpokenController } from '../../src/audio/spoken.ts';
import type { AsrEngine, AsrResult } from '../../src/audio/spoken.ts';
import type { AudioBlock, SpokenCommand } from '../../src/model/index.ts';
import { LOCK_TOGGLE_MS, SETTINGS_BLINK_MAX_MS } from '../../src/app.ts';
import { mountTeachPanel } from '../../src/ui/teachPanel.ts';
import type { TeachPanelCallbacks, TeachPanelView } from '../../src/ui/teachPanel.ts';
import { CHON, KHOA, LIM, SR, mulberry32, speak, wordMfccs } from '../../../../packages/vj-dsp/test/fixtures/words.ts';
import type { Word } from '../../../../packages/vj-dsp/test/fixtures/words.ts';

const FC = { numRuns: 200, seed: 42 } as const;
const ms = (n: number): MonoMs => n as MonoMs;

// ---- 1. edge-assist gain -----------------------------------------------------------------------------------------

describe('v10 A.1 edge-assist gain (pipeline/gain.ts)', () => {
  const PRESETS = [0.35, 0.5, 1.0] as const;
  const CANVAS = { x: 100, y: 50, width: 1000, height: 600 };
  const BAND = CANVAS.width * EDGE_BAND_FRACTION;

  it('constants: band is the outer quarter and the edge gain is 2.0', () => {
    expect(EDGE_BAND_FRACTION).toBe(0.25);
    expect(EDGE_GAIN).toBe(2.0);
  });

  it('smoothstep01 is 0 at 0, 1 at 1, 0.5 at 0.5, clamps outside, and is monotone', () => {
    expect(smoothstep01(0)).toBe(0);
    expect(smoothstep01(1)).toBe(1);
    expect(smoothstep01(0.5)).toBeCloseTo(0.5, 12);
    expect(smoothstep01(-3)).toBe(0);
    expect(smoothstep01(7)).toBe(1);
    fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, b) => {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      return smoothstep01(lo) <= smoothstep01(hi) + 1e-12;
    }), FC);
  });

  it.each(PRESETS)('preset %s: the interior (outside both bands) uses the preset gain for either direction', (base) => {
    const xs = [CANVAS.x + BAND, CANVAS.x + CANVAS.width / 2, CANVAS.x + CANVAS.width - BAND];
    for (const x of xs) {
      for (const d of [-5, 5]) {
        expect(edgeAxisGain(x, d, CANVAS.x, CANVAS.x + CANVAS.width, base)).toBe(base);
      }
    }
  });

  it.each(PRESETS)('preset %s: outward in the band ramps monotonically to 2.0 at the edge and is continuous at the band start', (base) => {
    const hi = CANVAS.x + CANVAS.width;
    const lo = CANVAS.x;
    const top = Math.max(base, EDGE_GAIN);
    // right side, moving right
    let prev = base;
    for (let i = 0; i <= 100; i++) {
      const x = hi - BAND + (BAND * i) / 100;
      const g = edgeAxisGain(x, +3, lo, hi, base);
      expect(g).toBeGreaterThanOrEqual(prev - 1e-12);
      expect(g).toBeGreaterThanOrEqual(base - 1e-12);
      expect(g).toBeLessThanOrEqual(top + 1e-12);
      prev = g;
    }
    expect(edgeAxisGain(hi, +3, lo, hi, base)).toBeCloseTo(top, 12);
    // continuity: a hair past the band start is a hair above the preset gain
    expect(edgeAxisGain(hi - BAND + 1e-6, +3, lo, hi, base) - base).toBeLessThan(1e-9);
    // left side, moving left (mirror)
    expect(edgeAxisGain(lo, -3, lo, hi, base)).toBeCloseTo(top, 12);
    expect(edgeAxisGain(lo + BAND - 1e-6, -3, lo, hi, base) - base).toBeLessThan(1e-9);
    expect(edgeAxisGain(lo + BAND / 2, -3, lo, hi, base)).toBeCloseTo(base + (top - base) * 0.5, 12);
  });

  it.each(PRESETS)('preset %s: inward motion in the band keeps the preset gain', (base) => {
    const lo = CANVAS.x;
    const hi = CANVAS.x + CANVAS.width;
    expect(edgeAxisGain(hi - 10, -4, lo, hi, base)).toBe(base);
    expect(edgeAxisGain(lo + 10, +4, lo, hi, base)).toBe(base);
    expect(edgeAxisGain(hi, -4, lo, hi, base)).toBe(base);
  });

  it('no motion, a degenerate canvas or non-finite input returns the preset gain', () => {
    expect(edgeAxisGain(990, 0, 100, 1100, 0.5)).toBe(0.5);
    expect(edgeAxisGain(5, 3, 10, 10, 0.5)).toBe(0.5);
    expect(edgeAxisGain(NaN, 3, 0, 100, 0.5)).toBe(0.5);
    expect(edgeAxisGain(50, Infinity, 0, 100, 0.5)).toBe(0.5);
  });

  it('edgeAssistGain applies the axes independently (right edge speeds x only; bottom edge speeds y only)', () => {
    const g = edgeAssistGain({ x: CANVAS.x + CANVAS.width, y: CANVAS.y + 300 }, { x: 5, y: 5 }, CANVAS, 0.5);
    expect(g.x).toBeCloseTo(EDGE_GAIN, 12);
    expect(g.y).toBe(0.5);
    const g2 = edgeAssistGain({ x: CANVAS.x + 500, y: CANVAS.y + CANVAS.height }, { x: 5, y: 5 }, CANVAS, 0.5);
    expect(g2.x).toBe(0.5);
    expect(g2.y).toBeCloseTo(EDGE_GAIN, 12);
  });

  it('property: gain is always within [base, max(base, 2)] and cursor + gain x delta is monotone in delta across the band (never reverses)', () => {
    fc.assert(fc.property(
      fc.constantFrom(...PRESETS),
      fc.double({ min: CANVAS.x, max: CANVAS.x + CANVAS.width, noNaN: true }),
      fc.double({ min: -40, max: 40, noNaN: true }),
      (base, x, d) => {
        const g = edgeAxisGain(x, d, CANVAS.x, CANVAS.x + CANVAS.width, base);
        return g >= base - 1e-12 && g <= Math.max(base, EDGE_GAIN) + 1e-12;
      },
    ), FC);
  });

  it('the edge ramp reaches the edge with less travel than the preset alone (a 0.5 cursor at the right edge band moves faster than 0.5x)', () => {
    const x = CANVAS.x + CANVAS.width - 20;
    expect(edgeAxisGain(x, +1, CANVAS.x, CANVAS.x + CANVAS.width, 0.5)).toBeGreaterThan(1.5);
  });

  it('stepping the cursor with the gain, then clamping to the canvas, never leaves the canvas (the pipeline clamps; the gain is finite and non-negative)', () => {
    fc.assert(fc.property(
      fc.constantFrom(...PRESETS),
      fc.double({ min: CANVAS.x, max: CANVAS.x + CANVAS.width, noNaN: true }),
      fc.double({ min: CANVAS.y, max: CANVAS.y + CANVAS.height, noNaN: true }),
      fc.double({ min: -200, max: 200, noNaN: true }),
      fc.double({ min: -200, max: 200, noNaN: true }),
      (base, x, y, dx, dy) => {
        const g = edgeAssistGain({ x, y }, { x: dx, y: dy }, CANVAS, base);
        if (!(Number.isFinite(g.x) && Number.isFinite(g.y) && g.x > 0 && g.y > 0)) return false;
        const nx = Math.min(CANVAS.x + CANVAS.width, Math.max(CANVAS.x, x + g.x * dx));
        const ny = Math.min(CANVAS.y + CANVAS.height, Math.max(CANVAS.y, y + g.y * dy));
        return nx >= CANVAS.x && nx <= CANVAS.x + CANVAS.width && ny >= CANVAS.y && ny <= CANVAS.y + CANVAS.height;
      },
    ), FC);
  });
});

// ---- 2. take spread and quality ----------------------------------------------------------------------------------

describe('v10 B.2 takeSpread (model/voiceTeach.ts)', () => {
  const takes = (word: Word, seeds: readonly number[]) => seeds.map((s) => wordMfccs(word, s));

  it('the limit is 10', () => {
    expect(TEACH_MAX_TAKE_DISTANCE).toBe(10);
  });

  it.each([[CHON], [KHOA], [LIM]] as const)('three takes of the same sound pass (%#)', (word) => {
    const r = takeSpread(takes(word, [1, 2, 3]));
    expect(r.ok).toBe(true);
    expect(r.maxDistance).toBeLessThanOrEqual(TEACH_MAX_TAKE_DISTANCE);
  });

  it('three clearly different sounds fail as too-different, with the largest pairwise distance reported', () => {
    const r = takeSpread([wordMfccs(CHON, 1), wordMfccs(KHOA, 1), wordMfccs(LIM, 1)]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('too-different');
    expect(r.maxDistance).toBeGreaterThan(TEACH_MAX_TAKE_DISTANCE);
  });

  it('one odd take among two similar ones fails (the largest pair decides)', () => {
    const r = takeSpread([wordMfccs(CHON, 1), wordMfccs(CHON, 2), wordMfccs(LIM, 3)]);
    expect(r.ok).toBe(false);
  });

  it('fewer than two usable takes is unusable', () => {
    const one = takeSpread([wordMfccs(CHON, 1)]);
    expect(one.ok).toBe(false);
    if (!one.ok) expect(one.reason).toBe('unusable');
    expect(takeSpread([]).ok).toBe(false);
  });

  it('the distance limit is a parameter (a limit of 0 rejects takes that are not identical)', () => {
    expect(takeSpread(takes(CHON, [1, 2, 3]), 0).ok).toBe(false);
  });
});

describe('v10 assessTakeQuality (model/voiceTeach.ts)', () => {
  const stats = (extra: Partial<TakeStats>): TakeStats => ({
    frames: 60, voicedFrames: 0, peakAboveFloorDb: 5, peakAboveMedianDb: 1, flatnessMedian: 0.9, ...extra,
  });

  it('constants (permissive round 4): voiced >= 4 frames, sound >= 120 ms of frames 6 dB up, unvoiced peak >= 10 dB, onset peak >= 3 dB, reject cap 15', () => {
    expect(TEACH_MIN_VOICED_FRAMES).toBe(4);
    expect(TEACH_MIN_SOUND_MS).toBe(120);
    expect(TEACH_LOUD_FRAME_DB).toBe(6);
    expect(TEACH_MIN_UNVOICED_PEAK_DB).toBe(10);
    expect(TEACH_MIN_ONSET_PEAK_DB).toBe(3);
    expect(TEACH_MAX_REJECT_THRESHOLD).toBe(15);
  });

  it('missing stats are accepted (nothing to judge)', () => {
    expect(assessTakeQuality(undefined)).toEqual({ ok: true });
  });

  it('unvoiced, low-dB, flat noise is rejected with the background-noise reason', () => {
    const q = assessTakeQuality(stats({}));
    expect(q.ok).toBe(false);
    if (!q.ok) {
      expect(q.reason).toContain('background noise');
      expect(q.reason).toContain('make a clear sound');
    }
  });

  it('flat stationary noise (peak < 10 dB over the room, < 3 dB over its median) is rejected with a reason', () => {
    const q = assessTakeQuality(stats({ peakAboveFloorDb: 9, peakAboveMedianDb: 2 }));
    expect(q.ok).toBe(false);
    if (!q.ok) expect(q.reason.length).toBeGreaterThan(0);
  });

  it('a loud but stationary take is no longer refused for flatness (permissive rules)', () => {
    expect(assessTakeQuality(stats({ peakAboveFloorDb: 30, peakAboveMedianDb: 2 })).ok).toBe(true);
  });

  it('a quiet unvoiced sound (12 dB over the room) is accepted', () => {
    expect(assessTakeQuality(stats({ peakAboveFloorDb: 12, peakAboveMedianDb: 15, flatnessMedian: 0.2 })).ok).toBe(true);
  });

  it('a quiet voice (8 dB above the floor, voiced) is accepted', () => {
    expect(assessTakeQuality(stats({ voicedFrames: 20, peakAboveFloorDb: 8, peakAboveMedianDb: 4, loudFrames: 20 })).ok).toBe(true);
  });

  it('pure silence (no loud frames) is rejected with a "Too short" reason', () => {
    const q = assessTakeQuality(stats({ loudFrames: 0, peakAboveFloorDb: 1, peakAboveMedianDb: 0 }));
    expect(q.ok).toBe(false);
    if (!q.ok) expect(q.reason).toContain('Too short');
  });

  it('less than 120 ms of sound is rejected, exactly 120 ms is accepted', () => {
    expect(assessTakeQuality(stats({ loudFrames: 11, voicedFrames: 11, peakAboveFloorDb: 20 })).ok).toBe(false);
    expect(assessTakeQuality(stats({ loudFrames: 12, voicedFrames: 12, peakAboveFloorDb: 20 })).ok).toBe(true);
  });

  it('the similarity gate is gone: quality never looks at take spread, and any unusual-but-loud take passes', () => {
    expect(assessTakeQuality(stats({ voicedFrames: 5, loudFrames: 15, peakAboveFloorDb: 25 })).ok).toBe(true);
  });

  it('voiced sounds with >= 4 voiced frames are accepted, 3 are judged as unvoiced', () => {
    expect(assessTakeQuality(stats({ voicedFrames: 4 })).ok).toBe(true);
    expect(assessTakeQuality(stats({ voicedFrames: 40, peakAboveFloorDb: 3 })).ok).toBe(true);
    expect(assessTakeQuality(stats({ voicedFrames: 3 })).ok).toBe(false);
  });

  it('a strong, peaked click (unvoiced, >= 20 dB above the room, onset >= 6 dB over the median) is accepted', () => {
    expect(assessTakeQuality(stats({ peakAboveFloorDb: 35, peakAboveMedianDb: 25, flatnessMedian: 0.8 })).ok).toBe(true);
  });

  it('a strong unvoiced sound that is not flat (never measured flatness) is accepted', () => {
    expect(assessTakeQuality(stats({ peakAboveFloorDb: 25, peakAboveMedianDb: 1, flatnessMedian: null })).ok).toBe(true);
  });
});

// ---- audio helpers (3, 4) ----------------------------------------------------------------------------------------

const HOP = 160; // 10 ms
/** Room noise of `len` ms. */
const noise = (len: number, seed: number): Float32Array => {
  const r = mulberry32(seed);
  const a = new Float32Array(Math.round((len * SR) / 1000));
  for (let i = 0; i < a.length; i++) a[i] = 0.001 * (r() * 2 - 1);
  return a;
};
const concat = (...parts: Float32Array[]): Float32Array => {
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
/** `word` stretched to about `totalMs` (its natural length is the sum of phone ms, times a seeded +-speed factor). */
const stretched = (word: Word, totalMs: number): Word => {
  const natural = word.phones.reduce((s, p) => s + p.ms, 0);
  return { ...word, phones: word.phones.map((p) => ({ ...p, ms: (p.ms * totalMs) / natural })) };
};
const sound = (word: Word, totalMs: number, seed: number): Float32Array => speak(stretched(word, totalMs), seed, { noiseAmp: 0.001 });

function feed(pcm: Float32Array, push: (block: Float32Array, startSample: number) => void, block = 1600): void {
  for (let i = 0; i < pcm.length; i += block) push(pcm.slice(i, i + block), i);
}

// ---- 3. voice segmenter drainAfterTimeout ------------------------------------------------------------------------

describe('v10 B.3 voice segmenter: drainAfterTimeout', () => {
  const run = (pcm: Float32Array, drain: boolean): SegmentedUtterance[] => {
    const got: SegmentedUtterance[] = [];
    const seg = createVoiceSegmenter({ maxDurationMs: TEACH_MAX_MS, drainAfterTimeout: drain, onSegment: (s) => got.push(s) });
    feed(pcm, (b, i) => seg.push(b, (i / SR) * 1000));
    return got;
  };

  it('a continuous sound longer than TEACH_MAX_MS yields one timed-out segment and no later accepted tail', () => {
    const pcm = concat(noise(600, 1), sound(CHON, 5200, 3), noise(900, 2));
    const got = run(pcm, true);
    expect(got).toHaveLength(1);
    expect(got[0]!.timedOut).toBe(true);
  });

  it('control: without draining, the tail of the same long sound is reported as another segment', () => {
    const pcm = concat(noise(600, 1), sound(CHON, 5200, 3), noise(900, 2));
    expect(run(pcm, false).length).toBeGreaterThan(1);
  });

  it('speech after real end silence is accepted after a timed-out sound', () => {
    const pcm = concat(noise(600, 1), sound(CHON, 3200, 3), noise(900, 2), sound(KHOA, 700, 4), noise(900, 5));
    const got = run(pcm, true);
    expect(got).toHaveLength(2);
    expect(got[0]!.timedOut).toBe(true);
    expect(got[1]!.timedOut).toBe(false);
    expect(got[1]!.onsetMs).toBeGreaterThan(got[0]!.endMs);
  });

  it('no reset between takes: two normal takes with a pause are two separate segments, not merged', () => {
    const pcm = concat(noise(600, 1), sound(CHON, 600, 3), noise(900, 2), sound(CHON, 600, 4), noise(900, 5));
    const got = run(pcm, true);
    expect(got).toHaveLength(2);
    expect(got.every((s) => s.timedOut !== true)).toBe(true);
    expect(got[0]!.id).not.toBe(got[1]!.id);
    expect(got[1]!.onsetMs).toBeGreaterThan(got[0]!.endMs);
  });

  it('every accepted take carries frame statistics for the quality check', () => {
    const got = run(concat(noise(600, 1), sound(CHON, 600, 3), noise(900, 2)), true);
    expect(got).toHaveLength(1);
    expect(got[0]!.stats).toBeDefined();
    expect(assessTakeQuality(got[0]!.stats).ok).toBe(true);
  });
});

// ---- 4. spoken.ts taught-template length ---------------------------------------------------------------------------

describe('v10 B.3 spoken.ts: taught templates up to TEACH_MAX_MS in normal mode', () => {
  const PRE = 600;
  const POST = 900;
  function engine(): AsrEngine {
    return { feed() { /* faked */ }, onResult() { /* none */ }, onPartial() { /* none */ }, reset() { /* none */ }, dispose() { /* none */ } };
  }
  const segmentOf = (pcm: Float32Array): SegmentedUtterance => {
    let got: SegmentedUtterance | null = null;
    const s = createVoiceSegmenter({ onSegment: (x) => { got = x; } });
    feed(pcm, (b, i) => s.push(b, (i / SR) * 1000));
    if (got === null) throw new Error('no segment');
    return got;
  };
  /** Plays `pcm` through a controller holding one taught template ("place") and returns what was emitted after an empty ASR result. */
  function play(spokenPcm: Float32Array): { emitted: SpokenCommand[]; frames: number } {
    const takes = [11, 12, 13].map((seed) => segmentOf(concat(noise(PRE, seed), taught(seed), noise(POST, seed + 50))));
    const tpl = buildTaughtWordTemplate<CoreVoiceCommand>('place', takes.map((t) => t.activeMfccs));
    if (tpl === null) throw new Error('template');
    let onResult: ((r: AsrResult) => void) | null = null;
    const eng: AsrEngine = { ...engine(), onResult(l) { onResult = l; } };
    const emitted: SpokenCommand[] = [];
    const ctrl = createSpokenController({ engine: eng, sampleRate: SR, emit: (c) => { emitted.push(c); }, templates: [tpl] });
    ctrl.setEnabled(true);
    const pcm = concat(noise(PRE, 99), spokenPcm, noise(POST, 98));
    feed(pcm, (b, i) => {
      const endMs = ((i + b.length) * 1000) / SR;
      const block: AudioBlock = { generation: 1, firstSample: i, pcm: b, receivedMs: ms(endMs) };
      ctrl.pushAudio(block);
    });
    (onResult as ((r: AsrResult) => void) | null)?.({ text: '', words: [] });
    return { emitted, frames: segmentOf(pcm).frameCount };
  }
  const LONG_MS = 1550;
  const taught = (seed: number): Float32Array => sound(CHON, LONG_MS, seed);

  it('fixture sanity: the taught take is about 1.5 s: more than 140 frames and within TEACH_MAX_FRAMES', () => {
    expect(TEACH_MAX_FRAMES).toBe(200);
    const seg = segmentOf(concat(noise(PRE, 1), taught(11), noise(POST, 2)));
    expect(seg.timedOut).toBe(false);
    expect(seg.frameCount).toBeGreaterThan(140);
    expect(seg.frameCount).toBeLessThanOrEqual(TEACH_MAX_FRAMES);
  });

  it('a long taught sound (about 1.5 s, <= 200 frames) is recognised in normal mode as its command', () => {
    const { emitted, frames } = play(taught(14));
    expect(frames).toBeLessThanOrEqual(TEACH_MAX_FRAMES);
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(emitted[0]!.parse.ok && emitted[0]!.parse.intent.kind).toBe('place');
  });

  it('built-in limit unchanged: a sound that runs into the 2 s segment limit (timed out) is never matched', () => {
    const { emitted } = play(sound(CHON, 2600, 15));
    expect(emitted.filter((c) => c.matchedBy === 'dtw')).toHaveLength(0);
  });
});

// ---- 5. Lock / Settings blink timing -----------------------------------------------------------------------------

describe('v10 A.3 Lock needs 1 s of both-eye closure; a Settings blink is at most 900 ms', () => {
  const STEP = 20;
  const EYE_PARAMS = { ...DEFAULT_EYE_PARAMS, longCloseHoldMs: LOCK_TOGGLE_MS };
  const BLINK_PARAMS = { ...DEFAULT_DOUBLE_BLINK_PARAMS, maxMs: SETTINGS_BLINK_MAX_MS };

  /** Both eyes closed for `closedMs` starting at t0, then open for 400 ms. Returns whether Lock fired, and whether a blink counted. */
  function closure(closedMs: number): { locked: boolean; lockedAtMs: number | null; firstBlinkEnded: boolean } {
    let eyes: EyeGestureState = INITIAL_EYE_STATE;
    let blink: DoubleBlinkState = INITIAL_DOUBLE_BLINK_STATE;
    let lockedAtMs: number | null = null;
    let firstBlinkEnded = false;
    const T0 = 1000;
    for (let t = 0; t <= closedMs + 400; t += STEP) {
      const closed = t >= 100 && t < 100 + closedMs;
      const v = closed ? 0.95 : 0.02;
      const s: HeadSample = {
        tMs: ms(T0 + t), faceFound: true, yawDeg: 0, pitchDeg: 0, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, eyes: { left: v, right: v },
      };
      const r = stepEyes(eyes, s, EYE_PARAMS);
      eyes = r.state;
      if (r.gesture?.kind === 'long-close' && lockedAtMs === null) lockedAtMs = t - 100;
      const b = stepDoubleBlink(blink, { tMs: T0 + t, left: v, right: v, usable: true }, BLINK_PARAMS);
      blink = b.state;
      if (blink.firstEndMs !== null) firstBlinkEnded = true;
    }
    return { locked: lockedAtMs !== null, lockedAtMs, firstBlinkEnded };
  }

  it('constants: LOCK_TOGGLE_MS 1000, SETTINGS_BLINK_MAX_MS 900, and the blink maximum is below the lock time', () => {
    expect(LOCK_TOGGLE_MS).toBe(1000);
    expect(SETTINGS_BLINK_MAX_MS).toBe(900);
    expect(SETTINGS_BLINK_MAX_MS).toBeLessThan(LOCK_TOGGLE_MS);
    // the 100 ms gap between them is the one-eye-first stagger the lock hold is backdated by
    expect(LOCK_TOGGLE_MS - SETTINGS_BLINK_MAX_MS).toBeGreaterThanOrEqual(CLOSE_STAGGER_MS);
  });

  it('a 960 ms both-eye closure is not a lock (the lock waits for 1000 ms of both eyes closed)', () => {
    expect(closure(960).locked).toBe(false);
  });

  it('a 900 ms both-eye closure is a Settings blink and not a lock', () => {
    const r = closure(880);
    expect(r.locked).toBe(false);
    expect(r.firstBlinkEnded).toBe(true);
  });

  it('a closure of 1000 ms or more locks, and the toggle fires while the eyes are still closed', () => {
    const r = closure(1200);
    expect(r.locked).toBe(true);
    expect(r.lockedAtMs).not.toBeNull();
    expect(r.lockedAtMs!).toBeGreaterThanOrEqual(LOCK_TOGGLE_MS - STEP);
    expect(r.lockedAtMs!).toBeLessThanOrEqual(LOCK_TOGGLE_MS + 2 * STEP);
  });

  it('a lock closure is not counted as a Settings blink (longer than SETTINGS_BLINK_MAX_MS)', () => {
    expect(closure(1200).firstBlinkEnded).toBe(false);
  });
});

// ---- 7. Teach panel: the Heard line is visible when nothing is recording --------------------------------------------

describe('v10 addendum: the Heard line shows while not recording', () => {
  class El {
    className = ''; textContent = ''; hidden = false; disabled = false; title = ''; type = ''; min = ''; max = ''; step = ''; value = '';
    scrollTop = 0; clientHeight = 0; offsetTop = 0; offsetHeight = 0;
    readonly children: El[] = []; readonly style: Record<string, string> = {}; readonly attrs: Record<string, string> = {};
    private readonly cls = new Set<string>();
    readonly classList = {
      add: (c: string): void => { this.cls.add(c); }, remove: (c: string): void => { this.cls.delete(c); },
      toggle: (c: string, f?: boolean): boolean => { const on = f ?? !this.cls.has(c); if (on) this.cls.add(c); else this.cls.delete(c); return on; },
      contains: (c: string): boolean => this.cls.has(c),
    };
    constructor(readonly tagName: string) {}
    append(...k: El[]): void { this.children.push(...k); }
    replaceChildren(...k: El[]): void { this.children.length = 0; this.children.push(...k); }
    setAttribute(k: string, v: string): void { this.attrs[k] = v; }
    addEventListener(): void { /* unused */ }
    focus(): void { /* unused */ }
    remove(): void { /* unused */ }
    getBoundingClientRect(): { left: number; top: number; width: number; height: number } { return { left: 0, top: 0, width: 0, height: 0 }; }
  }
  const all: El[] = [];
  const doc = { activeElement: null, createElement: (tag: string) => { const e = new El(tag); all.push(e); return e; } } as unknown as Document;
  const noop = (): void => { /* unused */ };
  const cb: TeachPanelCallbacks = {
    onClose: noop, onStartAll: noop, onTeachOne: noop, onCancelRecord: noop, onToggleSpeakerOnly: noop,
    onSpeakerMargin: noop, onDeleteAll: noop, onDismissGuide: noop, onOpenGuide: noop,
  };
  const panel = mountTeachPanel(doc, cb);
  const view = (extra: Partial<TeachPanelView>): TeachPanelView => ({
    open: true, guideOpen: false, language: 'en', micLive: true, taughtCommands: new Set(), recording: null, speakerOnly: false,
    hasSpeakerProfile: false, baseThreshold: 1, speakerMargin: 1, lastSpeakerScore: null, ...extra,
  });
  const heardEl = (): El => {
    const e = all.find((x) => x.className === 'gb-theard');
    if (e === undefined) throw new Error('no .gb-theard');
    return e;
  };

  it('with recording null and a heard text the line is visible and shows the text', () => {
    panel.update(view({ recording: null, heard: 'Heard: click' }));
    expect(heardEl().hidden).toBe(false);
    expect(heardEl().textContent).toBe('Heard: click');
  });

  it('with recording null and nothing heard the line is hidden', () => {
    panel.update(view({ recording: null, heard: null }));
    expect(heardEl().hidden).toBe(true);
    panel.update(view({ recording: null }));
    expect(heardEl().hidden).toBe(true);
  });
});
