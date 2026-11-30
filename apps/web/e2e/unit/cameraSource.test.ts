// Task 7.2 [test] - camera source: gesture-gated capture, 640x480@30, newest frame wins, single ownership.
// Validates: R12.2, R12.4, R12.5 (no capture before the gesture, one stream, Stop releases it), R13.1 (640x480 at 30 fps),
//            R13.2 (newest frame wins), R12.6 (denial names the device). Properties 32 and 36 (design.md).
//
// ASSUMED INTERFACE (apps/web/src/camera/cameraSource.ts did not exist when this file was written; reconcile with 6.4):
//   createCameraSource(deps: CameraDeps): CameraSource
//   createArrayCameraSource(samples: readonly HeadSample[], generation?: number): CameraSource
//   CameraSource = { start(onFrame: (f: FaceFrame) => void, onError: (e: DeviceError) => void): Promise<void>; stop(): void }
//   CameraDeps = { getUserMedia(constraints): Promise<StreamLike>;
//                  createLandmarker(): Promise<{ detectForVideo(frame: unknown, timestampMs: number): LandmarkerResultLike; close(): void }>;
//                  createFrameLoop(onFrame: (frame: { presentedMs: number }) => void): { start(): void; stop(): void };
//                  nowMs(): MonoMs }
// Expected-failing until 6.4 lands.

import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import type { HeadSample } from '@vj/vision';
import type { DeviceError, FaceFrame } from '../../src/model/index.ts';
import { createArrayCameraSource, createCameraSource } from '../../src/camera/cameraSource.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const ms = (n: number): MonoMs => n as MonoMs;
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

interface FrameArrival { presentedMs: number }

interface Rig {
  readonly deps: Parameters<typeof createCameraSource>[0];
  readonly getUserMedia: ReturnType<typeof vi.fn>;
  readonly createLandmarker: ReturnType<typeof vi.fn>;
  readonly detectCalls: number[];
  readonly trackStop: ReturnType<typeof vi.fn>;
  readonly landmarkerClose: ReturnType<typeof vi.fn>;
  readonly loop: { deliver(presentedMs: number): void; started: number; stopped: number };
  /** Called inside the first detectForVideo to simulate frames that arrive while inference is busy. */
  duringFirstDetect: (() => void) | null;
}

function rig(): Rig {
  const detectCalls: number[] = [];
  const trackStop = vi.fn();
  const landmarkerClose = vi.fn();
  let handler: ((frame: FrameArrival) => void) | null = null;
  const loop = {
    started: 0,
    stopped: 0,
    deliver(presentedMs: number): void { handler?.({ presentedMs }); },
  };
  const state: Rig = {
    detectCalls,
    trackStop,
    landmarkerClose,
    loop,
    duringFirstDetect: null,
    getUserMedia: vi.fn(() => Promise.resolve({ getTracks: () => [{ stop: trackStop }], getVideoTracks: () => [{ stop: trackStop }] })),
    createLandmarker: vi.fn(() => Promise.resolve({
      detectForVideo: (_frame: unknown, timestampMs: number) => {
        detectCalls.push(timestampMs);
        if (detectCalls.length === 1 && state.duringFirstDetect !== null) state.duringFirstDetect();
        return { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] };
      },
      close: landmarkerClose,
    })),
    deps: undefined as unknown as Rig['deps'],
  };
  const deps = {
    getUserMedia: state.getUserMedia,
    createLandmarker: state.createLandmarker,
    createFrameLoop: (cb: (frame: FrameArrival) => void) => {
      handler = cb;
      return { start: () => { loop.started += 1; }, stop: () => { loop.stopped += 1; handler = null; } };
    },
    nowMs: () => ms(0),
  } as unknown as Rig['deps'];
  return Object.assign(state, { deps });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

/**
 * Newest-frame-wins predicate: after the first inference the only further inference is on the newest arrival
 * (none if nothing arrived), and MediaPipe input timestamps strictly increase.
 */
function newestWinsHolds(detectCalls: readonly number[], arrivals: readonly number[]): boolean {
  const expectedLength = arrivals.length === 0 ? 1 : 2;
  if (detectCalls.length !== expectedLength) return false;
  if (arrivals.length > 0 && detectCalls[1] !== arrivals[arrivals.length - 1]) return false;
  return detectCalls.every((t, i) => i === 0 || t > detectCalls[i - 1]);
}

