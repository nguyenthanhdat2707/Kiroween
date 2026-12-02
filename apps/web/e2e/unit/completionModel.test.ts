// v7 [test] - stroke completion, pure model (draw/model/assist.ts): fitPartialStroke, validateCandidateSnapshot, stepCandidate.
// Validates docs/spec-debate/v7/DECISION-v7.md section 4 ("Stroke prediction and completion"):
//   V7-4.circle    partial circle: sweep >= 270 deg, ellipse sweep >= 300 deg, monotonic winding, no repeated traversal,
//                  prefer circle unless the ellipse residual improves >= 25 %
//   V7-4.rect      rectangle/square: three complete sides + >= 10 % of the fourth, rotation within 15 deg; no L/U/open
//                  triangle/C-arc/S/spiral/wave guessing
//   V7-4.entry     entry normalised RMS <= 0.025 (line 0.012), max residual <= 0.07; retention max <= 0.09; geometry outside
//                  the 2 px inset is rejected, never clipped; boundary contact disqualifies; recognise first, snap second,
//                  abandon an invalid snap (docs/build/v7/REPORT-completion-grid.md sections 1 and 5 items 1-4)
//   V7-4.stability 200 ms same family and landmark drift <= 0.1 grid cell; switching needs >= 25 % better for 200 ms;
//                  frozen displayed geometry; contradiction clears immediately; advances on event time only
// Interface source: apps/web/src/draw/model/assist.ts (fitPartialStroke, validateCandidateSnapshot, stepCandidate,
//   EMPTY_CANDIDATE), model/guideConstants.ts (GUIDES) and model/index.ts (StrokeCandidate, CandidateState).
// Every stroke is synthetic. Noise comes from a seeded generator (mulberry32) and every fast-check property uses seed 20261201.
// Thresholds are pinned on both sides with a margin larger than the sampling/float error (never exactly on the edge):
// the fitter resamples to 96 points, so a continuous threshold such as "10 % of the fourth side" is quantised by about one
// sample spacing (measured: 0.098-0.110 across rectangle shapes); we therefore pin 9.5 % (null) and 11.5 % (accepted).
// The session-flow half of the v7 test list (core/session.ts) is another file; Playwright items are in the report only.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import type { CandidateState, DrawOperation, StrokeCandidate } from '../../src/model/index.ts';
import { GUIDES } from '../../src/model/guideConstants.ts';
import {
  EMPTY_CANDIDATE, fitPartialStroke, stepCandidate, validateCandidateSnapshot,
  type CompletionOptions,
} from '../../src/draw/model/assist.ts';

const FC = { numRuns: 25, seed: 20261201 } as const;
const W = 800; const H = 600;
const BOUNDS: CompletionOptions = { width: W, height: H };
const SPACING = 0.5 * 96 / 2.54;

// ---- deterministic fixtures ------------------------------------------------------------------------

const P = (x: number, y: number): Point => ({ x, y });
const free = (points: readonly Point[], colour = '#7C3AED', widthPx = 8): DrawOperation => ({
  tool: 'Free', a: points[0]!, b: points[points.length - 1]!, points, colour, widthPx,
});
/** mulberry32: a seeded uniform [0, 1) generator, so every "random" stroke is reproducible. */
const rng = (seed: number): (() => number) => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
interface ArcOptions { seed?: number; noise?: number; uneven?: boolean; n?: number }
/** Elliptical arc starting at `startDeg`; negative `sweepDeg` runs counter-clockwise on screen. Noise is per-point, +-`noise` px. */
function arc(cx: number, cy: number, rx: number, ry: number, startDeg: number, sweepDeg: number, o: ArcOptions = {}): Point[] {
  const r = rng(o.seed ?? 1); const n = o.n ?? Math.max(30, Math.round(Math.abs(sweepDeg) / 3)); const noise = o.noise ?? 0;
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const u = o.uneven ? (i / n) ** 1.6 : i / n;
    const t = (startDeg + sweepDeg * u) * Math.PI / 180;
    out.push(P(cx + (rx + (r() * 2 - 1) * noise) * Math.cos(t), cy + (ry + (r() * 2 - 1) * noise) * Math.sin(t)));
  }
  return out;
}
/** Points along a polyline at about `step` px spacing, with +-`noise` px jitter. */
function walk(corners: readonly Point[], step = 4, noise = 0, seed = 7): Point[] {
  const r = rng(seed); const out: Point[] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    const a = corners[i]!; const b = corners[i + 1]!;
    const k = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      out.push(P(a.x + (b.x - a.x) * t + (r() * 2 - 1) * noise, a.y + (b.y - a.y) * t + (r() * 2 - 1) * noise));
    }
  }
  out.push({ ...corners[corners.length - 1]! });
  return out;
}
const rotate = (p: Point, deg: number, o: Point): Point => {
  const a = deg * Math.PI / 180; const c = Math.cos(a); const s = Math.sin(a);
  return P(o.x + (p.x - o.x) * c - (p.y - o.y) * s, o.y + (p.x - o.x) * s + (p.y - o.y) * c);
};
interface RectOptions { rot?: number; start?: number; cw?: boolean; noise?: number; seed?: number }
/** Three complete sides plus the fraction `f` (0..1) of the fourth, from corner `start`, tilted by `rot` degrees. */
function rectOpen(cx: number, cy: number, w: number, h: number, f: number, o: RectOptions = {}): Point[] {
  const corners = [P(cx - w / 2, cy - h / 2), P(cx + w / 2, cy - h / 2), P(cx + w / 2, cy + h / 2), P(cx - w / 2, cy + h / 2)];
  const ring = (o.cw ?? true) ? corners : [...corners].reverse(); const s = o.start ?? 0;
  const seq = [...ring.slice(s), ...ring.slice(0, s)];
  const last = seq[3]!; const first = seq[0]!;
  const end = P(last.x + (first.x - last.x) * f, last.y + (first.y - last.y) * f);
  const path = [seq[0]!, seq[1]!, seq[2]!, seq[3]!, ...(f > 0 ? [end] : [])].map((p) => rotate(p, o.rot ?? 0, P(cx, cy)));
  return walk(path, 4, o.noise ?? 0, o.seed ?? 7);
}
const fit = (points: readonly Point[], operations: readonly DrawOperation[] = [], options: CompletionOptions = BOUNDS): StrokeCandidate | null =>
  fitPartialStroke(free(points), operations, options);
