// v8-K1 [test] - fill engine (floodFill, closeEndpoints).
// Validates: docs/spec-debate/v8/PROPOSAL-fill-tool.md "Leak prevention" 1-4 and "Acceptance":
//            (1) gap closing: a 4 px gap in an outline still fills only the inside, a 12 px gap is refused as 'leak';
//            (2) endpoint closing ("lam not diem"): a stroke end within closePx of its own start or of another stroke's
//                endpoint is snapped; only the final point moves; the input is never mutated; nothing close returns the
//                same array reference;
//            (3) leak guard: a region > 50 % of a canvas that has ink is refused unless allowLarge; an empty canvas may be
//                filled;
//            (4) a seed on a line nudges to a free pixel within 3 px, else 'on-line'; a seed outside is 'out-of-bounds'.
//            docs/spec-debate/v8/review-codex.md finding 7: a thin enclosed region must never be reported as ok with area 0.
//            Output contract (fillEngine.ts header): spans are flat [y, x0, x1] triples, x1 inclusive, sorted by y then x0.
// Interface source: apps/web/src/draw/model/fillEngine.ts. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import { closeEndpoints, floodFill, type FillOutcome } from '../../src/draw/model/fillEngine.ts';

const FC = { numRuns: 100, seed: 42 } as const;

// ---- mask helpers (1 = ink) -------------------------------------------------------------------------

const newMask = (w: number, h: number): Uint8Array => new Uint8Array(w * h);
const solid = (m: Uint8Array, w: number, x0: number, y0: number, x1: number, y1: number): void => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y * w + x] = 1;
};
const clearArea = (m: Uint8Array, w: number, x0: number, y0: number, x1: number, y1: number): void => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y * w + x] = 0;
};
/** Rectangle outline of thickness `t` over the inclusive bounds x0..x1, y0..y1. */
const outline = (m: Uint8Array, w: number, x0: number, y0: number, x1: number, y1: number, t: number): void => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x < x0 + t || x > x1 - t || y < y0 + t || y > y1 - t) m[y * w + x] = 1;
    }
  }
};

type Ok = Extract<FillOutcome, { ok: true }>;
const expectOk = (r: FillOutcome): Ok => {
  if (!r.ok) throw new Error(`expected ok, got reason '${r.reason}'`);
  return r;
};
const triples = (spans: readonly number[]): Array<readonly [y: number, x0: number, x1: number]> => {
  const out: Array<readonly [number, number, number]> = [];
  for (let i = 0; i + 2 < spans.length; i += 3) out.push([spans[i]!, spans[i + 1]!, spans[i + 2]!]);
  return out;
};
const covers = (spans: readonly number[], x: number, y: number): boolean =>
  triples(spans).some(([sy, x0, x1]) => sy === y && x >= x0 && x <= x1);

/** The span contract of an ok outcome; returns the list of problems (empty when it holds). */
const spanProblems = (r: Ok, mask: Uint8Array, w: number, h: number): string[] => {
  const problems: string[] = [];
  if (r.spans.length % 3 !== 0) problems.push('span array length is not a multiple of 3');
  const list = triples(r.spans);
  let sum = 0;
  let prev: readonly [number, number, number] | null = null;
  for (const t of list) {
    const [y, x0, x1] = t;
    if (!Number.isInteger(y) || !Number.isInteger(x0) || !Number.isInteger(x1)) problems.push(`non-integer span ${t.join(',')}`);
    if (y < 0 || y >= h || x0 < 0 || x1 >= w || x0 > x1) problems.push(`span out of bounds or reversed ${t.join(',')}`);
    if (prev !== null) {
      const ordered = y > prev[0] || (y === prev[0] && x0 > prev[2]);
      if (!ordered) problems.push(`span ${t.join(',')} is not after ${prev.join(',')} (unsorted or overlapping)`);
    }
    sum += x1 - x0 + 1;
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1) && y >= 0 && y < h; x++) {
      if (mask[y * w + x] !== 0) { problems.push(`span covers ORIGINAL ink pixel (${x},${y})`); break; }
    }
    prev = t;
  }
  if (sum !== r.area) problems.push(`area ${r.area} != summed span lengths ${sum}`);
  if (r.area <= 0) problems.push('ok with area 0');
  return problems;
};

