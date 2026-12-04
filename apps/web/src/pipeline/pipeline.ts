// Task 6.3 — createRuntimePipeline (ARCHITECTURE-v2 §2–§4; R1.14, R3.4, R3.6, R3.8, R4.11, R13.6, R13.7,
// R14.5–R14.7, R17.1). Pure orchestration: audio blocks → framer → noise floor / voice gate → classify →
// burst tracker → fuseCandidate; face frames → stepHeadPointer → PointerSample (layout projection) → rings.
// Exactly one Decision per candidate; with no Profile there is no burst tracker and therefore no candidate.
import type { CandidateId, MonoMs, Point, Pose, Rejection } from '@vj/contracts';
import {
  CONSTANTS, classify, createBurstTracker, createStreamingFramer, stepNoiseFloor, stepVoiceGate,
  type BurstFrame, type BurstTracker, type CommandCandidate, type RawFrame, type StreamingFramer, type TuningValues,
} from '@vj/dsp';
import {
  fuseCandidate, latchAt,
  type CandidateEvidence, type Decision, type DetectedCandidate, type FaceObservation, type GateObservation,
  type FusionConfig, type Latch, type PointerSample,
} from '@vj/fusion';
import {
  faceLostState, neutralForPoint, projectPose, stepHeadPointer, type HeadPointerParams, type HeadPointerState, type HeadSample,
} from '@vj/vision';
import { hitTest, magnetSnap } from '../layout/index.ts';
import type { AudioBlock, FaceFrame, LayoutSnapshot, Profile, TimerKind } from '../model/index.ts';
import { DRAW_GAIN, edgeAssistGain } from './gain.ts';
import { INITIAL_DRIFT_STATE, driftActive, driftStep, type DriftState } from './drift.ts';
import {
  FRAME_CENTER_OFFSET, HOP_MS, burstParams, defaultTuning, faceLostConfig, fusionConfig, fusionTiming, gateParams, headParams,
  recognitionChanged,
} from './params.ts';
import { createTimedRing } from './ring.ts';
import type {
  ClockObservation, PipelineClock, PipelineLogEntry, PipelineOptions, PipelineSinks, PointerProjector, RuntimePipeline,
} from './types.ts';

const F = CONSTANTS.fusion;
const H = CONSTANTS.head;

const INITIAL_HEAD_STATE: HeadPointerState = Object.freeze({
  filteredPose: null, filteredVelocity: null, lastValidMs: null, outsideZoneSinceMs: null, aim: null,
});

interface Pending {
  readonly id: CandidateId;
  readonly candidate: DetectedCandidate;
  readonly deadlineMs: number;
}

const mono = (n: number): MonoMs => n as MonoMs;

export const EMPTY_LAYOUT: LayoutSnapshot = Object.freeze({
  revision: 0, bounds: { width: 0, height: 0 }, targets: [], blockers: [],
  canvas: { x: 0, y: 0, width: 0, height: 0 }, previewSnap: null,
});

/** Hit-test the unsnapped aim, then snap to a control centre or the preview point (ARCHITECTURE-v2 §3 step 3). */
export function defaultProjector(magnetPx: () => number): PointerProjector {
  return (aim, layout) => ({
    targetId: hitTest(aim, layout),
    position: magnetSnap(aim, layout.targets, layout.previewSnap, magnetPx()),
  });
}

/** Canvas rectangle inset 2 px (same inset as confineToCanvas), intersected with the stage; the stage when there is no canvas. */
function confineBox(layout: LayoutSnapshot): { x0: number; y0: number; x1: number; y1: number } {
  const { width, height } = layout.bounds;
  const c = layout.canvas;
  if (!(c.width > 0 && c.height > 0)) return { x0: 0, y0: 0, x1: width, y1: height };
  const ix = Math.min(2, c.width / 2);
  const iy = Math.min(2, c.height / 2);
  return {
    x0: Math.max(0, c.x + ix), y0: Math.max(0, c.y + iy),
    x1: Math.min(width, c.x + c.width - ix), y1: Math.min(height, c.y + c.height - iy),
  };
}

/** Live drift readout for the overlay arrow/bar and the D diagnostics line. */
export interface DriftView {
  readonly active: boolean;
  readonly dirX: number;
  readonly dirY: number;
  readonly level: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly speedDps: number;
}
const IDLE_DRIFT_VIEW: DriftView = Object.freeze({ active: false, dirX: 0, dirY: 0, level: 0, offsetX: 0, offsetY: 0, speedDps: 0 });

