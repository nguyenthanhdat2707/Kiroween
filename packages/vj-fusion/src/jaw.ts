import type { ContextId, MonoMs, Rejection } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { createHistory } from './history.ts';
import type {
  ConfirmationDetector, DetectedCandidate, DetectorEvidence, DetectorStep, FaceObservation, GateObservation, JawParams,
} from './types.ts';

const { dsp, fusion, voiceRest } = CONSTANTS;

export const DEFAULT_JAW_PARAMS: JawParams = Object.freeze({
  armFraction: voiceRest.ARM_FRACTION,
  resetFraction: voiceRest.RESET_FRACTION,
  jawMinMs: voiceRest.JAW_MIN_MS,
  jawMaxMs: voiceRest.JAW_MAX_MS,
  jawResetHoldMs: voiceRest.JAW_RESET_HOLD_MS,
  vetoLeadMs: voiceRest.VETO_LEAD_MS,
});

export interface JawGateObservation extends GateObservation {
  /** Independent VETO_HOPS / VETO_YIN / VETO_DB_MARGIN result at centerMs. */
  readonly vetoActive?: boolean;
}

export interface JawFaceObservation extends FaceObservation {
  /** Optional personal classifier confirmation for the start of an opening. */
  readonly mouthOpen?: boolean;
}

export type JawDetectorEvidence = Exclude<DetectorEvidence, { kind: 'face' | 'gate' }> | (
  Readonly<{ context: ContextId }> & (
    Readonly<{ kind: 'face'; value: JawFaceObservation }>
    | Readonly<{ kind: 'gate'; value: JawGateObservation }>
  )
);

export interface JawGestureDetector extends ConfirmationDetector {
  update(evidence: JawDetectorEvidence): DetectorStep;
}

interface ActiveGesture {
  readonly onsetMs: MonoMs;
  readonly layoutRevision: number;
  closeMs: MonoMs | null;
  endMs: MonoMs | null;
  vetoed: boolean;
  progress: number;
}

const NO_STEP: DetectorStep = { onsetMs: null, completed: null, jawProgress: null };