const must = (c: StrokeCandidate | null): StrokeCandidate => {
  if (c === null) throw new Error('expected a completion candidate');
  return c;
};
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const deepFreeze = <T>(value: T): T => {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
};
const finiteCandidate = (c: StrokeCandidate): boolean => {
  const o = c.operation;
  const pts = [o.a, o.b, ...(o.vertices ?? []), ...(c.snap ? [c.snap.from, c.snap.to] : [])];
  return pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) && Number.isFinite(c.error) && Number.isFinite(c.size);
};
/** Distance from each true corner to the nearest fitted corner. */
const cornerGap = (vertices: readonly Point[], truth: readonly Point[]): number =>
  Math.max(...truth.map((t) => Math.min(...vertices.slice(0, -1).map((v) => dist(v, t)))));
const rectCorners = (cx: number, cy: number, w: number, h: number, rot: number): Point[] =>
  [P(cx - w / 2, cy - h / 2), P(cx + w / 2, cy - h / 2), P(cx + w / 2, cy + h / 2), P(cx - w / 2, cy + h / 2)]
    .map((p) => rotate(p, rot, P(cx, cy)));

/** Circle candidate, hand-built so residuals against it are exactly known. */
const CIRCLE_OP: DrawOperation = { tool: 'Circle', a: P(400, 300), b: P(480, 300), colour: '#000000', widthPx: 8 };
const CIRCLE_CAND: StrokeCandidate = { family: 'circle', operation: CIRCLE_OP, error: 0.001, size: 160 };
/** Circle of radius 80 (CW from 0 deg) with a smooth outward Gaussian bump of `d` px (sigma 8 deg) centred at 120 deg. */
function bumpedArc(d: number, sweep = 280): Point[] {
  const out: Point[] = [];
  for (let i = 0; i <= sweep; i++) {
    const g = d * Math.exp(-(((i - 120) / 8) ** 2)); const t = i * Math.PI / 180;
    out.push(P(400 + (80 + g) * Math.cos(t), 300 + (80 + g) * Math.sin(t)));
  }
  return out;
}

// ---- 1. partial circle / ellipse (V7-4.circle) -----------------------------------------------------

describe('fitPartialStroke: circle sweep boundary 270 deg (V7-4.circle)', () => {
  const START_DIR: readonly (readonly [number, 1 | -1])[] = [[0, 1], [0, -1], [37, 1], [37, -1], [250, 1], [250, -1]];

  for (const [start, dir] of START_DIR) {
    const label = `start ${start} deg, ${dir === 1 ? 'clockwise' : 'counter-clockwise'}`;
    it(`noise-free 269.9 deg is null and 270.1 deg is a Circle (${label}, uneven sampling)`, () => {
      expect(fit(arc(400, 300, 80, 80, start, 269.9 * dir, { uneven: true }))).toBeNull();
      const c = must(fit(arc(400, 300, 80, 80, start, 270.1 * dir, { uneven: true })));
      expect(c.family).toBe('circle');
      expect(c.operation.tool).toBe('Circle');
      expect(dist(c.operation.a, P(400, 300))).toBeLessThan(0.05);
      expect(dist(c.operation.a, c.operation.b)).toBeCloseTo(80, 1);
    });
    it(`hand-noisy (0.4 px) 269 deg is null and 271 deg is a Circle (${label})`, () => {
      expect(fit(arc(400, 300, 80, 80, start, 269 * dir, { noise: 0.4, seed: 3 }))).toBeNull();
      const c = must(fit(arc(400, 300, 80, 80, start, 271 * dir, { noise: 0.4, seed: 3 })));
      expect(c.operation.tool).toBe('Circle');
    });
  }

  it('the candidate takes the raw stroke colour and width and has no raw payload attached yet', () => {
    const c = must(fitPartialStroke(free(arc(400, 300, 80, 80, 0, 300, { noise: 0.3 }), '#16A34A', 12), [], BOUNDS));
    expect(c.operation).toMatchObject({ tool: 'Circle', colour: '#16A34A', widthPx: 12 });
    expect(c.operation.rawStroke).toBeUndefined();
    expect(c.size).toBeGreaterThan(150);
  });

  it('property: any hand-noisy arc of 200-269 deg is null and any of 271-359 deg is the true Circle (seed 20261201)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 359 }), fc.boolean(), fc.integer({ min: 1, max: 1e6 }), fc.integer({ min: 200, max: 269 }),
      fc.integer({ min: 271, max: 359 }), fc.integer({ min: 60, max: 120 }),
      (start, cw, seed, shortSweep, longSweep, r) => {
        const dir = cw ? 1 : -1;
        expect(fit(arc(400, 300, r, r, start, shortSweep * dir, { noise: 0.4, seed }))).toBeNull();
        const c = must(fit(arc(400, 300, r, r, start, longSweep * dir, { noise: 0.4, seed })));
        expect(c.operation.tool).toBe('Circle');
        expect(dist(c.operation.a, P(400, 300))).toBeLessThan(2);
        expect(Math.abs(dist(c.operation.a, c.operation.b) - r)).toBeLessThan(2);
      },
    ), FC);
  });
});

