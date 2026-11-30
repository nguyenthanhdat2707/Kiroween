// v4-T7 [test] - runtime pipeline cursor lock (setLock, sinks.lock, setNeutral clearing the offset).
// Validates: debate v4 verdict 2 (docs/spec-debate/v4/TOM-TAT.md): "giữ" freezes the cursor at the held point while the
//            head moves; after "thả" the pipeline waits for a still head (REANCHOR_STABLE_MS) and continues from the held
//            point without a jump; a head that never settles times out (REANCHOR_TIMEOUT_MS) back to Held; Recentre
//            (setNeutral) clears the offset.
// Interface source: apps/web/src/pipeline/types.ts (RuntimePipeline.setLock, PipelineSinks.lock), pipeline.ts lockAim.
// Harness: like pipeline.test.ts, face frames only, identity projector so `aim` is observable. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs, Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { PointerSample } from '@vj/fusion';
import type { LayoutSnapshot } from '../../src/model/index.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const H = CONSTANTS.head;
const ms = (n: number): MonoMs => n as MonoMs;
const STEP = 33;
const W = 1366;
const HT = 768;

const LAYOUT: LayoutSnapshot = {
  revision: 1,
  bounds: { width: W, height: HT },
  targets: [{ id: 'canvas', rect: { x: 0, y: 0, width: W, height: HT } }],
  blockers: [],
  canvas: { x: 0, y: 0, width: W, height: HT },
  previewSnap: null,
};

/** Head pose to the unfiltered, unclamped stage point (headParams defaults: yaw range 22 deg, pitch 10 up / 14 down). */
const project = (yaw: number, pitch: number): Point => ({
  x: W * (0.5 + yaw / (2 * 22)),
  y: HT * ((10 - pitch) / 24),
});

interface LockEvent { event: 'reanchored' | 'reanchor-timeout'; position: Point; tMs: number }

