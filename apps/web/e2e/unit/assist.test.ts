// v6-T6 [test] - shape assist, pure geometry (draw/model/assist.ts) and its use by placeOnCanvas / previewGeometry / undo.
// Validates: docs/spec-debate/v5/DECISION-assist.md section B:
//   B.1 recognition on pen-up (line, circle/ellipse, rectangle/square incl. rotated <= 15 deg, triangle; freehand kept
//       when no fit is confident; closure within 20 %; square when |w-h| < 12 %; circle when axes differ < 12 %),
//   B.2 the first undo restores the raw stroke (model level here; session level in confine.test.ts),
//   B.3 two-point tools: line angle snaps to 0/45/90 within 7 deg, endpoints snap to existing anchors within 18 px,
//       rectangle snaps to a square when |w-h| < 10 %, circle/stamp centres snap to existing centres, preview = commit,
//   B.4 assist off: everything as drawn.
// Interface source: apps/web/src/draw/model/assist.ts (ASSIST, recognizeStroke, snapDrawPoint, operationAnchors,
//   resampleStroke), operations.ts (placeOnCanvas, previewGeometry, undo), docs/build/v5/out-cxassist.md (thresholds).
// Strokes are synthetic and deterministic (no RNG, no clock); the "hand" wobble is a sine mix. fast-check seed 42.
// Thresholds are pinned at both sides of each boundary, never exactly on it (float rounding is not the spec).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import type { DrawOperation, DrawPhase, DrawTool, VoiceDrawState } from '../../src/model/index.ts';
import { ASSIST, operationAnchors, recognizeStroke, resampleStroke, snapDrawPoint } from '../../src/draw/model/assist.ts';
import { placeOnCanvas, previewGeometry, undo } from '../../src/draw/model/operations.ts';
import { initialVoiceDrawState } from '../../src/draw/model/state.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const INK = '#7C3AED';
const MIN_PX = 40;

// ---- deterministic stroke fixtures -----------------------------------------------------------------

const free = (points: readonly Point[], colour = INK, widthPx = 8): DrawOperation => ({
  tool: 'Free', a: points[0]!, b: points[points.length - 1]!, points, colour, widthPx,
});
/** Deterministic pseudo-noise in [-1, 1]. */
const wobble = (i: number, k = 1): number => Math.sin(i * 12.9898 * k + 78.233) * 0.5 + Math.sin(i * 3.7 * k + 1.3) * 0.5;
const rotate = (p: Point, deg: number, o: Point): Point => {
  const r = deg * Math.PI / 180; const c = Math.cos(r); const s = Math.sin(r);
  return { x: o.x + (p.x - o.x) * c - (p.y - o.y) * s, y: o.y + (p.x - o.x) * s + (p.y - o.y) * c };
};
/** Points along a polyline at about `step` px spacing (a head moving at constant speed). */
function walk(corners: readonly Point[], step = 6, noise = 0): Point[] {
  const out: Point[] = []; let n = 0;
  for (let i = 0; i < corners.length - 1; i++) {
    const a = corners[i]!; const b = corners[i + 1]!;
    const k = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let j = 0; j < k; j++, n++) {
      const t = j / k;
      out.push({ x: a.x + (b.x - a.x) * t + noise * wobble(n), y: a.y + (b.y - a.y) * t + noise * wobble(n, 2.3) });
    }
  }
  out.push({ ...corners[corners.length - 1]! });
  return out;
}
const lineStroke = (a: Point, b: Point, noise = 0): DrawOperation => free(walk([a, b], 6, noise));
/** An elliptical arc from `from` to `to` degrees (4 degrees per sample), radii rx/ry. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, noise = 0): Point[] {
  const n = Math.max(24, Math.round(Math.abs(to - from) / 4)); const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (from + (to - from) * i / n) * Math.PI / 180;
    out.push({ x: cx + (rx + noise * wobble(i)) * Math.cos(t), y: cy + (ry + noise * wobble(i, 2.3)) * Math.sin(t) });
  }
  return out;
}
/** Closed rectangle path from corner `start` (0-3), clockwise or not, tilted by `rot` degrees. */
function rectPath(cx: number, cy: number, w: number, h: number, rot = 0, start = 0, cw = true, noise = 0): Point[] {
  const c: Point[] = [{ x: cx - w / 2, y: cy - h / 2 }, { x: cx + w / 2, y: cy - h / 2 },
    { x: cx + w / 2, y: cy + h / 2 }, { x: cx - w / 2, y: cy + h / 2 }];
  const ring = cw ? c : [...c].reverse();
  const seq = [...ring.slice(start), ...ring.slice(0, start), ring[start]!].map((p) => rotate(p, rot, { x: cx, y: cy }));
  return walk(seq, 6, noise);
}
function trianglePath(cx: number, cy: number, base: number, height: number, rot: number, start: number, cw: boolean): Point[] {
  const v = [{ x: cx - base / 2, y: cy + height / 3 }, { x: cx + base / 2, y: cy + height / 3 }, { x: cx, y: cy - 2 * height / 3 }]
    .map((p) => rotate(p, rot, { x: cx, y: cy }));
  const ring = cw ? v : [...v].reverse();
  return walk([...ring.slice(start), ...ring.slice(0, start), ring[start]!]);
}
/** The owner's case: three accurate sides except the third, which wanders by `amp` px; the fourth returns to the start. */
function squareWithWanderingThirdSide(side: number, amp: number, waves = 1, closeGap = 0): Point[] {
  const x0 = 300; const y0 = 150;
  const side1 = walk([{ x: x0, y: y0 }, { x: x0 + side, y: y0 }]);
  const side2 = walk([{ x: x0 + side, y: y0 }, { x: x0 + side, y: y0 + side }]);
  const third: Point[] = []; const n = Math.round(side / 6);
  for (let i = 1; i < n; i++) {
    const t = i / n; third.push({ x: x0 + side - side * t, y: y0 + side + amp * Math.sin(Math.PI * waves * t) });
  }
  const side4 = walk([{ x: x0, y: y0 + side }, { x: x0, y: y0 + closeGap }]);
  return [...side1, ...side2, ...third, ...side4];
}

const C: Point = { x: 400, y: 300 };
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const toolOf = (o: DrawOperation): string | null => recognizeStroke(o)?.tool ?? null;
const recognized = (o: DrawOperation): DrawOperation => {
  const r = recognizeStroke(o);
  if (r === null) throw new Error('expected the stroke to be recognised');
  return r;
};
/** Largest distance from any vertex of `result` to the nearest of `truth`. */
const maxCornerGap = (vertices: readonly Point[], truth: readonly Point[]): number =>
  Math.max(...truth.map((t) => Math.min(...vertices.slice(0, -1).map((v) => dist(v, t)))));