describe('fitPartialStroke: ellipse sweep boundary 300 deg and circle preference (V7-4.circle)', () => {
  for (const dir of [1, -1] as const) {
    const name = dir === 1 ? 'clockwise' : 'counter-clockwise';
    it(`noise-free 299.9 deg is null and 300.1 deg is an Ellipse with the true radii (100 x 60, ${name})`, () => {
      expect(fit(arc(400, 300, 100, 60, 20, 299.9 * dir))).toBeNull();
      const c = must(fit(arc(400, 300, 100, 60, 20, 300.1 * dir)));
      expect(c.family).toBe('ellipse');
      expect(c.operation.tool).toBe('Ellipse');
      expect(c.operation.b.x - c.operation.a.x).toBeCloseTo(100, 1);
      expect(c.operation.b.y - c.operation.a.y).toBeCloseTo(60, 1);
    });
    it(`hand-noisy 299 deg is null and 301 deg is an Ellipse (${name})`, () => {
      expect(fit(arc(400, 300, 100, 60, 20, 299 * dir, { noise: 0.4, seed: 3 }))).toBeNull();
      expect(must(fit(arc(400, 300, 100, 60, 20, 301 * dir, { noise: 0.4, seed: 3 }))).operation.tool).toBe('Ellipse');
    });
  }

  it('an ellipse-shaped arc between 270 and 299 deg is not completed as a circle either', () => {
    expect(fit(arc(400, 300, 100, 60, 20, 285, { noise: 0.3, seed: 2 }))).toBeNull();
  });

  it('a true circle of 300-350 deg stays a Circle: the ellipse improves the residual by less than 25 %', () => {
    for (const sweep of [300, 320, 350]) {
      const c = must(fit(arc(400, 300, 80, 80, 10, sweep, { noise: 0.4, seed: 5, n: 150 })));
      expect(c.family, `sweep ${sweep}`).toBe('circle');
    }
  });

  it('a slightly flattened loop (100 x 92) of 320 deg is an Ellipse (residual improves by >= 25 %) but at 270 deg only a Circle fits', () => {
    expect(must(fit(arc(400, 300, 100, 92, 10, 320, { noise: 0.3, seed: 5 }))).family).toBe('ellipse');
    const short = must(fit(arc(400, 300, 100, 92, 10, 270, { noise: 0.3, seed: 5 })));
    expect(short.family).toBe('circle');
    expect(short.error).toBeLessThanOrEqual(GUIDES.entryRms);
  });

  it('property: ellipse arcs of 220-299 deg are null and 301-359 deg are the true Ellipse (seed 20261201)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 359 }), fc.boolean(), fc.integer({ min: 1, max: 1e6 }), fc.integer({ min: 220, max: 299 }),
      fc.integer({ min: 301, max: 359 }), fc.integer({ min: 90, max: 120 }), fc.integer({ min: 45, max: 65 }),
      (start, cw, seed, shortSweep, longSweep, rx, ryPct) => {
        const dir = cw ? 1 : -1; const ry = rx * ryPct / 100;
        expect(fit(arc(400, 300, rx, ry, start, shortSweep * dir, { noise: 0.3, seed }))).toBeNull();
        const c = must(fit(arc(400, 300, rx, ry, start, longSweep * dir, { noise: 0.3, seed })));
        expect(c.operation.tool).toBe('Ellipse');
        expect(Math.abs(c.operation.b.x - c.operation.a.x - rx)).toBeLessThan(3);
        expect(Math.abs(c.operation.b.y - c.operation.a.y - ry)).toBeLessThan(3);
      },
    ), FC);
  });
});

describe('fitPartialStroke: repeated traversal and backtracking (V7-4.circle)', () => {
  it('one full turn (360 deg) is a Circle; 365, 400 and 720 deg (repeated traversal) are null', () => {
    expect(must(fit(arc(400, 300, 80, 80, 0, 360, { noise: 0.4, seed: 3 }))).operation.tool).toBe('Circle');
    for (const sweep of [365, 400, 720]) expect(fit(arc(400, 300, 80, 80, 0, sweep, { noise: 0.4, seed: 3 })), `${sweep}`).toBeNull();
  });

  it('a 1 deg backtrack (inside the 0.03 rad winding noise) still completes; a 5 or 8 deg backtrack is null', () => {
    const withBacktrack = (forward: number, back: number): Point[] =>
      [...arc(400, 300, 80, 80, 0, forward, { noise: 0.3, seed: 2 }), ...arc(400, 300, 80, 80, forward, -back, { noise: 0.3, seed: 4, n: 6 }).slice(1)];
    expect(must(fit(withBacktrack(300, 1))).operation.tool).toBe('Circle');
    expect(must(fit(withBacktrack(285, 1))).operation.tool).toBe('Circle');
    expect(fit(withBacktrack(300, 5))).toBeNull();
    expect(fit(withBacktrack(312, 8))).toBeNull();
    expect(fit(withBacktrack(285, 6))).toBeNull();
  });
});

// ---- 2. rectangle / square (V7-4.rect) -------------------------------------------------------------

describe('fitPartialStroke: three sides plus >= 10 % of the fourth (V7-4.rect)', () => {
  it('three full sides with 0 %, 5 % and 9.5 % of the fourth are null, including a stop exactly at the third corner', () => {
    for (const f of [0, 0.05, 0.095]) {
      expect(fit(rectOpen(400, 300, 200, 120, f, { noise: 0.3 })), `Rect f=${f}`).toBeNull();
      expect(fit(rectOpen(400, 300, 150, 150, f, { noise: 0.3 })), `Square f=${f}`).toBeNull();
    }
  });

  it('three full sides with 10.5 % (Rect) or 11.5 % (Square) of the fourth complete the shape', () => {
    const r = must(fit(rectOpen(400, 300, 200, 120, 0.105, { noise: 0.3 })));
    expect(r.family).toBe('rectangle');
    expect(r.operation.tool).toBe('Rect');
    expect(cornerGap(r.operation.vertices!, rectCorners(400, 300, 200, 120, 0))).toBeLessThan(3);
    const s = must(fit(rectOpen(400, 300, 150, 150, 0.115, { noise: 0.3 })));
    expect(s.operation.tool).toBe('Square');
    expect(cornerGap(s.operation.vertices!, rectCorners(400, 300, 150, 150, 0))).toBeLessThan(4);
  });

  it('the vertex list is closed (first vertex repeated) and a/b are opposite corners', () => {
    const c = must(fit(rectOpen(400, 300, 200, 120, 0.3, { noise: 0.3 })));
    const v = c.operation.vertices!;
    expect(v).toHaveLength(5);
    expect(v[4]).toEqual(v[0]);
    expect(c.operation.a).toEqual(v[0]);
    expect(c.operation.b).toEqual(v[2]);
  });

  it('property: 11.5-100 % of the fourth side, any start corner, winding and tilt within +-14 deg, completes to the true rectangle (seed 20261201)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 115, max: 1000 }), fc.integer({ min: -14, max: 14 }), fc.integer({ min: 0, max: 3 }), fc.boolean(),
      fc.integer({ min: 140, max: 260 }), fc.integer({ min: 50, max: 78 }), fc.integer({ min: 1, max: 1e6 }),
      (fPermille, rot, start, cw, w, hPct, seed) => {
        const h = Math.round(w * hPct / 100);
        const c = must(fit(rectOpen(400, 300, w, h, fPermille / 1000, { rot, start, cw, noise: 0.3, seed })));
        expect(c.family).toBe('rectangle');
        expect(c.operation.tool).toBe('Rect');
        expect(cornerGap(c.operation.vertices!, rectCorners(400, 300, w, h, rot))).toBeLessThan(4);
      },
    ), FC);
  });

  it('property: 0-9 % of the fourth side is always null, any start corner, winding and tilt (seed 20261201)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 90 }), fc.integer({ min: -14, max: 14 }), fc.integer({ min: 0, max: 3 }), fc.boolean(),
      fc.integer({ min: 140, max: 260 }), fc.integer({ min: 50, max: 78 }), fc.integer({ min: 1, max: 1e6 }),
      (fPermille, rot, start, cw, w, hPct, seed) => {
        const h = Math.round(w * hPct / 100);
        expect(fit(rectOpen(400, 300, w, h, fPermille / 1000, { rot, start, cw, noise: 0.3, seed }))).toBeNull();
      },
    ), FC);
  });

  it('a tilt of 14 deg is within the approved +-15 deg search; a tilt of 25 deg is null (not guessed as a rectangle)', () => {
    expect(must(fit(rectOpen(400, 300, 200, 120, 0.3, { rot: 14, noise: 0.3 }))).operation.tool).toBe('Rect');
    expect(fit(rectOpen(400, 300, 200, 120, 0.3, { rot: 25, noise: 0.3 }))).toBeNull();
  });
});