export function createJawGestureDetector(
  comfortableJawOpen: number,
  params: JawParams = DEFAULT_JAW_PARAMS,
  baselineJawOpen = 0,
): JawGestureDetector {
  const calibrated = Number.isFinite(comfortableJawOpen) && comfortableJawOpen > 0 && Number.isFinite(baselineJawOpen);
  const armLevel = baselineJawOpen + params.armFraction * comfortableJawOpen;
  const resetLevel = baselineJawOpen + params.resetFraction * comfortableJawOpen;
  // Retain pre-onset veto results and fold them into the active gesture as video advances.
  const vetoHistory = createHistory<MonoMs>(fusion.GATE_RING_CAPACITY, (time) => time);
  let context: ContextId | null = null;
  let active: ActiveGesture | null = null;
  let needsClosure = false;
  let lastFaceMs = -Infinity;
  let lastGateCenter = -Infinity;
  let audioStart = Infinity;
  let audioThrough = -Infinity;

  function reset(): void {
    context = null;
    active = null;
    needsClosure = false;
    lastFaceMs = -Infinity;
    lastGateCenter = -Infinity;
    audioStart = Infinity;
    audioThrough = -Infinity;
    vetoHistory.clear();
  }

  function finish(endMs: MonoMs, rejection?: Rejection): DetectedCandidate | null {
    if (!active) return null;
    const base = { onsetMs: active.onsetMs, endMs, source: 'mouth' } as const;
    active = null;
    return rejection ? { ...base, ok: false, rejection } : { ...base, ok: true, command: 'PLACE' };
  }

  function foldVeto(through: number): void {
    const gesture = active;
    if (!gesture || gesture.vetoed) return;
    const from = gesture.onsetMs - params.vetoLeadMs;
    gesture.vetoed = vetoHistory.values().some((tMs) => tMs >= from && tMs <= through);
  }

  function settle(): DetectedCandidate | null {
    if (!active || active.endMs === null || audioThrough < active.endMs) return null;
    const { endMs, onsetMs, vetoed } = active;
    if (audioStart > onsetMs - params.vetoLeadMs) return finish(endMs, { reason: 'low-energy' });
    return finish(endMs, vetoed ? { reason: 'locked-out', detail: 'speech-veto' } : undefined);
  }

  function observeGate(gate: JawGateObservation): DetectedCandidate | null {
    const { centerMs, throughMs } = gate;
    if (!Number.isFinite(centerMs) || !Number.isFinite(throughMs) || throughMs < centerMs
      || centerMs <= lastGateCenter || throughMs < audioThrough) return null;
    // Compare in PCM samples so rounding the shared clock does not create a gap at a hop boundary.
    const separation = Math.round((centerMs - audioThrough) * dsp.SAMPLE_RATE_HZ / 1000);
    if (separation - dsp.HOP_LENGTH > fusion.SAMPLE_GAP_TOLERANCE) audioStart = centerMs;
    lastGateCenter = centerMs;
    audioThrough = throughMs;
    if (gate.vetoActive ?? gate.gateOpen) {
      vetoHistory.push(centerMs);
      foldVeto(active?.endMs ?? lastFaceMs);
    }
    return settle();
  }

  function observeFace(face: JawFaceObservation): { onsetMs: MonoMs | null; completed: DetectedCandidate | null } {
    const { head, pointer } = face;
    const { tMs, jawOpen } = head;
    if (!Number.isFinite(tMs) || tMs <= lastFaceMs || pointer.tMs !== tMs || pointer.context !== face.context) {
      return NO_STEP;
    }
    lastFaceMs = tMs;
    if (!head.faceFound || !pointer.eligible || !Number.isFinite(jawOpen)) {
      needsClosure ||= active !== null;
      return { onsetMs: null, completed: finish(tMs, { reason: 'face-invalid', detail: 'face-stale' }) };
    }

    const closed = jawOpen < resetLevel;
    if (active && active.layoutRevision !== pointer.layoutRevision) {
      needsClosure = !closed;
      return { onsetMs: null, completed: finish(tMs, { reason: 'mode-changed' }) };
    }
    if (needsClosure && closed) needsClosure = false;
    if (!active) {
      if (needsClosure || jawOpen <= armLevel || face.mouthOpen === false) return NO_STEP;
      active = { onsetMs: tMs, layoutRevision: pointer.layoutRevision, closeMs: null, endMs: null, vetoed: false, progress: 0 };
      foldVeto(tMs);
      return { onsetMs: tMs, completed: null };
    }

    if (active.endMs !== null) {
      needsClosure = !closed;
      return NO_STEP;
    }
    foldVeto(tMs);
    if (!closed) active.closeMs = null;
    if (active.closeMs === null) {
      const duration = tMs - active.onsetMs;
      if (duration > params.jawMaxMs) {
        needsClosure = !closed;
        return { onsetMs: null, completed: finish(tMs, { reason: 'too-long' }) };
      }
      if (closed && duration < params.jawMinMs) return { onsetMs: null, completed: finish(tMs, { reason: 'too-short' }) };
      active.progress = Math.min(1, duration / params.jawMinMs);
      if (closed) active.closeMs = tMs;
    }
    if (active.closeMs !== null && tMs - active.closeMs >= params.jawResetHoldMs) {
      active.endMs = tMs;
      return { onsetMs: null, completed: settle() };
    }
    return NO_STEP;
  }

  return {
    update(evidence): DetectorStep {
      if (!calibrated || (context !== null && evidence.context < context)
        || (evidence.kind !== 'face' && evidence.kind !== 'gate') || evidence.context !== evidence.value.context) {
        return { ...NO_STEP, jawProgress: active?.progress ?? null };
      }
      if (evidence.context !== context) {
        reset();
        context = evidence.context;
      }
      const step = evidence.kind === 'face' ? observeFace(evidence.value) : {
        onsetMs: null, completed: observeGate(evidence.value),
      };
      return { ...step, jawProgress: active?.progress ?? null };
    },
    reset,
  };
}
