// v7 [test] - runtime pipeline fine-drawing sensitivity: gain presets (pipeline/gain.ts) and setFineMode / setDrawGain /
//             setLock / setNeutral interplay in createRuntimePipeline.
// Validates: docs/build/v7/TASK-draw-sensitivity.md "Required behaviour" 1 (DRAW_GAIN x motion, no jump on entry),
//            2 (no jump on exit, neutral shift, drift reset by Recentre), 3 (Held and Reanchor coherent with fine mode),
//            4 (preset ids and parsing used by the settings cycle button), 6 (pure gain mapping).
// Cases come from docs/build/v7/REPORT-draw-sensitivity.md section 6 items 1 (presets) and 2 (pipeline).
// Interface source: apps/web/src/pipeline/{gain,types,pipeline}.ts. Harness: face frames only, identity projector so
//            `aim` is observable (same style as pipelineLock.test.ts). Fixed seed 20261201; time is a fake clock.
// Tolerances: the settle stage freezes the pose within SETTLE_RADIUS_MIN_DEG (0.2 deg, about 6 px at 1366 px / 44 deg) and
//            the leash holds 4 px, so scaled displacements are checked to 8 px (12 px at 1.0x where nothing is scaled).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { PointerSample } from '@vj/fusion';
import * as vision from '@vj/vision';
import type { LayoutSnapshot } from '../../src/model/index.ts';
import {
  DRAW_GAIN, DRAW_GAIN_PRESETS, applyDrawGain, createRuntimePipeline, drawGainPreset, neutralForPoint, nextDrawGainId,
  parseDrawGainId, projectPose,
} from '../../src/pipeline/index.ts';
import type { DrawGainId } from '../../src/pipeline/index.ts';

const FC = { numRuns: 25, seed: 20261201 } as const;
const H = CONSTANTS.head;
const ms = (n: number): MonoMs => n as MonoMs;
const STEP = 33;
const SEC = Math.ceil(1000 / STEP);
const SETTLE_FRAMES = 3 * SEC;
const W = 1366;
const HT = 768;
const PX_PER_DEG_X = W / (2 * H.YAW_RANGE_DEG); // 31.05
const PX_PER_DEG_Y = HT / (H.PITCH_UP_DEG + H.PITCH_DOWN_DEG); // 32
const PRESETS = [0.35, 0.5, 1.0] as const;
const TOL = 8;
const TOL_NORMAL = 12;

const LAYOUT: LayoutSnapshot = {
  revision: 1,
  bounds: { width: W, height: HT },
  targets: [{ id: 'canvas', rect: { x: 0, y: 0, width: W, height: HT } }],
  blockers: [],
  canvas: { x: 0, y: 0, width: W, height: HT },
  previewSnap: null,
};

/** Unfiltered, unclamped head mapping for a pose relative to a neutral (headParams defaults). */
const mapPose = (yaw: number, pitch: number, neutral: Pose = { yawDeg: 0, pitchDeg: 0 }): Point => ({
  x: W * (0.5 + (yaw - neutral.yawDeg) / (2 * H.YAW_RANGE_DEG)),
  y: HT * ((H.PITCH_UP_DEG - (pitch - neutral.pitchDeg)) / (H.PITCH_UP_DEG + H.PITCH_DOWN_DEG)),
});
const CENTRE = mapPose(0, 0);

interface LockEvent { event: 'reanchored' | 'reanchor-timeout'; position: Point; tMs: number; neutral: Pose | undefined }