describe('recognizeStroke: lines (B.1)', () => {
  it('a straight stroke becomes a Line from its first to its last point, keeping colour and width', () => {
    const raw = free(walk([{ x: 100, y: 100 }, { x: 400, y: 100 }]), '#16A34A', 16);
    const r = recognized(raw);
    expect(r).toMatchObject({ tool: 'Line', colour: '#16A34A', widthPx: 16, a: raw.a, b: raw.b, assistName: 'đường thẳng' });
    expect(r.points).toBeUndefined();
  });

  // Since 6e0134c: lineError .012 (RMS / size) and a stroke whose deviation from the chord changes sign twice
  // (ignoring |deviation| <= 0.5 px) is a wave, so it stays freehand. Only sub-pixel jitter still qualifies.
  it('a diagonal with sub-pixel jitter (0.15 px, inside the 0.5 px dead band) is still a Line between its first and last raw points', () => {
    const raw = lineStroke({ x: 100, y: 100 }, { x: 400, y: 300 }, 0.15);
    const r = recognized(raw);
    expect(r.tool).toBe('Line');
    expect(r.a).toEqual(raw.a);
    expect(r.b).toEqual(raw.b);
  });

  it('a hand-wobbled diagonal (1.5 px noise) crosses its chord more than once and stays freehand (sign-change rule)', () => {
    expect(toolOf(lineStroke({ x: 100, y: 100 }, { x: 400, y: 300 }, 1.5))).toBeNull();
  });

  it('boundary sign changes: crossing the chord once (+ then -) is a Line, twice (+ - +) stays freehand, with the same 3 px amplitude', () => {
    const once = free(walk([{ x: 100, y: 100 }, { x: 200, y: 103 }, { x: 300, y: 97 }, { x: 400, y: 100 }]));
    const twice = free(walk([{ x: 100, y: 100 }, { x: 150, y: 103 }, { x: 250, y: 97 }, { x: 330, y: 103 }, { x: 400, y: 100 }]));
    expect(toolOf(once)).toBe('Line');
    expect(toolOf(twice)).toBeNull();
  });

  it('a stroke that stays on one side of its chord (a gentle bow, no sign change) is not rejected by the sign rule', () => {
    expect(toolOf(free(walk([{ x: 100, y: 100 }, { x: 250, y: 104 }, { x: 400, y: 100 }])))).toBe('Line');
  });

  it('keeps the raw stroke inside the result (same object), for the first undo', () => {
    const raw = lineStroke({ x: 50, y: 50 }, { x: 350, y: 80 });
    expect(recognized(raw).rawStroke).toBe(raw);
  });

  it('property: any near-straight stroke of >= 40 px (jitter <= 0.15 px) becomes a Line with its own endpoints (seed 42)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 300, max: 900 }), fc.integer({ min: 250, max: 500 }), fc.integer({ min: 0, max: 359 }),
      fc.integer({ min: 40, max: 600 }), fc.integer({ min: 0, max: 15 }),
      (x, y, deg, len, noiseHundredthsPx) => {
        const e = { x: x + len * Math.cos(deg * Math.PI / 180), y: y + len * Math.sin(deg * Math.PI / 180) };
        const raw = lineStroke({ x, y }, e, noiseHundredthsPx / 100);
        const r = recognizeStroke(raw);
        expect(r?.tool).toBe('Line');
        expect(r?.a).toEqual(raw.a);
        expect(r?.b).toEqual(raw.b);
      }), { ...FC, numRuns: 60 });
  });

  it('boundary lineError (1.2 % RMS of the size): a bow of 1.8 % of the length is a Line, 2.4 % stays freehand', () => {
    // A one-sided triangular bow of height h over a chord c has RMS error h / sqrt(3), so the limit
    // .012 * size falls at h = .012 * sqrt(3) * c = 2.08 % of the length. Pinned at 1.8 % and 2.4 %.
    const bowed = (bow: number): DrawOperation =>
      free(walk([{ x: 100, y: 100 }, { x: 250, y: 100 + bow * 300 }, { x: 400, y: 100 }]));
    expect(ASSIST.lineError).toBe(0.012);
    expect(toolOf(bowed(0.01))).toBe('Line');
    expect(toolOf(bowed(0.018))).toBe('Line');
    expect(toolOf(bowed(0.024))).toBeNull();
    expect(toolOf(bowed(0.04))).toBeNull();
    expect(toolOf(bowed(0.08))).toBeNull();
  });
});

