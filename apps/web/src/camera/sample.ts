// Task 6.4 — pure Face Landmarker result mapper (ARCHITECTURE-v2 §3 step 3; R13.1, R13.2, R13.13).
// Structural input (recorded JSON or the live result): matrix → yaw/pitch, named blendshapes → Mouth,
// inter-ocular distance of landmarks 33–263 in reference pixels → faceFound. A malformed or missing face yields a
// flat HeadSample with faceFound false and zero placeholders (excluded downstream). No DOM, no adapter import.
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { blendshapesToEyes, blendshapesToMouth, faceFoundFromIod, matrixToYawPitch, type HeadSample } from '@vj/vision';
import type { FaceFrame } from '../model/index.ts';

const IOD_LEFT = 33;
const IOD_RIGHT = 263;

export interface FrameMeta {
  readonly generation: number;
  readonly tMs: MonoMs;
  readonly receivedMs: MonoMs;
  readonly timeSource: FaceFrame['timeSource'];
  /** Frame size in pixels; the IOD is scaled from frame pixels to the CAMERA_WIDTH reference. */
  readonly frameWidth: number;
  readonly frameHeight: number;
}

type Rec = Readonly<Record<string, unknown>>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null;
const first = (v: unknown): unknown => (Array.isArray(v) && v.length > 0 ? v[0] : undefined);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function invalidSample(tMs: MonoMs): HeadSample {
  return { tMs, faceFound: false, yawDeg: 0, pitchDeg: 0, jawOpen: 0, mouthStretch: 0, mouthPucker: 0 };
}

function readMatrix(result: Rec): readonly number[] | null {
  const m = first(result['facialTransformationMatrixes']);
  const data: unknown = isRec(m) && 'data' in m ? m['data'] : m;
  if (data === undefined || data === null) return null;
  const arr: unknown[] = Array.isArray(data) ? data : ArrayBuffer.isView(data) ? Array.from(data as unknown as ArrayLike<unknown>) : [];
  if (arr.length !== 16 || !arr.every(finite)) return null;
  return arr as number[];
}

function readBlendshapes(result: Rec): ReadonlyMap<string, number> | null {
  const b = first(result['faceBlendshapes']);
  const cats = isRec(b) ? b['categories'] : undefined;
  if (!Array.isArray(cats)) return null; // an empty list is valid: missing names count as 0
  const out = new Map<string, number>();
  for (const c of cats) {
    if (isRec(c) && typeof c['categoryName'] === 'string' && finite(c['score'])) out.set(c['categoryName'], c['score']);
  }
  return out;
}

function readIodPx(result: Rec, width: number, height: number): number | null {
  const lms = first(result['faceLandmarks']);
  if (!Array.isArray(lms) || lms.length <= IOD_RIGHT) return null;
  const a: unknown = lms[IOD_LEFT];
  const b: unknown = lms[IOD_RIGHT];
  if (!isRec(a) || !isRec(b) || !finite(a['x']) || !finite(a['y']) || !finite(b['x']) || !finite(b['y'])) return null;
  return Math.hypot((a['x'] - b['x']) * width, (a['y'] - b['y']) * height);
}

/** Map one landmarker result to a FaceFrame. Never throws on malformed input. */
export function resultToFaceFrame(result: unknown, meta: FrameMeta): FaceFrame {
  const frame = (sample: HeadSample): FaceFrame => ({
    generation: meta.generation, sample, receivedMs: meta.receivedMs, timeSource: meta.timeSource,
  });
  const invalid = frame(invalidSample(meta.tMs));
  if (!isRec(result)) return invalid;
  const width = meta.frameWidth > 0 ? meta.frameWidth : CONSTANTS.head.CAMERA_WIDTH;
  const height = meta.frameHeight > 0 ? meta.frameHeight : CONSTANTS.head.CAMERA_HEIGHT;
  const iodFramePx = readIodPx(result, width, height);
  const iod = iodFramePx === null ? null : (iodFramePx * CONSTANTS.head.CAMERA_WIDTH) / width;
  const matrix = readMatrix(result);
  const shapes = readBlendshapes(result);
  if (iod === null || matrix === null || shapes === null) return invalid;
  if (!faceFoundFromIod(iod, CONSTANTS.head.MIN_IOD_PX)) return invalid;
  const pose = matrixToYawPitch(matrix);
  if (!finite(pose.yawDeg) || !finite(pose.pitchDeg)) return invalid;
  const mouth = blendshapesToMouth(shapes);
  return frame({
    tMs: meta.tMs, faceFound: true, yawDeg: pose.yawDeg, pitchDeg: pose.pitchDeg, ...mouth, eyes: blendshapesToEyes(shapes),
  });
}

/**
 * Newest-frame-wins mailbox (design Property 32; R13.2): offers replace any unprocessed older frame and
 * regressing or equal timestamps are dropped, so a backlog yields only its newest frame.
 */
export interface FrameMailbox<T> {
  offer(tMs: number, item: T): boolean;
  take(): T | null;
}

export function createFrameMailbox<T>(): FrameMailbox<T> {
  let slot: { tMs: number; item: T } | null = null;
  let lastTakenMs = -Infinity;
  return {
    offer(tMs, item) {
      if (!finite(tMs) || tMs <= lastTakenMs || (slot !== null && tMs <= slot.tMs)) return false;
      slot = { tMs, item };
      return true;
    },
    take() {
      if (slot === null) return null;
      const s = slot;
      slot = null;
      lastTakenMs = s.tMs;
      return s.item;
    },
  };
}

/** Pure form of the mailbox rule over a backlog: only the newest strictly-later frame survives. */
export function newestOnly<T extends { readonly tMs: number }>(backlog: readonly T[], afterMs: number = -Infinity): T | null {
  let best: T | null = null;
  for (const f of backlog) if (finite(f.tMs) && f.tMs > afterMs && (best === null || f.tMs > best.tMs)) best = f;
  return best;
}
