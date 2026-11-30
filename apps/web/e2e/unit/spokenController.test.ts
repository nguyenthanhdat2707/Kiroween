// Task 22.3 [test] - `audio/spoken.ts` controller: enable/disable, latch from the first recognised word, word
// confidence gating and pointer history. Uses a fake AsrEngine; no Vosk, no browser APIs.
// Validates: proposal-v3 R22.1 (Words mode gating), R22.7 (latch and 5 s history), R22.8 (confidence gating).
// Spec source: docs/spec-debate/proposal-v3.md; apps/web/src/audio/spoken.ts.

import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import type { AudioBlock, SpokenCommand } from '../../src/model/index.ts';
import {
  createSpokenController, gateWords, positionAt,
} from '../../src/audio/spoken.ts';
import type { AsrEngine, AsrResult, PositionSample, SpokenController } from '../../src/audio/spoken.ts';

const SR = 16000;
const ms = (n: number): MonoMs => n as MonoMs;

interface FakeEngine extends AsrEngine {
  feeds: number;
  resets: number;
  disposed: number;
  emitResult(r: AsrResult): void;
}

function fakeEngine(): FakeEngine {
  let listener: ((r: AsrResult) => void) | null = null;
  const e: FakeEngine = {
    feeds: 0,
    resets: 0,
    disposed: 0,
    feed() { e.feeds += 1; },
    onResult(l) { listener = l; },
    reset() { e.resets += 1; },
    dispose() { e.disposed += 1; },
    emitResult(r) { listener?.(r); },
  };
  return e;
}

/** A block of `samples` mono samples whose last sample was received at `receivedMs`. */
function block(receivedMs: number, samples: number): AudioBlock {
  return { generation: 1, firstSample: 0, pcm: new Float32Array(samples), receivedMs: ms(receivedMs) };
}

interface Harness {
  readonly engine: FakeEngine;
  readonly emitted: SpokenCommand[];
  readonly ctrl: SpokenController;
}

function harness(): Harness {
  const engine = fakeEngine();
  const emitted: SpokenCommand[] = [];
  const ctrl = createSpokenController({ engine, sampleRate: SR, emit: (c) => { emitted.push(c); } });
  return { engine, emitted, ctrl };
}

// ---- enable / disable (R22.1) -----------------------------------------------------------------------

describe('spoken controller: enable and disable (R22.1)', () => {
  // Validates: proposal-v3 R22.1
  it('a disabled controller emits nothing and does not feed the engine', () => {
    const { engine, emitted, ctrl } = harness();
    expect(ctrl.enabled).toBe(false);
    ctrl.pushAudio(block(1000, SR));
    expect(engine.feeds).toBe(0);
    engine.emitResult({ text: 'hình vuông bốn phân', words: [{ word: 'hình', start: 0.2, end: 0.4, conf: 0.9 }] });
    expect(emitted).toHaveLength(0);
  });

  it('enabling calls engine.reset() exactly once; enabling again does not reset', () => {
    const { engine, ctrl } = harness();
    ctrl.setEnabled(true);
    expect(engine.resets).toBe(1);
    ctrl.setEnabled(true);
    expect(engine.resets).toBe(1);
    ctrl.pushAudio(block(1000, SR));
    expect(engine.feeds).toBe(1);
  });
});

// ---- latch (R22.7) ----------------------------------------------------------------------------------