describe('fitPartialStroke: negatives that must stay freehand (V7-4.rect, V7-4.circle)', () => {
  const corner = (...pts: readonly [number, number][]): Point[] => walk(pts.map(([x, y]) => P(x, y)), 4, 0.3);

  it('L (2 sides) is not completed to a rectangle', () => {
    expect(fit(corner([300, 200], [500, 200], [500, 400]))).toBeNull();
  });
  it('U (3 sides, 0 % of the fourth) is not completed', () => {
    expect(fit(corner([300, 200], [300, 400], [500, 400], [500, 200]))).toBeNull();
  });
  it('an open two-side triangle (V) is not completed', () => {
    expect(fit(corner([300, 400], [400, 200], [500, 400]))).toBeNull();
  });
  it('C-arcs of 200 and 250 deg are not completed', () => {
    for (const sweep of [200, 250]) expect(fit(arc(400, 300, 80, 80, 0, sweep, { noise: 0.3 })), `${sweep}`).toBeNull();
  });
  it('an S-curve (two opposite half-circles) is not completed', () => {
    const s = [...arc(400, 250, 50, 50, 270, 180, { noise: 0.3, n: 60 }), ...arc(400, 350, 50, 50, 90, -180, { noise: 0.3, n: 60 }).slice(1)];
    expect(fit(s)).toBeNull();
  });
  it('a 540 deg shrinking spiral is not completed', () => {
    const spiral: Point[] = [];
    for (let i = 0; i <= 180; i++) {
      const t = (i / 180) * 540 * Math.PI / 180; const r = 90 - 45 * i / 180;
      spiral.push(P(400 + r * Math.cos(t), 300 + r * Math.sin(t)));
    }
    expect(fit(spiral)).toBeNull();
  });
  it('a repeated wave (3 periods, 40 px amplitude) is not completed', () => {
    const wave: Point[] = [];
    for (let i = 0; i <= 150; i++) wave.push(P(200 + i * 2, 300 + 40 * Math.sin(i / 150 * 3 * 2 * Math.PI)));
    expect(fit(wave)).toBeNull();
  });
  it('positive control: a straight stroke is a Line (family line) between its first and last points', () => {
    const pts = walk([P(100, 100), P(400, 100)]);
    const c = must(fit(pts));
    expect(c.family).toBe('line');
    expect(c.operation).toMatchObject({ tool: 'Line', a: pts[0], b: pts[pts.length - 1] });
  });
  it('a hand-wobbled wave across a chord (2 sign changes beyond the 0.5 px dead band) is not a Line', () => {
    expect(fit(walk([P(100, 100), P(400, 160)], 4, 1.5))).toBeNull();
  });
});

// ---- 3. eligibility, residuals, bounds, snap fallback (V7-4.entry) ---------------------------------

describe('fitPartialStroke: eligibility and error thresholds (V7-4.entry)', () => {
  it('rejects a non-Free tool, fewer than 3 points, non-finite coordinates, and strokes smaller than 16 px', () => {
    const pts = arc(400, 300, 80, 80, 0, 300, { noise: 0.3 });
    expect(fitPartialStroke({ ...free(pts), tool: 'Line' }, [], BOUNDS)).toBeNull();
    expect(fit([])).toBeNull();
    expect(fit(pts.slice(0, 2))).toBeNull();
    expect(fit([...pts.slice(0, 40), P(Number.NaN, 5), ...pts.slice(40)])).toBeNull();
    expect(fit([...pts.slice(0, 40), P(5, Number.POSITIVE_INFINITY), ...pts.slice(40)])).toBeNull();
    expect(fit(arc(400, 300, 7, 7, 0, 330, { n: 60 }))).toBeNull();
    expect(fit(Array.from({ length: 30 }, () => P(100, 100)))).toBeNull();
  });

  it('boundary contact disqualifies an otherwise valid circle, rectangle and line', () => {
    const pins: CompletionOptions = { ...BOUNDS, boundaryContact: true };
    expect(fit(arc(400, 300, 80, 80, 0, 300, { noise: 0.3 }), [], BOUNDS)).not.toBeNull();
    expect(fit(arc(400, 300, 80, 80, 0, 300, { noise: 0.3 }), [], pins)).toBeNull();
    expect(fit(rectOpen(400, 300, 200, 120, 0.3, { noise: 0.3 }), [], pins)).toBeNull();
    expect(fit(walk([P(100, 100), P(400, 100)]), [], pins)).toBeNull();
  });

  it('entry RMS <= 0.025: smooth radial wobble of 6 px peak (RMS ~0.017) completes, 10 px peak (RMS just above 0.025, max 0.0625 < 0.07, so only the RMS gate rejects it) does not', () => {
    const wobble = (peak: number): Point[] => Array.from({ length: 201 }, (_, i) => {
      const t = (i / 200) * 300 * Math.PI / 180; const r = 80 + peak * (Math.sin(3 * t) + Math.sin(7 * t + 0.5)) / 2;
      return P(400 + r * Math.cos(t), 300 + r * Math.sin(t));
    });
    const ok = must(fit(wobble(6)));
    expect(ok.error).toBeLessThanOrEqual(GUIDES.entryRms);
    expect(fit(wobble(10))).toBeNull();
  });

  it('a lumpy circle with one 20 px bump (max residual far above 0.07) is null', () => {
    expect(fit(bumpedArc(20))).toBeNull();
  });

  it('geometry within 2 px of any canvas edge is rejected, never clipped or shifted (left/right/top/bottom, 0.2 px margin)', () => {
    const circle = (cx: number, cy: number): Point[] => arc(cx, cy, 80, 80, 0, 330, { noise: 0.05, seed: 2 });
    expect(fit(circle(81.8, 300))).toBeNull();
    expect(must(fit(circle(82.2, 300))).operation.tool).toBe('Circle');
    expect(must(fit(circle(717.8, 300))).operation.tool).toBe('Circle');
    expect(fit(circle(718.2, 300))).toBeNull();
    expect(fit(circle(400, 81.8))).toBeNull();
    expect(must(fit(circle(400, 82.2))).operation.tool).toBe('Circle');
    expect(must(fit(circle(400, 517.8))).operation.tool).toBe('Circle');
    expect(fit(circle(400, 518.2))).toBeNull();
    // the same circle is fine when the canvas size is unknown
    expect(must(fit(circle(40, 300), [], {})).operation.tool).toBe('Circle');
  });

  it('a rectangle whose left side is 1.5 px from the edge is null; at 2.5 px it completes', () => {
    expect(fit(rectOpen(101.5, 300, 200, 120, 0.2))).toBeNull();
    expect(must(fit(rectOpen(102.5, 300, 200, 120, 0.2))).operation.tool).toBe('Rect');
  });
});

