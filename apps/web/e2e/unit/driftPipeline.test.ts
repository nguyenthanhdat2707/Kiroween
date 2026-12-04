// v11-T4 [test] - hold-to-drift inside the runtime pipeline (pipeline.ts runDrift): Move and fine (drawing) mappings, canvas
// clamp, suppression stop within 150 ms, resets (suppression end, lock, face loss, fine/tool change, Recentre) that each need a
// fresh 400 ms hold. Validates: PROPOSAL-hold-drift-face-grace.md A + the review fixes listed in TASKS.md T4.
// Harness: like pipelineLock.test.ts (face frames only, identity projector). yaw 17.6 deg = offset 0.8 of the 22 deg yaw range.
// The app.ts wiring that calls setDriftSuppressed (eye closure, hold bar, dwell, voice commit) is not mountable in a unit
// test; it is covered here through the pipeline API it drives.

import { describe, expect, it } from 'vitest';
import type { MonoMs, Point } from '@vj/contracts';
import type { PointerSample } from '@vj/fusion';
import type { LayoutSnapshot } from '../../src/model/index.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';

const ms = (n: number): MonoMs => n as MonoMs;
const W = 1366;
const HT = 768;
const YAW08 = 17.6; // offset 0.8
const FULL: LayoutSnapshot = {
  revision: 1, bounds: { width: W, height: HT },
  targets: [{ id: 'canvas', rect: { x: 0, y: 0, width: W, height: HT } }], blockers: [],
  canvas: { x: 0, y: 0, width: W, height: HT }, previewSnap: null,
};
/** A canvas smaller than the stage (like the real app: toolbars around it). */
const SMALL: LayoutSnapshot = {
  ...FULL, canvas: { x: 100, y: 100, width: 800, height: 500 },
  targets: [{ id: 'canvas', rect: { x: 100, y: 100, width: 800, height: 500 } }],
};

function harness(layout: LayoutSnapshot = FULL, stepMs = 10) {
  const samples: PointerSample[] = [];
  let t = 0;
  const pipeline = createRuntimePipeline(
    { now: () => ms(t), timeOfSample: (k: number) => ms(k / 16) },
    { pointer: (p) => samples.push(p) },
    { layout, context: 1, generation: 1, project: (aim) => ({ position: aim, targetId: null }) },
  );
  pipeline.setNeutral({ yawDeg: 0, pitchDeg: 0 });
  const frame = (yaw: number, pitch: number, faceFound: boolean): void => {
    t += stepMs;
    pipeline.pushFace({
      generation: 1,
      sample: { tMs: ms(t), yawDeg: yaw, pitchDeg: pitch, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound },
      receivedMs: ms(t + 5), timeSource: 'capture',
    });
  };
  const hold = (totalMs: number, yaw: number, pitch = 0): void => { for (let i = 0; i < totalMs / stepMs; i++) frame(yaw, pitch, true); };
  const lost = (totalMs: number): void => { for (let i = 0; i < totalMs / stepMs; i++) frame(0, 0, false); };
  const pos = (): Point => samples[samples.length - 1]!.position!;
  return { pipeline, samples, frame, hold, lost, pos, now: () => t };
}

/** Holds a head pose long enough for the filters to settle (not long enough for the 400 ms drift hold to matter: callers account for it). */
const SETTLE_MS = 600;