describe('recognizeStroke: circles and ellipses (B.1)', () => {
  it('a loop becomes a Circle at the loop centre with the loop radius, wherever it starts', () => {
    for (const start of [0, 30, 137, 270]) {
      const r = recognized(free(arc(C.x, C.y, 100, 100, start, start + 360)));
      expect(r.tool).toBe('Circle');
      expect(dist(r.a, C)).toBeLessThan(2);
      expect(dist(r.a, r.b)).toBeGreaterThan(97);
      expect(dist(r.a, r.b)).toBeLessThan(103);
      expect(r.assistName).toBe('hình tròn');
    }
  });

  it('a noisy loop (2 px) drawn counter-clockwise is still a Circle', () => {
    expect(toolOf(free(arc(C.x, C.y, 100, 100, 560, 200, 2)))).toBe('Circle');
  });

  it('an elongated loop becomes an Ellipse whose semi-axes are |B - A|', () => {
    const r = recognized(free(arc(C.x, C.y, 140, 80, 0, 360)));
    expect(r.tool).toBe('Ellipse');
    expect(r.a.x).toBeCloseTo(C.x, 0);
    expect(r.a.y).toBeCloseTo(C.y, 0);
    expect(r.b.x - r.a.x).toBeCloseTo(140, 0);
    expect(r.b.y - r.a.y).toBeCloseTo(80, 0);
    expect(r.assistName).toBe('elip');
  });

  it('boundary equal axes (12 %): axes 11 % apart give a Circle, 13 % apart an Ellipse', () => {
    const loop = (d: number): DrawOperation => free(arc(C.x, C.y, 100, 100 / (1 - d), 0, 360));
    expect(toolOf(loop(0.09))).toBe('Circle');
    expect(toolOf(loop(0.11))).toBe('Circle');
    expect(toolOf(loop(0.13))).toBe('Ellipse');
    expect(toolOf(loop(0.15))).toBe('Ellipse');
  });

  it('boundary closure (20 % of the size): an end 19 % away from the start closes, 21 % does not', () => {
    // chord / diameter = sin(gap angle / 2); the gap is centred at 45 deg, away from the bounding-box extremes.
    const gapped = (frac: number): DrawOperation => {
      const th = 2 * Math.asin(frac) * 180 / Math.PI;
      return free(arc(C.x, C.y, 100, 100, 45 + th / 2, 45 + 360 - th / 2));
    };
    expect(toolOf(gapped(0.10))).toBe('Circle');
    expect(toolOf(gapped(0.19))).toBe('Circle');
    expect(toolOf(gapped(0.21))).toBeNull();
    expect(toolOf(gapped(0.30))).toBeNull();
  });

  it('boundary minimum size (16 px): a loop of diameter 15.8 px stays freehand, 16.2 px is a Circle', () => {
    expect(toolOf(free(arc(C.x, C.y, 7.9, 7.9, 0, 360)))).toBeNull();
    expect(toolOf(free(arc(C.x, C.y, 8.1, 8.1, 0, 360)))).toBe('Circle');
  });

  it('property: any loop of radius 20..200 is a Circle with the right centre and radius (seed 42)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 300, max: 900 }), fc.integer({ min: 250, max: 500 }), fc.integer({ min: 20, max: 200 }),
      fc.integer({ min: 0, max: 359 }), fc.boolean(),
      (x, y, r, start, cw) => {
        const res = recognizeStroke(free(arc(x, y, r, r, cw ? start : start + 360, cw ? start + 360 : start)));
        expect(res?.tool).toBe('Circle');
        expect(dist(res!.a, { x, y })).toBeLessThanOrEqual(0.02 * r + 1);
        expect(Math.abs(dist(res!.a, res!.b) - r)).toBeLessThanOrEqual(0.03 * r + 1);
      }), { ...FC, numRuns: 60 });
  });

  it('property: any flattened loop (ry = 50..80 % of rx) is an Ellipse (seed 42)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 60, max: 200 }), fc.integer({ min: 50, max: 80 }), fc.integer({ min: 0, max: 359 }),
      (rx, pct, start) => {
        expect(toolOf(free(arc(C.x, C.y, rx, Math.round(rx * pct / 100), start, start + 360)))).toBe('Ellipse');
      }), { ...FC, numRuns: 60 });
  });
});

describe('recognizeStroke: rectangles and squares (B.1)', () => {
  it('an axis-aligned 200 x 120 loop is a Rect whose corners match, from any start corner and winding', () => {
    for (const start of [0, 1, 2, 3]) {
      for (const cw of [true, false]) {
        const r = recognized(free(rectPath(C.x, C.y, 200, 120, 0, start, cw)));
        expect(r.tool).toBe('Rect');
        expect(r.assistName).toBe('hình chữ nhật');
        expect(r.vertices).toHaveLength(5);
        expect(r.vertices![4]).toEqual(r.vertices![0]); // closed polygon
        expect(maxCornerGap(r.vertices!, [{ x: 300, y: 240 }, { x: 500, y: 240 }, { x: 500, y: 360 }, { x: 300, y: 360 }]))
          .toBeLessThan(5);
      }
    }
  });

  it('a 150 x 150 loop is a Square with four equal sides', () => {
    const r = recognized(free(rectPath(C.x, C.y, 150, 150)));
    expect(r.tool).toBe('Square');
    expect(r.assistName).toBe('hình vuông');
    const v = r.vertices!;
    const sides = [0, 1, 2, 3].map((i) => dist(v[i]!, v[i + 1]!));
    expect(Math.max(...sides) - Math.min(...sides)).toBeLessThan(0.5);
  });

  it('boundary |w - h| < 12 %: sides 11 % apart give a Square, 13 % apart a Rect', () => {
    const box = (d: number): DrawOperation => free(rectPath(C.x, C.y, 150, 150 / (1 - d)));
    expect(toolOf(box(0.09))).toBe('Square');
    expect(toolOf(box(0.11))).toBe('Square');
    expect(toolOf(box(0.13))).toBe('Rect');
    expect(toolOf(box(0.15))).toBe('Rect');
  });

  it('rectangles rotated up to 15 degrees keep their rotation: corners within 5 px of the true ones', () => {
    for (const rot of [-15, -10, -5, 5, 10, 15]) {
      const r = recognized(free(rectPath(C.x, C.y, 200, 120, rot)));
      expect(r.tool).toBe('Rect');
      const truth = [{ x: 300, y: 240 }, { x: 500, y: 240 }, { x: 500, y: 360 }, { x: 300, y: 360 }]
        .map((p) => rotate(p, rot, C));
      expect(maxCornerGap(r.vertices!, truth)).toBeLessThan(5);
    }
  });

  it('a tilted square (12 degrees) is a Square', () => {
    expect(toolOf(free(rectPath(C.x, C.y, 150, 150, 12)))).toBe('Square');
  });

  it('boundary rotation (15 degrees): a 30 degree rectangle stays freehand', () => {
    expect(toolOf(free(rectPath(C.x, C.y, 200, 120, 30)))).toBeNull();
    expect(toolOf(free(rectPath(C.x, C.y, 200, 120, 45)))).toBeNull();
    expect(toolOf(free(rectPath(C.x, C.y, 150, 150, 45)))).toBeNull();
  });

  it('a rectangle recognised from a tilt just beyond 15 degrees is never tilted by more than 15 degrees', () => {
    // IMPLEMENTATION? A 200 x 120 rectangle drawn at 20 degrees is still recognised (error under 3.5 %), but the
    // result is rotated 15 degrees, so a corner lands about 10 px from where the user drew it. Counterexample:
    // recognizeStroke(free(rectPath(400, 300, 200, 120, 20))) -> Rect with vertex (316.9, 206.8) vs drawn (326.6, 209.4).
    // Only the invariant of DECISION B.1 is asserted ("rotated <= 15 deg"): the result's edge never exceeds it.
    const r = recognizeStroke(free(rectPath(C.x, C.y, 200, 120, 20)));
    if (r !== null) {
      const v = r.vertices!;
      const edgeDeg = Math.atan2(v[1]!.y - v[0]!.y, v[1]!.x - v[0]!.x) * 180 / Math.PI;
      const offAxis = Math.abs(((edgeDeg % 90) + 90) % 90 > 45 ? ((edgeDeg % 90) + 90) % 90 - 90 : ((edgeDeg % 90) + 90) % 90);
      expect(offAxis).toBeLessThanOrEqual(ASSIST.rectangleRotationDeg + 0.5);
    }
  });

  it('boundary minimum side (8 px): a 200 x 7 loop stays freehand, a 200 x 20 loop is a Rect', () => {
    expect(toolOf(free(rectPath(C.x, C.y, 200, 7)))).toBeNull();
    expect(toolOf(free(rectPath(C.x, C.y, 200, 20)))).toBe('Rect');
  });

  it('a hand-wobbled (2 px) rectangle is a Rect', () => {
    expect(toolOf(free(rectPath(C.x, C.y, 200, 120, 0, 0, true, 2)))).toBe('Rect');
  });

  it('property: loops of ratio 0.4..0.78 tilted within +-12 degrees are Rects, equal sides Squares (seed 42)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 120, max: 300 }), fc.integer({ min: 40, max: 78 }), fc.integer({ min: -12, max: 12 }),
      fc.integer({ min: 0, max: 3 }), fc.boolean(),
      (w, pct, rot, start, cw) => {
        expect(toolOf(free(rectPath(C.x, C.y, w, Math.round(w * pct / 100), rot, start, cw)))).toBe('Rect');
        expect(toolOf(free(rectPath(C.x, C.y, w, w, rot, start, cw)))).toBe('Square');
      }), { ...FC, numRuns: 40 });
  });
});