function harness(options: { drawGain?: number } = {}) {
  const samples: PointerSample[] = [];
  const locks: LockEvent[] = [];
  const neutrals: Pose[] = [];
  let t = 0;
  const pipeline = createRuntimePipeline(
    { now: () => ms(t), timeOfSample: (k: number) => ms(k / 16) },
    {
      pointer: (p) => samples.push(p),
      lock: (event, position, tMs, neutral) => locks.push({ event, position, tMs, neutral }),
      neutral: (pose) => neutrals.push(pose),
    },
    {
      layout: LAYOUT, context: 1, generation: 1, project: (aim) => ({ position: aim, targetId: null }),
      ...(options.drawGain === undefined ? {} : { drawGain: options.drawGain }),
    },
  );
  pipeline.setNeutral({ yawDeg: 0, pitchDeg: 0 });
  const face = (yaw: number, pitch = 0): void => {
    t += STEP;
    pipeline.pushFace({
      generation: 1,
      sample: { tMs: ms(t), yawDeg: yaw, pitchDeg: pitch, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound: true },
      receivedMs: ms(t + 5),
      timeSource: 'capture',
    });
  };
  const still = (n: number, yaw: number, pitch = 0): void => { for (let i = 0; i < n; i++) face(yaw, pitch); };
  /** Moves the head to the pose and lets the filter and the settle stage converge; returns the displayed point. */
  const settleAt = (yaw: number, pitch = 0): Point => { still(SETTLE_FRAMES, yaw, pitch); return lastAim(samples); };
  const setFine = (active: boolean, cursor?: Point): void => {
    const fn = pipeline.setFineMode;
    if (fn === undefined) throw new Error('RuntimePipeline.setFineMode is missing');
    fn.call(pipeline, active, cursor);
  };
  const setGain = (gain: number): void => {
    const fn = pipeline.setDrawGain;
    if (fn === undefined) throw new Error('RuntimePipeline.setDrawGain is missing');
    fn.call(pipeline, gain);
  };
  return { pipeline, samples, locks, neutrals, face, still, settleAt, setFine, setGain, now: () => t };
}
type Harness = ReturnType<typeof harness>;

function lastAim(samples: readonly PointerSample[]): Point {
  const aim = samples[samples.length - 1]?.aim;
  if (aim === null || aim === undefined) throw new Error('no aim yet');
  return aim;
}
const near = (a: Point, b: Point, tol: number): boolean => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;
const lastNeutral = (h: Harness): Pose => {
  const n = h.neutrals[h.neutrals.length - 1];
  if (n === undefined) throw new Error('no neutral sink call');
  return n;
};
const delta = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });

describe('gain presets (pipeline/gain.ts)', () => {
  // Validates: TASK required behaviour 1 (named DRAW_GAIN = 0.5) and 4 (Low / Medium / Normal = 0.35 / 0.5 / 1.0, default Medium; English labels since v9 D).
  it('DRAW_GAIN is the provisional 0.5 and is the "Medium" preset', () => {
    expect(DRAW_GAIN).toBe(0.5);
    expect(drawGainPreset('medium')).toMatchObject({ id: 'medium', label: 'Medium', gain: 0.5 });
  });

  it('the cycle order and values are Low 0.35, Medium 0.5, Normal 1.0', () => {
    expect(DRAW_GAIN_PRESETS.map((p) => [p.id, p.label, p.gain])).toEqual([
      ['low', 'Low', 0.35], ['medium', 'Medium', 0.5], ['normal', 'Normal', 1.0],
    ]);
  });

  it('nextDrawGainId cycles low -> medium -> normal -> low and three steps return to the start', () => {
    expect(nextDrawGainId('low')).toBe('medium');
    expect(nextDrawGainId('medium')).toBe('normal');
    expect(nextDrawGainId('normal')).toBe('low');
    fc.assert(fc.property(fc.constantFrom<DrawGainId>('low', 'medium', 'normal'), (id) => {
      expect(nextDrawGainId(nextDrawGainId(nextDrawGainId(id)))).toBe(id);
    }), FC);
  });

  it('parseDrawGainId accepts the three ids and maps anything else (null, undefined, junk) to medium', () => {
    for (const p of DRAW_GAIN_PRESETS) expect(parseDrawGainId(p.id)).toBe(p.id);
    expect(parseDrawGainId(null)).toBe('medium');
    expect(parseDrawGainId(undefined)).toBe('medium');
    expect(parseDrawGainId('')).toBe('medium');
    fc.assert(fc.property(fc.string().filter((s) => !['low', 'medium', 'normal'].includes(s)), (raw) => {
      expect(parseDrawGainId(raw)).toBe('medium');
    }), FC);
  });

  it('re-exports the pure @vj/vision functions (one entry point for tests and shell)', () => {
    expect(applyDrawGain).toBe(vision.applyDrawGain);
    expect(neutralForPoint).toBe(vision.neutralForPoint);
    expect(projectPose).toBe(vision.projectPose);
  });
});