describe('pipeline drift in Move (absolute mapping)', () => {
  it('the cursor stays at the absolute head point until 400 ms of stillness past the settle, then moves right', () => {
    const h = harness();
    h.hold(SETTLE_MS, YAW08);
    const p0 = h.pos().x;
    // after settle, still more than 400 ms: drift must have started by now
    h.hold(1000, YAW08);
    expect(h.pos().x).toBeGreaterThan(p0 + 20);
    expect(h.pos().x).toBeLessThanOrEqual(W);
  });

  it('no drift below the start fraction (offset 0.5 for 3 s)', () => {
    const h = harness();
    h.hold(SETTLE_MS, 11);
    const p0 = h.pos().x;
    h.hold(3000, 11);
    expect(Math.abs(h.pos().x - p0)).toBeLessThan(2);
  });

  it('never leaves the canvas: drifting to the right edge stops at the 2 px inset', () => {
    const h = harness();
    h.hold(SETTLE_MS, YAW08);
    h.hold(15_000, YAW08);
    for (const s of h.samples) {
      expect(s.position!.x).toBeLessThanOrEqual(W - 2 + 1e-6);
      expect(s.position!.x).toBeGreaterThanOrEqual(0);
    }
    expect(h.pos().x).toBeGreaterThan(W - 10);
  });

  it('drift with the cursor on a canvas smaller than the stage stays inside the canvas', () => {
    const h = harness(SMALL);
    h.hold(SETTLE_MS, -YAW08); // x = 0.1 * W = 137 on the canvas (100..900)
    h.hold(15_000, -YAW08);
    for (const s of h.samples) if (s.position !== null) expect(s.position.x).toBeGreaterThanOrEqual(0);
    expect(h.pos().x).toBeGreaterThanOrEqual(102 - 1e-6);
    expect(h.pos().x).toBeLessThan(140);
  });

  it('a cursor off the canvas (over a control) is never pulled by drift', () => {
    const h = harness(SMALL);
    h.hold(SETTLE_MS, YAW08); // x = 1229: right of the canvas (ends at 900)
    const p0 = h.pos().x;
    h.hold(3000, YAW08);
    expect(Math.abs(h.pos().x - p0)).toBeLessThan(2);
  });

  it('a slow, steady turn never triggers drift: the cursor keeps following the head (speed above the still limit)', () => {
    const h = harness();
    let yaw = 12;
    let maxLead = 0;
    for (let i = 0; i < 200; i++) {
      yaw += 0.15; // 15 deg/s
      h.frame(yaw, 0, true);
      const abs = W * (0.5 + yaw / 44);
      maxLead = Math.max(maxLead, h.pos().x - abs);
    }
    expect(maxLead).toBeLessThan(5);
  });
});

