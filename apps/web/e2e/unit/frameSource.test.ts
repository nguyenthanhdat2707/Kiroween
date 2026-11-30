// Task 7.2 [test] - audio frame sources: stall detection, array source, gesture-gated mic capture.
// Validates: R3.1 (16 kHz, AEC/NS/AGC off), R3.8 (stall), R12.2 (no capture before the start gesture),
//            R12.4/R12.5 (one stream, Stop releases everything). Properties 8 and 36 (design.md).
//
// ASSUMED INTERFACE (apps/web/src/{audio,pipeline,camera} did not exist when this file was written; the shapes
// below come from ARCHITECTURE-v2 section 4 and design.md "apps/web/src". Reconcile names with 6.4 if they differ):
//   audio/frameSource.ts
//     isStalled(lastBlockMs: number | null, nowMs: number, timeoutMs: number): boolean
//     createArrayFrameSource(samples: Float32Array, blockSamples: number, generation?: number): AudioSource
//     createMicFrameSource(deps: MicDeps): AudioSource
//     AudioSource = { start(onBlock: (b: AudioBlock) => void, onError: (e: DeviceError) => void): Promise<void>; stop(): void }
//     MicDeps = { getUserMedia(constraints): Promise<StreamLike>; createAudioContext(options: { sampleRate: number }): ContextLike;
//                 createWorkletNode(context: ContextLike): WorkletNodeLike }
// Until 6.4 lands every test here fails at import: expected-failing, not a test defect.

import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@vj/dsp';
import type { AudioBlock, DeviceError } from '../../src/model/index.ts';
import {
  createArrayFrameSource,
  createMicFrameSource,
  isStalled,
} from '../../src/audio/frameSource.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const STALL_MS = CONSTANTS.burst.STALL_TIMEOUT_MS;

interface AudioSource {
  start(onBlock: (b: AudioBlock) => void, onError: (e: DeviceError) => void): Promise<void>;
  stop(): void;
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

async function drain(source: AudioSource): Promise<AudioBlock[]> {
  const blocks: AudioBlock[] = [];
  await source.start((b) => blocks.push(b), () => undefined);
  await settle();
  return blocks;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('isStalled (Property 8, R3.8)', () => {
  // Feature: vocal-joystick, Property 8: Stall detection
  it('is true iff now - last > timeout, and false before the first block', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 1, max: 5_000 }),
        fc.oneof(
          fc.integer({ min: -5_000, max: 20_000 }),
          fc.constantFrom(-1, 0, 1), // offset from the timeout, resolved below
        ),
        fc.boolean(),
        (last, timeout, delta, atBoundary) => {
          // Half of the cases sit on timeout - 1, timeout, timeout + 1.
          const now = atBoundary && Math.abs(delta) <= 1 ? last + timeout + delta : last + delta;
          expect(isStalled(last, now, timeout)).toBe(now - last > timeout);
          expect(isStalled(null, now, timeout)).toBe(false);
        },
      ),
      RUNS,
    );
  });

  it('boundary: exactly STALL_TIMEOUT_MS is not stalled, one millisecond more is', () => {
    expect(isStalled(1000, 1000 + STALL_MS, STALL_MS)).toBe(false);
    expect(isStalled(1000, 1000 + STALL_MS + 1, STALL_MS)).toBe(true);
    expect(isStalled(1000, 1000 + STALL_MS - 1, STALL_MS)).toBe(false);
  });

  it('negative control: a ">= timeout" implementation would fail the boundary', () => {
    const wrong = (last: number | null, now: number, timeout: number): boolean => last !== null && now - last >= timeout;
    expect(wrong(0, STALL_MS, STALL_MS)).toBe(true);
    expect(isStalled(0, STALL_MS, STALL_MS)).toBe(false);
  });
});

describe('array frame source (R3.2 contiguous blocks)', () => {
  it('re-emits the input as contiguous owned blocks of at most blockSamples', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(fc.constantFrom(0, 1, 159, 160, 161, 399, 400, 401), fc.integer({ min: 0, max: 2000 })),
        fc.integer({ min: 1, max: 500 }),
        fc.integer({ min: 0, max: 7 }),
        async (length, blockSamples, generation) => {
          const samples = Float32Array.from({ length }, (_, i) => Math.fround(Math.sin(i * 0.37)));
          const blocks = await drain(createArrayFrameSource(samples, blockSamples, generation));
          let expectedFirst = 0;
          for (const block of blocks) {
            expect(block.generation).toBe(generation);
            expect(block.firstSample).toBe(expectedFirst);
            expect(block.pcm.length).toBeGreaterThan(0);
            expect(block.pcm.length).toBeLessThanOrEqual(blockSamples);
            expectedFirst += block.pcm.length;
          }
          expect(expectedFirst).toBe(length);
          const joined = new Float32Array(length);
          let at = 0;
          for (const block of blocks) {
            joined.set(block.pcm, at);
            at += block.pcm.length;
          }
          expect(Array.from(joined)).toEqual(Array.from(samples));
        },
      ),
      RUNS,
    );
  });

  it('stop() is idempotent and ends delivery', async () => {
    const samples = new Float32Array(2000).fill(0.1);
    const source = createArrayFrameSource(samples, 100);
    const seen: AudioBlock[] = [];
    await source.start((b) => {
      seen.push(b);
      source.stop();
    }, () => undefined);
    await settle();
    expect(() => {
      source.stop();
      source.stop();
    }).not.toThrow();
    expect(seen).toHaveLength(1);
  });
});

