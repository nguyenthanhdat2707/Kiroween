import type { CandidateId, ContextId, MonoMs, Mouth, Rejection, TargetId } from '@vj/contracts';
import { CONSTANTS, REJECTION_ORDER } from '@vj/dsp';
import { createHistory, latchAt, latestAt } from './history.ts';
import type {
  CandidateEvidence, Decision, DetectedCandidate, DetectorEvidence, FaceObservation, Fusion,
  FusionConfig, FusionStep, GateObservation, InputMode, Latch, MouthCalibration, PointerSample,
} from './types.ts';

const { head: headDefaults, fusion: historyDefaults } = CONSTANTS;
// Held snapshots carry this synthetic target with live face eligibility and the held anchor.
export const RESUME_CLUTCH_TARGET = 'control:ResumeClutch' satisfies TargetId;
const mouthChannels: readonly (keyof Mouth)[] = ['jawOpen', 'mouthStretch', 'mouthPucker'];

function rejected(
  candidate: Pick<DetectedCandidate, 'onsetMs'>,
  evidence: Pick<CandidateEvidence, 'id' | 'context' | 'tMs'>,
  rejection: Rejection,
): Decision {
  return {
    kind: 'rejected',
    id: evidence.id,
    context: evidence.context,
    tMs: evidence.tMs,
    onsetMs: candidate.onsetMs,
    rejection,
  };
}

function contextMatches(pointer: PointerSample, evidence: CandidateEvidence): boolean {
  return pointer.context === evidence.context && pointer.layoutRevision === evidence.layoutRevision;
}

function faceValid(face: FaceObservation | undefined, tMs: MonoMs): face is FaceObservation {
  return face !== undefined && face.head.faceFound && face.pointer.eligible
    && tMs - face.head.tMs < headDefaults.FACE_LOCK_MS;
}

function hasMouthMotion(
  candidate: Extract<DetectedCandidate, { ok: true }>, evidence: CandidateEvidence, config: FusionConfig,
): boolean {
  const calibration = evidence.mouthBaseline && evidence.comfortableAmplitude ? evidence : config;
  const frames = evidence.faceHistory.filter(({ context, head, pointer }) =>
    context === evidence.context && contextMatches(pointer, evidence) && head.faceFound && pointer.eligible
    && head.tMs <= evidence.tMs && Math.abs(head.tMs - candidate.onsetMs) <= config.mouthWindowMs
  );
  // H4 mouthCheck: PLACE uses the peak over rest; ee and oo use the observed range.
  const channels = candidate.command === 'PLACE' ? ['jawOpen'] as const : mouthChannels;
  return channels.some((channel) => {
    const amplitude = calibration.comfortableAmplitude?.[channel];
    if (amplitude === undefined || !Number.isFinite(amplitude) || amplitude <= 0) return false;
    const samples = frames.map(({ head }) => head[channel]).filter(Number.isFinite);
    if (samples.length === 0) return false;
    const floor = candidate.command === 'PLACE' ? calibration.mouthBaseline?.jawOpen : Math.min(...samples);
    if (floor === undefined || !Number.isFinite(floor)) return false;
    const movement = Math.max(...samples) - floor;
    return movement > 0 && movement + Number.EPSILON >= config.channelMotionFraction * amplitude;
  });
}

