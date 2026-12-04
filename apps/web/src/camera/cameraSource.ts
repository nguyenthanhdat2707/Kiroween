// Task 6.4 — camera adapter (R12.2–R12.6, R13.1, R13.2). Browser globals are read only inside start().
// One getUserMedia call for video at 640×480@30, one face in VIDEO mode, newest frame wins (frames that arrive
// during an inference collapse to the newest), and MediaPipe input timestamps strictly increase. The timestamp is
// the presented frame's captureTime when compatible, else the frame-callback time ('frame-proxy').
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { normaliseEyes, DEFAULT_EYE_SWAP, type Eyes, type HeadSample } from '@vj/vision';
import type { DeviceError, FaceFrame } from '../model/index.ts';
import { loadVendoredLandmarker, type LandmarkerLike } from './landmarker.ts';
import { createFrameMailbox, resultToFaceFrame } from './sample.ts';
import { createDemoPreview, type DemoPreview } from './demoPreview.ts';

const H = CONSTANTS.head;

export type CameraErrorListener = (error: DeviceError, detail: string) => void;

export interface CameraStartOptions {
  readonly generation?: number;
  /** Display-only normalisation using the shell's current calibration and left/right setting. */
  readonly demoEyes?: (eyes: Eyes) => Eyes;
}

export interface CameraSource {
  start(onFrame: (frame: FaceFrame) => void, onError: CameraErrorListener, options?: CameraStartOptions): Promise<void>;
  /** Idempotent: stops the loop and the track and closes the Vision_Runtime (R12.5). */
  stop(): void;
}

/** One presented frame: callback time, optional compatible capture time, and what to feed the landmarker. */
export interface FrameArrival {
  readonly presentedMs: number;
  readonly captureMs?: number;
  readonly source?: unknown;
  readonly frameWidth?: number;
  readonly frameHeight?: number;
}

export interface FrameLoop {
  start(): void;
  stop(): void;
}

export interface CameraLandmarker {
  detectForVideo(frame: never, timestampMs: number): unknown;
  close(): void;
}

export interface CameraDeps {
  readonly getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  readonly createLandmarker?: () => Promise<LandmarkerLike>;
  readonly createFrameLoop?: (onFrame: (frame: FrameArrival) => void, stream: MediaStream) => FrameLoop;
  readonly nowMs?: () => number;
}

export const CAMERA_CONSTRAINTS: MediaStreamConstraints = Object.freeze({
  video: Object.freeze({
    width: { ideal: H.CAMERA_WIDTH },
    height: { ideal: H.CAMERA_HEIGHT },
    frameRate: { ideal: H.CAMERA_FPS },
    facingMode: 'user',
  }),
  audio: false,
});

export function cameraErrorReason(error: unknown): DeviceError['reason'] {
  const name = typeof error === 'object' && error !== null && 'name' in error ? String((error as { name: unknown }).name) : '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'NotReadableError' || name === 'DevicesNotFoundError') {
    return 'unavailable';
  }
  return 'failed';
}

const messageOf = (error: unknown): string => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

/**
 * Frame timestamp: captureTime when finite, not in the future and within POSITION_HISTORY_MS of now; otherwise
 * the presented-frame callback time.
 */
export function frameTimestamp(
  arrival: FrameArrival,
  nowMs: number,
): Readonly<{ tMs: number; timeSource: FaceFrame['timeSource'] }> {
  const c = arrival.captureMs;
  const usable = c !== undefined && Number.isFinite(c) && c <= nowMs && nowMs - c <= CONSTANTS.fusion.POSITION_HISTORY_MS;
  return usable ? { tMs: c, timeSource: 'capture' } : { tMs: arrival.presentedMs, timeSource: 'frame-proxy' };
}

/** Browser frame loop: a muted inline video on the stream, requestVideoFrameCallback (rAF fallback). */
export function createVideoFrameLoop(onFrame: (frame: FrameArrival) => void, stream: MediaStream): FrameLoop {
  let video: HTMLVideoElement | null = null;
  let vfc: number | null = null;
  let raf: number | null = null;
  let running = false;
  return {
    start() {
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.srcObject = stream;
      video = v;
      running = true;
      void v.play().catch(() => undefined);
      if (typeof v.requestVideoFrameCallback === 'function') {
        const cb = (now: number, meta: VideoFrameCallbackMetadata): void => {
          if (!running) return;
          vfc = v.requestVideoFrameCallback(cb);
          const base = { presentedMs: now, source: v, frameWidth: meta.width, frameHeight: meta.height };
          onFrame(meta.captureTime === undefined ? base : { ...base, captureMs: meta.captureTime });
        };
        vfc = v.requestVideoFrameCallback(cb);
      } else {
        let lastVideoTime = -1;
        const tick = (): void => {
          if (!running) return;
          raf = requestAnimationFrame(tick);
          if (v.readyState < 2 || v.currentTime === lastVideoTime) return;
          lastVideoTime = v.currentTime;
          onFrame({ presentedMs: performance.now(), source: v, frameWidth: v.videoWidth, frameHeight: v.videoHeight });
        };
        raf = requestAnimationFrame(tick);
      }
    },
    stop() {
      running = false;
      if (video !== null && vfc !== null && typeof video.cancelVideoFrameCallback === 'function') video.cancelVideoFrameCallback(vfc);
      if (raf !== null) cancelAnimationFrame(raf);
      if (video !== null) { video.pause(); video.srcObject = null; }
      video = null; vfc = null; raf = null;
    },
  };
}