// ---- floodFill: gaps, leak guard --------------------------------------------------------------------

describe('floodFill gap closing and leak guard (PROPOSAL-fill-tool: leak prevention 1 and 3, Acceptance)', () => {
  const W = 200;
  const H = 200;
  const boxWithGap = (gapW: number): Uint8Array => {
    const m = newMask(W, H);
    outline(m, W, 50, 50, 149, 149, 2); // 100 x 100 box, 2 px line
    const gx0 = 100 - Math.floor(gapW / 2);
    clearArea(m, W, gx0, 50, gx0 + gapW - 1, 51); // gap in the top edge, through both line rows
    return m;
  };

  // Validates: Acceptance "closed polygon with a 4 px gap fills only the inside"
  it('4 px gap, gapPx 3: fills only the inside of the box, nothing outside', () => {
    const m = boxWithGap(4);
    const r = expectOk(floodFill(m, W, H, { x: 100, y: 100 }, { gapPx: 3 }));
    expect(spanProblems(r, m, W, H)).toEqual([]);
    expect(covers(r.spans, 100, 100)).toBe(true);
    expect(covers(r.spans, 10, 10)).toBe(false);
    for (const [y, x0, x1] of triples(r.spans)) {
      expect(y).toBeGreaterThanOrEqual(50);
      expect(y).toBeLessThanOrEqual(149);
      expect(x0).toBeGreaterThanOrEqual(50);
      expect(x1).toBeLessThanOrEqual(149);
    }
    expect(r.area).toBeLessThanOrEqual(100 * 100);
    expect(r.area).toBeGreaterThan(80 * 80); // most of the 96 x 96 interior is coloured
  });

  // Validates: Acceptance "with a 12 px gap it refuses ('leak') instead of flooding"
  it('12 px gap: the region escapes to more than 50 % of the canvas, so the fill is refused as leak', () => {
    const m = boxWithGap(12);
    const r = floodFill(m, W, H, { x: 100, y: 100 }, { gapPx: 3 });
    expect(r).toEqual({ ok: false, reason: 'leak' });
  });

  // Validates: leak guard 3 "A second click ... fills it (allowLarge)"
  it('12 px gap with allowLarge: the fill goes through and covers more than half the canvas', () => {
    const m = boxWithGap(12);
    const r = expectOk(floodFill(m, W, H, { x: 100, y: 100 }, { gapPx: 3, allowLarge: true }));
    expect(spanProblems(r, m, W, H)).toEqual([]);
    expect(r.area).toBeGreaterThan(0.5 * W * H);
    expect(covers(r.spans, 10, 10)).toBe(true);
  });

  // Validates: leak guard 3 (region > 50 % of the canvas on a canvas that has ink is refused)
  it('a fully closed box larger than 50 % of the canvas is refused as leak, and fills with allowLarge', () => {
    const m = newMask(W, H);
    outline(m, W, 20, 20, 179, 179, 2); // interior 156 x 156 = 24336 px = 60.8 % of 40000
    expect(floodFill(m, W, H, { x: 100, y: 100 })).toEqual({ ok: false, reason: 'leak' });
    const r = expectOk(floodFill(m, W, H, { x: 100, y: 100 }, { allowLarge: true }));
    expect(spanProblems(r, m, W, H)).toEqual([]);
    expect(r.area).toBeGreaterThan(0.5 * W * H);
  });

  // Validates: leak guard 3 (the leakFraction option is honoured)
  it('a closed box under the default fraction fills; a stricter leakFraction refuses the same box', () => {
    const m = newMask(W, H);
    outline(m, W, 50, 50, 149, 149, 2); // about 23 % of the canvas
    expectOk(floodFill(m, W, H, { x: 100, y: 100 }));
    expect(floodFill(m, W, H, { x: 100, y: 100 }, { leakFraction: 0.1 })).toEqual({ ok: false, reason: 'leak' });
  });
});

// ---- floodFill: empty canvas, seeds ----------------------------------------------------------------