describe('recognizeStroke: a square whose third side wanders (the owner case, B.1)', () => {
  it('a sine wander of 5 % of the side on the third side still becomes a Square', () => {
    const side = 200;
    const r = recognized(free(squareWithWanderingThirdSide(side, side * 0.05)));
    expect(r.tool).toBe('Square');
    expect(maxCornerGap(r.vertices!, [{ x: 300, y: 150 }, { x: 500, y: 150 }, { x: 500, y: 350 }, { x: 300, y: 350 }]))
      .toBeLessThan(12);
  });

  it('a third side that drifts 10 px off the first side and a fourth that returns to the start is a Square', () => {
    const x0 = 300; const y0 = 200; const s = 200;
    const third: Point[] = [];
    for (let i = 1; i < 34; i++) { const t = i / 34; third.push({ x: x0 + s - s * t, y: y0 + s + 10 * t }); }
    const raw = free([...walk([{ x: x0, y: y0 }, { x: x0 + s, y: y0 }]), ...walk([{ x: x0 + s, y: y0 }, { x: x0 + s, y: y0 + s }]),
      ...third, ...walk([{ x: x0, y: y0 + s + 10 }, { x: x0, y: y0 }])]);
    expect(toolOf(raw)).toBe('Square');
  });

  it('boundary wander: a 5 % two-wave wander is corrected, a 12 % one stays freehand', () => {
    expect(toolOf(free(squareWithWanderingThirdSide(200, 10, 2)))).toBe('Square');
    expect(toolOf(free(squareWithWanderingThirdSide(200, 24, 2)))).toBeNull();
    // A single 12 % bulge is still read as a square with a bad third side (observed, not required either way).
  });

  it('property: wander <= 5 %, one or two waves, a fourth side ending up to 8 % short of the start is a Square (seed 42)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 150, max: 300 }), fc.integer({ min: 0, max: 50 }), fc.integer({ min: 1, max: 2 }), fc.integer({ min: 0, max: 8 }),
      (side, ampPerMille, waves, gapPct) => {
        const raw = free(squareWithWanderingThirdSide(side, side * ampPerMille / 1000, waves, side * gapPct / 100));
        expect(toolOf(raw)).toBe('Square');
      }), { ...FC, numRuns: 60 });
  });
});

describe('recognizeStroke: triangles (B.1)', () => {
  it('a three-corner loop becomes a Triangle with its three corners', () => {
    const r = recognized(free(walk([{ x: 300, y: 400 }, { x: 500, y: 400 }, { x: 400, y: 230 }, { x: 300, y: 400 }])));
    expect(r.tool).toBe('Triangle');
    expect(r.assistName).toBe('tam giác');
    expect(r.vertices).toHaveLength(4);
    expect(maxCornerGap(r.vertices!, [{ x: 300, y: 400 }, { x: 500, y: 400 }, { x: 400, y: 230 }])).toBeLessThan(5);
  });

  it('a hand-wobbled (2 px) triangle is a Triangle', () => {
    expect(toolOf(free(walk([{ x: 300, y: 400 }, { x: 500, y: 400 }, { x: 400, y: 230 }, { x: 300, y: 400 }], 6, 2)))).toBe('Triangle');
  });

  it('property: triangles of any rotation, start corner and winding are Triangles (seed 42)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 150, max: 300 }), fc.integer({ min: 70, max: 100 }), fc.integer({ min: 0, max: 359 }),
      fc.integer({ min: 0, max: 2 }), fc.boolean(),
      (base, heightPct, rot, start, cw) => {
        expect(toolOf(free(trianglePath(C.x, C.y, base, base * heightPct / 100, rot, start, cw)))).toBe('Triangle');
      }), { ...FC, numRuns: 60 });
  });
});