describe('camera source lifecycle (Property 36, R12.2, R12.4, R12.5, R13.1)', () => {
  // Feature: vocal-joystick, Property 36: Gesture-gated capture and single ownership
  it('touches no browser global and opens no device at import or construction', async () => {
    const touched: string[] = [];
    vi.stubGlobal('navigator', new Proxy({}, { get: (_t, key) => { touched.push(String(key)); return undefined; } }));
    vi.resetModules();
    const mod = await import('../../src/camera/cameraSource.ts');
    const r = rig();
    mod.createCameraSource(r.deps);
    expect(touched).toEqual([]);
    expect(r.getUserMedia).not.toHaveBeenCalled();
    expect(r.createLandmarker).not.toHaveBeenCalled();
  });

  it('start() requests one 640x480 stream at 30 fps, one landmarker and one frame loop', async () => {
    const r = rig();
    const source = createCameraSource(r.deps);
    await source.start(() => undefined, () => undefined);
    expect(r.getUserMedia).toHaveBeenCalledTimes(1);
    const constraints = JSON.stringify(r.getUserMedia.mock.calls[0]);
    expect(constraints).toMatch(/640/);
    expect(constraints).toMatch(/480/);
    expect(constraints).toMatch(/30/);
    expect(r.createLandmarker).toHaveBeenCalledTimes(1);
    expect(r.loop.started).toBe(1);
    source.stop();
  });

  it('stop() is idempotent: tracks stopped once, landmarker closed once, loop stopped, no frame afterwards', async () => {
    const r = rig();
    const source = createCameraSource(r.deps);
    const frames: FaceFrame[] = [];
    await source.start((f) => frames.push(f), () => undefined);
    source.stop();
    source.stop();
    expect(r.trackStop).toHaveBeenCalledTimes(1);
    expect(r.landmarkerClose).toHaveBeenCalledTimes(1);
    expect(r.loop.stopped).toBeGreaterThanOrEqual(1);
    r.loop.deliver(100);
    await settle();
    expect(frames).toHaveLength(0);
    expect(r.detectCalls).toHaveLength(0);
  });

  it('a denied camera reports device "camera" and never builds a landmarker', async () => {
    const r = rig();
    r.getUserMedia.mockImplementation(() => Promise.reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' })));
    const errors: DeviceError[] = [];
    await createCameraSource(r.deps).start(() => undefined, (e) => errors.push(e)).catch(() => undefined);
    expect(errors.some((e) => e.device === 'camera' && e.reason === 'denied')).toBe(true);
    expect(r.createLandmarker).not.toHaveBeenCalled();
  });

  it('a landmarker that fails to load releases the stream it opened', async () => {
    const r = rig();
    r.createLandmarker.mockImplementation(() => Promise.reject(new Error('wasm failed')));
    const errors: DeviceError[] = [];
    await createCameraSource(r.deps).start(() => undefined, (e) => errors.push(e)).catch(() => undefined);
    expect(errors.some((e) => e.device === 'camera')).toBe(true);
    expect(r.trackStop).toHaveBeenCalled();
  });
});

describe('newest frame wins (Property 32, R13.2)', () => {
  // Feature: vocal-joystick, Property 32: Newest frame wins
  it('frames that arrive during an inference are dropped except the newest, and input timestamps increase', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 12 }),
        fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 12, maxLength: 12 }),
        async (backlog, gaps) => {
          const r = rig();
          const source = createCameraSource(r.deps);
          const frames: FaceFrame[] = [];
          await source.start((f) => frames.push(f), () => undefined);
          const arrivals: number[] = [];
          let t = 1000;
          for (let i = 0; i < backlog; i += 1) { t += gaps[i]; arrivals.push(t); }
          r.duringFirstDetect = () => { for (const a of arrivals) r.loop.deliver(a); };
          r.loop.deliver(1000);
          await settle();
          // First inference plus, if anything queued, exactly one more: the newest arrival.
          expect(newestWinsHolds(r.detectCalls, arrivals)).toBe(true);
          source.stop();
        },
      ),
      RUNS,
    );
  });

  it('a frame that is not newer than the last processed one is dropped (keeps MediaPipe timestamps increasing)', async () => {
    const r = rig();
    const source = createCameraSource(r.deps);
    await source.start(() => undefined, () => undefined);
    r.loop.deliver(2000);
    await settle();
    r.loop.deliver(2000);
    r.loop.deliver(1990);
    await settle();
    r.loop.deliver(2033);
    await settle();
    expect(r.detectCalls).toEqual([2000, 2033]);
    source.stop();
  });

  it('negative control: the same predicate rejects a FIFO that processes every arrival', () => {
    const arrivals = [1010, 1020, 1030];
    expect(newestWinsHolds([1000, 1030], arrivals)).toBe(true);
    expect(newestWinsHolds([1000, 1010, 1020, 1030], arrivals)).toBe(false);
    expect(newestWinsHolds([1000, 1010], arrivals)).toBe(false); // processed an old frame instead of the newest
  });
});

describe('array camera source (scripted HeadSample replay)', () => {
  const sample = (tMs: number, faceFound = true): HeadSample => ({
    tMs: ms(tMs), yawDeg: tMs / 100, pitchDeg: 0, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound,
  });

  it('delivers every sample once, in order, wrapped as FaceFrame with the sample unchanged', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 60 }), fc.integer({ min: 0, max: 5 }), async (count, generation) => {
        const input = Array.from({ length: count }, (_, i) => sample(1000 + i * 33, i % 7 !== 3));
        const out: FaceFrame[] = [];
        const source = createArrayCameraSource(input, generation);
        await source.start((f) => out.push(f), () => undefined);
        await settle();
        expect(out.map((f) => f.sample)).toEqual(input);
        expect(out.every((f) => f.generation === generation)).toBe(true);
        for (let i = 1; i < out.length; i += 1) expect(out[i].receivedMs).toBeGreaterThanOrEqual(out[i - 1].receivedMs);
      }),
      RUNS,
    );
  });

  it('stop() is idempotent', async () => {
    const source = createArrayCameraSource([sample(0), sample(33)]);
    await source.start(() => undefined, () => undefined);
    expect(() => { source.stop(); source.stop(); }).not.toThrow();
  });
});