describe('fitPartialStroke: recognise first, snap second, abandon an invalid snap (V7-4.entry)', () => {
  const DOT_X = 20 * SPACING; const DOT_Y = 16 * SPACING; // an interior grid dot
  const withGrid: CompletionOptions = { ...BOUNDS, gridEnabled: true };
  const circleAt = (cx: number, cy: number): Point[] => arc(cx, cy, 60, 60, 0, 330, { noise: 0.3, seed: 2 });

  it('a 120 px circle 2 px from a grid dot snaps rigidly to the dot and records the snap marker', () => {
    const c = must(fit(circleAt(DOT_X + 2, DOT_Y), [], withGrid));
    expect(c.operation.a.x).toBeCloseTo(DOT_X, 9);
    expect(c.operation.a.y).toBeCloseTo(DOT_Y, 9);
    expect(dist(c.operation.a, c.operation.b)).toBeCloseTo(60, 0); // radius is never snapped
    expect(c.snap?.to.x).toBeCloseTo(DOT_X, 9);
    expect(dist(c.snap!.from, P(DOT_X + 2, DOT_Y))).toBeLessThan(0.5);
    expect(c.error).toBeLessThanOrEqual(GUIDES.entryRms);
  });

  it('the same circle 6 px and 8 px from the dot (a rigid snap would push RMS > 0.025) keeps the valid unsnapped fit', () => {
    for (const off of [6, 8]) {
      const c = must(fit(circleAt(DOT_X + off, DOT_Y), [], withGrid));
      expect(c.snap, `offset ${off}`).toBeUndefined();
      expect(dist(c.operation.a, P(DOT_X + off, DOT_Y))).toBeLessThan(0.5);
      expect(c.error).toBeLessThanOrEqual(GUIDES.entryRms);
    }
  });

  it('with the dot grid off (gridEnabled false/absent) nothing snaps to the grid', () => {
    for (const options of [{ ...BOUNDS, gridEnabled: false }, BOUNDS]) {
      const c = must(fit(circleAt(DOT_X + 2, DOT_Y), [], options));
      expect(c.snap).toBeUndefined();
      expect(dist(c.operation.a, P(DOT_X + 2, DOT_Y))).toBeLessThan(0.5);
    }
  });

  it('an existing shape centre within 18 px wins over the grid; if the shift is invalid the snap is abandoned (offsets 3, 10, 25 px)', () => {
    const existing: DrawOperation = { tool: 'Circle', a: P(500, 300), b: P(540, 300), colour: '#000000', widthPx: 8 };
    const near = must(fit(arc(503, 300, 60, 60, 0, 330, { noise: 0.3, seed: 2 }), [existing], BOUNDS));
    expect(near.operation.a.x).toBeCloseTo(500, 9);
    expect(near.operation.a.y).toBeCloseTo(300, 9);
    expect(near.snap?.to).toEqual(P(500, 300));
    for (const off of [10, 25]) {
      const c = must(fit(arc(500 + off, 300, 60, 60, 0, 330, { noise: 0.3, seed: 2 }), [existing], BOUNDS));
      expect(c.snap, `offset ${off}`).toBeUndefined();
      expect(dist(c.operation.a, P(500 + off, 300))).toBeLessThan(0.5);
    }
  });

  it('anchor priority over grid: an anchor 1 px away beats a grid dot 5 px away', () => {
    const anchorPos = P(DOT_X + 6, DOT_Y);
    const existing: DrawOperation = { tool: 'Circle', a: anchorPos, b: P(anchorPos.x + 30, anchorPos.y), colour: '#000000', widthPx: 8 };
    const c = must(fit(circleAt(DOT_X + 5, DOT_Y), [existing], withGrid));
    expect(c.operation.a.x).toBeCloseTo(anchorPos.x, 9);
    expect(c.operation.a.y).toBeCloseTo(anchorPos.y, 9);
    expect(c.snap?.to).toEqual(anchorPos);
  });

  it('a rectangle snaps rigidly: every vertex moves by the same vector as its centre, shape and size unchanged', () => {
    const existing: DrawOperation = { tool: 'Rect', a: P(300, 240), b: P(500, 360), colour: '#000000', widthPx: 8 };
    const pts = rectOpen(403, 301.5, 200, 120, 0.3, { noise: 0.2 });
    const plain = must(fit(pts, [], BOUNDS)).operation.vertices!;
    const snapped = must(fit(pts, [existing], BOUNDS));
    const sv = snapped.operation.vertices!;
    const dx = sv[0]!.x - plain[0]!.x; const dy = sv[0]!.y - plain[0]!.y;
    expect(Math.hypot(dx, dy)).toBeGreaterThan(1);
    sv.forEach((v, i) => {
      expect(v.x - plain[i]!.x).toBeCloseTo(dx, 9);
      expect(v.y - plain[i]!.y).toBeCloseTo(dy, 9);
    });
    const centre = P((snapped.operation.a.x + snapped.operation.b.x) / 2, (snapped.operation.a.y + snapped.operation.b.y) / 2);
    expect(centre.x).toBeCloseTo(400, 9);
    expect(centre.y).toBeCloseTo(300, 9);
  });

  it('a rectangle centre 25 px from the only anchor is left where it was drawn', () => {
    const existing: DrawOperation = { tool: 'Rect', a: P(300, 240), b: P(500, 360), colour: '#000000', widthPx: 8 };
    const pts = rectOpen(425, 300, 200, 120, 0.3, { noise: 0.2 });
    const c = must(fit(pts, [existing], BOUNDS));
    expect(c.snap).toBeUndefined();
    expect(c.operation.vertices).toEqual(must(fit(pts, [], BOUNDS)).operation.vertices);
  });

  it('Line endpoints snap to existing anchors independently of one another', () => {
    const existing: DrawOperation = { tool: 'Line', a: P(100, 100), b: P(300, 100), colour: '#000000', widthPx: 8 };
    const one = must(fit(walk([P(102, 102.2), P(400, 300)]), [existing], BOUNDS));
    expect(one.operation.a).toEqual(P(100, 100));
    expect(one.operation.b).toEqual(P(400, 300));
    const both = must(fit(walk([P(102, 102.2), P(298, 98)]), [existing], BOUNDS));
    expect(both.operation.a).toEqual(P(100, 100));
    expect(both.operation.b).toEqual(P(300, 100));
    const far = must(fit(walk([P(125, 100), P(400, 300)]), [existing], BOUNDS));
    expect(far.snap).toBeUndefined();
    expect(far.operation.a).toEqual(P(125, 100));
  });

  it('Line: when snapping both ends is invalid, the end whose snap stays valid still snaps (independent fallback)', () => {
    const gx = 5 * SPACING; const gy = 5 * SPACING;
    // a is 1 px from a dot (valid shift); b is ~8.5 px from a dot (shifting it breaks the 0.012 line RMS).
    const aFirst = must(fit(walk([P(gx + 1, gy), P(396, 103)]), [], withGrid));
    expect(aFirst.operation.a.x).toBeCloseTo(gx, 9);
    expect(aFirst.operation.a.y).toBeCloseTo(gy, 9);
    expect(aFirst.operation.b).toEqual(P(396, 103));
    const bFirst = must(fit(walk([P(gx + 1, gy + 8), P(21 * SPACING + 0.5, gy)]), [], withGrid));
    expect(bFirst.operation.a.y).toBeCloseTo(gy + 8, 9);
    expect(bFirst.operation.b.x).toBeCloseTo(21 * SPACING, 9);
    expect(bFirst.operation.b.y).toBeCloseTo(gy, 9);
    const both = must(fit(walk([P(gx + 1, gy), P(21 * SPACING + 0.5, gy + 0.3)]), [], withGrid));
    expect(both.operation.a.x).toBeCloseTo(gx, 9);
    expect(both.operation.b.x).toBeCloseTo(21 * SPACING, 9);
  });
});