describe('recognizeStroke: strokes that must stay freehand (B.1)', () => {
  it('a signature (decaying scribble) stays freehand', () => {
    const pts: Point[] = [];
    for (let i = 0; i < 160; i++) {
      const t = i / 160; pts.push({ x: 100 + 400 * t, y: 300 + 40 * Math.sin(t * 30) * (1 - t) + 60 * Math.sin(t * 7) });
    }
    expect(toolOf(free(pts))).toBeNull();
  });

  it('a wavy line stays freehand (amplitude 30 px over 400 px)', () => {
    const pts: Point[] = [];
    for (let i = 0; i <= 100; i++) pts.push({ x: 100 + 4 * i, y: 300 + 30 * Math.sin(i / 100 * 4 * Math.PI) });
    expect(toolOf(free(pts))).toBeNull();
  });

  it('a spiral of three turns stays freehand', () => {
    const pts: Point[] = [];
    for (let i = 0; i <= 200; i++) {
      const t = i / 200 * 3 * 2 * Math.PI; const r = 10 + 12 * t;
      pts.push({ x: 400 + r * Math.cos(t), y: 300 + r * Math.sin(t) });
    }
    expect(toolOf(free(pts))).toBeNull();
  });

  it('an S curve, a zigzag, a figure 8, a half circle, a loop run twice and a V stay freehand', () => {
    const s = Array.from({ length: 101 }, (_, i) => ({ x: 300 + 80 * Math.sin(i / 100 * 2 * Math.PI), y: 100 + 3 * i }));
    const zig = walk([{ x: 100, y: 300 }, { x: 160, y: 200 }, { x: 220, y: 300 }, { x: 280, y: 200 }, { x: 340, y: 300 }]);
    const eight = Array.from({ length: 120 }, (_, i) => {
      const t = i / 120 * 2 * Math.PI; return { x: 400 + 100 * Math.sin(t), y: 300 + 60 * Math.sin(2 * t) };
    });
    for (const pts of [s, zig, eight, arc(C.x, C.y, 100, 100, 0, 180), arc(C.x, C.y, 100, 100, 0, 720),
      [{ x: 0, y: 0 }, { x: 6, y: 30 }, { x: 12, y: 0 }]]) {
      expect(toolOf(free(pts))).toBeNull();
    }
  });

  it('property: wavy lines (amplitude 8..20 % of the length) and spirals of 2..5 turns stay freehand (seed 42)', () => {
    fc.assert(fc.property(fc.integer({ min: 200, max: 600 }), fc.integer({ min: 8, max: 20 }), fc.integer({ min: 2, max: 6 }),
      (len, ampPct, cycles) => {
        const pts = Array.from({ length: 101 }, (_, i) => ({
          x: 100 + len * i / 100, y: 300 + len * ampPct / 100 * Math.sin(i / 100 * cycles * 2 * Math.PI),
        }));
        expect(toolOf(free(pts))).toBeNull();
      }), { ...FC, numRuns: 60 });
    fc.assert(fc.property(fc.integer({ min: 2, max: 5 }), fc.integer({ min: 5, max: 20 }), (turns, k) => {
      const pts = Array.from({ length: 201 }, (_, i) => {
        const t = i / 200 * turns * 2 * Math.PI; const r = 10 + k * t; return { x: 500 + r * Math.cos(t), y: 350 + r * Math.sin(t) };
      });
      expect(toolOf(free(pts))).toBeNull();
    }), { ...FC, numRuns: 60 });
  });

  it('boundary minimum size (16 px) for lines: 15.5 px stays freehand, 16.5 px is a Line', () => {
    expect(toolOf(lineStroke({ x: 100, y: 100 }, { x: 115.5, y: 100 }))).toBeNull();
    expect(toolOf(lineStroke({ x: 100, y: 100 }, { x: 116.5, y: 100 }))).toBe('Line');
  });

  it('degenerate input is never recognised: 2 points, a dot cluster, NaN, Infinity, not a pencil stroke', () => {
    expect(toolOf(free([{ x: 0, y: 0 }, { x: 100, y: 0 }]))).toBeNull();
    expect(toolOf(free([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }]))).toBe('Line'); // 3 points is the minimum
    expect(toolOf(free([{ x: 5, y: 5 }, { x: 8, y: 6 }, { x: 6, y: 9 }, { x: 5, y: 5 }]))).toBeNull();
    expect(toolOf(free([{ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }]))).toBeNull();
    expect(toolOf(free([{ x: 0, y: 0 }, { x: Number.NaN, y: 5 }, { x: 100, y: 0 }]))).toBeNull();
    expect(toolOf(free([{ x: 0, y: 0 }, { x: Number.POSITIVE_INFINITY, y: 5 }, { x: 100, y: 0 }]))).toBeNull();
    const eraser: DrawOperation = { ...free(arc(C.x, C.y, 100, 100, 0, 360)), tool: 'ErasePen' };
    expect(recognizeStroke(eraser)).toBeNull();
    expect(recognizeStroke({ tool: 'Line', a: C, b: { x: 500, y: 300 }, colour: INK, widthPx: 8 })).toBeNull();
  });

  it('is pure: the same stroke gives the same result and the input is not modified (property, seed 42)', () => {
    fc.assert(fc.property(fc.integer({ min: 20, max: 200 }), fc.integer({ min: 0, max: 359 }), (r, start) => {
      const raw = free(arc(C.x, C.y, r, r, start, start + 360, 1));
      const before = JSON.stringify(raw);
      expect(recognizeStroke(raw)).toEqual(recognizeStroke(raw));
      expect(JSON.stringify(raw)).toBe(before);
    }), { ...FC, numRuns: 40 });
  });
});

// IMPLEMENTATION? resampleStroke(points, count = ASSIST.samples) is typed `count: 96` (ASSIST is Object.freeze'd, so the
// default's literal type leaks into the parameter). Any other count is a type error for callers; the function works.
// Counterexample: resampleStroke(pts, 11) -> TS2345 "Argument of type '11' is not assignable to parameter of type '96'".
// Proposed fix for the implementer: `count: number = ASSIST.samples`. The test widens the type to stay compilable.
const resample = resampleStroke as (points: readonly Point[], count?: number) => readonly Point[];

describe('resampleStroke', () => {
  it('returns exactly `count` points that keep the first and last point and are evenly spaced', () => {
    const out = resample([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 100, y: 0 }], 11);
    expect(out).toHaveLength(11);
    expect(out[0]).toEqual({ x: 0, y: 0 });
    expect(out[10]).toEqual({ x: 100, y: 0 });
    for (let i = 1; i < out.length; i++) expect(out[i]!.x - out[i - 1]!.x).toBeCloseTo(10, 6);
  });

  it('a zero-length path or fewer than two points comes back unchanged', () => {
    const dot = [{ x: 3, y: 4 }, { x: 3, y: 4 }];
    expect(resample(dot, 10)).toBe(dot);
    const single = [{ x: 1, y: 1 }];
    expect(resample(single, 10)).toBe(single);
  });
});

// ---- B.3 snapping ----------------------------------------------------------------------------------

const preview = (tool: DrawTool, a: Point): DrawPhase => ({ kind: 'Preview', tool, a });
const armed = (tool: DrawTool): DrawPhase => ({ kind: 'Armed', tool });
const A: Point = { x: 100, y: 100 };
const polar = (deg: number, r = 200, o: Point = A): Point =>
  ({ x: o.x + r * Math.cos(deg * Math.PI / 180), y: o.y + r * Math.sin(deg * Math.PI / 180) });
const line = (a: Point, b: Point): DrawOperation => ({ tool: 'Line', a, b, colour: INK, widthPx: 3 });
const len = (p: Point, o: Point = A): number => dist(p, o);
const angleDeg = (p: Point, o: Point = A): number => Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI;