export function fuseCandidate(candidate: DetectedCandidate, evidence: CandidateEvidence, config: FusionConfig): Decision {
  const { onsetMs } = candidate;
  const { pointerHistory, faceHistory, context, layoutRevision, tMs } = evidence;
  const onset = latestAt(faceHistory, onsetMs, (face) => face.head.tMs);
  const commit = latestAt(faceHistory, tMs, (face) => face.head.tMs);
  const heldAtOnset = onset?.pointer.targetId === RESUME_CLUTCH_TARGET;
  const heldAtCommit = commit?.pointer.targetId === RESUME_CLUTCH_TARGET;
  const lookupMs = heldAtOnset ? onsetMs : onsetMs - config.latchLeadMs;
  const latchSample = heldAtOnset ? undefined : latestAt(pointerHistory, lookupMs, (pointer) => pointer.tMs);
  const latch = heldAtOnset ? null : (evidence.latch === undefined
    ? latchAt(pointerHistory, onsetMs, context, layoutRevision, config)
    : evidence.latch);
  const heldPosition = heldAtOnset && heldAtCommit ? commit.pointer.position : null;
  const covered = evidence.faceWindowCovered
    ?? (commit !== undefined && commit.head.tMs >= onsetMs + config.mouthWindowMs);

  const rejections: Rejection[] = [];
  if (!candidate.ok) rejections.push(candidate.rejection);
  const crossingContext = pointerHistory.some((pointer) =>
    pointer.tMs >= lookupMs && pointer.tMs <= tMs && !contextMatches(pointer, evidence),
  );
  const bothFacesValid = faceValid(onset, onsetMs) && faceValid(commit, tMs);
  if (crossingContext || (bothFacesValid && heldAtOnset !== heldAtCommit) || (latchSample && !contextMatches(latchSample, evidence))
    || (latch && (latch.context !== context || latch.layoutRevision !== layoutRevision))
    || [onset, commit].some((face) => face && (face.context !== context || !contextMatches(face.pointer, evidence)))) {
    rejections.push({ reason: 'mode-changed' });
  }
  if (evidence.lockedOut || (heldAtOnset && candidate.ok && candidate.source === 'voice' && candidate.command === 'PLACE')) {
    rejections.push({ reason: 'locked-out' });
  }
  if (!heldAtOnset && !latch) {
    rejections.push({ reason: 'face-invalid', detail: 'missing-latch' });
  } else if (!covered || !bothFacesValid
    || (heldAtOnset ? heldPosition === null : commit.pointer.raw === null)) {
    rejections.push({ reason: 'face-invalid', detail: 'face-stale' });
  }
  if (candidate.ok && (candidate.source === 'voice'
    ? !hasMouthMotion(candidate, evidence, config)
    : candidate.command !== 'PLACE')) {
    rejections.push({ reason: 'no-mouth' });
  }

  for (const reason of REJECTION_ORDER) {
    const rejection = rejections.find((failure) => failure.reason === reason);
    if (rejection) return rejected(candidate, evidence, rejection);
  }

  const rawPosition = commit?.pointer.raw ?? heldPosition;
  const latchedPosition = heldPosition ?? latch?.position;
  if (!candidate.ok || !latchedPosition || !rawPosition) {
    throw new Error('Incomplete command evidence');
  }
  return {
    kind: 'command',
    event: {
      id: evidence.id,
      context,
      layoutRevision,
      tMs,
      onsetMs,
      command: candidate.command,
      source: candidate.source,
      rawPosition: { ...rawPosition },
      latchedPosition: { ...latchedPosition },
      targetId: heldAtOnset ? RESUME_CLUTCH_TARGET : latch?.targetId ?? null,
    },
  };
}

interface PendingCandidate {
  readonly id: CandidateId;
  readonly onsetMs: MonoMs;
  layoutRevision: number | null;
  latch: Latch | null | undefined; // Undefined until camera coverage reaches the lookup.
  completed: DetectedCandidate | null;
  mouthCalibration?: MouthCalibration;
}

interface ReceivedFace {
  readonly observation: FaceObservation;
  readonly receivedMs: MonoMs;
}