function harness() {
  const samples: PointerSample[] = [];
  const locks: LockEvent[] = [];
  let t = 0;
  const pipeline = createRuntimePipeline(
    { now: () => ms(t), timeOfSample: (k: number) => ms(k / 16) },
    {
      pointer: (p) => samples.push(p),
      lock: (event, position, tMs) => locks.push({ event, position, tMs }),
    },
    { layout: LAYOUT, context: 1, generation: 1, project: (aim) => ({ position: aim, targetId: null }) },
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
  /** Feeds `n` identical frames. */
  const still = (n: number, yaw: number, pitch = 0): void => { for (let i = 0; i < n; i++) face(yaw, pitch); };
  return { pipeline, samples, locks, face, still, now: () => t };
}

const lastAim = (samples: readonly PointerSample[]): Point => samples[samples.length - 1]!.aim!;
const SEC = Math.ceil(1000 / STEP);

describe('Held: the displayed point does not move with the head', () => {
  // Validates: debate v4 verdict 2, "giữ" locks the cursor; pipeline.setLock('held')
  it('P-lock-held: for any head motion every aim equals the held point', () => {
    fc.assert(fc.property(
      fc.array(fc.record({ yaw: fc.double({ min: -30, max: 30, noNaN: true }), pitch: fc.double({ min: -20, max: 20, noNaN: true }) }),
        { minLength: 1, maxLength: 60 }),
      fc.record({ x: fc.integer({ min: 0, max: W }), y: fc.integer({ min: 0, max: HT }) }),
      (head, held) => {
        const h = harness();
        h.still(10, 0);
        h.pipeline.setLock({ kind: 'held', position: held });
        const from = h.samples.length;
        for (const p of head) h.face(p.yaw, p.pitch);
        const after = h.samples.slice(from);
        expect(after).toHaveLength(head.length);
        for (const s of after) {
          expect(s.aim).toEqual(held);
          expect(s.position).toEqual(held);
        }
        expect(h.locks).toEqual([]); // Held never reports a lock event
      },
    ), FC);
  });

  it('unit: before the lock the aim follows the head, while held it stays at the held point', () => {
    const h = harness();
    h.still(SEC, 10);
    const before = lastAim(h.samples);
    expect(before.x).toBeGreaterThan(900); // head turned right of centre
    h.pipeline.setLock({ kind: 'held', position: { x: 300, y: 200 } });
    for (let yaw = 10; yaw >= -15; yaw -= 1) h.face(yaw);
    expect(lastAim(h.samples)).toEqual({ x: 300, y: 200 });
  });

  it("setLock('tracking') resumes immediately from the head", () => {
    const h = harness();
    h.still(SEC, 0);
    h.pipeline.setLock({ kind: 'held', position: { x: 300, y: 200 } });
    h.still(SEC, 5);
    h.pipeline.setLock({ kind: 'tracking' });
    h.still(2 * SEC, 5);
    const a = lastAim(h.samples);
    const p = project(5, 0);
    expect(Math.abs(a.x - p.x)).toBeLessThan(6);
    expect(Math.abs(a.y - p.y)).toBeLessThan(6);
  });
});

describe('Reanchor: wait for a still head, then continue from the held point', () => {
  // Validates: debate v4 verdict 2, "thả" waits for a still head and resumes from the locked point without a jump.
  const HELD: Point = { x: 300, y: 200 };

  /** Head still at `yaw`, Held at HELD, then Reanchor requested; returns the harness and the time of the first reanchor frame. */
  function toReanchor(yaw = 10) {
    const h = harness();
    h.still(SEC, 0);
    h.pipeline.setLock({ kind: 'held', position: HELD });
    h.still(2 * SEC, yaw); // head moves to its new rest pose and settles while held
    h.pipeline.setLock({ kind: 'reanchor', position: HELD });
    const startMs = h.now() + STEP; // first frame after the request
    return { h, startMs };
  }

  it('reports "reanchored" at the held point once the head has been still for REANCHOR_STABLE_MS, then no more events', () => {
    const { h, startMs } = toReanchor();
    expect(h.locks).toEqual([]);
    h.still(2 * SEC, 10);
    expect(h.locks).toHaveLength(1);
    const e = h.locks[0]!;
    expect(e.event).toBe('reanchored');
    expect(e.position).toEqual(HELD);
    expect(e.tMs).toBeGreaterThanOrEqual(startMs + H.REANCHOR_STABLE_MS);
    expect(e.tMs).toBeLessThan(startMs + H.REANCHOR_STABLE_MS + 2 * STEP);
  });

  it('no jump: while reanchoring and after "reanchored" the displayed point stays at the held point', () => {
    const { h } = toReanchor();
    const from = h.samples.length;
    h.still(2 * SEC, 10);
    for (const s of h.samples.slice(from)) {
      expect(Math.abs(s.aim!.x - HELD.x)).toBeLessThan(1e-6);
      expect(Math.abs(s.aim!.y - HELD.y)).toBeLessThan(1e-6);
    }
  });

  it('after reanchoring the aims move relative to the held point (offset = held - head aim)', () => {
    const { h } = toReanchor(10);
    h.still(SEC, 10);
    expect(h.locks).toHaveLength(1);
    // Turn the head 2 degrees right and rest: the cursor moves by the head's own displacement from HELD.
    h.still(3 * SEC, 12);
    const a = lastAim(h.samples);
    const dx = project(12, 0).x - project(10, 0).x; // about 62 px
    expect(Math.abs(a.x - (HELD.x + dx))).toBeLessThan(6);
    expect(Math.abs(a.y - HELD.y)).toBeLessThan(6);
    // and it is nowhere near the absolute mapping of the head
    expect(Math.abs(a.x - project(12, 0).x)).toBeGreaterThan(300);
  });

  it('P-lock-reanchor-moving: a head that keeps moving never reanchors and times out to Held after REANCHOR_TIMEOUT_MS', () => {
    fc.assert(fc.property(fc.double({ min: 4, max: 9, noNaN: true }), (amp) => {
      const { h, startMs } = toReanchor(0);
      const frames = Math.ceil(H.REANCHOR_TIMEOUT_MS / STEP) + 20;
      // 0.5 rad per frame: peak speed amp * 0.5 / 0.033 s >= 60 deg/s, far above the settle exit speed (5 deg/s)
      for (let i = 0; i < frames; i++) h.face(amp * Math.sin(i * 0.5));
      expect(h.locks.map((e) => e.event)).toEqual(['reanchor-timeout']);
      const e = h.locks[0]!;
      expect(e.position).toEqual(HELD);
      expect(e.tMs).toBeGreaterThanOrEqual(startMs + H.REANCHOR_TIMEOUT_MS);
      expect(e.tMs).toBeLessThan(startMs + H.REANCHOR_TIMEOUT_MS + 2 * STEP);
      // back to Held: still pinned at the held point
      expect(lastAim(h.samples)).toEqual(HELD);
    }), { ...FC, numRuns: 10 });
  });

  it('no reanchor event is produced before the head is still (500 ms of motion, then still)', () => {
    const { h, startMs } = toReanchor(0);
    for (let i = 0; i < 15; i++) h.face(6 * Math.sin(i * 0.5));
    expect(h.locks).toEqual([]);
    h.still(2 * SEC, 4);
    expect(h.locks).toHaveLength(1);
    expect(h.locks[0]!.event).toBe('reanchored');
    expect(h.locks[0]!.tMs).toBeGreaterThanOrEqual(startMs + 15 * STEP + H.REANCHOR_STABLE_MS);
  });
});

describe('setNeutral (Recentre) clears the offset', () => {
  // Validates: debate v4 verdict 2, "Căn giữa (Recentre) xóa độ lệch còn lại"
  it('after a reanchor the cursor is offset from the head; setNeutral makes the head map absolutely again', () => {
    const h = harness();
    h.still(SEC, 0);
    h.pipeline.setLock({ kind: 'held', position: { x: 300, y: 200 } });
    h.still(2 * SEC, 10);
    h.pipeline.setLock({ kind: 'reanchor', position: { x: 300, y: 200 } });
    h.still(2 * SEC, 10);
    expect(h.locks.map((e) => e.event)).toEqual(['reanchored']);
    expect(Math.abs(lastAim(h.samples).x - 300)).toBeLessThan(1e-6); // offset in effect (control)

    h.pipeline.setNeutral({ yawDeg: 10, pitchDeg: 0 }); // Recentre with the head at yaw 10
    h.still(SEC, 10);
    const a = lastAim(h.samples);
    expect(a.x).toBeCloseTo(W / 2, 6);
    expect(a.y).toBeCloseTo(project(0, 0).y, 6);
  });

  it('setNeutral without a reanchor keeps the absolute mapping (offset already zero)', () => {
    const h = harness();
    h.still(SEC, 5);
    h.pipeline.setNeutral({ yawDeg: 5, pitchDeg: 0 });
    h.still(SEC, 5);
    expect(lastAim(h.samples).x).toBeCloseTo(W / 2, 6);
  });
});