describe('fitPartialStroke: purity (V7-4.entry)', () => {
  it('is deterministic and does not mutate its inputs (deep-frozen raw stroke, operations and options)', () => {
    const raw = deepFreeze(free(arc(400, 300, 80, 80, 20, 300, { noise: 0.4, seed: 9 })));
    const ops = deepFreeze<readonly DrawOperation[]>([{ tool: 'Circle', a: P(403, 300), b: P(443, 300), colour: '#000000', widthPx: 8 }]);
    const options = deepFreeze<CompletionOptions>({ ...BOUNDS, gridEnabled: true });
    const before = JSON.stringify([raw, ops, options]);
    const first = fitPartialStroke(raw, ops, options);
    const second = fitPartialStroke(raw, ops, options);
    expect(first).not.toBeNull();
    expect(second).toEqual(first);
    expect(JSON.stringify([raw, ops, options])).toBe(before);
  });

  it('property: arbitrary finite point clouds, duplicates and collinear runs never throw and yield only finite geometry (seed 20261201)', () => {
    const coord = fc.oneof(fc.integer({ min: -1000, max: 1000 }), fc.constantFrom(0, 100, 1e6, -1e6, 1e-9));
    fc.assert(fc.property(fc.array(fc.record({ x: coord, y: coord }), { minLength: 0, maxLength: 80 }), fc.boolean(), (points, grid) => {
      const c = fitPartialStroke(free(points), [], { ...BOUNDS, gridEnabled: grid });
      if (c !== null) expect(finiteCandidate(c)).toBe(true);
    }), FC);
  });

  it('property: any seeded arc plus a stray duplicated point stays finite and, if completed, is inside the 2 px inset (seed 20261201)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 359 }), fc.integer({ min: 100, max: 360 }), fc.integer({ min: 1, max: 1e6 }), fc.integer({ min: 30, max: 120 }),
      (start, sweep, seed, r) => {
        const pts = arc(400, 300, r, r, start, sweep, { noise: 0.5, seed });
        const c = fit([...pts, pts[pts.length - 1]!, pts[pts.length - 1]!]);
        if (c === null) return;
        expect(finiteCandidate(c)).toBe(true);
        const rad = dist(c.operation.a, c.operation.b);
        expect(c.operation.a.x - rad).toBeGreaterThanOrEqual(GUIDES.insetPx);
        expect(c.operation.a.x + rad).toBeLessThanOrEqual(W - GUIDES.insetPx);
      },
    ), FC);
  });
});

// ---- 4. validateCandidateSnapshot (V7-4.entry: exact onset snapshot against the trimmed path) -------