interface FakeTrack { readonly stop: ReturnType<typeof vi.fn> }

function fakeMicDeps(contextRate: number): {
  deps: Parameters<typeof createMicFrameSource>[0];
  getUserMedia: ReturnType<typeof vi.fn>;
  createAudioContext: ReturnType<typeof vi.fn>;
  tracks: FakeTrack[];
  close: ReturnType<typeof vi.fn>;
} {
  const tracks: FakeTrack[] = [{ stop: vi.fn() }];
  const close = vi.fn(() => Promise.resolve());
  const context = {
    sampleRate: contextRate,
    state: 'running',
    close,
    resume: vi.fn(() => Promise.resolve()),
    suspend: vi.fn(() => Promise.resolve()),
    currentTime: 0,
    destination: {},
    audioWorklet: { addModule: vi.fn(() => Promise.resolve()) },
    createMediaStreamSource: vi.fn(() => ({ connect: vi.fn(), disconnect: vi.fn() })),
    createGain: vi.fn(() => ({ gain: { value: 0 }, connect: vi.fn(), disconnect: vi.fn() })),
  };
  const getUserMedia = vi.fn(() => Promise.resolve({ getTracks: () => tracks, getAudioTracks: () => tracks }));
  const createAudioContext = vi.fn(() => context);
  const createWorkletNode = vi.fn(() => ({ port: { onmessage: null, postMessage: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() }));
  return {
    deps: { getUserMedia, createAudioContext, createWorkletNode } as unknown as Parameters<typeof createMicFrameSource>[0],
    getUserMedia,
    createAudioContext,
    tracks,
    close,
  };
}

describe('mic frame source (Property 36, R3.1, R12.2, R12.4, R12.5)', () => {
  // Feature: vocal-joystick, Property 36: Gesture-gated capture and single ownership
  it('touches no browser global at import or construction (globals only inside start())', async () => {
    const touched: string[] = [];
    const trap = new Proxy({}, { get: (_t, key) => { touched.push(String(key)); return undefined; } });
    vi.stubGlobal('navigator', trap);
    vi.stubGlobal('AudioContext', class { constructor() { touched.push('AudioContext'); } });
    vi.resetModules();
    const mod = await import('../../src/audio/frameSource.ts');
    const { deps, getUserMedia, createAudioContext } = fakeMicDeps(16000);
    mod.createMicFrameSource(deps);
    expect(touched).toEqual([]);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(createAudioContext).not.toHaveBeenCalled();
  });

  it('start() asks once for a mono mic with AEC, NS and AGC off, in a 16 kHz context', async () => {
    const { deps, getUserMedia, createAudioContext } = fakeMicDeps(16000);
    const source = createMicFrameSource(deps);
    await source.start(() => undefined, () => undefined);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    const constraints = JSON.stringify(getUserMedia.mock.calls[0]);
    for (const key of ['echoCancellation', 'noiseSuppression', 'autoGainControl']) {
      expect(constraints).toMatch(new RegExp(`"${key}":false`));
    }
    expect(createAudioContext).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(createAudioContext.mock.calls[0])).toMatch(/"sampleRate":16000/);
    source.stop();
  });

  it('a second start() on a live source opens no second stream or context', async () => {
    const { deps, getUserMedia, createAudioContext } = fakeMicDeps(16000);
    const source = createMicFrameSource(deps);
    await source.start(() => undefined, () => undefined);
    await source.start(() => undefined, () => undefined).catch(() => undefined);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(createAudioContext).toHaveBeenCalledTimes(1);
    source.stop();
  });

  it('stop() ends every track and closes the context once; a second stop() does nothing', async () => {
    const { deps, tracks, close } = fakeMicDeps(16000);
    const source = createMicFrameSource(deps);
    await source.start(() => undefined, () => undefined);
    source.stop();
    source.stop();
    for (const track of tracks) expect(track.stop).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('refuses a context that is not 16 kHz and releases the stream it opened (R3.1)', async () => {
    const { deps, tracks, close } = fakeMicDeps(48000);
    const source = createMicFrameSource(deps);
    const errors: DeviceError[] = [];
    const delivered: AudioBlock[] = [];
    let rejection: unknown = null;
    await source.start((b) => delivered.push(b), (e) => errors.push(e)).catch((e: unknown) => { rejection = e; });
    const reported = rejection !== null ? String((rejection as Error).message ?? rejection) : JSON.stringify(errors);
    expect(rejection !== null || errors.length > 0).toBe(true);
    expect(reported).toMatch(/unsupported-sample-rate|microphone/);
    expect(delivered).toHaveLength(0);
    for (const track of tracks) expect(track.stop).toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
  });

  it('a denied microphone reports device "microphone" and opens no context', async () => {
    const { deps, createAudioContext, getUserMedia } = fakeMicDeps(16000);
    getUserMedia.mockImplementation(() => Promise.reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' })));
    const source = createMicFrameSource(deps);
    const errors: DeviceError[] = [];
    await source.start(() => undefined, (e) => errors.push(e)).catch(() => undefined);
    expect(errors.some((e) => e.device === 'microphone')).toBe(true);
    expect(createAudioContext).not.toHaveBeenCalled();
  });
});