describe('pipeline drift stops and resets', () => {
  /** Drifting state in Move: returns the harness with drift clearly active. */
  const drifting = () => {
    const h = harness();
    h.hold(SETTLE_MS, YAW08);
    h.hold(300, YAW08); // mid-ramp: from 0.9 W the right edge is only 0.1 W away and is reached about 1.1 s in
    return h;
  };

  it('setDriftSuppressed(true) (click onset, voice commit, hold bar, dwell, pen-down countdown) stops the cursor within 150 ms', () => {
    const h = drifting();
    const before = h.pos().x;
    h.hold(50, YAW08);
    expect(h.pos().x).toBeGreaterThan(before); // it was really moving
    h.pipeline.setDriftSuppressed!(true);
    h.hold(160, YAW08); // DRIFT_STOP_MS + one frame
    const stopped = h.pos().x;
    h.hold(500, YAW08);
    expect(h.pos().x - stopped).toBeLessThan(0.5);
  });

  it('the stop eases out: no step after the suppression is larger than the step before it', () => {
    const h = drifting();
    h.hold(30, YAW08);
    const xs: number[] = [];
    xs.push(h.pos().x);
    h.hold(10, YAW08);
    const steady = h.pos().x - xs[0]!;
    h.pipeline.setDriftSuppressed!(true);
    let prev = h.pos().x;
    for (let i = 0; i < 20; i++) {
      h.frame(YAW08, 0, true);
      const d = h.pos().x - prev;
      expect(d).toBeLessThanOrEqual(steady + 1e-6);
      prev = h.pos().x;
    }
  });

  it('after the suppression ends a fresh 400 ms hold is needed before drift restarts', () => {
    const h = drifting();
    h.pipeline.setDriftSuppressed!(true);
    h.hold(400, YAW08);
    h.pipeline.setDriftSuppressed!(false);
    h.hold(10, YAW08);
    const p0 = h.pos().x;
    h.hold(350, YAW08);
    expect(Math.abs(h.pos().x - p0)).toBeLessThan(1);
    h.hold(1200, YAW08);
    expect(h.pos().x).toBeGreaterThan(p0 + 10);
  });

  it('resetDrift() (tool change, Rest) drops the speed at once and needs a fresh hold', () => {
    const h = drifting();
    h.pipeline.resetDrift!();
    h.hold(10, YAW08);
    const p0 = h.pos().x;
    h.hold(350, YAW08);
    expect(Math.abs(h.pos().x - p0)).toBeLessThan(1);
    h.hold(1200, YAW08);
    expect(h.pos().x).toBeGreaterThan(p0 + 10);
  });

  it('face loss resets drift: no movement while the face is lost, and a fresh hold after it returns', () => {
    const h = drifting();
    h.lost(50);
    const p0 = h.pos().x;
    h.lost(500);
    expect(Math.abs(h.pos().x - p0)).toBeLessThan(1);
    h.hold(10, YAW08);
    const p1 = h.pos().x;
    h.hold(300, YAW08);
    expect(Math.abs(h.pos().x - p1)).toBeLessThan(1);
  });

  it('a cursor lock (setLock held) resets drift and the held point does not move', () => {
    const h = drifting();
    const at = { ...h.pos() };
    h.pipeline.setLock!({ kind: 'held', position: at });
    h.hold(1000, YAW08);
    expect(h.pos().x).toBeCloseTo(at.x, 3);
    expect(h.pos().y).toBeCloseTo(at.y, 3);
  });

  it('Recentre (setNeutral) resets drift', () => {
    const h = drifting();
    h.pipeline.setNeutral({ yawDeg: 0, pitchDeg: 0 });
    h.hold(10, 0);
    const p0 = h.pos().x;
    h.hold(1000, 0);
    expect(Math.abs(h.pos().x - p0)).toBeLessThan(1);
  });

  it('driftView: idle before the hold, active while drifting, idle after the suppression eases out', () => {
    const h = harness();
    expect(h.pipeline.driftView!().active).toBe(false);
    h.hold(SETTLE_MS, YAW08);
    h.hold(300, YAW08);
    const v = h.pipeline.driftView!();
    expect(v.active).toBe(true);
    expect(v.dirX).toBe(1);
    expect(v.level).toBeGreaterThan(0);
    expect(v.offsetX).toBeGreaterThan(0.7);
    h.pipeline.setDriftSuppressed!(true);
    h.hold(200, YAW08);
    expect(h.pipeline.driftView!().active).toBe(false);
  });
});

describe('pipeline drift in drawing (fine) mode', () => {
  it('drifts while the pen is armed, stays in the canvas, and a mode switch resets it', () => {
    const h = harness();
    h.hold(SETTLE_MS, 8);
    h.pipeline.setFineMode!(true, h.pos());
    h.hold(SETTLE_MS, 8);
    h.pipeline.setFineMode!(true);
    h.hold(SETTLE_MS, YAW08);
    const p0 = h.pos().x;
    h.hold(1500, YAW08);
    expect(h.pos().x).toBeGreaterThan(p0);
    for (const s of h.samples) {
      expect(s.position!.x).toBeLessThanOrEqual(W - 2 + 1e-6);
      expect(s.position!.y).toBeLessThanOrEqual(HT - 2 + 1e-6);
    }
    h.pipeline.setFineMode!(false);
    expect(h.pipeline.driftView!().active).toBe(false);
  });

  it('drift is one continuous motion in fine mode: no step is larger than full drift speed plus the head motion', () => {
    const h = harness();
    h.hold(SETTLE_MS, YAW08);
    h.pipeline.setFineMode!(true, h.pos());
    h.hold(SETTLE_MS, YAW08);
    let prev = h.pos().x;
    for (let i = 0; i < 200; i++) {
      h.frame(YAW08, 0, true);
      const d = Math.abs(h.pos().x - prev);
      expect(d).toBeLessThan(W * 0.35 * 0.011 + 1); // 0.35 widths/s * 10 ms (+1 px rounding)
      prev = h.pos().x;
    }
  });
});