interface Queued { readonly arrival: FrameArrival; readonly tMs: number; readonly timeSource: FaceFrame['timeSource'] }

export function createCameraSource(deps: CameraDeps = {}): CameraSource {
  let generation = 0;
  let active = false;
  let stream: MediaStream | null = null;
  let landmarker: LandmarkerLike | null = null;
  let loop: FrameLoop | null = null;
  let preview: DemoPreview | null = null;

  const release = (): void => {
    preview?.dispose(); preview = null;
    if (loop !== null) loop.stop();
    if (stream !== null) for (const t of stream.getTracks()) t.stop();
    if (landmarker !== null) { try { landmarker.close(); } catch { /* already closed */ } }
    loop = null; stream = null; landmarker = null;
  };

  return {
    async start(onFrame: (f: FaceFrame) => void, onError: CameraErrorListener, options: CameraStartOptions = {}) {
      if (active) return; // one camera stream per source (R12.4)
      active = true;
      generation += 1;
      const g = generation;
      const stamp = options.generation ?? g;
      const now = deps.nowMs ?? (() => performance.now());
      const fail = (reason: DeviceError['reason'], detail: string): void => {
        if (g !== generation) return;
        release();
        active = false;
        onError({ device: 'camera', reason }, detail);
      };
      let s: MediaStream;
      try {
        const gum = deps.getUserMedia ?? ((c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c));
        s = await gum(CAMERA_CONSTRAINTS);
      } catch (e) {
        fail(cameraErrorReason(e), messageOf(e));
        return;
      }
      if (g !== generation) { for (const t of s.getTracks()) t.stop(); return; }
      stream = s;
      let lm: LandmarkerLike;
      try {
        lm = await (deps.createLandmarker ?? loadVendoredLandmarker)();
      } catch (e) {
        fail('failed', messageOf(e));
        return;
      }
      if (g !== generation) { lm.close(); return; }
      landmarker = lm;
      // Only the real browser source owns a preview; replay/test sources remain DOM-free.
      if (!deps.createFrameLoop && typeof document !== 'undefined') preview = createDemoPreview(document);

      const mailbox = createFrameMailbox<Queued>();
      let busy = false;
      const drain = (): void => {
        busy = true;
        try {
          for (let q = mailbox.take(); q !== null && g === generation; q = mailbox.take()) {
            let result: unknown;
            try {
              result = lm.detectForVideo(q.arrival.source as HTMLVideoElement, q.tMs);
            } catch (e) {
              preview?.clear();
              onError({ device: 'camera', reason: 'failed' }, messageOf(e));
              continue;
            }
            if (g !== generation) return;
            const frame = resultToFaceFrame(result, {
              generation: stamp, tMs: q.tMs as MonoMs, receivedMs: now() as MonoMs, timeSource: q.timeSource,
              frameWidth: q.arrival.frameWidth ?? H.CAMERA_WIDTH, frameHeight: q.arrival.frameHeight ?? H.CAMERA_HEIGHT,
            });
            if (preview && q.arrival.source) {
              try {
                const raw = frame.sample.eyes;
                const eyes = raw === undefined ? undefined : options.demoEyes?.(raw) ?? normaliseEyes(raw, null, DEFAULT_EYE_SWAP);
                preview.paint(q.arrival.source as HTMLVideoElement, frame.sample, eyes);
              }
              catch { preview.clear(); } // Presentation must never interrupt pointer processing.
            }
            onFrame(frame);
          }
        } finally {
          busy = false;
        }
      };
      const onArrival = (arrival: FrameArrival): void => {
        if (g !== generation) return;
        const ts = frameTimestamp(arrival, now());
        mailbox.offer(ts.tMs, { arrival, ...ts });
        if (!busy) drain();
      };
      const l = (deps.createFrameLoop ?? createVideoFrameLoop)(onArrival, s);
      loop = l;
      l.start();
    },

    stop() {
      generation += 1;
      active = false;
      release();
    },
  };
}

/** Replays HeadSamples through the CameraSource port (design "createArrayCameraSource"); no browser globals. */
export function createArrayCameraSource(samples: readonly HeadSample[], fixedGeneration?: number): CameraSource {
  let generation = 0;
  let running = false;
  return {
    async start(onFrame: (f: FaceFrame) => void, _onError: CameraErrorListener, options: CameraStartOptions = {}) {
      generation += 1;
      const g = generation;
      const stamp = options.generation ?? fixedGeneration ?? g;
      running = true;
      for (const sample of samples) {
        if (!running || g !== generation) return;
        onFrame({ generation: stamp, sample, receivedMs: sample.tMs, timeSource: 'capture' });
      }
    },
    stop() {
      running = false;
      generation += 1;
    },
  };
}