describe('fine mode: no jump on entry', () => {
  // Validates: TASK required behaviour 1 "relative to where the cursor was when the mode started (no jump on entry)";
  //            REPORT section 6 item 2 "No entry jump".
  it.each([0.35, 0.5])('gain %s: after setFineMode(true, C0) the same head pose keeps the cursor at C0', (g) => {
    const h = harness({ drawGain: g });
    const C0 = h.settleAt(5, 1);
    h.setFine(true, C0);
    const from = h.samples.length;
    h.still(SEC, 5, 1);
    for (const s of h.samples.slice(from)) expect(near(s.aim!, C0, 1e-6)).toBe(true);
  });

  it('entering without a cursor argument anchors at the displayed point', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(-6, -2);
    h.setFine(true);
    h.still(SEC, -6, -2);
    expect(near(lastAim(h.samples), C0, 1e-6)).toBe(true);
  });

  it('property: for any settled head pose and any entry cursor the cursor stays at the entry cursor', () => {
    fc.assert(fc.property(
      fc.double({ min: -10, max: 10, noNaN: true }),
      fc.double({ min: -5, max: 5, noNaN: true }),
      fc.record({ x: fc.integer({ min: 50, max: W - 50 }), y: fc.integer({ min: 50, max: HT - 50 }) }),
      fc.constantFrom(0.35, 0.5),
      (yaw, pitch, cursor, g) => {
        const h = harness({ drawGain: g });
        h.settleAt(yaw, pitch);
        h.setFine(true, cursor);
        h.still(SEC, yaw, pitch);
        expect(near(lastAim(h.samples), cursor, 1e-6)).toBe(true);
      },
    ), FC);
  });

  it('setFineMode(true) twice does not re-anchor (second call is a no-op)', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(4, 0);
    h.setFine(true, { x: 10, y: 10 }); // ignored: fine mode is already active
    h.still(SEC, 4, 0);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
  });
});

