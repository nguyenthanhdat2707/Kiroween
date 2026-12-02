// v8-K1 [test] - control magnet (magnetSnap) and dock magnification (dockScale).
// Validates: layout/index.ts header (owner 2026-12-02, "hut"): a control pulls the cursor from CONTROL_PULL_PX = 56 px outside
//            its edge; within CONTROL_LOCK_PX = 14 px of the edge (or inside) the cursor sits exactly on the control's
//            centre; between 14 and 56 px a smooth blend toward the centre; beyond 56 px the point is untouched; the canvas
//            target never pulls; the preview point snaps within magnetPx (never above the 24 px tunable maximum); the pull
//            is measured from the hit area when a control has one (R7.3, debate v5 hit areas).
//            ui/screens.ts dockScale (owner 2026-12-02): scale 1 with no cursor or beyond reach = 1.5 * max(width, height),
//            1.3 with the cursor on the control's centre, never increasing with the distance from the centre.
// Interface source: apps/web/src/layout/index.ts (magnetSnap, CONTROL_LOCK_PX, CONTROL_PULL_PX) and
//            apps/web/src/ui/screens.ts (dockScale). Seeds: fast-check seed 42.
// dockScale lives in the DOM-heavy ui/screens.ts, so it is imported dynamically: if that module cannot load in the
// vitest 'node' environment the dockScale tests FAIL with the import error instead of being skipped silently.

import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import { CONTROL_LOCK_PX, CONTROL_PULL_PX, magnetSnap } from '../../src/layout/index.ts';
import type { Rect, TargetRect } from '../../src/model/index.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const MAGNET_MAX = 24;

const BUTTON: Rect = { x: 200, y: 200, width: 80, height: 60 };
const CENTRE: Point = { x: 240, y: 230 };
const control = (id: `control:${string}`, rect: Rect, hit?: Rect): TargetRect => (hit === undefined ? { id, rect } : { id, rect, hit });
const BTN = control('control:btn', BUTTON);
const CANVAS: TargetRect = { id: 'canvas', rect: { x: 0, y: 0, width: 1366, height: 768 } };

/** A point `gap` px to the left of the button's left edge, level with its centre. */
const leftOf = (gap: number): Point => ({ x: BUTTON.x - gap, y: CENTRE.y });
/** Fraction of the way from `p` to the centre that the snapped point moved (1 = on the centre, 0 = untouched). */
const pull = (p: Point, out: Point): number => (out.x - p.x) / (CENTRE.x - p.x);

describe('magnetSnap: constants (layout/index.ts)', () => {
  // Validates: the owner-stated reach of the pull
  it('locks within 14 px and pulls from 56 px', () => {
    expect(CONTROL_LOCK_PX).toBe(14);
    expect(CONTROL_PULL_PX).toBe(56);
  });
});