describe('floodFill seeds (PROPOSAL-fill-tool: leak prevention 3 and 4)', () => {
  const W = 200;
  const H = 200;

  // Validates: "Empty canvas: filling the background is allowed"
  it('empty canvas: background fill is ok and covers every pixel', () => {
    const m = newMask(W, H);
    const r = expectOk(floodFill(m, W, H, { x: 10, y: 10 }));
    expect(spanProblems(r, m, W, H)).toEqual([]);
    expect(r.area).toBe(W * H);
  });

  // Validates: leak guard 4 (nudge to the nearest free pixel within 3 px)
  it('seed on a 5 px line nudges to the free pixel 3 px away', () => {
    const m = newMask(W, H);
    solid(m, W, 50, 98, 150, 102); // horizontal line, rows 98..102
    const r = expectOk(floodFill(m, W, H, { x: 100, y: 100 }, { allowLarge: true }));
    expect(spanProblems(r, m, W, H)).toEqual([]);
    expect(r.area).toBeGreaterThan(0);
  });

  // Validates: leak guard 4 (farther than 3 px from a free pixel -> message 'Tro vao giua vung')
  it("seed in the middle of a 7 px line, 4 px from any free pixel, is 'on-line'", () => {
    const m = newMask(W, H);
    solid(m, W, 50, 97, 150, 103); // rows 97..103, the seed row 100 is 4 px from rows 96 and 104
    expect(floodFill(m, W, H, { x: 100, y: 100 })).toEqual({ ok: false, reason: 'on-line' });
  });

  // Validates: floodFill header "seed outside -> out-of-bounds"
  it("seed outside the canvas is 'out-of-bounds'", () => {
    const m = newMask(W, H);
    const seeds: Point[] = [
      { x: -1, y: 5 }, { x: 5, y: -1 }, { x: W, y: 5 }, { x: 5, y: H }, { x: Number.NaN, y: 5 }, { x: 5, y: Number.POSITIVE_INFINITY },
    ];
    for (const seed of seeds) expect(floodFill(m, W, H, seed)).toEqual({ ok: false, reason: 'out-of-bounds' });
  });
});

// ---- floodFill: thin enclosed regions (review-codex finding 7) -------------------------------------

describe('floodFill thin enclosed regions (review-codex finding 7)', () => {
  // Validates: review-codex #7 "never commit/report a zero-area success"
  it('closed rectangle border x=40..45, y=40..60 on 100x100, seed (42,50): ok with area > 0', () => {
    const W = 100;
    const H = 100;
    const m = newMask(W, H);
    outline(m, W, 40, 40, 45, 60, 1);
    const r = expectOk(floodFill(m, W, H, { x: 42, y: 50 }));
    expect(spanProblems(r, m, W, H)).toEqual([]);
    expect(r.area).toBeGreaterThan(0);
    expect(covers(r.spans, 42, 50)).toBe(true);
    for (const [y, x0, x1] of triples(r.spans)) { // stays inside the border
      expect(y).toBeGreaterThan(40);
      expect(y).toBeLessThan(60);
      expect(x0).toBeGreaterThan(40);
      expect(x1).toBeLessThan(45);
    }
  });

  // Validates: review-codex #7 as a property over random thin rectangles
  it('property: a seed inside any closed thin rectangle is never ok with area 0, and the fill stays inside the border', () => {
    const W = 100;
    const H = 100;
    fc.assert(
      fc.property(
        fc.integer({ min: 5, max: 60 }), fc.integer({ min: 5, max: 60 }),
        fc.integer({ min: 3, max: 30 }), fc.integer({ min: 3, max: 30 }),
        fc.integer({ min: 0, max: 3 }),
        (x0, y0, rw, rh, gapPx) => {
          const m = newMask(W, H);
          outline(m, W, x0, y0, x0 + rw - 1, y0 + rh - 1, 1);
          const seed = { x: x0 + Math.floor(rw / 2), y: y0 + Math.floor(rh / 2) }; // always an interior pixel
          const r = floodFill(m, W, H, seed, { gapPx });
          expect(r.ok && r.area === 0).toBe(false);
          expect(r.ok).toBe(true);
          if (r.ok) {
            expect(r.area).toBeGreaterThan(0);
            expect(spanProblems(r, m, W, H)).toEqual([]);
            for (const [y, sx0, sx1] of triples(r.spans)) {
              expect(y).toBeGreaterThan(y0);
              expect(y).toBeLessThan(y0 + rh - 1);
              expect(sx0).toBeGreaterThan(x0);
              expect(sx1).toBeLessThan(x0 + rw - 1);
            }
          }
        },
      ),
      FC,
    );
  });
});