describe('fine mode: scaled motion', () => {
  // Validates: TASK required behaviour 1 "cursor motion = DRAW_GAIN x normal motion"; REPORT section 6 item 2 "Scaled motion"
  //            for 0.35, 0.5 and 1.0.
  it.each(PRESETS)('gain %s: a 6 deg yaw / -1.5 deg pitch head turn moves the cursor by gain x the normal displacement', (g) => {
    const h = harness({ drawGain: g });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(6, -1.5);
    const normal = delta(mapPose(6, -1.5), mapPose(0, 0)); // about (186, +48) px
    const tol = g === 1 ? TOL_NORMAL : TOL;
    expect(Math.abs(C1.x - (C0.x + g * normal.x))).toBeLessThan(tol);
    expect(Math.abs(C1.y - (C0.y + g * normal.y))).toBeLessThan(tol);
  });

  it('the three presets give clearly different displacements for the same head turn (0.35 < 0.5 < 1.0)', () => {
    const moved = PRESETS.map((g) => {
      const h = harness({ drawGain: g });
      const C0 = h.settleAt(0, 0);
      h.setFine(true, C0);
      return h.settleAt(6, 0).x - C0.x;
    });
    expect(moved[0]!).toBeLessThan(moved[1]!);
    expect(moved[1]!).toBeLessThan(moved[2]!);
    expect(moved[1]! / moved[2]!).toBeGreaterThan(0.4);
    expect(moved[1]! / moved[2]!).toBeLessThan(0.6);
    expect(moved[0]! / moved[2]!).toBeGreaterThan(0.27);
    expect(moved[0]! / moved[2]!).toBeLessThan(0.43);
  });

  it('property: displacement from the entry cursor = gain x normal displacement (either direction, both axes)', () => {
    fc.assert(fc.property(
      fc.constantFrom(...PRESETS),
      fc.double({ min: -6, max: 6, noNaN: true }),
      fc.double({ min: -3, max: 3, noNaN: true }),
      (g, dYaw, dPitch) => {
        const h = harness({ drawGain: g });
        const C0 = h.settleAt(0, 0);
        h.setFine(true, C0);
        const C1 = h.settleAt(dYaw, dPitch);
        expect(Math.abs(C1.x - (C0.x + g * dYaw * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
        expect(Math.abs(C1.y - (C0.y - g * dPitch * PX_PER_DEG_Y))).toBeLessThan(TOL_NORMAL);
      },
    ), FC);
  });

  it('fine mode never active: motion is the normal 1.0x absolute mapping (setFineMode(false) is a no-op and emits no neutral)', () => {
    const h = harness({ drawGain: 0.5 });
    h.settleAt(0, 0);
    h.setFine(false);
    const C1 = h.settleAt(6, 0);
    expect(Math.abs(C1.x - mapPose(6, 0).x)).toBeLessThan(TOL_NORMAL);
    expect(h.neutrals).toEqual([]);
  });

  it('PipelineOptions.drawGain sets the gain; invalid values (0, negative, NaN) fall back to DRAW_GAIN 0.5', () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const h = harness({ drawGain: bad });
      const C0 = h.settleAt(0, 0);
      h.setFine(true, C0);
      const C1 = h.settleAt(6, 0);
      expect(Math.abs(C1.x - (C0.x + 0.5 * 6 * PX_PER_DEG_X))).toBeLessThan(TOL);
    }
    const h = harness({ drawGain: 0.35 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    expect(Math.abs(h.settleAt(6, 0).x - (C0.x + 0.35 * 6 * PX_PER_DEG_X))).toBeLessThan(TOL);
  });

  it('setDrawGain with an invalid value falls back to 0.5', () => {
    const h = harness({ drawGain: 1 });
    h.setGain(Number.NaN);
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    expect(Math.abs(h.settleAt(6, 0).x - (C0.x + 0.5 * 6 * PX_PER_DEG_X))).toBeLessThan(TOL);
  });
});

describe('fine mode: no jump on exit, neutral shift and sink', () => {
  // Validates: TASK required behaviour 2 "shift the neutral pose so the current head pose maps to the current cursor";
  //            REPORT section 1 item 2 and section 6 item 2 "No exit jump & neutral shift".
  it.each([0.35, 0.5])('gain %s: after setFineMode(false) the same head pose keeps the cursor at C1', (g) => {
    const h = harness({ drawGain: g });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(6, -1.5);
    h.setFine(false);
    const from = h.samples.length;
    h.still(SEC, 6, -1.5);
    for (const s of h.samples.slice(from)) expect(near(s.aim!, C1, 1e-6)).toBe(true);
  });

  it('after exit the head moves at the normal 1.0x again, starting from C1', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(6, 0);
    h.setFine(false);
    const C2 = h.settleAt(9, 0.5); // a further 3 deg right, 0.5 deg up
    expect(Math.abs(C2.x - (C1.x + 3 * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
    expect(Math.abs(C2.y - (C1.y - 0.5 * PX_PER_DEG_Y))).toBeLessThan(TOL_NORMAL);
  });

  it('sinks.neutral receives the shifted neutral once on exit, never on entry; it maps the head pose to C1 at 1.0x', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    expect(h.neutrals).toEqual([]);
    const C1 = h.settleAt(6, -1.5);
    expect(h.neutrals).toEqual([]);
    h.setFine(false);
    expect(h.neutrals).toHaveLength(1);
    const n = lastNeutral(h);
    // drift trade-off (REPORT section 3): neutral moves by (1 - gain) x the head displacement since entry
    expect(Math.abs(n.yawDeg - 0.5 * 6)).toBeLessThan(0.4);
    expect(Math.abs(n.pitchDeg - 0.5 * -1.5)).toBeLessThan(0.4);
    expect(near(mapPose(6, -1.5, n), C1, TOL)).toBe(true);
    h.setFine(false); // already inactive: no second notification
    expect(h.neutrals).toHaveLength(1);
  });

  it('exit with an explicit cursor maps the head pose to that cursor (the confined cursor from the shell)', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(6, 0);
    const confined: Point = { x: C1.x - 30, y: C1.y + 12 };
    h.setFine(false, confined);
    h.still(SEC, 6, 0);
    expect(near(lastAim(h.samples), confined, 1e-6)).toBe(true);
    expect(near(mapPose(6, 0, lastNeutral(h)), confined, TOL)).toBe(true);
  });

  it("gain 1.0 ('Normal') (v10): fine mode runs through the anchor too - interior motion is 1.0x, and exit shifts the neutral once with no jump", () => {
    // v10 A.1: edge-assist runs in every preset including 1.0, so there is no bypass any more.
    const h = harness({ drawGain: 1 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    expect(h.neutrals).toEqual([]);
    const C1 = h.settleAt(2, -0.5); // stays in the interior: no edge ramp
    expect(Math.abs(C1.x - (C0.x + 2 * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
    expect(Math.abs(C1.y - (C0.y + 0.5 * PX_PER_DEG_Y))).toBeLessThan(TOL_NORMAL);
    h.setFine(false);
    expect(h.neutrals).toHaveLength(1);
    expect(near(mapPose(2, -0.5, lastNeutral(h)), C1, TOL)).toBe(true);
    const from = h.samples.length;
    h.still(SEC, 2, -0.5);
    for (const s of h.samples.slice(from)) expect(near(s.aim!, C1, 1e-6)).toBe(true);
  });

  it('drift accumulates over strokes and Recentre resets it: three strokes of +4 deg shift the neutral by about 3 x (1 - gain) x 4', () => {
    // Validates: REPORT section 3 drift trade-off; TASK required behaviour 2 ("report the drift ... how Recentre resets it").
    const h = harness({ drawGain: 0.5 });
    let yaw = 0;
    let cursor = h.settleAt(0, 0);
    const x0 = cursor.x;
    for (let stroke = 1; stroke <= 3; stroke++) {
      h.setFine(true, cursor);
      yaw += 4;
      cursor = h.settleAt(yaw, 0);
      h.setFine(false);
    }
    expect(h.neutrals).toHaveLength(3);
    expect(Math.abs(lastNeutral(h).yawDeg - 3 * 0.5 * 4)).toBeLessThan(1);
    expect(Math.abs(cursor.x - (x0 + 0.5 * 12 * PX_PER_DEG_X))).toBeLessThan(15); // no jump anywhere along the way
    // Recentre with the head straight ahead restores the absolute mapping.
    h.pipeline.setNeutral({ yawDeg: 0, pitchDeg: 0 });
    h.still(1, 0, 0);
    expect(near(lastAim(h.samples), CENTRE, 1e-6)).toBe(true);
  });
});

describe('Held and Reanchor during fine mode', () => {
  // Validates: TASK required behaviour 3 ("Held (lock) and Reanchor behave as today; entering Held during fine mode and
  //            releasing must keep fine mode coherent"); REPORT section 6 item 2 "Held + Reanchor" and "Exit while Held".
  const dYaw = 3;
  const dPitch = -1.5;

  /** Fine mode at gain g, head at yaw 4 -> C1; Held at C1; head wanders to P2 = (9, 1). */
  function heldAt(g: number) {
    const h = harness({ drawGain: g });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(4, 0);
    h.pipeline.setLock({ kind: 'held', position: { ...C1 } });
    const from = h.samples.length;
    const P2 = { yaw: 9, pitch: 1 };
    h.still(SETTLE_FRAMES, P2.yaw, P2.pitch);
    return { h, C0, C1, P2, heldSamples: h.samples.slice(from) };
  }

  it.each([0.35, 0.5])('gain %s: while Held the cursor stays at C1 whatever the head does', (g) => {
    const { C1, heldSamples } = heldAt(g);
    expect(heldSamples.length).toBeGreaterThan(0);
    for (const s of heldSamples) expect(s.aim).toEqual(C1);
  });

  it.each([0.35, 0.5])('gain %s: Reanchor resumes at C1 and the next head turn moves at gain x normal relative to C1', (g) => {
    const { h, C1, P2 } = heldAt(g);
    h.pipeline.setLock({ kind: 'reanchor', position: { ...C1 } });
    h.still(2 * SEC, P2.yaw, P2.pitch);
    expect(h.locks.map((e) => e.event)).toEqual(['reanchored']);
    expect(h.locks[0]!.position).toEqual(C1);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
    const n = h.locks[0]!.neutral;
    expect(n).toBeDefined();
    // the shifted neutral maps the resting pose to the held point at 1.0x (so eye gestures follow it)
    expect(near(mapPose(P2.yaw, P2.pitch, n!), C1, TOL)).toBe(true);
    const C3 = h.settleAt(P2.yaw + dYaw, P2.pitch + dPitch);
    expect(Math.abs(C3.x - (C1.x + g * dYaw * PX_PER_DEG_X))).toBeLessThan(TOL);
    expect(Math.abs(C3.y - (C1.y - g * dPitch * PX_PER_DEG_Y))).toBeLessThan(TOL);
  });

  it('after the reanchor, leaving fine mode keeps the cursor still and resumes 1.0x', () => {
    const { h, C1, P2 } = heldAt(0.5);
    h.pipeline.setLock({ kind: 'reanchor', position: { ...C1 } });
    h.still(2 * SEC, P2.yaw, P2.pitch);
    const C3 = h.settleAt(P2.yaw + dYaw, P2.pitch);
    h.setFine(false);
    h.still(SEC, P2.yaw + dYaw, P2.pitch);
    expect(near(lastAim(h.samples), C3, 1e-6)).toBe(true);
    const C4 = h.settleAt(P2.yaw + 2 * dYaw, P2.pitch);
    expect(Math.abs(C4.x - (C3.x + dYaw * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
  });

  it('exit while Held: the cursor stays at C1; a later Reanchor resumes at C1 with the normal 1.0x gain', () => {
    const { h, C1, P2 } = heldAt(0.5);
    h.setFine(false);
    expect(h.neutrals).toEqual([]); // no neutral shift while Held: the head pose does not map to the held cursor
    h.still(SEC, P2.yaw, P2.pitch);
    expect(lastAim(h.samples)).toEqual(C1);
    h.pipeline.setLock({ kind: 'reanchor', position: { ...C1 } });
    h.still(2 * SEC, P2.yaw, P2.pitch);
    expect(h.locks.map((e) => e.event)).toEqual(['reanchored']);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
    const C3 = h.settleAt(P2.yaw + dYaw, P2.pitch + dPitch);
    expect(Math.abs(C3.x - (C1.x + dYaw * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
    expect(Math.abs(C3.y - (C1.y - dPitch * PX_PER_DEG_Y))).toBeLessThan(TOL_NORMAL);
  });

  it('exit while a Reanchor is pending: no jump, and the reanchor still completes at C1 with 1.0x afterwards', () => {
    const { h, C1, P2 } = heldAt(0.5);
    h.pipeline.setLock({ kind: 'reanchor', position: { ...C1 } });
    h.still(3, P2.yaw + 4, P2.pitch); // head still moving: not yet reanchored
    h.setFine(false);
    expect(lastAim(h.samples)).toEqual(C1);
    h.still(2 * SEC, P2.yaw + 4, P2.pitch);
    expect(h.locks.map((e) => e.event)).toEqual(['reanchored']);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
    const C3 = h.settleAt(P2.yaw + 4 + dYaw, P2.pitch);
    expect(Math.abs(C3.x - (C1.x + dYaw * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
  });

  it('entering fine mode while Held, then Reanchor: motion after the reanchor is scaled relative to the held point', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.pipeline.setLock({ kind: 'held', position: { ...C0 } });
    h.setFine(true, C0);
    h.still(SETTLE_FRAMES, 7, 0);
    expect(lastAim(h.samples)).toEqual(C0);
    h.pipeline.setLock({ kind: 'reanchor', position: { ...C0 } });
    h.still(2 * SEC, 7, 0);
    expect(h.locks.map((e) => e.event)).toEqual(['reanchored']);
    const C1 = h.settleAt(7 + dYaw, 0);
    expect(Math.abs(C1.x - (C0.x + 0.5 * dYaw * PX_PER_DEG_X))).toBeLessThan(TOL);
  });

  it('setDrawGain while Held takes effect at the reanchor (0.5 -> 0.35, and -> 1.0 disables scaling)', () => {
    for (const [next, scale] of [[0.35, 0.35], [1.0, 1.0]] as const) {
      const { h, C1, P2 } = heldAt(0.5);
      h.setGain(next);
      expect(lastAim(h.samples)).toEqual(C1); // still held, nothing moved
      h.pipeline.setLock({ kind: 'reanchor', position: { ...C1 } });
      h.still(2 * SEC, P2.yaw, P2.pitch);
      const C3 = h.settleAt(P2.yaw + dYaw, P2.pitch);
      expect(Math.abs(C3.x - (C1.x + scale * dYaw * PX_PER_DEG_X))).toBeLessThan(scale === 1 ? TOL_NORMAL : TOL);
    }
  });
});

describe('setNeutral (Căn giữa) resets the mapping', () => {
  // Validates: TASK required behaviour 2 (Recentre resets the drift); REPORT section 3 "Reset" and section 6 item 2.
  it('with fine mode off, the straight-ahead pose maps to (width/2, 10/24 height) right after setNeutral', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    for (let i = 0; i < 2; i++) {
      h.setFine(true, C0);
      h.settleAt(5 + i, 1);
      h.setFine(false);
    }
    expect(h.neutrals.length).toBe(2);
    h.pipeline.setNeutral({ yawDeg: 3, pitchDeg: 0.5 }); // the user's measured straight-ahead pose
    h.still(2, 3, 0.5);
    const a = lastAim(h.samples);
    expect(a.x).toBeCloseTo(W / 2, 6);
    expect(a.y).toBeCloseTo((10 / 24) * HT, 6);
    const C1 = h.settleAt(3 + 4, 0.5);
    expect(Math.abs(C1.x - (W / 2 + 4 * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL); // normal 1.0x
  });

  it('with fine mode active, setNeutral drops the old anchor: the first frame maps absolutely, later motion is scaled again', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    h.settleAt(8, 2); // a long way from straight ahead, anchored on the old neutral
    h.pipeline.setNeutral({ yawDeg: 8, pitchDeg: 2 });
    h.still(1, 8, 2);
    expect(near(lastAim(h.samples), CENTRE, 1e-6)).toBe(true); // no stale anchor offset
    const C1 = h.settleAt(8 + 6, 2);
    expect(Math.abs(C1.x - (CENTRE.x + 0.5 * 6 * PX_PER_DEG_X))).toBeLessThan(TOL);
    h.setFine(false); // and leaving still works without a jump
    h.still(SEC, 14, 2);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
  });
});

describe('setDrawGain mid-stroke', () => {
  // Validates: TASK required behaviour 4 (the setting can change) coherent with 1/2; REPORT section 1 "Mid-stroke preset
  //            switch (setDrawGain)" and section 6 item 2 "setDrawGain mid-stroke".
  it.each([
    [0.5, 0.35],
    [0.35, 0.5],
    [0.5, 1.0],
    [0.35, 1.0],
    [1.0, 0.5],
    [1.0, 0.35],
  ] as const)('gain %s -> %s during fine mode: no jump, and the next turn uses the new gain', (from, to) => {
    const h = harness({ drawGain: from });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(4, 0);
    h.setGain(to);
    h.still(SEC, 4, 0);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
    const C2 = h.settleAt(4 + 5, -1);
    const tol = to === 1 ? TOL_NORMAL : TOL;
    expect(Math.abs(C2.x - (C1.x + to * 5 * PX_PER_DEG_X))).toBeLessThan(tol);
    expect(Math.abs(C2.y - (C1.y + to * 1 * PX_PER_DEG_Y))).toBeLessThan(tol);
  });

  it('switching to 1.0 mid-stroke re-anchors at the current cursor (v10): no jump, no neutral call, 1.0x afterwards, and 1.0 -> g also re-anchors', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(0, 0);
    h.setFine(true, C0);
    const C1 = h.settleAt(6, 0);
    h.setGain(1);
    expect(h.neutrals).toHaveLength(0);
    h.still(SEC, 6, 0);
    expect(near(lastAim(h.samples), C1, 1e-6)).toBe(true);
    const C2 = h.settleAt(6 + 2, 0);
    expect(Math.abs(C2.x - (C1.x + 2 * PX_PER_DEG_X))).toBeLessThan(TOL_NORMAL);
    h.setGain(0.35);
    expect(h.neutrals).toHaveLength(0);
    h.still(SEC, 8, 0);
    expect(near(lastAim(h.samples), C2, 1e-6)).toBe(true);
    h.setFine(false); // the only neutral shift happens on exit
    expect(h.neutrals).toHaveLength(1);
  });

  it('changing the gain with fine mode off does not move the cursor', () => {
    const h = harness({ drawGain: 0.5 });
    const C0 = h.settleAt(3, 0);
    h.setGain(0.35);
    h.setGain(1);
    h.setGain(0.5);
    h.still(SEC, 3, 0);
    expect(near(lastAim(h.samples), C0, 1e-6)).toBe(true);
    expect(h.neutrals).toEqual([]);
  });
});

describe('model property: no cursor jump on any enter / exit / gain change at a settled head', () => {
  // Validates: TASK required behaviour 1, 2 (no jump on entry or exit) over arbitrary operation sequences, and 3 (the
  //            operations are mixed with a Held/Reanchor cycle). Jump = displayed point moves when the head does not.
  type Op =
    | { kind: 'enter' }
    | { kind: 'exit' }
    | { kind: 'gain'; value: number };
  const op = fc.oneof(
    fc.constant<Op>({ kind: 'enter' }),
    fc.constant<Op>({ kind: 'exit' }),
    fc.constantFrom(...PRESETS).map<Op>((value) => ({ kind: 'gain', value })),
  );
  const step = fc.record({
    yaw: fc.double({ min: -10, max: 10, noNaN: true }),
    pitch: fc.double({ min: -5, max: 5, noNaN: true }),
    op,
  });

  it('after each operation the displayed point is unchanged while the head stays put', () => {
    fc.assert(fc.property(fc.array(step, { minLength: 1, maxLength: 8 }), fc.constantFrom(0.35, 0.5), (steps, g) => {
      const h = harness({ drawGain: g });
      h.settleAt(0, 0);
      for (const s of steps) {
        const before = h.settleAt(s.yaw, s.pitch);
        if (s.op.kind === 'enter') h.setFine(true);
        else if (s.op.kind === 'exit') h.setFine(false);
        else if (s.op.kind === 'gain') h.setGain(s.op.value);
        h.still(3, s.yaw, s.pitch);
        const after = lastAim(h.samples);
        expect(near(after, before, 1e-3)).toBe(true);
      }
    }), { ...FC, numRuns: 15 });
  });

  it('a Held then Reanchor cycle inside fine mode never moves the cursor except to hold it at the held point', () => {
    fc.assert(fc.property(
      fc.double({ min: -6, max: 6, noNaN: true }),
      fc.double({ min: -6, max: 6, noNaN: true }),
      fc.constantFrom(0.35, 0.5),
      (yawA, yawB, g) => {
        const h = harness({ drawGain: g });
        const C0 = h.settleAt(0, 0);
        h.setFine(true, C0);
        const held = h.settleAt(yawA, 0);
        h.pipeline.setLock({ kind: 'held', position: { ...held } });
        h.still(SETTLE_FRAMES, yawB, 0);
        h.pipeline.setLock({ kind: 'reanchor', position: { ...held } });
        h.still(2 * SEC, yawB, 0);
        expect(h.locks.map((e) => e.event)).toEqual(['reanchored']);
        for (const s of h.samples.slice(-SEC)) expect(near(s.aim!, held, 1e-6)).toBe(true);
      },
    ), { ...FC, numRuns: 15 });
  });
});