describe('magnetSnap: controls pull the cursor', () => {
  // Validates: inside a control -> centre
  it('a point inside the control snaps fully to its centre', () => {
    const out = magnetSnap({ x: 210, y: 205 }, [BTN], null, MAGNET_MAX);
    expect(out.x).toBeCloseTo(CENTRE.x, 9);
    expect(out.y).toBeCloseTo(CENTRE.y, 9);
  });

  // Validates: full snap within CONTROL_LOCK_PX of an edge (inclusive)
  it('within 14 px of an edge (including exactly 14) it snaps fully to the centre', () => {
    for (const gap of [1, 7, 13, CONTROL_LOCK_PX]) {
      const out = magnetSnap(leftOf(gap), [BTN], null, MAGNET_MAX);
      expect(out.x).toBeCloseTo(CENTRE.x, 9);
      expect(out.y).toBeCloseTo(CENTRE.y, 9);
    }
    const diag = magnetSnap({ x: BUTTON.x - 8, y: BUTTON.y - 8 }, [BTN], null, MAGNET_MAX); // corner gap = 11.3 px
    expect(diag.x).toBeCloseTo(CENTRE.x, 9);
    expect(diag.y).toBeCloseTo(CENTRE.y, 9);
  });

  // Validates: smooth blend between 14 and 56 px
  it('between 14 and 56 px the point moves part of the way toward the centre', () => {
    const p = leftOf(35);
    const out = magnetSnap(p, [BTN], null, MAGNET_MAX);
    const w = pull(p, out);
    expect(w).toBeGreaterThan(0);
    expect(w).toBeLessThan(1);
    expect(out.y).toBeCloseTo(CENTRE.y, 9); // moves along the line to the centre
    expect(out.x).toBeGreaterThan(p.x);
    expect(out.x).toBeLessThan(CENTRE.x);
  });

  // Validates: "smooth" - the pull never grows with the distance, stays within [0, 1], and has no jump at either end
  it('property: pull weight is within [0, 1], never increases with the gap, and is continuous at 14 and 56 px', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 80, noNaN: true }), fc.double({ min: 0, max: 80, noNaN: true }),
        (a, b) => {
          const [g1, g2] = a <= b ? [a, b] : [b, a];
          const w1 = pull(leftOf(g1), magnetSnap(leftOf(g1), [BTN], null, MAGNET_MAX));
          const w2 = pull(leftOf(g2), magnetSnap(leftOf(g2), [BTN], null, MAGNET_MAX));
          expect(w1).toBeGreaterThanOrEqual(-1e-9);
          expect(w1).toBeLessThanOrEqual(1 + 1e-9);
          expect(w2).toBeGreaterThanOrEqual(-1e-9);
          expect(w2).toBeLessThanOrEqual(1 + 1e-9);
          expect(w2).toBeLessThanOrEqual(w1 + 1e-9);
        },
      ),
      FC,
    );
    const nearLock = pull(leftOf(CONTROL_LOCK_PX + 0.01), magnetSnap(leftOf(CONTROL_LOCK_PX + 0.01), [BTN], null, MAGNET_MAX));
    expect(nearLock).toBeGreaterThan(0.99);
    const nearPull = pull(leftOf(CONTROL_PULL_PX - 0.01), magnetSnap(leftOf(CONTROL_PULL_PX - 0.01), [BTN], null, MAGNET_MAX));
    expect(nearPull).toBeLessThan(0.01);
  });

  // Validates: untouched beyond 56 px
  it('beyond 56 px the point is returned untouched', () => {
    for (const gap of [CONTROL_PULL_PX + 0.5, 60, 100, 400]) {
      const p = leftOf(gap);
      expect(magnetSnap(p, [BTN], null, MAGNET_MAX)).toEqual(p);
    }
    const p = { x: 900, y: 600 };
    expect(magnetSnap(p, [BTN], null, MAGNET_MAX)).toEqual(p);
  });

  // Validates: nearest control wins when several are in range
  it('with two controls in range the nearer one pulls', () => {
    const left = control('control:left', { x: 100, y: 200, width: 40, height: 60 }); // centre (120, 230)
    const right = control('control:right', { x: 300, y: 200, width: 40, height: 60 }); // centre (320, 230)
    const out = magnetSnap({ x: 150, y: 230 }, [left, right], null, MAGNET_MAX); // 10 px from left, 150 from right
    expect(out.x).toBeCloseTo(120, 9);
    expect(out.y).toBeCloseTo(230, 9);
  });

  // Validates: pointing is measured from the hit area (R7.3 / debate v5) while the cursor lands on the drawn centre
  it('a control with a larger hit area pulls from that area and lands on the drawn rect centre', () => {
    const tall = control('control:tall', BUTTON, { x: 200, y: 200, width: 80, height: 400 }); // reaches down the stage
    const out = magnetSnap({ x: 240, y: 500 }, [tall], null, MAGNET_MAX); // 240 px below the drawn rect, inside the hit area
    expect(out.x).toBeCloseTo(CENTRE.x, 9);
    expect(out.y).toBeCloseTo(CENTRE.y, 9);
  });
});