export function createRuntimePipeline(clock: PipelineClock, sinks: PipelineSinks, options: PipelineOptions = {}): RuntimePipeline {
  let generation: number | null = options.generation ?? null;
  let context = options.context ?? 0;
  let layout: LayoutSnapshot = options.layout ?? EMPTY_LAYOUT;
  let cutoffMs = -Infinity;
  let tuning: TuningValues = options.tuning ?? defaultTuning();
  let invertX = options.invertX ?? false;
  let drawGain = typeof options.drawGain === 'number' && Number.isFinite(options.drawGain) && options.drawGain > 0
    ? options.drawGain : DRAW_GAIN;
  let profile: Profile | null = null;
  let neutral: Pose | null = null;

  const audioClock = clock;
  const project: PointerProjector = options.project ?? defaultProjector(() => tuning.MAGNET_PX);
  let clockLogSeen = 0;
  let lastEpoch: number | null = null;
  let framer: StreamingFramer | null = null;
  let tracker: BurstTracker | null = null;
  let floorDb: number | null = null;
  let gateOpen = false;
  let closedSinceMs: number | null = null;
  let silenceBeforeOnsetMs = 0;

  let headState: HeadPointerState = INITIAL_HEAD_STATE;
  let fineActive = false;
  let fineAnchor: { anchorNormal: Point; anchorCursor: Point } | null = null;
  let lastCursor: Point | null = null;
  // v11 A: hold-to-drift state, last sample time, suppression (Settings/Teach/countdown), and the live readout.
  let driftState: DriftState = INITIAL_DRIFT_STATE;
  let lastDriftMs: number | null = null;
  let driftSuppressed = false;
  let driftReadout: DriftView = IDLE_DRIFT_VIEW;
  let driftWasSuppressed = false;
  /** Stage px added to the absolute head aim by drift outside fine mode; baked into the neutral pose when drift ends. */
  let driftOffset: Point = { x: 0, y: 0 };
  const currentPose = (): Pose | null => headState.settle?.heldPose ?? headState.filteredPose;
  const anchorFineAt = (cursor: Point): void => {
    const pose = currentPose();
    if (neutral === null || pose === null) {
      fineAnchor = null;
      return;
    }
    const p = headParams(tuning, invertX);
    fineAnchor = { anchorNormal: projectPose(pose, neutral, layout.bounds, p), anchorCursor: { ...cursor } };
    headState = { ...headState, aim: { ...cursor } };
    lastCursor = { ...cursor };
  };
  const shiftNeutralToCursor = (cursor: Point): void => {
    const pose = currentPose();
    if (neutral === null || pose === null) return;
    const p = headParams(tuning, invertX);
    neutral = neutralForPoint(pose, cursor, neutral, layout.bounds, p);
    headState = { ...headState, aim: { ...cursor } };
    lastCursor = { ...cursor };
    sinks.neutral?.(neutral);
  };
  /** Folds the non-fine drift displacement into the neutral pose so the cursor stays put and the head maps absolutely again. */
  const bakeDriftOffset = (): void => {
    if (driftOffset.x === 0 && driftOffset.y === 0) return;
    if (lock.kind === 'tracking' && neutral !== null && lastCursor !== null && currentPose() !== null) shiftNeutralToCursor(lastCursor);
    driftOffset = { x: 0, y: 0 };
  };
  /** Hard reset: no velocity, no hold timer, no direction. A new drift needs a fresh DRIFT_HOLD_MS still period. */
  const resetDrift = (): void => {
    bakeDriftOffset();
    driftState = INITIAL_DRIFT_STATE;
    driftReadout = IDLE_DRIFT_VIEW;
    driftWasSuppressed = false;
  };
  /**
   * One drift step for either mapping. While suppressed (or when `allowed` is false) the offsets are zeroed so the
   * speed eases out within DRIFT_STOP_MS; a state left over from before a suppression is dropped when it ends.
   */
  const runDrift = (
    offset: Point, speed: number, cursor: Point, box: { x0: number; y0: number; x1: number; y1: number }, dtMs: number, allowed: boolean,
  ): Point => {
    const sup = driftSuppressed || !allowed;
    if (driftWasSuppressed && !sup && driftActive(driftState)) driftState = INITIAL_DRIFT_STATE;
    driftWasSuppressed = sup;
    const eps = 0.5;
    const d = driftStep(driftState, sup ? { x: 0, y: 0 } : offset, sup ? 0 : speed, dtMs, {
      x: (offset.x > 0 && cursor.x >= box.x1 - eps) || (offset.x < 0 && cursor.x <= box.x0 + eps),
      y: (offset.y > 0 && cursor.y >= box.y1 - eps) || (offset.y < 0 && cursor.y <= box.y0 + eps),
    });
    driftState = d.state;
    
    driftReadout = {
      active: driftActive(driftState), dirX: driftState.x.dir * (driftState.x.level > 0 ? 1 : 0),
      dirY: driftState.y.dir * (driftState.y.level > 0 ? 1 : 0),
      level: Math.max(driftState.x.level, driftState.y.level), offsetX: offset.x, offsetY: offset.y, speedDps: speed,
    };
    return { x: d.delta.x * layout.canvas.width, y: d.delta.y * layout.canvas.height };
  };
  /** Head offset per axis as a signed fraction of the usable range (+x right, +y down; 1 = end of range). */
  const headOffsetOf = (normal: Point, p: HeadPointerParams): Point => {
    const b = layout.bounds;
    const y0 = b.height * p.pitchUpDeg / (p.pitchUpDeg + p.pitchDownDeg);
    return {
      x: b.width > 0 ? (normal.x - b.width / 2) / (b.width / 2) : 0,
      y: normal.y >= y0 ? (b.height - y0 > 0 ? (normal.y - y0) / (b.height - y0) : 0) : (y0 > 0 ? (normal.y - y0) / y0 : 0),
    };
  };
  // Cursor lock (debate v4). `offset` (stage px) is added to the head aim after a reanchor so the cursor continues
  // from where it was locked instead of jumping back under the head; Recentre clears it.
  type Lock =
    | Readonly<{ kind: 'tracking' }>
    | Readonly<{ kind: 'held'; position: Point }>
    | Readonly<{ kind: 'reanchor'; position: Point; sinceMs: number | null; stillSinceMs: number | null }>;
  let lock: Lock = { kind: 'tracking' };
  let offset: Point = { x: 0, y: 0 };
  const REANCHOR_STILL_MS = H.REANCHOR_STABLE_MS;
  const REANCHOR_TIMEOUT_MS = H.REANCHOR_TIMEOUT_MS;
  /** Applies the lock to one head step: the aim the rest of the pipeline sees. */
  const lockAim = (aim: Point | null, settled: boolean, tMs: number): Point | null => {
    if (lock.kind === 'held') return lock.position;
    if (lock.kind === 'reanchor') {
      const since = lock.sinceMs ?? tMs;
      if (aim !== null && settled) {
        const still = lock.stillSinceMs ?? tMs;
        if (tMs - still >= REANCHOR_STILL_MS) {
          // Shift the neutral pose (Codex v4 #2) instead of adding a pixel offset after clamping, so the current head
          // pose maps to the held point and the whole stage stays reachable by turning further.
          // Inverts the projection from the head pose itself, not from the stage-clamped aim (Codex v4 verify): a
          // pose beyond the stage edge would otherwise lose its overshoot and the cursor would jump on the next turn.
          const pose = currentPose();
          if (neutral !== null && pose) {
            neutral = neutralForPoint(pose, lock.position, neutral, layout.bounds, headParams(tuning, invertX));
          }
          offset = { x: 0, y: 0 };
          // The head pointer's displayed aim (kept while its settle stage holds still) must start from the held point.
          headState = { ...headState, aim: { ...lock.position } };
          const at = lock.position;
          lock = { kind: 'tracking' };
          if (fineActive) anchorFineAt(at);
          else fineAnchor = null;
          lastCursor = { ...at };
          sinks.lock?.('reanchored', at, mono(tMs), neutral ?? undefined);
          return at;
        }
        lock = { ...lock, sinceMs: since, stillSinceMs: still };
      } else {
        lock = { ...lock, sinceMs: since, stillSinceMs: null };
      }
      if (tMs - since >= REANCHOR_TIMEOUT_MS) {
        const at = lock.position;
        lock = { kind: 'held', position: at };
        sinks.lock?.('reanchor-timeout', at, mono(tMs));
      }
      return lock.position;
    }
    if (aim === null) return null;
    const { width, height } = layout.bounds;
    return {
      x: Math.max(0, Math.min(width, aim.x + offset.x + driftOffset.x)),
      y: Math.max(0, Math.min(height, aim.y + offset.y + driftOffset.y)),
    };
  };
  let lastFaceMs: number | null = null;
  let streamMs: number | null = null;

  const fcfg = fusionTiming();
  let fusionCfg: FusionConfig | null = null;
  const pointerRing = createTimedRing<PointerSample>((p) => p.tMs, F.POSITION_HISTORY_MS, F.POINTER_RING_CAPACITY);
  const faceRing = createTimedRing<FaceObservation>((f) => f.head.tMs, F.POSITION_HISTORY_MS, F.FACE_RING_CAPACITY);
  const gateRing = createTimedRing<GateObservation>((g) => g.centerMs, F.POSITION_HISTORY_MS, F.GATE_RING_CAPACITY);

  let nextId: CandidateId = 1;
  let onset: { id: CandidateId; onsetMs: number } | null = null;
  const pending: Pending[] = [];
  let lastCommandMs: number | null = null;
  let firstClosedAfterCommandMs: number | null = null;
  let markerShown = false;
  let markerClearDueMs: number | null = null;

  const log = (e: PipelineLogEntry): void => sinks.log?.(e);
  const advance = (t: number): void => { streamMs = streamMs === null ? t : Math.max(streamMs, t); };

  /** Forward new clock log entries (anchor, refresh, reset with signed delta) and drop evidence on a new epoch. */
  const syncClock = (tMs: number): void => {
    const entries = audioClock.log?.() ?? [];
    for (let k = clockLogSeen; k < entries.length; k += 1) {
      const entry = entries[k];
      if (entry !== undefined) log({ kind: 'audio-clock', tMs, entry });
    }
    clockLogSeen = entries.length;
    const epoch = audioClock.state?.().epoch ?? 0;
    if (lastEpoch !== null && epoch !== lastEpoch) resetAudioEvidence();
    lastEpoch = epoch;
  };

  const setMarker = (latch: Latch | null): void => {
    markerShown = latch !== null;
    markerClearDueMs = null;
    sinks.marker?.(latch);
  };

  const emit = (decision: Decision): void => {
    if (decision.kind === 'command') {
      lastCommandMs = decision.event.tMs;
      firstClosedAfterCommandMs = null;
    }
    log({ kind: 'decision', tMs: decision.kind === 'command' ? decision.event.tMs : decision.tMs, decision });
    sinks.decision?.(decision);
    if (markerShown) {
      const due = clock.now() + fcfg.latchHoldMs;
      markerClearDueMs = due;
      sinks.requestTimer?.('latch-clear', mono(due));
    }
  };

  const reject = (id: CandidateId, onsetMs: number, rejection: Rejection): void => {
    emit({ kind: 'rejected', id, context, tMs: clock.now(), onsetMs: mono(onsetMs), rejection });
  };

  /** Cancel every pending candidate with one terminal `mode-changed` (R14.6) and drop the marker. */
  const cancelPending = (): void => {
    const all = pending.splice(0, pending.length);
    for (const p of all) reject(p.id, p.candidate.onsetMs, { reason: 'mode-changed' });
    onset = null;
    if (markerShown) setMarker(null);
  };

  function resetAudioEvidence(): void {
    framer = null;
    tracker?.reset();
    gateOpen = false;
    closedSinceMs = null;
    silenceBeforeOnsetMs = 0;
    gateRing.clear();
    cancelPending();
  }

  const rebuildTracker = (): void => {
    tracker = profile === null ? null : createBurstTracker(profile, gateParams(tuning), burstParams());
  };

  const evidenceFor = (id: CandidateId, cfg: FusionConfig): CandidateEvidence => ({
    id,
    context,
    layoutRevision: layout.revision,
    tMs: clock.now(),
    pointerHistory: pointerRing.items(),
    faceHistory: faceRing.items(),
    gateHistory: gateRing.items(),
    mouthBaseline: cfg.mouthBaseline,
    comfortableAmplitude: cfg.comfortableAmplitude,
  });

  /** Resolve pending candidates in FIFO order once video covers onset + MOUTH_WINDOW_MS or the deadline passed. */
  const tryResolve = (): void => {
    while (pending.length > 0) {
      const p = pending[0] as Pending;
      const covered = lastFaceMs !== null && lastFaceMs >= p.candidate.onsetMs + fcfg.mouthWindowMs;
      const late = streamMs !== null && streamMs >= p.deadlineMs;
      if (!covered && !late) return;
      pending.shift();
      // Pending candidates only exist with a Profile (setProfile cancels them), so fusionCfg is set here.
      if (fusionCfg === null) { reject(p.id, p.candidate.onsetMs, { reason: 'mode-changed' }); continue; }
      emit(fuseCandidate(p.candidate, evidenceFor(p.id, fusionCfg), fusionCfg));
    }
  };

  const lockedAt = (onsetMs: number): boolean => {
    if (lastCommandMs === null) return false;
    if (onsetMs < lastCommandMs + fcfg.commandLockoutMs) return true;
    return firstClosedAfterCommandMs === null || firstClosedAfterCommandMs > onsetMs;
  };

  const onCandidate = (c: CommandCandidate): void => {
    const onsetMs = audioClock.timeOfSample(c.onsetSample);
    const endMs = audioClock.timeOfSample(c.endSample);
    if (onsetMs === null || endMs === null) return;
    const id = onset?.id ?? nextId++;
    onset = null;
    const base = { onsetMs, endMs, source: 'voice' as const };
    const detected: DetectedCandidate = c.ok ? { ...base, ok: true, command: c.command } : { ...base, ok: false, rejection: c.rejection };
    const lowEnergy = !c.ok && c.rejection.reason === 'low-energy';
    if (!lowEnergy && onsetMs < cutoffMs) { reject(id, onsetMs, { reason: 'mode-changed' }); return; }
    if (!lowEnergy && lockedAt(onsetMs)) { reject(id, onsetMs, { reason: 'locked-out' }); return; }
    if (!c.ok) { reject(id, onsetMs, c.rejection); return; }
    const deadlineMs = onsetMs + fcfg.mouthWindowMs + fcfg.faceLookaheadGraceMs;
    pending.push({ id, candidate: detected, deadlineMs });
    sinks.requestTimer?.('fusion-deadline', mono(deadlineMs));
    tryResolve();
  };

  const onFrame = (raw: RawFrame): void => {
    const centerMs = audioClock.timeOfSample(raw.startSample + FRAME_CENTER_OFFSET);
    if (centerMs === null) return;
    advance(centerMs);
    const g = gateParams(tuning);
    const voicing = raw.voicing ?? 0;
    if (floorDb === null) floorDb = profile?.silenceLevelDb ?? raw.energyDb;
    floorDb = stepNoiseFloor(floorDb, raw.energyDb, voicing, gateOpen, HOP_MS, g);
    const wasOpen = gateOpen;
    // Open uses the open-threshold YIN score; an open gate holds on the hold-threshold score (DECISION-dsp-day1).
    const gateVoicing = wasOpen ? raw.voicingHold ?? voicing : voicing;
    gateOpen = stepVoiceGate(wasOpen, raw.energyDb, gateVoicing, floorDb, g);
    if (closedSinceMs === null) closedSinceMs = centerMs;
    if (!wasOpen && gateOpen) {
      silenceBeforeOnsetMs = centerMs - closedSinceMs;
      if (profile !== null && onset === null) {
        onset = { id: nextId++, onsetMs: centerMs };
        setMarker(latchAt(pointerRing.items(), centerMs, context, layout.revision, fcfg));
      }
    } else if (wasOpen && !gateOpen) {
      closedSinceMs = centerMs;
    }
    if (!gateOpen && lastCommandMs !== null && firstClosedAfterCommandMs === null && centerMs > lastCommandMs) {
      firstClosedAfterCommandMs = centerMs;
    }
    const classification = profile === null ? null : classify(profile.model, raw.mfcc);
    const frame: BurstFrame = { ...raw, gateOpen, floorDb, classification };
    gateRing.push({ context, centerMs, throughMs: centerMs, gateOpen });
    sinks.reading?.({
      frameIndex: raw.index, context, centerMs, energyDb: raw.energyDb, floorDb, voicing: raw.voicing, flatness: raw.flatness,
      classification, gateOpen, queueMs: raw.queueMs,
    });
    if (tracker !== null) {
      const silence = gateOpen ? silenceBeforeOnsetMs : centerMs - closedSinceMs;
      const candidate = tracker.push(frame, silence);
      if (candidate !== null) onCandidate(candidate);
    }
    tryResolve();
  };

  const changeContext = (nextContext: number, cutoff: MonoMs, nextLayout: LayoutSnapshot): void => {
    cancelPending();
    context = nextContext;
    cutoffMs = cutoff;
    layout = nextLayout;
    pointerRing.clear();
    faceRing.clear();
    gateRing.clear();
  };

  return {
    observeClock(o: ClockObservation) {
      audioClock.observe?.(o);
      syncClock((o.aMs + o.bMs) / 2);
    },

    pushAudio(block: AudioBlock) {
      if (generation === null) generation = block.generation;
      if (block.generation !== generation) {
        log({ kind: 'audio-dropped', tMs: block.receivedMs, reason: 'stale-generation', samples: block.pcm.length });
        return;
      }
      const verdict = audioClock.acceptBlock?.(block) ?? { accepted: true, reason: 'ok' };
      syncClock(block.receivedMs);
      if (!verdict.accepted) {
        log({ kind: 'audio-rejected', tMs: block.receivedMs, reason: verdict.reason, samples: block.pcm.length });
        return;
      }
      if (framer === null) {
        framer = createStreamingFramer(onFrame, { originSample: block.firstSample, yinThresholds: () => gateParams(tuning) });
        tracker?.reset();
        closedSinceMs = null;
      }
      const endMs = audioClock.timeOfSample(block.firstSample + block.pcm.length) ?? block.receivedMs;
      const queueMs = Math.max(0, block.receivedMs - endMs);
      framer.push(block.pcm, queueMs);
    },

    pushFace(frame: FaceFrame) {
      const s: HeadSample = frame.sample;
      if (generation === null) generation = frame.generation;
      if (frame.generation !== generation) { log({ kind: 'face-dropped', tMs: s.tMs, reason: 'stale-generation' }); return; }
      if (lastFaceMs !== null && s.tMs <= lastFaceMs) { log({ kind: 'face-dropped', tMs: s.tMs, reason: 'regressing' }); return; }
      lastFaceMs = s.tMs;
      advance(s.tMs);
      let pointer: PointerSample;
      let faceState = faceLostState(faceRing.items().map((f) => f.head).concat([s]), s.tMs, faceLostConfig());
      if (neutral === null) {
        pointer = { context, layoutRevision: layout.revision, tMs: s.tMs, raw: null, aim: null, position: null, targetId: null, eligible: false };
      } else {
        const p = headParams(tuning, invertX);
        let gain: HeadPointerParams['gain'];
        let edge: { normal: Point; cursor: Point } | null = null;
        let driftPx: Point = { x: 0, y: 0 };
        const driftDt = lastDriftMs === null ? 0 : s.tMs - lastDriftMs;
        lastDriftMs = s.tMs;
        // v11 B: the face came back after a loss while drawing. Re-anchor the neutral at the current head pose so the
        // cursor stays where it was (no jump) and the stroke continues.
        if (fineActive && lock.kind === 'tracking' && s.faceFound && Number.isFinite(s.yawDeg) && Number.isFinite(s.pitchDeg)
          && headState.lastValidMs !== null && s.tMs - headState.lastValidMs >= H.FACE_LOCK_MS && lastCursor !== null) {
          const pose: Pose = { yawDeg: s.yawDeg, pitchDeg: s.pitchDeg };
          neutral = neutralForPoint(pose, lastCursor, neutral, layout.bounds, p);
          headState = { ...INITIAL_HEAD_STATE, aim: { ...lastCursor } };
          fineAnchor = { anchorNormal: projectPose(pose, neutral, layout.bounds, p), anchorCursor: { ...lastCursor } };
          sinks.neutral?.(neutral);
          driftOffset = { x: 0, y: 0 };
          resetDrift();
        }
        if (!s.faceFound) resetDrift();
        if (fineActive && fineAnchor !== null) {
          gain = { factor: drawGain, ...fineAnchor };
          if (lock.kind === 'tracking') {
            // v10 A.1: edge-assist. Integrate the cursor incrementally (virtual cursor = anchorCursor, unleashed) so the
            // gain can depend on where the cursor is and which way it moves. A pure function probes this frame's pose.
            const probe = stepHeadPointer(headState, s, neutral, layout.bounds, p).state;
            const nextPose = probe.settle?.heldPose ?? probe.filteredPose;
            if (nextPose !== null && nextPose !== undefined) {
              const normal = projectPose(nextPose, neutral, layout.bounds, p);
              const delta = { x: normal.x - fineAnchor.anchorNormal.x, y: normal.y - fineAnchor.anchorNormal.y };
              const g = edgeAssistGain(fineAnchor.anchorCursor, delta, layout.canvas, drawGain);
              const box = confineBox(layout);
              let cursor = {
                x: Math.min(box.x1, Math.max(box.x0, fineAnchor.anchorCursor.x + g.x * delta.x)),
                y: Math.min(box.y1, Math.max(box.y0, fineAnchor.anchorCursor.y + g.y * delta.y)),
              };
              if (s.faceFound) {
                const vel = probe.filteredVelocity;
                const speed = vel === null || vel === undefined ? 0 : Math.hypot(vel.yawDeg, vel.pitchDeg);
                driftPx = runDrift(headOffsetOf(normal, p), speed, cursor, box, driftDt, true);
                cursor = {
                  x: Math.min(box.x1, Math.max(box.x0, cursor.x + driftPx.x)),
                  y: Math.min(box.y1, Math.max(box.y0, cursor.y + driftPx.y)),
                };
              }
              // Per-axis gain through the scalar-gain API: factor 1 with the anchor shifted so the target is cursor + g * delta.
              gain = {
                factor: 1,
                anchorNormal: { x: normal.x - g.x * delta.x, y: normal.y - g.y * delta.y },
                anchorCursor: fineAnchor.anchorCursor,
              };
              edge = { normal, cursor };
            }
          }
        }
        // v11 A, every other state (Move, Fill, Erase shape, shapes): the head maps absolutely, so drift is a stage-px
        // offset on top of the aim, clamped to the canvas, and is folded into the neutral pose when it ends.
        let bakeAfter = false;
        if (!(fineActive && fineAnchor !== null) && lock.kind === 'tracking' && s.faceFound && lastCursor !== null && layout.canvas.width > 0) {
          const probe = stepHeadPointer(headState, s, neutral, layout.bounds, p).state;
          const nextPose = probe.settle?.heldPose ?? probe.filteredPose;
          if (nextPose !== null && nextPose !== undefined) {
            const box = confineBox(layout);
            const c = lastCursor;
            const onCanvas = c.x >= box.x0 && c.x <= box.x1 && c.y >= box.y0 && c.y <= box.y1;
            const vel = probe.filteredVelocity;
            const speed = vel === null || vel === undefined ? 0 : Math.hypot(vel.yawDeg, vel.pitchDeg);
            const px = runDrift(headOffsetOf(projectPose(nextPose, neutral, layout.bounds, p), p), speed, c, box, driftDt, onCanvas);
            if (onCanvas && (px.x !== 0 || px.y !== 0)) {
              // Only real drift moves the cursor; a cursor off the canvas (over a control) is never pulled in.
              const to = { x: Math.min(box.x1, Math.max(box.x0, c.x + px.x)), y: Math.min(box.y1, Math.max(box.y0, c.y + px.y)) };
              driftOffset = { x: driftOffset.x + (to.x - c.x), y: driftOffset.y + (to.y - c.y) };
            }
            bakeAfter = !driftActive(driftState) && (driftOffset.x !== 0 || driftOffset.y !== 0);
          }
        }
        const step = stepHeadPointer(headState, s, neutral, layout.bounds, gain === undefined ? p : { ...p, gain });
        headState = step.state;
        let stepAim = step.aim;
        if ((driftPx.x !== 0 || driftPx.y !== 0) && stepAim !== null && edge !== null) {
          // The settle stage holds the aim while the head is still; drift must still move it (and stay moved).
          const box = confineBox(layout);
          stepAim = { x: Math.min(box.x1, Math.max(box.x0, stepAim.x + driftPx.x)), y: Math.min(box.y1, Math.max(box.y0, stepAim.y + driftPx.y)) };
          headState = { ...headState, aim: stepAim };
        }
        if (edge !== null && fineAnchor !== null) fineAnchor = { anchorNormal: edge.normal, anchorCursor: edge.cursor };
        faceState = step.faceState;
        const aim = lockAim(stepAim, step.settled === true, s.tMs);
        if (bakeAfter && aim !== null && lock.kind === 'tracking') {
          neutral = neutralForPoint(currentPose() ?? { yawDeg: s.yawDeg, pitchDeg: s.pitchDeg }, aim, neutral, layout.bounds, p);
          headState = { ...headState, aim: { ...aim } };
          driftOffset = { x: 0, y: 0 };
          sinks.neutral?.(neutral);
        }
        const projected = aim === null ? null : project(aim, layout);
        if (projected !== null) {
          lastCursor = { ...projected.position };
          if (fineActive && fineAnchor === null && lock.kind === 'tracking') {
            anchorFineAt(projected.position);
          }
        }
        pointer = {
          context, layoutRevision: layout.revision, tMs: s.tMs, raw: step.raw, aim,
          position: projected?.position ?? null, targetId: projected?.targetId ?? null, eligible: step.eligible,
        };
      }
      pointerRing.push(pointer);
      faceRing.push({ context, head: s, pointer });
      sinks.pointer?.(pointer);
      sinks.faceState?.(faceState, s.tMs);
      log({ kind: 'face-provenance', tMs: s.tMs, timeSource: frame.timeSource, resultAgeMs: frame.receivedMs - s.tMs });
      if (s.faceFound) {
        sinks.requestTimer?.('face-lock', mono(s.tMs + H.FACE_LOCK_MS));
        sinks.requestTimer?.('face-rest', mono(s.tMs + H.FACE_REST_MS));
      }
      tryResolve();
    },

    setProfile(next: Profile | null) {
      cancelPending();
      profile = next;
      fusionCfg = next === null ? null : fusionConfig(next);
      floorDb = next?.silenceLevelDb ?? floorDb;
      if (next !== null) { neutral = next.neutralPose; headState = INITIAL_HEAD_STATE; }
      driftOffset = { x: 0, y: 0 };
      resetDrift();
      fineActive = false;
      fineAnchor = null;
      lastCursor = null;
      rebuildTracker();
    },

    setNeutral(pose: Pose) {
      neutral = pose;
      headState = INITIAL_HEAD_STATE;
      offset = { x: 0, y: 0 }; // Recentre: the head maps absolutely again
      driftOffset = { x: 0, y: 0 };
      resetDrift();
      fineAnchor = null;
      lastCursor = null;
    },

    pullCursorToward(target, fraction) {
      if (lock.kind !== 'tracking' || lastCursor === null || neutral === null) return false;
      const f = Math.min(Math.max(fraction, 0), 1);
      shiftNeutralToCursor({
        x: lastCursor.x + (target.x - lastCursor.x) * f,
        y: lastCursor.y + (target.y - lastCursor.y) * f,
      });
      return true;
    },

    setLock(next) {
      if (next.kind !== 'tracking' && lock.kind === 'tracking') resetDrift();
      if (next.kind === 'tracking') { lock = { kind: 'tracking' }; return; }
      if (next.kind === 'held') { lock = { kind: 'held', position: { ...next.position } }; return; }
      if (lock.kind !== 'reanchor') lock = { kind: 'reanchor', position: { ...next.position }, sinceMs: null, stillSinceMs: null };
    },

    setContext(nextContext: number, cutoff: MonoMs, nextLayout: LayoutSnapshot) {
      changeContext(nextContext, cutoff, nextLayout);
    },

    syncContext(nextContext: number, cutoff: MonoMs, nextLayout: LayoutSnapshot) {
      changeContext(nextContext, cutoff, nextLayout);
    },

    tick(nowMs: MonoMs) {
      advance(nowMs);
      tryResolve();
      if (markerClearDueMs !== null && nowMs >= markerClearDueMs && pending.length === 0) setMarker(null);
    },

    setGeneration(next: number) {
      if (next === generation) return;
      generation = next;
      audioClock.reset?.('stop');
      syncClock(streamMs ?? 0);
      resetAudioEvidence();
      pointerRing.clear();
      faceRing.clear();
      headState = INITIAL_HEAD_STATE;
      fineActive = false;
      fineAnchor = null;
      lastCursor = null;
      lastFaceMs = null;
      streamMs = null;
      lastCommandMs = null;
      firstClosedAfterCommandMs = null;
    },

    setTuning(values: TuningValues) {
      const recognition = recognitionChanged(tuning, values);
      tuning = values;
      if (recognition) {
        cancelPending();
        tracker?.reset();
        rebuildTracker();
      }
    },

    setInvertX(invert: boolean) {
      if (invert === invertX) return;
      invertX = invert;
      headState = INITIAL_HEAD_STATE;
      fineAnchor = null;
      lastCursor = null;
    },

    setDriftSuppressed(suppressed: boolean) {
      if (suppressed === driftSuppressed) return;
      driftSuppressed = suppressed; // the speed eases out through driftStep within DRIFT_STOP_MS (no jump)
    },

    resetDrift() { resetDrift(); },

    driftView: () => driftReadout,

    setDrawGain(gain: number) {
      const next = typeof gain === 'number' && Number.isFinite(gain) && gain > 0 ? gain : DRAW_GAIN;
      if (next === drawGain) return;
      const at = lastCursor ?? headState.aim;
      drawGain = next;
      // Every preset (including 1.0) runs through the anchor so the edge ramp works; re-anchoring at the current cursor
      // keeps the cursor where it is (no jump) when the preset changes.
      if (fineActive && at !== null && lock.kind === 'tracking') anchorFineAt(at);
    },

    setFineMode(active: boolean, cursor?: Point) {
      if (active !== fineActive) resetDrift();
      if (active) {
        if (!fineActive) {
          fineActive = true;
          const at = cursor ?? lastCursor ?? headState.aim;
          if (at !== null) anchorFineAt(at);
        }
        return;
      }
      if (!fineActive) return;
      const at = cursor ?? lastCursor ?? headState.aim;
      if (fineAnchor !== null && lock.kind === 'tracking' && at !== null) {
        shiftNeutralToCursor(at);
      }
      fineActive = false;
      fineAnchor = null;
    },

    timer(kind: TimerKind, tMs: MonoMs) {
      advance(tMs);
      switch (kind) {
        case 'fusion-deadline':
          tryResolve();
          return;
        case 'latch-clear':
          if (markerClearDueMs !== null && tMs >= markerClearDueMs && pending.length === 0) setMarker(null);
          return;
        case 'face-lock':
        case 'face-rest':
          sinks.faceState?.(faceLostState(faceRing.items().map((f) => f.head), tMs, faceLostConfig()), tMs);
          tryResolve();
          return;
        case 'audio-stall':
          audioClock.reset?.('stall');
          syncClock(tMs);
          resetAudioEvidence();
          return;
        default:
          return;
      }
    },

    streamNow: () => (streamMs === null ? null : mono(streamMs)),
  };
}