export function createFusion(mode: InputMode, config: FusionConfig): Fusion {
  const pointerHistory = createHistory<PointerSample>(historyDefaults.POINTER_RING_CAPACITY, (pointer) => pointer.tMs);
  const faceHistory = createHistory<ReceivedFace>(
    historyDefaults.FACE_RING_CAPACITY, (face) => face.observation.head.tMs,
  );
  const gateHistory = createHistory<GateObservation>(historyDefaults.GATE_RING_CAPACITY, (gate) => gate.centerMs);
  const pending = new Map<MonoMs, PendingCandidate>();
  const cancelled: Decision[] = [];

  let context: ContextId | null = null;
  let nextId: CandidateId = 0;
  let latestOnset = -Infinity;
  let lastNow = -Infinity;
  let cutoff = -Infinity;
  let lockedUntil = -Infinity;
  let lastCommandMs = -Infinity;
  let gateClosedMs = Infinity;
  let marker: Latch | null = null;
  let markerUntil = -Infinity;

  function clearEvidence(): void {
    cutoff = lastNow;
    pending.clear();
    pointerHistory.clear();
    faceHistory.clear();
    gateHistory.clear();
    gateClosedMs = Infinity;
    marker = null;
    markerUntil = -Infinity;
  }

  function advanceContext(nextContext: ContextId, now: MonoMs): void {
    if (context !== null) {
      for (const active of pending.values()) {
        const rejection = active.completed?.ok === false && active.completed.rejection.reason === 'low-energy'
          ? active.completed.rejection : { reason: 'mode-changed' } as const;
        cancelled.push(rejected(active, { id: active.id, context, tMs: now }, rejection));
      }
      clearEvidence();
    }
    context = nextContext;
  }

  function register(onsetMs: MonoMs): PendingCandidate | undefined {
    const existing = pending.get(onsetMs);
    if (existing) return existing;
    if (onsetMs <= Math.max(latestOnset, cutoff)) return undefined;
    latestOnset = onsetMs;
    const active: PendingCandidate = {
      id: nextId++,
      onsetMs,
      layoutRevision: latestAt(pointerHistory.values(), onsetMs, (pointer) => pointer.tMs)?.layoutRevision ?? null,
      latch: undefined,
      completed: null,
    };
    pending.set(onsetMs, active);
    return active;
  }

  function markerAt(now: number): Latch | null {
    for (const active of pending.values()) {
      if (active.latch) return active.latch;
    }
    return now < markerUntil ? marker : null;
  }

  function resolve(now: MonoMs): FusionStep {
    let decision = cancelled.shift() ?? null;
    if (marker !== null && now >= markerUntil) marker = null;
    if (context === null || pending.size === 0) return { decision, marker, jawProgress: null };

    const pointers = pointerHistory.values();
    const faces = faceHistory.values();
    const latest = pointers.at(-1);
    for (const active of pending.values()) {
      if (latest && active.layoutRevision === null) active.layoutRevision = latest.layoutRevision;
      const layoutRevision = active.layoutRevision ?? 0;
      if (active.latch === undefined && latest && latest.tMs >= active.onsetMs - config.latchLeadMs) {
        const lookup = latestAt(pointers, active.onsetMs - config.latchLeadMs, (pointer) => pointer.tMs);
        active.latch = lookup?.targetId === RESUME_CLUTCH_TARGET
          ? null : latchAt(pointers, active.onsetMs, context, layoutRevision, config);
      }

      const candidate = active.completed;
      if (!candidate || decision !== null || now < candidate.endMs) continue;

      const windowEnd = active.onsetMs + config.mouthWindowMs;
      const deadline = windowEnd + config.faceLookaheadGraceMs;
      const coverage = faces.some(({ observation, receivedMs }) =>
        observation.head.tMs >= windowEnd && receivedMs <= deadline,
      );
      const layoutChanged = latest !== undefined && latest.layoutRevision !== layoutRevision;
      const lockedOut = active.onsetMs < lockedUntil
        || (lastCommandMs > -Infinity && gateClosedMs >= active.onsetMs);
      if (candidate.ok && !layoutChanged && !lockedOut && !coverage && now < deadline) continue;

      const { mouthBaseline, comfortableAmplitude } = active.mouthCalibration ?? config;
      const evidence: CandidateEvidence = {
        id: active.id,
        context,
        layoutRevision,
        tMs: now,
        pointerHistory: pointers,
        faceHistory: faces.map(({ observation }) => observation),
        gateHistory: gateHistory.values(),
        mouthBaseline,
        comfortableAmplitude,
        latch: active.latch,
        lockedOut,
        faceWindowCovered: coverage,
      };
      decision = fuseCandidate(candidate, evidence, config);
      pending.delete(active.onsetMs);
      marker = active.latch ?? null;
      markerUntil = now + config.latchHoldMs;
      if (decision.kind === 'command') {
        lastCommandMs = now;
        lockedUntil = now + config.commandLockoutMs;
        gateClosedMs = Infinity;
      }
    }

    return { decision, marker: markerAt(now), jawProgress: null };
  }

  return {
    update(evidence: DetectorEvidence, now: MonoMs): FusionStep {
      if (now < lastNow || (context !== null && evidence.context < context)) {
        return { decision: null, marker: markerAt(lastNow), jawProgress: null };
      }
      if (context !== evidence.context) advanceContext(evidence.context, now);
      lastNow = now;

      if (evidence.kind === 'face') {
        const { value } = evidence;
        if (value.context === context && value.pointer.context === context
          && value.head.tMs === value.pointer.tMs && value.head.tMs > cutoff && value.head.tMs <= now) {
          faceHistory.push({ observation: value, receivedMs: now });
          pointerHistory.push(value.pointer);
        }
      } else if (evidence.kind === 'gate') {
        const { value } = evidence;
        if (value.context === context && value.centerMs > cutoff && value.throughMs <= now) {
          gateHistory.push(value);
          if (!value.gateOpen && value.centerMs > lastCommandMs) {
            gateClosedMs = Math.min(gateClosedMs, value.centerMs);
          }
        }
      } else if (mode === 'Voice' && evidence.onsetMs <= now) {
        const active = register(evidence.onsetMs);
        if (active && evidence.kind === 'voice-end' && active.completed === null) {
          active.completed = {
            ...evidence.candidate, onsetMs: evidence.onsetMs, endMs: evidence.endMs, source: 'voice',
          };
          active.mouthCalibration = evidence.mouthCalibration;
        }
      }
      return resolve(now);
    },
    timer(now: MonoMs): FusionStep {
      if (now < lastNow) return { decision: null, marker: markerAt(lastNow), jawProgress: null };
      lastNow = now;
      return resolve(now);
    },
    reset(): void {
      clearEvidence();
      cancelled.length = 0;
    },
  };
}