describe('validateCandidateSnapshot: the exact shown geometry against the (trimmed) raw path (V7-4.entry)', () => {
  const sweep280 = arc(400, 300, 80, 80, 0, 280, { n: 280 });

  it('the shown circle stays valid for the full 280 deg path and for a tail trimmed down to 275 deg', () => {
    expect(validateCandidateSnapshot(CIRCLE_CAND, free(sweep280), BOUNDS)).toBe(true);
    expect(validateCandidateSnapshot(CIRCLE_CAND, free(sweep280.slice(0, 276)), BOUNDS)).toBe(true);
  });

  it('a voice tail trim that leaves 269 deg or 250 deg of sweep invalidates the circle snapshot (never refitted or kept)', () => {
    expect(validateCandidateSnapshot(CIRCLE_CAND, free(sweep280.slice(0, 270)), BOUNDS)).toBe(false);
    expect(validateCandidateSnapshot(CIRCLE_CAND, free(sweep280.slice(0, 251)), BOUNDS)).toBe(false);
  });

  it('entry max residual 0.07 (11.2 px of 160) vs retention 0.09 (14.4 px): bumps of 11/12 and 14/15 px', () => {
    for (const [d, entry, retain] of [[11, true, true], [12, false, true], [14, false, true], [15, false, false]] as const) {
      const raw = free(bumpedArc(d));
      expect(validateCandidateSnapshot(CIRCLE_CAND, raw, BOUNDS, true), `entry bump ${d}`).toBe(entry);
      expect(validateCandidateSnapshot(CIRCLE_CAND, raw, BOUNDS, false), `retention bump ${d}`).toBe(retain);
    }
  });

  it('is false for boundary contact, a non-Free raw, fewer than 3 points, non-finite points and a stroke under 16 px', () => {
    const raw = free(sweep280);
    expect(validateCandidateSnapshot(CIRCLE_CAND, raw, { ...BOUNDS, boundaryContact: true })).toBe(false);
    expect(validateCandidateSnapshot(CIRCLE_CAND, { ...raw, tool: 'Line' }, BOUNDS)).toBe(false);
    expect(validateCandidateSnapshot(CIRCLE_CAND, free(sweep280.slice(0, 2)), BOUNDS)).toBe(false);
    expect(validateCandidateSnapshot(CIRCLE_CAND, free([...sweep280, P(Number.NaN, 0)]), BOUNDS)).toBe(false);
    expect(validateCandidateSnapshot(CIRCLE_CAND, free(Array.from({ length: 20 }, () => P(480, 300))), BOUNDS)).toBe(false);
  });

  it('is false when the shown geometry reaches within 2 px of the canvas edge, true when the canvas is unknown', () => {
    const edge: StrokeCandidate = { ...CIRCLE_CAND, operation: { ...CIRCLE_OP, a: P(81.8, 300), b: P(161.8, 300) } };
    const raw = free(arc(81.8, 300, 80, 80, 0, 280, { n: 280 }));
    expect(validateCandidateSnapshot(edge, raw, BOUNDS)).toBe(false);
    expect(validateCandidateSnapshot(edge, raw, {})).toBe(true);
  });

  it('rectangle: a 20 % fourth side validates; the same rectangle with only 5 % of the fourth side (trimmed tail) does not', () => {
    const shown = must(fit(rectOpen(400, 300, 200, 120, 0.2, { noise: 0.2 })));
    expect(validateCandidateSnapshot(shown, free(rectOpen(400, 300, 200, 120, 0.2, { noise: 0.2 })), BOUNDS)).toBe(true);
    expect(validateCandidateSnapshot(shown, free(rectOpen(400, 300, 200, 120, 0.05, { noise: 0.2 })), BOUNDS)).toBe(false);
  });

  it('line: a shorter straight prefix stays valid; a stroke that turns a corner after the line contradicts it', () => {
    const shown = must(fit(walk([P(100, 100), P(400, 100)])));
    expect(validateCandidateSnapshot(shown, free(walk([P(100, 100), P(300, 100)])), BOUNDS)).toBe(true);
    expect(validateCandidateSnapshot(shown, free(walk([P(100, 100), P(400, 100), P(400, 250)])), BOUNDS)).toBe(false);
  });
});

// ---- 5. stepCandidate hysteresis (V7-4.stability) ---------------------------------------------------