describe('snapDrawPoint: line angle (B.3, 7 degrees)', () => {
  it('a cursor within 7 degrees of 0, 45, 90 or 180 lands exactly on that angle at the same length', () => {
    for (const [deg, snapped] of [[3, 0], [-5, 0], [6.9, 0], [38.5, 45], [51.9, 45], [84, 90], [96.5, 90], [177, 180], [-86, -90]] as const) {
      const p = polar(deg);
      const s = snapDrawPoint(preview('Line', A), p, [], true);
      const diff = Math.abs(((angleDeg(s) - snapped + 540) % 360) - 180);
      expect(diff, `${deg} deg`).toBeLessThan(1e-9);
      expect(len(s)).toBeCloseTo(200, 9);
    }
  });

  it('boundary: 7.1 degrees off an axis or diagonal is left exactly as it is', () => {
    for (const deg of [7.1, 37.9, 52.2, 82.8, 97.2, 172.8]) {
      const p = polar(deg);
      expect(snapDrawPoint(preview('Line', A), p, [], true), `${deg} deg`).toEqual(p);
    }
  });

  it('property: within 6.5 degrees snaps to a multiple of 45 and keeps the length; beyond 7.5 degrees is untouched (seed 42)', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 7 }), fc.double({ min: -6.5, max: 6.5, noNaN: true }), fc.integer({ min: 30, max: 600 }),
      (k, off, r) => {
        const s = snapDrawPoint(preview('Line', A), polar(k * 45 + off, r), [], true);
        const a = angleDeg(s); const m = ((a % 45) + 45) % 45;
        expect(Math.min(m, 45 - m)).toBeLessThan(1e-7);
        expect(len(s)).toBeCloseTo(r, 7);
      }), FC);
    fc.assert(fc.property(fc.integer({ min: 0, max: 7 }), fc.double({ min: 7.5, max: 37.5, noNaN: true }), fc.integer({ min: 30, max: 600 }),
      (k, off, r) => {
        const p = polar(k * 45 + off, r);
        expect(snapDrawPoint(preview('Line', A), p, [], true)).toEqual(p);
      }), FC);
  });

  it('snapping an already snapped point changes nothing (idempotent)', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 359, noNaN: true }), fc.integer({ min: 30, max: 600 }), (deg, r) => {
      const once = snapDrawPoint(preview('Line', A), polar(deg, r), [], true);
      const twice = snapDrawPoint(preview('Line', A), once, [], true);
      expect(twice.x).toBeCloseTo(once.x, 6);
      expect(twice.y).toBeCloseTo(once.y, 6);
    }), FC);
  });
});

describe('snapDrawPoint: anchors (B.3, 18 px)', () => {
  const target = line({ x: 300, y: 300 }, { x: 500, y: 300 });

  it('boundary: an armed Line point 17.9 px from an endpoint lands exactly on it; 18.1 px away stays', () => {
    expect(snapDrawPoint(armed('Line'), { x: 517.9, y: 300 }, [target], true)).toEqual({ x: 500, y: 300 });
    expect(snapDrawPoint(armed('Line'), { x: 300, y: 282.1 }, [target], true)).toEqual({ x: 300, y: 300 });
    expect(snapDrawPoint(armed('Line'), { x: 518.1, y: 300 }, [target], true)).toEqual({ x: 518.1, y: 300 });
  });

  it('a Line also snaps to the midpoint of an existing line', () => {
    expect(snapDrawPoint(armed('Line'), { x: 405, y: 310 }, [target], true)).toEqual({ x: 400, y: 300 });
  });

  it('a rectangle offers its four corners and its centre', () => {
    const rect: DrawOperation = { tool: 'Rect', a: { x: 200, y: 200 }, b: { x: 400, y: 320 }, colour: INK, widthPx: 3 };
    for (const [near, exact] of [
      [{ x: 205, y: 205 }, { x: 200, y: 200 }], [{ x: 395, y: 325 }, { x: 400, y: 320 }],
      [{ x: 205, y: 315 }, { x: 200, y: 320 }], [{ x: 398, y: 204 }, { x: 400, y: 200 }], [{ x: 305, y: 270 }, { x: 300, y: 260 }],
    ] as const) expect(snapDrawPoint(armed('Line'), near, [rect], true)).toEqual(exact);
  });

  it('circle and stamp tools snap to centres only, never to corners or the rim', () => {
    const rect: DrawOperation = { tool: 'Rect', a: { x: 200, y: 200 }, b: { x: 400, y: 320 }, colour: INK, widthPx: 3 };
    const circle: DrawOperation = { tool: 'Circle', a: { x: 600, y: 500 }, b: { x: 650, y: 500 }, colour: INK, widthPx: 3 };
    expect(snapDrawPoint(armed('Circle'), { x: 305, y: 270 }, [rect], true)).toEqual({ x: 300, y: 260 }); // rect centre
    expect(snapDrawPoint(armed('Circle'), { x: 405, y: 325 }, [rect], true)).toEqual({ x: 405, y: 325 }); // rect corner: no
    expect(snapDrawPoint(armed('Circle'), { x: 610, y: 490 }, [circle], true)).toEqual({ x: 600, y: 500 }); // circle centre
    expect(snapDrawPoint(armed('Circle'), { x: 652, y: 500 }, [circle], true)).toEqual({ x: 652, y: 500 }); // circle rim: no
    expect(snapDrawPoint(armed('Triangle'), { x: 610, y: 490 }, [circle], true)).toEqual({ x: 600, y: 500 }); // stamp
  });

  it('the nearest of several anchors wins', () => {
    const left = line({ x: 100, y: 300 }, { x: 300, y: 300 });
    const right = line({ x: 310, y: 300 }, { x: 600, y: 300 });
    expect(snapDrawPoint(armed('Line'), { x: 307, y: 302 }, [left, right], true)).toEqual({ x: 310, y: 300 });
  });

  it('closing a polyline: the last point of a started chain lands exactly on its first point', () => {
    const chain = [line({ x: 100, y: 100 }, { x: 400, y: 105 }), line({ x: 400, y: 105 }, { x: 400, y: 300 })];
    expect(snapDrawPoint(preview('Line', { x: 400, y: 300 }), { x: 105, y: 112 }, chain, true)).toEqual({ x: 100, y: 100 });
  });

  it('an anchor within reach beats the angle snap, so joined endpoints stay exact', () => {
    const chain = [line({ x: 100, y: 100 }, { x: 400, y: 120 })];
    const s = snapDrawPoint(preview('Line', { x: 100, y: 300 }), { x: 395, y: 115 }, chain, true);
    expect(s).toEqual({ x: 400, y: 120 });
  });

  it('erasers are never anchors', () => {
    const eraser: DrawOperation = {
      tool: 'ErasePen', a: { x: 10, y: 10 }, b: { x: 50, y: 50 }, points: [{ x: 10, y: 10 }, { x: 50, y: 50 }], colour: INK, widthPx: 16,
    };
    const shape: DrawOperation = { ...eraser, tool: 'EraseShape' };
    expect(operationAnchors(eraser)).toEqual([]);
    expect(operationAnchors(shape)).toEqual([]);
    expect(snapDrawPoint(armed('Line'), { x: 12, y: 12 }, [eraser, shape], true)).toEqual({ x: 12, y: 12 });
  });

  it('operationAnchors: Line = two ends + midpoint, Rect = four corners + centre, Circle = its centre', () => {
    expect(operationAnchors(line({ x: 0, y: 0 }, { x: 10, y: 20 }))).toEqual([{ x: 0, y: 0 }, { x: 10, y: 20 }, { x: 5, y: 10 }]);
    const rect: DrawOperation = { tool: 'Rect', a: { x: 0, y: 0 }, b: { x: 10, y: 20 }, colour: INK, widthPx: 3 };
    expect(operationAnchors(rect)).toHaveLength(5);
    expect(operationAnchors(rect)).toContainEqual({ x: 5, y: 10 });
    expect(operationAnchors({ tool: 'Circle', a: { x: 7, y: 8 }, b: { x: 17, y: 8 }, colour: INK, widthPx: 3 })).toEqual([{ x: 7, y: 8 }]);
  });

  it('property: a point 0..17.5 px from an anchor lands on it, one 19+ px from every anchor is untouched (seed 42)', () => {
    const ops = [line({ x: 300, y: 300 }, { x: 500, y: 300 }), line({ x: 700, y: 120 }, { x: 760, y: 400 })];
    const anchors = ops.flatMap((o) => operationAnchors(o));
    fc.assert(fc.property(fc.integer({ min: 0, max: anchors.length - 1 }), fc.integer({ min: 0, max: 359 }), fc.double({ min: 0, max: 17.5, noNaN: true }),
      (i, deg, d) => {
        const p = polar(deg, d, anchors[i]!);
        const s = snapDrawPoint(armed('Line'), p, ops, true);
        // the nearest anchor wins, which may differ from `i` only if another anchor is closer
        const nearest = anchors.reduce((best, q) => (dist(p, q) < dist(p, best) ? q : best), anchors[0]!);
        expect(s).toEqual(nearest);
      }), FC);
    fc.assert(fc.property(fc.integer({ min: 0, max: 1300 }), fc.integer({ min: 0, max: 700 }), (x, y) => {
      fc.pre(anchors.every((q) => dist({ x, y }, q) > 19));
      expect(snapDrawPoint(armed('Line'), { x, y }, ops, true)).toEqual({ x, y });
    }), FC);
  });
});