describe('spoken controller: latch from the first word (R22.7)', () => {
  // Validates: proposal-v3 R22.7 (Latch_Lead_Ms before the first word start; pointer history)
  it('latches to the pointer position at (first word start − 100 ms); the stream starts at t=0', () => {
    const { engine, emitted, ctrl } = harness();
    ctrl.setEnabled(true);
    ctrl.pushPointer({ tMs: 0, position: { x: 100, y: 100 } });
    ctrl.pushPointer({ tMs: 1000, position: { x: 300, y: 300 } });
    // 1 s of audio received at 1000 ms: the stream started at 0 ms.
    ctrl.pushAudio(block(1000, SR));

    engine.emitResult({
      text: 'hình vuông',
      words: [
        { word: 'hình', start: 1.2, end: 1.4, conf: 0.9 },
        { word: 'vuông', start: 1.4, end: 1.7, conf: 0.9 },
      ],
    });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.latchedPosition).toEqual({ x: 300, y: 300 });
    expect(emitted[0]!.onsetMs).toBe(1200);

    engine.emitResult({
      text: 'hình vuông',
      words: [
        { word: 'hình', start: 0.5, end: 0.7, conf: 0.9 },
        { word: 'vuông', start: 0.7, end: 1.0, conf: 0.9 },
      ],
    });
    expect(emitted).toHaveLength(2);
    expect(emitted[1]!.latchedPosition).toEqual({ x: 100, y: 100 });
  });

  it('positionAt returns the latest sample at or before the time, and null for an empty history', () => {
    const history: PositionSample[] = [
      { tMs: 0, position: { x: 1, y: 1 } },
      { tMs: 1000, position: { x: 2, y: 2 } },
    ];
    expect(positionAt(history, 999)).toEqual({ x: 1, y: 1 });
    expect(positionAt(history, 1000)).toEqual({ x: 2, y: 2 });
    expect(positionAt([], 500)).toBeNull();
  });
});

// ---- word confidence gating (R22.8) -----------------------------------------------------------------

describe('spoken controller: word confidence gating (R22.8)', () => {
  // Validates: proposal-v3 R22.8 (conf < 0.5 becomes [unk]; the boundary 0.5 is kept)
  it('gateWords replaces words with conf < 0.5 by [unk] and keeps conf = 0.5', () => {
    const text = gateWords({
      text: 'hình vuông bốn',
      words: [
        { word: 'hình', start: 0, end: 0.2, conf: 0.9 },
        { word: 'vuông', start: 0.2, end: 0.4, conf: 0.3 },
        { word: 'bốn', start: 0.4, end: 0.6, conf: 0.5 },
      ],
    }, 0.5);
    expect(text).toBe('hình [unk] bốn');
  });

  it('a result that gates to only [unk] emits nothing', () => {
    const { engine, emitted, ctrl } = harness();
    ctrl.setEnabled(true);
    ctrl.pushAudio(block(1000, SR));
    engine.emitResult({ text: 'ờ', words: [{ word: 'ờ', start: 0.2, end: 0.4, conf: 0.1 }] });
    expect(emitted).toHaveLength(0);
  });

  it('a partly low-confidence result emits a command whose parse refuses ([unk] after the command word)', () => {
    const { engine, emitted, ctrl } = harness();
    ctrl.setEnabled(true);
    ctrl.pushAudio(block(1000, SR));
    engine.emitResult({
      text: 'hình vuông',
      words: [
        { word: 'hình', start: 0.2, end: 0.4, conf: 0.9 },
        { word: 'vuông', start: 0.4, end: 0.7, conf: 0.2 },
      ],
    });
    expect(emitted).toHaveLength(1);
    const parse = emitted[0]!.parse;
    expect(parse.ok).toBe(false);
    if (parse.ok) return;
    // IMPLEMENTATION?: "hình [unk]" parses as `empty` (hình is a filler once vuông is gated out), not `unknown`.
    // Both refuse silently in session.ts; the spec (R22.3) allows any single refusal reason.
    expect(parse.reason).toBe('unknown');
  });
});

// ---- pointer history (R22.7) ------------------------------------------------------------------------

describe('spoken controller: pointer history (R22.7)', () => {
  // Validates: proposal-v3 R22.7 (history of at least 5 s; older samples are dropped)
  it('samples older than 5 s are dropped, so the latch falls back to the oldest kept sample', () => {
    const { engine, emitted, ctrl } = harness();
    ctrl.setEnabled(true);
    ctrl.pushPointer({ tMs: 0, position: { x: 10, y: 10 } });
    ctrl.pushPointer({ tMs: 1000, position: { x: 20, y: 20 } });
    ctrl.pushPointer({ tMs: 7000, position: { x: 70, y: 70 } }); // cutoff 2000 ms: first two samples dropped
    ctrl.pushAudio(block(1000, SR));
    // Onset 600 ms, latch time 500 ms: no kept sample is at or before 500 ms.
    engine.emitResult({ text: 'hình vuông', words: [{ word: 'hình', start: 0.6, end: 0.8, conf: 0.9 }] });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.latchedPosition).toEqual({ x: 70, y: 70 });
  });
});