// ---- floodFill: span contract -----------------------------------------------------------------------

describe('floodFill span contract (fillEngine.ts header: [y, x0, x1], sorted, area, original ink)', () => {
  // Validates: spans sorted by y then x0, no overlaps, inside bounds, area = summed span lengths, never over ORIGINAL ink
  it('property: every ok result on random scenes satisfies the span contract', () => {
    const W = 60;
    const H = 60;
    const rectArb = fc.record({
      x: fc.integer({ min: 0, max: 55 }), y: fc.integer({ min: 0, max: 55 }),
      w: fc.integer({ min: 1, max: 30 }), h: fc.integer({ min: 1, max: 30 }),
      ring: fc.boolean(),
    });
    let okRuns = 0;
    fc.assert(
      fc.property(
        fc.array(rectArb, { maxLength: 6 }),
        fc.record({ x: fc.integer({ min: -2, max: 62 }), y: fc.integer({ min: -2, max: 62 }) }),
        fc.integer({ min: 0, max: 3 }),
        fc.boolean(),
        (rects, seed, gapPx, allowLarge) => {
          const m = newMask(W, H);
          for (const r of rects) {
            const x1 = Math.min(W - 1, r.x + r.w - 1);
            const y1 = Math.min(H - 1, r.y + r.h - 1);
            if (r.ring) outline(m, W, r.x, r.y, x1, y1, 1);
            else solid(m, W, r.x, r.y, x1, y1);
          }
          const before = m.slice();
          const out = floodFill(m, W, H, seed, { gapPx, allowLarge });
          expect(Array.from(m)).toEqual(Array.from(before)); // the barrier mask is not modified
          if (out.ok) {
            okRuns++;
            expect(spanProblems(out, m, W, H)).toEqual([]);
          } else {
            const inside = seed.x >= 0 && seed.x < W && seed.y >= 0 && seed.y < H;
            if (!inside) expect(out.reason).toBe('out-of-bounds');
            else expect(['on-line', 'leak']).toContain(out.reason);
            if (allowLarge && inside && out.reason === 'leak') throw new Error('leak refused although allowLarge is true');
          }
        },
      ),
      FC,
    );
    expect(okRuns).toBeGreaterThan(0); // the property is not vacuous
  });
});

// ---- closeEndpoints ---------------------------------------------------------------------------------