describe('snapDrawPoint: rectangle to square (B.3, 10 %)', () => {
  const O: Point = { x: 0, y: 0 };
  it('boundary: sides 9.5 % apart become a square (the longer side wins), 10.5 % apart stay', () => {
    expect(snapDrawPoint(preview('Rect', O), { x: 200, y: 181 }, [], true)).toEqual({ x: 200, y: 200 });
    expect(snapDrawPoint(preview('Rect', O), { x: 181, y: 200 }, [], true)).toEqual({ x: 200, y: 200 });
    expect(snapDrawPoint(preview('Rect', O), { x: 200, y: 179 }, [], true)).toEqual({ x: 200, y: 179 });
    expect(snapDrawPoint(preview('Rect', O), { x: 200, y: 175 }, [], true)).toEqual({ x: 200, y: 175 });
  });

  it('keeps the drag direction in all four quadrants', () => {
    expect(snapDrawPoint(preview('Rect', O), { x: -200, y: 190 }, [], true)).toEqual({ x: -200, y: 200 });
    expect(snapDrawPoint(preview('Rect', O), { x: 200, y: -190 }, [], true)).toEqual({ x: 200, y: -200 });
    expect(snapDrawPoint(preview('Rect', O), { x: -200, y: -185 }, [], true)).toEqual({ x: -200, y: -200 });
  });

  it('property: |w - h| under 9 % of the larger side is equalised, over 11 % is untouched (seed 42)', () => {
    fc.assert(fc.property(fc.integer({ min: 50, max: 600 }), fc.double({ min: 0, max: 0.09, noNaN: true }), fc.boolean(), fc.boolean(), fc.boolean(),
      (size, d, sx, sy, wide) => {
        const small = size * (1 - d); const w = (wide ? size : small) * (sx ? 1 : -1); const h = (wide ? small : size) * (sy ? 1 : -1);
        const s = snapDrawPoint(preview('Rect', O), { x: w, y: h }, [], true);
        expect(Math.abs(s.x)).toBeCloseTo(size, 6);
        expect(Math.abs(s.y)).toBeCloseTo(size, 6);
        expect(Math.sign(s.x)).toBe(Math.sign(w));
        expect(Math.sign(s.y)).toBe(Math.sign(h));
      }), FC);
    fc.assert(fc.property(fc.integer({ min: 50, max: 600 }), fc.double({ min: 0.11, max: 1, noNaN: true }), fc.boolean(),
      (size, d, wide) => {
        const small = size * (1 - d); const p = wide ? { x: size, y: small } : { x: small, y: size };
        expect(snapDrawPoint(preview('Rect', O), p, [], true)).toEqual(p);
      }), FC);
  });
});

describe('snapDrawPoint: when it must not move anything (B.3, B.4)', () => {
  const ops = [line({ x: 300, y: 300 }, { x: 500, y: 300 })];
  const near: Point = { x: 505, y: 305 };

  it('assist off: any phase, tool and point is returned unchanged (B.4)', () => {
    for (const phase of [armed('Line'), armed('Circle'), preview('Line', A), preview('Rect', A), { kind: 'Move' } as const]) {
      expect(snapDrawPoint(phase, near, ops, false)).toBe(near);
    }
  });

  it('Move, Free, eraser pens, EraseShape and Curve are never snapped', () => {
    expect(snapDrawPoint({ kind: 'Move' }, near, ops, true)).toBe(near);
    for (const tool of ['Free', 'ErasePen', 'EraseShape', 'Curve'] as const) {
      expect(snapDrawPoint(armed(tool), near, ops, true)).toBe(near);
      expect(snapDrawPoint(preview(tool, A), near, ops, true)).toBe(near);
    }
  });

  it('the Circle preview point (the radius point) is never snapped', () => {
    expect(snapDrawPoint(preview('Circle', A), polar(3), ops, true)).toEqual(polar(3));
  });
});