describe('magnetSnap: canvas and preview point', () => {
  // Validates: "The free canvas keeps continuous coordinates (R13.5)"; the canvas target never pulls
  it('the canvas target is ignored: a point on the canvas far from every control is untouched', () => {
    const p = { x: 700, y: 400 };
    expect(magnetSnap(p, [CANVAS, BTN], null, MAGNET_MAX)).toEqual(p);
    expect(magnetSnap(p, [CANVAS], null, MAGNET_MAX)).toEqual(p);
  });

  // Validates: the preview point snaps within 24 px
  it('the preview point captures a pointer within 24 px and returns its exact position', () => {
    const preview: Point = { x: 500, y: 400 };
    const near = magnetSnap({ x: 510, y: 410 }, [CANVAS], preview, MAGNET_MAX); // 14.1 px away
    expect(near).toEqual(preview);
    const edge = magnetSnap({ x: 500 + MAGNET_MAX, y: 400 }, [CANVAS], preview, MAGNET_MAX); // exactly 24 px
    expect(edge).toEqual(preview);
  });

  // Validates: beyond 24 px the preview point does not capture
  it('the preview point does not capture a pointer farther than 24 px', () => {
    const preview: Point = { x: 500, y: 400 };
    const p = { x: 525, y: 400 };
    expect(magnetSnap(p, [CANVAS], preview, MAGNET_MAX)).toEqual(p);
  });

  // Validates: "never above the MAGNET_PX tunable maximum, 24 px" even if a larger value is passed
  it('a larger magnetPx is clamped to 24 px', () => {
    const preview: Point = { x: 500, y: 400 };
    const p = { x: 530, y: 400 }; // 30 px away
    expect(magnetSnap(p, [CANVAS], preview, 100)).toEqual(p);
  });

  // Validates: property - a pointer within reach of the preview point always gets exactly the preview point
  it('property: any pointer within 24 px of the preview point snaps to it, any pointer beyond 24 px does not', () => {
    const preview: Point = { x: 500, y: 400 };
    fc.assert(
      fc.property(fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }), fc.double({ min: 0, max: 60, noNaN: true }), (angle, r) => {
        const p = { x: preview.x + r * Math.cos(angle), y: preview.y + r * Math.sin(angle) };
        const dist = Math.hypot(p.x - preview.x, p.y - preview.y);
        const out = magnetSnap(p, [CANVAS], preview, MAGNET_MAX);
        if (dist <= MAGNET_MAX) expect(out).toEqual(preview);
        else expect(out).toEqual(p);
      }),
      FC,
    );
  });
});

describe('dockScale (ui/screens.ts)', () => {
  let dockScale: (r: Rect, cursor: Point | null) => number;
  beforeAll(async () => {
    ({ dockScale } = await import('../../src/ui/screens.ts'));
  });

  const R: Rect = { x: 300, y: 100, width: 100, height: 40 }; // centre (350, 120), reach = 1.5 * 100 = 150
  const C: Point = { x: 350, y: 120 };

  // Validates: no cursor -> unscaled
  it('is 1 when there is no cursor', () => {
    expect(dockScale(R, null)).toBe(1);
  });

  // Validates: 1 far away
  it('is 1 at and beyond 1.5 x the longer side from the centre', () => {
    expect(dockScale(R, { x: C.x + 150, y: C.y })).toBe(1);
    expect(dockScale(R, { x: C.x - 400, y: C.y })).toBe(1);
    expect(dockScale(R, { x: C.x, y: C.y + 151 })).toBe(1);
  });

  // Validates: 1.3 on the centre
  it('is 1.3 with the cursor on the centre', () => {
    expect(dockScale(R, C)).toBeCloseTo(1.3, 9);
  });

  // Validates: monotone decreasing with distance, always within [1, 1.3]
  it('property: scale is within [1, 1.3] and never increases as the cursor moves away from the centre', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 300, noNaN: true }), fc.double({ min: 0, max: 300, noNaN: true }),
        fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
        (a, b, angle) => {
          const [d1, d2] = a <= b ? [a, b] : [b, a];
          const at = (d: number): number => dockScale(R, { x: C.x + d * Math.cos(angle), y: C.y + d * Math.sin(angle) });
          const s1 = at(d1);
          const s2 = at(d2);
          expect(s1).toBeGreaterThanOrEqual(1);
          expect(s1).toBeLessThanOrEqual(1.3 + 1e-9);
          expect(s2).toBeGreaterThanOrEqual(1);
          expect(s2).toBeLessThanOrEqual(s1 + 1e-9);
        },
      ),
      FC,
    );
  });

  // Validates: strictly smaller in the neighbours than on the target itself
  it('a neighbour 60 px away scales less than the control under the cursor but more than 1', () => {
    const near = dockScale(R, { x: C.x + 60, y: C.y });
    expect(near).toBeGreaterThan(1);
    expect(near).toBeLessThan(dockScale(R, C));
  });
});