describe('closeEndpoints (PROPOSAL-fill-tool: leak prevention 2, "lam not diem")', () => {
  const P = (x: number, y: number): Point => Object.freeze({ x, y });
  const frozen = (pts: readonly Point[]): readonly Point[] => Object.freeze([...pts]);

  // Validates: "a stroke whose end is within closePx of its own start is snapped closed"
  it('end near its own start: the start point is appended', () => {
    const pts = frozen([P(10, 10), P(60, 10), P(60, 60), P(12, 11)]);
    const out = closeEndpoints(pts, [], 14);
    expect(out).toHaveLength(5);
    expect(out.slice(0, 4)).toEqual(pts);
    expect(out[4]).toEqual({ x: 10, y: 10 });
  });

  // Validates: "... or of another stroke's endpoint: snap the last point; never moves any point except the final one"
  it('end near an anchor: only the last point snaps onto the anchor, the others are untouched', () => {
    const pts = frozen([P(10, 10), P(60, 60), P(100, 100)]);
    const before = JSON.stringify(pts);
    const out = closeEndpoints(pts, [P(105, 102), P(300, 300)], 14);
    expect(out).toHaveLength(3);
    expect(out[0]).toEqual({ x: 10, y: 10 });
    expect(out[1]).toEqual({ x: 60, y: 60 });
    expect(out[2]).toEqual({ x: 105, y: 102 });
    expect(JSON.stringify(pts)).toBe(before); // the input was not mutated
  });

  // Validates: "Returns the input array untouched (same reference) when nothing is close"
  it('nothing close returns the same array reference', () => {
    const pts = frozen([P(10, 10), P(60, 10), P(60, 60), P(120, 120)]);
    expect(closeEndpoints(pts, [P(300, 300)], 14)).toBe(pts);
    expect(closeEndpoints(pts, [], 14)).toBe(pts);
  });

  // Validates: anchors beyond closePx do not attract
  it('an anchor just beyond closePx does not attract the end', () => {
    const pts = frozen([P(10, 10), P(60, 60), P(100, 100)]);
    expect(closeEndpoints(pts, [P(115, 100)], 14)).toBe(pts);
  });

  // Validates: "a stroke shorter than closePx is not self-closed" (an open scribble is not a loop)
  it('a stroke shorter than closePx is not self-closed (two points)', () => {
    const pts = frozen([P(10, 10), P(12, 10)]);
    expect(closeEndpoints(pts, [], 14)).toBe(pts);
  });

  // Validates: same rule with three or more points whose total length is below closePx
  it('a stroke whose whole length is shorter than closePx is not self-closed (three points)', () => {
    const pts = frozen([P(10, 10), P(12, 10), P(14, 11)]);
    expect(closeEndpoints(pts, [], 14)).toBe(pts);
  });

  // Validates: guard for degenerate input
  it('fewer than two points, or closePx <= 0, returns the input unchanged', () => {
    const one = frozen([P(1, 1)]);
    expect(closeEndpoints(one, [P(1, 2)], 14)).toBe(one);
    const pts = frozen([P(10, 10), P(60, 10), P(60, 60), P(11, 11)]);
    expect(closeEndpoints(pts, [], 0)).toBe(pts);
  });

  // Validates: invariants for every input: only the final point may change, input not mutated, same reference when
  //            neither the start nor an anchor is within closePx of the end
  it('property: only the final point changes or the start is appended; the input is never mutated', () => {
    const pt = fc.record({ x: fc.integer({ min: 0, max: 200 }), y: fc.integer({ min: 0, max: 200 }) });
    fc.assert(
      fc.property(
        fc.array(pt, { minLength: 2, maxLength: 12 }), fc.array(pt, { maxLength: 4 }), fc.integer({ min: 1, max: 24 }),
        (raw, anchors, closePx) => {
          const pts = frozen(raw.map((p) => P(p.x, p.y)));
          const snapshot = JSON.stringify(pts);
          const out = closeEndpoints(pts, anchors, closePx);
          expect(JSON.stringify(pts)).toBe(snapshot);
          const end = pts[pts.length - 1]!;
          const start = pts[0]!;
          const near = (a: Point): boolean => Math.hypot(a.x - end.x, a.y - end.y) <= closePx;
          if (out === pts) return;
          expect(near(start) || anchors.some(near)).toBe(true);
          if (out.length === pts.length + 1) {
            expect(out.slice(0, pts.length)).toEqual(pts);
            expect(out[out.length - 1]).toEqual(start);
          } else {
            expect(out).toHaveLength(pts.length);
            expect(out.slice(0, -1)).toEqual(pts.slice(0, -1));
            expect(anchors).toContainEqual(out[out.length - 1]);
          }
        },
      ),
      FC,
    );
  });

  // Validates: "nothing close -> same array reference" as a property
  it('property: when neither the start nor any anchor is within closePx of the end, the same reference comes back', () => {
    const pt = fc.record({ x: fc.integer({ min: 0, max: 400 }), y: fc.integer({ min: 0, max: 400 }) });
    fc.assert(
      fc.property(
        fc.array(pt, { minLength: 2, maxLength: 10 }), fc.array(pt, { maxLength: 4 }), fc.integer({ min: 1, max: 24 }),
        (raw, anchors, closePx) => {
          const pts = frozen(raw.map((p) => P(p.x, p.y)));
          const end = pts[pts.length - 1]!;
          const near = (a: Point): boolean => Math.hypot(a.x - end.x, a.y - end.y) <= closePx;
          fc.pre(!near(pts[0]!) && !anchors.some(near));
          expect(closeEndpoints(pts, anchors, closePx)).toBe(pts);
        },
      ),
      FC,
    );
  });
});