describe('placeOnCanvas / previewGeometry share the snapped geometry (B.3), and the assist flag rules them (B.4)', () => {
  const ink = (shapeAssist: boolean, operations: readonly DrawOperation[] = []): VoiceDrawState =>
    ({ ...initialVoiceDrawState(), shapeAssist, operations });

  it('the preview shows exactly the endpoint the commit stores (property, seed 42)', () => {
    const ops = [line({ x: 300, y: 300 }, { x: 500, y: 300 }), line({ x: 500, y: 300 }, { x: 500, y: 450 })];
    fc.assert(fc.property(fc.integer({ min: 250, max: 560 }), fc.integer({ min: 250, max: 500 }), fc.integer({ min: 0, max: 360 }), fc.boolean(),
      (x, y, deg, rect) => {
        const tool = rect ? 'Rect' : 'Line';
        const start = polar(deg, 0, { x: 200, y: 200 });
        const phase = preview(tool, start);
        const d = { ink: ink(true, ops), phase };
        const shown = previewGeometry(d, { x, y });
        const placed = placeOnCanvas(d.ink, phase, { x, y }, MIN_PX);
        if (placed.state === d.ink) return; // too short after snapping: nothing committed
        expect(placed.state.operations.at(-1)?.b).toEqual(shown?.b);
      }), FC);
  });

  it('a Line drawn 4 degrees off horizontal commits as exactly horizontal', () => {
    const phase = preview('Line', { x: 100, y: 100 });
    const r = placeOnCanvas(ink(true), phase, polar(4, 300, { x: 100, y: 100 }), MIN_PX);
    expect(r.state.operations[0]!.b.y).toBeCloseTo(100, 9);
    expect(r.state.operations[0]!.b.x).toBeCloseTo(400, 6);
  });

  it('a Line placed 10 px from an earlier endpoint commits exactly on it (the polyline closes)', () => {
    const r = placeOnCanvas(ink(true, [line({ x: 100, y: 100 }, { x: 400, y: 105 })]),
      preview('Line', { x: 400, y: 300 }), { x: 108, y: 109 }, MIN_PX);
    expect(r.state.operations.at(-1)).toMatchObject({ a: { x: 400, y: 300 }, b: { x: 100, y: 100 } });
  });

  it('the first point A of an armed Line snaps to an anchor too', () => {
    const r = placeOnCanvas(ink(true, [line({ x: 300, y: 300 }, { x: 500, y: 300 })]), armed('Line'), { x: 509, y: 292 }, MIN_PX);
    expect(r.nextPhase).toEqual({ kind: 'Preview', tool: 'Line', a: { x: 500, y: 300 } });
  });

  it('assist off: the same inputs commit exactly as drawn (B.4)', () => {
    const r = placeOnCanvas(ink(false, [line({ x: 100, y: 100 }, { x: 400, y: 105 })]),
      preview('Line', { x: 400, y: 300 }), { x: 108, y: 109 }, MIN_PX);
    expect(r.state.operations.at(-1)).toMatchObject({ b: { x: 108, y: 109 } });
    const shown = previewGeometry({ ink: ink(false), phase: preview('Line', A) }, polar(4));
    expect(shown?.b).toEqual(polar(4));
  });

  it('a Rect dragged to 5 % off square commits as a square-sized box', () => {
    const r = placeOnCanvas(ink(true), preview('Rect', { x: 100, y: 100 }), { x: 300, y: 290 }, MIN_PX);
    expect(r.state.operations[0]).toMatchObject({ tool: 'Rect', b: { x: 300, y: 300 } });
  });

  it('a freehand stroke around a circle commits as one Circle with the raw stroke attached; assist off keeps the Free stroke', () => {
    const pts = arc(C.x, C.y, 100, 100, 0, 360);
    const phase: DrawPhase = { kind: 'Preview', tool: 'Free', a: pts[0]!, points: pts.slice(0, -1) };
    const last = pts[pts.length - 1]!;
    const on = placeOnCanvas(ink(true), phase, last, MIN_PX);
    expect(on.state.operations).toHaveLength(1);
    expect(on.state.operations[0]).toMatchObject({ tool: 'Circle', colour: ink(true).colour, widthPx: ink(true).widthPx });
    expect(on.state.operations[0]!.rawStroke).toMatchObject({ tool: 'Free' });
    expect(on.nextPhase).toEqual({ kind: 'Move' });

    const off = placeOnCanvas(ink(false), phase, last, MIN_PX);
    expect(off.state.operations).toHaveLength(1);
    expect(off.state.operations[0]).toMatchObject({ tool: 'Free' });
    expect(off.state.operations[0]!.rawStroke).toBeUndefined();
    expect(off.state.operations[0]!.points!.length).toBeGreaterThan(20);
  });

  it('a signature committed with the assist on stays a Free stroke with no rawStroke', () => {
    const pts = Array.from({ length: 101 }, (_, i) => ({ x: 100 + 4 * i, y: 300 + 30 * Math.sin(i / 100 * 4 * Math.PI) }));
    const phase: DrawPhase = { kind: 'Preview', tool: 'Free', a: pts[0]!, points: pts.slice(0, -1) };
    const r = placeOnCanvas(ink(true), phase, pts[100]!, MIN_PX);
    expect(r.state.operations[0]).toMatchObject({ tool: 'Free' });
    expect(r.state.operations[0]!.rawStroke).toBeUndefined();
  });

  it('B.2: the first model undo of a correction gives back the raw stroke, the second removes it', () => {
    const pts = arc(C.x, C.y, 100, 100, 0, 360);
    const phase: DrawPhase = { kind: 'Preview', tool: 'Free', a: pts[0]!, points: pts.slice(0, -1) };
    const s = placeOnCanvas(ink(true, [line({ x: 10, y: 10 }, { x: 90, y: 10 })]), phase, pts[pts.length - 1]!, MIN_PX).state;
    expect(s.operations.map((o) => o.tool)).toEqual(['Line', 'Circle']);
    const once = undo(s);
    expect(once.operations.map((o) => o.tool)).toEqual(['Line', 'Free']);
    expect(once.operations[1]!.points!.length).toBeGreaterThan(20);
    const twice = undo(once);
    expect(twice.operations.map((o) => o.tool)).toEqual(['Line']);
    expect(undo(twice).operations).toEqual([]);
  });
});