describe('stepCandidate: stability, switching, contradiction and freezing (V7-4.stability)', () => {
  const raw = free(arc(400, 300, 80, 80, 0, 300, { noise: 0.4, seed: 5, n: 150 }));
  const base = must(fitPartialStroke(raw, [], BOUNDS));
  const shift = (c: StrokeCandidate, dx: number): StrokeCandidate => ({
    ...c, operation: { ...c.operation, a: P(c.operation.a.x + dx, c.operation.a.y), b: P(c.operation.b.x + dx, c.operation.b.y) },
  });
  const challenger = (ratio: number): StrokeCandidate => ({
    family: 'ellipse', size: base.size, error: base.error * ratio,
    operation: { tool: 'Ellipse', a: base.operation.a, b: P(base.operation.a.x + 80, base.operation.a.y + 79), colour: '', widthPx: 0 },
  });
  const shown: CandidateState = { displayed: base, pending: null, sinceMs: 0 };

  it('a candidate first seen at t becomes pending, and is displayed at exactly t + 200 ms (199 ms is not enough)', () => {
    const t0 = stepCandidate(EMPTY_CANDIDATE, base, raw, 1000, BOUNDS);
    expect(t0).toMatchObject({ displayed: null, pending: base, sinceMs: 1000 });
    const t199 = stepCandidate(t0, base, raw, 1199, BOUNDS);
    expect(t199.displayed).toBeNull();
    expect(t199.pending).toBe(base);
    expect(t199.sinceMs).toBe(1000);
    const t200 = stepCandidate(t199, base, raw, 1200, BOUNDS);
    expect(t200.displayed).toBe(base);
    expect(t200.pending).toBeNull();
  });

  it('stationary ticks (the same raw stroke, no new points) advance the 200 ms window by event time alone', () => {
    let s = EMPTY_CANDIDATE;
    for (let t = 1000; t <= 1190; t += 10) s = stepCandidate(s, base, raw, t, BOUNDS);
    expect(s.displayed).toBeNull();
    s = stepCandidate(s, base, raw, 1200, BOUNDS);
    expect(s.displayed).toBe(base);
  });

  it('landmark drift of 1.8 px (<= 0.1 cell = 1.89 px) keeps the window; 2.0 px resets it to the new time', () => {
    expect(GUIDES.landmarkCell * GUIDES.spacingPx).toBeCloseTo(1.8898, 3);
    const start = stepCandidate(EMPTY_CANDIDATE, base, raw, 1000, BOUNDS);
    const steady = stepCandidate(start, shift(base, 1.8), raw, 1150, BOUNDS);
    expect(steady.sinceMs).toBe(1000);
    expect(steady.pending).toBe(base);
    const reset = stepCandidate(start, shift(base, 2.0), raw, 1150, BOUNDS);
    expect(reset.sinceMs).toBe(1150);
    expect(reset.pending).toEqual(shift(base, 2.0));
    expect(stepCandidate(reset, shift(base, 2.0), raw, 1349, BOUNDS).displayed).toBeNull();
    expect(stepCandidate(reset, shift(base, 2.0), raw, 1350, BOUNDS).displayed).toEqual(shift(base, 2.0));
  });

  it('a different family restarts the window (no displayed shape yet), and shows after its own 200 ms', () => {
    const start = stepCandidate(EMPTY_CANDIDATE, base, raw, 1000, BOUNDS);
    const other = challenger(1);
    const s = stepCandidate(start, other, raw, 1150, BOUNDS);
    expect(s).toMatchObject({ displayed: null, pending: other, sinceMs: 1150 });
    expect(stepCandidate(s, other, raw, 1349, BOUNDS).displayed).toBeNull();
    expect(stepCandidate(s, other, raw, 1350, BOUNDS).displayed).toBe(other);
  });

  it('switching family needs >= 25 % lower error: a 0.5 or 0.7 challenger becomes pending, 0.8 and 0.95 are ignored', () => {
    for (const ratio of [0.5, 0.7]) {
      const s = stepCandidate(shown, challenger(ratio), raw, 5000, BOUNDS);
      expect(s.displayed, `ratio ${ratio}`).toBe(base);
      expect(s.pending?.family).toBe('ellipse');
      expect(s.sinceMs).toBe(5000);
    }
    for (const ratio of [0.8, 0.95]) {
      const s = stepCandidate(shown, challenger(ratio), raw, 5000, BOUNDS);
      expect(s.displayed, `ratio ${ratio}`).toBe(base);
      expect(s.pending, `ratio ${ratio}`).toBeNull();
    }
  });

  it('a switch needs the better family for 200 ms: displayed changes at +200, not at +199', () => {
    const s0 = stepCandidate(shown, challenger(0.7), raw, 5000, BOUNDS);
    const s199 = stepCandidate(s0, challenger(0.7), raw, 5199, BOUNDS);
    expect(s199.displayed).toBe(base);
    const s200 = stepCandidate(s199, challenger(0.7), raw, 5200, BOUNDS);
    expect(s200.displayed?.family).toBe('ellipse');
    expect(s200.pending).toBeNull();
  });

  it('a same-family re-fit never replaces the displayed shape (no jitter in what the user sees)', () => {
    const s = stepCandidate(shown, shift(base, 5), raw, 5000, BOUNDS);
    expect(s.displayed).toBe(base);
    expect(s.pending).toBeNull();
  });

  it('a displayed shape disappears immediately when the path contradicts it: retention bump 14 px keeps it, 15 px clears it', () => {
    const bumped = (d: number): DrawOperation => free(bumpedArc(d));
    const on: CandidateState = { displayed: CIRCLE_CAND, pending: null, sinceMs: 0 };
    expect(stepCandidate(on, null, bumped(14), 100, BOUNDS).displayed).toBe(CIRCLE_CAND);
    expect(stepCandidate(on, null, bumped(15), 100, BOUNDS)).toEqual({ displayed: null, pending: null, sinceMs: 100 });
  });

  it('boundary contact clears the displayed shape at once', () => {
    const on: CandidateState = { displayed: CIRCLE_CAND, pending: null, sinceMs: 0 };
    const s = stepCandidate(on, null, free(bumpedArc(0)), 100, { ...BOUNDS, boundaryContact: true });
    expect(s.displayed).toBeNull();
  });

  it('a contradicted displayed shape with a challenger waiting starts a fresh 200 ms entry window (the old window is not reused)', () => {
    const on: CandidateState = { displayed: CIRCLE_CAND, pending: base, sinceMs: 0 };
    const s = stepCandidate(on, base, free(bumpedArc(16)), 5000, BOUNDS);
    expect(s.displayed).toBeNull();
    expect(s.pending).toBe(base);
    expect(s.sinceMs).toBe(5000);
  });

  it('frozen keeps a still-valid displayed shape, suppresses pending, and never promotes anything, however long it waits', () => {
    const live = free(bumpedArc(0));
    const s = stepCandidate({ displayed: CIRCLE_CAND, pending: base, sinceMs: 0 }, challenger(0.1), live, 100, BOUNDS, true);
    expect(s.displayed).toBe(CIRCLE_CAND);
    expect(s.pending).toBeNull();
    let none = stepCandidate(EMPTY_CANDIDATE, base, raw, 1000, BOUNDS, true);
    none = stepCandidate(none, base, raw, 5000, BOUNDS, true);
    expect(none).toEqual({ displayed: null, pending: null, sinceMs: 5000 });
  });

  it('frozen still drops a displayed shape the path has contradicted (a frozen ghost is never stale-valid)', () => {
    const on: CandidateState = { displayed: CIRCLE_CAND, pending: null, sinceMs: 0 };
    expect(stepCandidate(on, null, free(bumpedArc(16)), 100, BOUNDS, true).displayed).toBeNull();
  });

  it('a null candidate clears pending but keeps a valid displayed shape', () => {
    const s = stepCandidate({ displayed: base, pending: challenger(0.5), sinceMs: 1 }, null, raw, 100, BOUNDS);
    expect(s.displayed).toBe(base);
    expect(s.pending).toBeNull();
  });

  it('property: for any start time, a steady candidate is displayed iff 200 ms have elapsed (seed 20261201)', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1e7 }), fc.integer({ min: 0, max: 600 }), (t0, dt) => {
      const s = stepCandidate(stepCandidate(EMPTY_CANDIDATE, base, raw, t0, BOUNDS), base, raw, t0 + dt, BOUNDS);
      expect(s.displayed !== null).toBe(dt >= GUIDES.stableMs);
    }), FC);
  });

  it('property: while frozen, pending is null and displayed is either unchanged or null for any candidate, time and prior state (seed 20261201)', () => {
    const candidates = [null, base, challenger(0.1), challenger(1)] as const;
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 3 }), fc.boolean(), fc.integer({ min: 0, max: 1e6 }), fc.integer({ min: 0, max: 40 }),
      (which, hasDisplayed, tMs, bump) => {
        const previous: CandidateState = { displayed: hasDisplayed ? CIRCLE_CAND : null, pending: base, sinceMs: 0 };
        const s = stepCandidate(previous, candidates[which], free(bumpedArc(bump)), tMs, BOUNDS, true);
        expect(s.pending).toBeNull();
        expect(s.displayed === null || s.displayed === previous.displayed).toBe(true);
      },
    ), FC);
  });

  it('is deterministic and does not mutate its inputs (deep-frozen state, candidate, raw and options)', () => {
    const previous = deepFreeze<CandidateState>({ displayed: base, pending: challenger(0.7), sinceMs: 10 });
    const frozenRaw = deepFreeze(free(arc(400, 300, 80, 80, 0, 300, { noise: 0.4, seed: 5, n: 150 })));
    const candidate = deepFreeze(challenger(0.7));
    const options = deepFreeze<CompletionOptions>({ ...BOUNDS });
    const before = JSON.stringify([previous, frozenRaw, candidate, options]);
    const a = stepCandidate(previous, candidate, frozenRaw, 300, options);
    expect(stepCandidate(previous, candidate, frozenRaw, 300, options)).toEqual(a);
    expect(JSON.stringify([previous, frozenRaw, candidate, options])).toBe(before);
  });
});
