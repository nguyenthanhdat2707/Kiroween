// v7 [test] - dot grid and anchor snapping, pure model: draw/model/grid.ts (gridPoints, stepGridSnap) and
// draw/model/assist.ts (snapDrawPoint, stepDrawSnap).
// Validates docs/spec-debate/v7/DECISION-v7.md section 3 ("Dot grid and anchor snapping"):
//   V7-3.points    dots every 0.5 document cm (96 / 2.54 / 2 = 18.8976 px) at indexed multiples col * spacing, row * spacing;
//                  resize crops or reveals cells, nothing drifts
//   V7-3.priority  existing anchor within 18 px > grid dot within min(9 px, spacing / 2) > existing angle / square rules
//   V7-3.hysteresis grid target is retained until > 13 px away; an eligible anchor identity is retained within 18 px;
//                  eligible anchors override a retained grid dot; exact ties resolve by input order; a deleted anchor
//                  (owner no longer in the operations) or a changed grid spacing invalidates the retained target
//   V7-3.inset     targets within 2 px of the canvas edge are not eligible
//   V7-3.gates     Shape Assist off disables all snapping; Dot grid off disables grid snapping only; Free, ErasePen, EraseShape,
//                  Curve and Circle/Square/stamp radii (Preview) never snap
// Interface source: apps/web/src/draw/model/grid.ts, draw/model/assist.ts (snapDrawPoint, stepDrawSnap), model/index.ts
//   (SnapAnchor, SnapState, DrawPhase), docs/build/v7/REPORT-completion-grid.md section 5 item 5.
// Thresholds are pinned on both sides with a margin (8.9 / 9.1, 12.9 / 13.1, 17.9 / 18.1), never exactly on the edge.
// fast-check seed 20261201.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import type { DrawOperation, DrawPhase, DrawTool, SnapAnchor, SnapState } from '../../src/model/index.ts';
import { GUIDES } from '../../src/model/guideConstants.ts';
import { gridPoints, stepGridSnap } from '../../src/draw/model/grid.ts';
import { snapDrawPoint, stepDrawSnap } from '../../src/draw/model/assist.ts';

const FC = { numRuns: 100, seed: 20261201 } as const;
const S = 0.5 * 96 / 2.54;
const P = (x: number, y: number): Point => ({ x, y });
const dot = (col: number, row: number): Point => P(col * S, row * S);
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const op = (tool: DrawTool, a: Point, b: Point, extra: Partial<DrawOperation> = {}): DrawOperation =>
  ({ tool, a, b, colour: '#7C3AED', widthPx: 8, ...extra });
const anchor = (owner: DrawOperation, index: number, point: Point): SnapAnchor => ({ owner, index, point });
const deepFreeze = <T>(value: T): T => {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
};
const NO_GRID = { enabled: false } as const;
const D = dot(10, 10); // interior dot, (188.98, 188.98)

// ---- gridPoints (V7-3.points) ----------------------------------------------------------------------

describe('gridPoints: indexed multiples of the 0.5 cm spacing (V7-3.points)', () => {
  it('the default spacing is 0.5 document cm = 96 / 2.54 / 2 CSS px', () => {
    expect(GUIDES.spacingPx).toBe(S);
    expect(S).toBeCloseTo(18.8976, 4);
    expect(gridPoints(800, 600)).toEqual(gridPoints(800, 600, S));
  });

  it('an 800 x 600 canvas has 43 columns x 32 rows, in row-major order, each coordinate exactly col * spacing / row * spacing', () => {
    const pts = gridPoints(800, 600);
    expect(pts).toHaveLength(43 * 32);
    pts.forEach((p, i) => {
      expect(p.x).toBe((i % 43) * S);
      expect(p.y).toBe(Math.floor(i / 43) * S);
    });
    expect(pts[0]).toEqual(P(0, 0));
    expect(pts[pts.length - 1]).toEqual(P(42 * S, 31 * S));
  });

  it('a zero-size canvas has the single origin dot; negative or non-finite sizes and spacings have none', () => {
    expect(gridPoints(0, 0)).toEqual([P(0, 0)]);
    for (const [w, h, s] of [[-1, 100, S], [100, -1, S], [Number.NaN, 100, S], [100, Number.POSITIVE_INFINITY, S],
      [100, 100, 0], [100, 100, -5], [100, 100, Number.NaN]] as const) {
      expect(gridPoints(w, h, s), `${w}x${h} @ ${s}`).toEqual([]);
    }
  });

  it('property: coordinates are exact multiples, counts match floor(size / spacing) + 1, and growing the canvas only appends dots (no drift) (seed 20261201)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 1200 }), fc.integer({ min: 0, max: 800 }), fc.integer({ min: 0, max: 600 }),
      fc.double({ min: 12, max: 60, noNaN: true }),
      (w, h, extra, spacing) => {
        const pts = gridPoints(w, h, spacing);
        const cols = Math.floor(w / spacing) + 1; const rows = Math.floor(h / spacing) + 1;
        expect(pts).toHaveLength(cols * rows);
        expect(pts.every((p, i) => p.x === (i % cols) * spacing && p.y === Math.floor(i / cols) * spacing)).toBe(true);
        const lookup = new Set(gridPoints(w + extra, h, spacing).map((p) => `${p.x},${p.y}`));
        expect(pts.every((p) => lookup.has(`${p.x},${p.y}`))).toBe(true);
      },
    ), { ...FC, numRuns: 40 });
  });

  it('a 1000 x 1000 canvas keeps its last column at 52 * spacing (no accumulated rounding)', () => {
    const pts = gridPoints(1000, 1000);
    expect(pts.some((p) => p.x === 52 * S && p.y === 52 * S)).toBe(true);
    expect(pts.filter((p) => p.y === 0).map((p) => p.x)).toEqual(Array.from({ length: 53 }, (_, i) => i * S));
  });
});

// ---- stepGridSnap: grid capture and hysteresis (V7-3.priority, V7-3.hysteresis) ---------------------

describe('stepGridSnap: grid capture radius min(9 px, spacing / 2)', () => {
  const grid = (p: Point, previous?: SnapState, options = {}): SnapState => stepGridSnap(previous, p, [], options);

  it('captures a dot at 8.9 px (horizontal, vertical, diagonal) and not at 9.1 px', () => {
    expect(grid(P(D.x + 8.9, D.y)).target).toEqual({ kind: 'grid', point: D });
    expect(grid(P(D.x, D.y - 8.9)).target).toEqual({ kind: 'grid', point: D });
    expect(grid(P(D.x + 6.3, D.y + 6.3)).target).toEqual({ kind: 'grid', point: D }); // 8.91 px
    expect(grid(P(D.x + 9.1, D.y)).target).toBeNull();
    expect(grid(P(D.x - 9.1, D.y)).target).toBeNull();
    expect(grid(P(D.x + 6.5, D.y - 6.5)).target).toBeNull(); // 9.19 px
  });

  it('a point exactly on a dot snaps to that dot and `from` is a copy of the input, not the same object', () => {
    const p = D;
    const s = grid(p);
    expect(s.target).toEqual({ kind: 'grid', point: D });
    expect(s.from).toEqual(p);
    expect(s.from).not.toBe(p);
  });

  it('with a small spacing the radius is spacing / 2 (spacing 10: 4.82 px snaps, 5.08 px does not; spacing 30: 8.9 px snaps, 9.1 px does not)', () => {
    expect(grid(P(103.4, 103.4), undefined, { spacing: 10 }).target).toEqual({ kind: 'grid', point: P(100, 100) });
    expect(grid(P(103.6, 103.6), undefined, { spacing: 10 }).target).toBeNull();
    expect(grid(P(98.9, 90), undefined, { spacing: 30 }).target).toEqual({ kind: 'grid', point: P(90, 90) });
    expect(grid(P(99.1, 90), undefined, { spacing: 30 }).target).toBeNull();
  });

  it('is off when enabled is false or the spacing is not a positive finite number', () => {
    expect(grid(P(D.x + 1, D.y), undefined, { enabled: false }).target).toBeNull();
    for (const spacing of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(grid(P(D.x, D.y), undefined, { spacing }).target, `${spacing}`).toBeNull();
    }
  });

  it('non-finite input yields no target', () => {
    expect(grid(P(Number.NaN, 5)).target).toBeNull();
    expect(grid(P(5, Number.POSITIVE_INFINITY)).target).toBeNull();
  });

  it('a retained dot holds until the pointer is more than 13 px away: 12.87 px diagonal stays, 13.11 px releases', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    expect(grid(P(D.x + 9.1, D.y + 9.1)).target).toBeNull(); // would not capture on its own
    expect(grid(P(D.x + 9.1, D.y + 9.1), held).target).toEqual({ kind: 'grid', point: D });
    expect(grid(P(D.x + 9.27, D.y + 9.27), held).target).toBeNull(); // 13.11 px
  });

  it('retention beats a nearer dot (12.9 px from the held dot, 6 px from the next); at 13.1 px it moves to the nearer dot', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    expect(grid(P(D.x + 12.9, D.y), held).target).toEqual({ kind: 'grid', point: D });
    expect(grid(P(D.x + 13.1, D.y), held).target).toEqual({ kind: 'grid', point: dot(11, 10) });
  });

  it('a retained target that is not on the current grid (spacing changed or stale point) is discarded', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    // spacing 20: D is not a multiple of 20, so the held dot is dropped and the nearest 20-px dot is captured instead.
    expect(grid(P(D.x + 9.1, D.y + 9.1), held, { spacing: 20 }).target).toEqual({ kind: 'grid', point: P(200, 200) });
    const stale: SnapState = { from: P(100.5, 100), target: { kind: 'grid', point: P(100.5, 100) } };
    expect(grid(P(100.5, 100), stale).target).not.toEqual(stale.target);
  });

  it('retention stops when the grid is switched off', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    expect(grid(P(D.x + 3, D.y), held, { enabled: false }).target).toBeNull();
  });
});

describe('stepGridSnap: existing anchors (V7-3.priority, V7-3.hysteresis)', () => {
  const A = op('Line', P(100, 100), P(300, 100));
  const B = op('Line', P(130, 400), P(400, 400));
  const aA = anchor(A, 0, P(100, 100));
  const aB = anchor(B, 0, P(130, 100));
  const step = (p: Point, anchors: readonly SnapAnchor[], previous?: SnapState, options: object = NO_GRID): SnapState =>
    stepGridSnap(previous, p, anchors, options);

  it('captures an anchor at 17.9 px and not at 18.1 px (grid off)', () => {
    expect(step(P(117.9, 100), [aA]).target).toMatchObject({ kind: 'anchor', anchor: aA, point: P(100, 100) });
    expect(step(P(118.1, 100), [aA]).target).toBeNull();
  });

  it('an anchor 16 px away beats a grid dot 1.4 px away; at 18.1 px from the anchor the dot wins', () => {
    const anchorPoint = P(D.x + 16, D.y);
    const mine = anchor(A, 0, anchorPoint);
    const p = P(D.x + 1, D.y + 1);
    expect(stepGridSnap(undefined, p, [mine]).target).toMatchObject({ kind: 'anchor', point: anchorPoint });
    const far = anchor(A, 0, P(D.x + 1 + 18.1, D.y + 1));
    expect(stepGridSnap(undefined, p, [far]).target).toEqual({ kind: 'grid', point: D });
  });

  it('the nearer of two anchors wins, whatever the input order', () => {
    const near = anchor(A, 0, P(105, 100)); const farther = anchor(B, 0, P(112, 100));
    expect(step(P(100, 100), [near, farther]).target).toMatchObject({ point: P(105, 100) });
    expect(step(P(100, 100), [farther, near]).target).toMatchObject({ point: P(105, 100) });
  });

  it('exact ties resolve deterministically by input order', () => {
    const left = anchor(A, 0, P(90, 100)); const right = anchor(B, 0, P(110, 100));
    expect(step(P(100, 100), [left, right]).target).toMatchObject({ point: P(90, 100) });
    expect(step(P(100, 100), [right, left]).target).toMatchObject({ point: P(110, 100) });
  });

  it('a retained anchor identity wins within 18 px even when another anchor is nearer; beyond 18 px it is released', () => {
    const held: SnapState = { from: P(100, 100), target: { kind: 'anchor', anchor: aA, point: aA.point } };
    const near = anchor(B, 0, P(120, 100)); // 2.1 px from the pointer at 117.9
    expect(step(P(117.9, 100), [aA, near]).target).toMatchObject({ point: P(120, 100) }); // not held: nearest wins
    expect(step(P(117.9, 100), [aA, near], held).target).toMatchObject({ anchor: aA, point: P(100, 100) });
    expect(step(P(118.1, 100), [aA, near], held).target).toMatchObject({ anchor: near, point: P(120, 100) });
  });

  it('an anchor within 18 px overrides a retained grid dot', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    const a = anchor(A, 0, P(D.x + 15, D.y + 4));
    expect(stepGridSnap(held, P(D.x + 2, D.y), [a]).target).toMatchObject({ kind: 'anchor', point: a.point });
    expect(stepGridSnap(held, P(D.x + 2, D.y), []).target).toEqual({ kind: 'grid', point: D });
  });

  it('a deleted anchor (its owner is no longer in the list) or a shifted index does not stay retained', () => {
    const ghost = op('Line', P(100, 100), P(300, 100));
    const held: SnapState = { from: P(100, 100), target: { kind: 'anchor', anchor: anchor(ghost, 0, P(100, 100)), point: P(100, 100) } };
    expect(step(P(105, 100), [], held).target).toBeNull();
    expect(step(P(105, 100), [aB], held).target).toBeNull();
    // same owner object but index 0 is gone: only index 2 remains, 17.9 px away from the held point is irrelevant
    const shifted: SnapState = { from: P(100, 100), target: { kind: 'anchor', anchor: aA, point: aA.point } };
    const other = anchor(A, 2, P(300, 100));
    expect(step(P(105, 100), [other], shifted).target).toBeNull();
  });

  it('anchors with non-finite coordinates are ignored', () => {
    const bad = anchor(A, 0, P(Number.NaN, 100));
    expect(step(P(100, 100), [bad]).target).toBeNull();
    expect(step(P(100, 100), [bad, aA]).target).toMatchObject({ anchor: aA });
  });

  it('with the grid off, anchors still snap', () => {
    expect(stepGridSnap(undefined, P(105, 100), [aA], { enabled: false }).target).toMatchObject({ kind: 'anchor' });
  });
});

describe('stepGridSnap: canvas inset (V7-3.inset)', () => {
  const A = op('Line', P(0, 0), P(10, 10));
  const bounds = { width: 800, height: 600, enabled: false } as const;

  it('anchors 1.9 px from an edge are not eligible, 2.1 px are (left, right, top, bottom)', () => {
    const t = (pt: Point, p: Point): SnapState['target'] => stepGridSnap(undefined, p, [anchor(A, 0, pt)], bounds).target;
    expect(t(P(1.9, 100), P(5, 100))).toBeNull();
    expect(t(P(2.1, 100), P(5, 100))).toMatchObject({ kind: 'anchor' });
    expect(t(P(798.1, 100), P(790, 100))).toBeNull();
    expect(t(P(797.9, 100), P(790, 100))).toMatchObject({ kind: 'anchor' });
    expect(t(P(100, 1.9), P(100, 8))).toBeNull();
    expect(t(P(100, 2.1), P(100, 8))).toMatchObject({ kind: 'anchor' });
    expect(t(P(100, 598.1), P(100, 590))).toBeNull();
    expect(t(P(100, 597.9), P(100, 590))).toMatchObject({ kind: 'anchor' });
  });

  it('the inset is configurable and a retained anchor that falls outside it is dropped', () => {
    const a = anchor(A, 0, P(4, 100));
    expect(stepGridSnap(undefined, P(8, 100), [a], { ...bounds, inset: 5 }).target).toBeNull();
    const held: SnapState = { from: P(4, 100), target: { kind: 'anchor', anchor: a, point: a.point } };
    expect(stepGridSnap(held, P(8, 100), [a], bounds).target).toMatchObject({ kind: 'anchor' });
    expect(stepGridSnap(held, P(8, 100), [a], { ...bounds, inset: 5 }).target).toBeNull();
  });

  it('grid dots on the edge (row 0 / column 0) are not eligible; interior dots next to them are', () => {
    const o = { width: 800, height: 600 };
    expect(stepGridSnap(undefined, P(1, 1), [], o).target).toBeNull(); // nearest dot is (0, 0)
    expect(stepGridSnap(undefined, P(3 * S, 1), [], o).target).toBeNull(); // row 0
    expect(stepGridSnap(undefined, P(1, 3 * S), [], o).target).toBeNull(); // column 0
    expect(stepGridSnap(undefined, P(S + 1, S + 1), [], o).target).toEqual({ kind: 'grid', point: dot(1, 1) });
    expect(stepGridSnap(undefined, P(42 * S - 1, 10 * S), [], o).target).toEqual({ kind: 'grid', point: dot(42, 10) });
  });

  it('a retained grid dot that is no longer eligible (canvas shrank) is dropped', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    expect(stepGridSnap(held, P(D.x + 3, D.y), [], { width: 180, height: 600 }).target).toBeNull();
  });
});

describe('stepGridSnap: purity and invariants', () => {
  it('is deterministic and does not mutate frozen inputs', () => {
    const owner = op('Line', P(100, 100), P(300, 100));
    const anchors = deepFreeze<readonly SnapAnchor[]>([anchor(owner, 0, P(100, 100)), anchor(owner, 1, P(300, 100))]);
    const previous = deepFreeze<SnapState>({ from: P(1, 1), target: { kind: 'grid', point: D } });
    const options = deepFreeze({ width: 800, height: 600 });
    const before = JSON.stringify([anchors, previous, options]);
    const a = stepGridSnap(previous, P(110, 100), anchors, options);
    expect(stepGridSnap(previous, P(110, 100), anchors, options)).toEqual(a);
    expect(JSON.stringify([anchors, previous, options])).toBe(before);
  });

  it('property: the target is the nearest eligible anchor within 18 px, else a grid dot within min(9, spacing/2) on the grid, else none (seed 20261201)', () => {
    const owner = op('Line', P(0, 0), P(1, 1));
    fc.assert(fc.property(
      fc.array(fc.record({ x: fc.integer({ min: 0, max: 400 }), y: fc.integer({ min: 0, max: 400 }) }), { maxLength: 6 }),
      fc.double({ min: 0, max: 400, noNaN: true }), fc.double({ min: 0, max: 400, noNaN: true }), fc.boolean(),
      (pts, x, y, gridOn) => {
        const anchors = pts.map((pt, i) => anchor(owner, i, pt));
        const p = P(x, y);
        const s = stepGridSnap(undefined, p, anchors, { enabled: gridOn });
        const inReach = anchors.map((a) => dist(p, a.point)).filter((d) => d <= GUIDES.anchorPx);
        if (inReach.length > 0) {
          expect(s.target?.kind).toBe('anchor');
          expect(dist(p, s.target!.point)).toBeCloseTo(Math.min(...inReach), 9);
        } else if (s.target) {
          expect(gridOn).toBe(true);
          expect(s.target.kind).toBe('grid');
          expect(dist(p, s.target.point)).toBeLessThanOrEqual(Math.min(GUIDES.gridCapturePx, S / 2) + 1e-9);
          expect(Math.abs(s.target.point.x / S - Math.round(s.target.point.x / S))).toBeLessThan(1e-9);
          expect(Math.abs(s.target.point.y / S - Math.round(s.target.point.y / S))).toBeLessThan(1e-9);
        }
        if (!s.target && gridOn) {
          const nearest = P(Math.round(x / S) * S, Math.round(y / S) * S);
          expect(dist(p, nearest)).toBeGreaterThan(Math.min(GUIDES.gridCapturePx, S / 2) - 1e-9);
        }
      },
    ), FC);
  });
});

// ---- snapDrawPoint / stepDrawSnap: priority and gates (V7-3.priority, V7-3.gates) -------------------

describe('snapDrawPoint: priority anchor > grid > angle / square (V7-3.priority)', () => {
  const GRID_ON = { enabled: true, width: 800, height: 600 } as const;
  const lineFrom = (a: Point): DrawPhase => ({ kind: 'Preview', tool: 'Line', a });
  const polar = (a: Point, deg: number, r: number): Point => P(a.x + r * Math.cos(deg * Math.PI / 180), a.y + r * Math.sin(deg * Math.PI / 180));

  it('preconditions of the priority fixtures hold (the dot and the anchor really are in range)', () => {
    const p = polar(P(100, 100), 3, 300);
    expect(dist(p, P(Math.round(p.x / S) * S, Math.round(p.y / S) * S))).toBeLessThanOrEqual(9);
    expect(dist(p, P(390, 120))).toBeLessThanOrEqual(18);
  });

  it('Line preview: grid off -> angle snap (3 deg to 0 deg); grid on -> the nearby dot instead; an existing anchor beats both', () => {
    const phase = lineFrom(P(100, 100));
    const p = polar(P(100, 100), 3, 300);
    const angled = snapDrawPoint(phase, p, [], true, NO_GRID);
    expect(angled.x).toBeCloseTo(400, 6);
    expect(angled.y).toBeCloseTo(100, 6);
    const gridDot = P(Math.round(p.x / S) * S, Math.round(p.y / S) * S);
    expect(snapDrawPoint(phase, p, [], true, GRID_ON)).toEqual(gridDot);
    const existing = op('Line', P(390, 500), P(390, 120));
    expect(snapDrawPoint(phase, p, [existing], true, GRID_ON)).toEqual(P(390, 120));
    expect(snapDrawPoint(phase, p, [existing], true, NO_GRID)).toEqual(P(390, 120));
  });

  it('Line angle rule: 6.5 deg snaps to the axis, 7.5 deg does not (grid off, no anchors)', () => {
    const phase = lineFrom(P(100, 100));
    expect(snapDrawPoint(phase, polar(P(100, 100), 6.5, 300), [], true, NO_GRID).y).toBeCloseTo(100, 6);
    const free = polar(P(100, 100), 7.5, 300);
    expect(snapDrawPoint(phase, free, [], true, NO_GRID)).toEqual(free);
  });

  it('Line angle rule also snaps to 45 and 90 deg', () => {
    const phase = lineFrom(P(100, 100));
    const at45 = snapDrawPoint(phase, polar(P(100, 100), 47, 200), [], true, NO_GRID);
    expect(at45.x - 100).toBeCloseTo(at45.y - 100, 6);
    const at90 = snapDrawPoint(phase, polar(P(100, 100), 87, 200), [], true, NO_GRID);
    expect(at90.x).toBeCloseTo(100, 6);
  });

  it('Rect preview square rule: |w-h| within 9.5 % snaps to a square (also with negative direction), 10.5 % does not; a nearby dot wins over the square', () => {
    const phase: DrawPhase = { kind: 'Preview', tool: 'Rect', a: P(100, 100) };
    expect(snapDrawPoint(phase, P(300, 295), [], true, NO_GRID)).toEqual(P(300, 300));
    expect(snapDrawPoint(phase, P(300, 281), [], true, NO_GRID)).toEqual(P(300, 300)); // 9.5 %
    expect(snapDrawPoint(phase, P(300, 279), [], true, NO_GRID)).toEqual(P(300, 279)); // 10.5 %
    expect(snapDrawPoint({ kind: 'Preview', tool: 'Rect', a: P(300, 300) }, P(100, 105), [], true, NO_GRID)).toEqual(P(100, 100));
    const p = P(300, 295);
    const dotP = P(16 * S, 16 * S);
    expect(dist(p, dotP)).toBeLessThanOrEqual(9);
    expect(snapDrawPoint(phase, p, [], true, GRID_ON)).toEqual(dotP);
  });

  it('Rect preview: an existing anchor beats the square rule', () => {
    const phase: DrawPhase = { kind: 'Preview', tool: 'Rect', a: P(100, 100) };
    const existing = op('Line', P(290, 500), P(290, 285));
    expect(snapDrawPoint(phase, P(300, 295), [existing], true, NO_GRID)).toEqual(P(290, 285));
  });

  it('Armed Line / Rect snap to any anchor (endpoints, corners, centre) and to dots', () => {
    const armedLine: DrawPhase = { kind: 'Armed', tool: 'Line' };
    const line = op('Line', P(100, 100), P(300, 100));
    expect(snapDrawPoint(armedLine, P(110, 108), [line], true, NO_GRID)).toEqual(P(100, 100));
    expect(snapDrawPoint(armedLine, P(205, 106), [line], true, NO_GRID)).toEqual(P(200, 100)); // midpoint
    const rect = op('Rect', P(300, 240), P(500, 360));
    expect(snapDrawPoint({ kind: 'Armed', tool: 'Rect' }, P(498, 242), [rect], true, NO_GRID)).toEqual(P(500, 240));
    expect(snapDrawPoint(armedLine, P(D.x + 3, D.y + 2), [], true, GRID_ON)).toEqual(D);
  });

  it('Armed Circle / Square / stamps snap only to existing centres (not to Line ends) and to dots', () => {
    const rect = op('Rect', P(300, 240), P(500, 360)); // centre (400, 300)
    const line = op('Line', P(100, 100), P(300, 100));
    for (const tool of ['Circle', 'Square', 'Star', 'Ellipse'] as const) {
      const armed: DrawPhase = { kind: 'Armed', tool };
      expect(snapDrawPoint(armed, P(410, 305), [rect], true, NO_GRID), tool).toEqual(P(400, 300));
      expect(snapDrawPoint(armed, P(105, 105), [line], true, NO_GRID), `${tool} vs Line end`).toEqual(P(105, 105));
      expect(snapDrawPoint(armed, P(D.x + 3, D.y), [], true, GRID_ON), `${tool} grid`).toEqual(D);
    }
  });

  it('eraser operations contribute no anchors', () => {
    const eraser = op('ErasePen', P(100, 100), P(200, 100), { points: [P(100, 100), P(150, 100), P(200, 100)] });
    expect(snapDrawPoint({ kind: 'Armed', tool: 'Line' }, P(103, 103), [eraser], true, NO_GRID)).toEqual(P(103, 103));
  });

  it('dots on or next to the edge do not snap (2 px inset), interior dots do', () => {
    const armed: DrawPhase = { kind: 'Armed', tool: 'Line' };
    expect(snapDrawPoint(armed, P(1, 1), [], true, GRID_ON)).toEqual(P(1, 1));
    expect(snapDrawPoint(armed, P(3 * S, 1), [], true, GRID_ON)).toEqual(P(3 * S, 1));
    expect(snapDrawPoint(armed, P(S + 1, S + 1), [], true, GRID_ON)).toEqual(dot(1, 1));
  });
});

describe('snapDrawPoint / stepDrawSnap: gates (V7-3.gates)', () => {
  const GRID_ON = { enabled: true, width: 800, height: 600 } as const;
  const rect = op('Rect', P(300, 240), P(500, 360));
  const line = op('Line', P(100, 100), P(300, 100));
  const nearDot = P(D.x + 2, D.y + 1);
  const nearAnchor = P(103, 104);

  it('Shape Assist off (enabled = false) disables every snap: anchors, grid, angle and square, for every tool and phase', () => {
    const phases: readonly DrawPhase[] = [
      { kind: 'Move' },
      { kind: 'Armed', tool: 'Line' }, { kind: 'Armed', tool: 'Rect' }, { kind: 'Armed', tool: 'Circle' }, { kind: 'Armed', tool: 'Star' },
      { kind: 'Preview', tool: 'Line', a: P(100, 100) }, { kind: 'Preview', tool: 'Rect', a: P(100, 100) },
    ];
    for (const phase of phases) {
      for (const p of [nearDot, nearAnchor, P(300, 295), P(100 + 300 * Math.cos(0.05), 100 + 300 * Math.sin(0.05))]) {
        expect(snapDrawPoint(phase, p, [line, rect], false, GRID_ON), JSON.stringify(phase)).toEqual(p);
      }
      expect(stepDrawSnap(phase, nearDot, [line, rect], false, GRID_ON).target).toBeNull();
    }
  });

  it('Dot grid off disables only grid snapping: anchors, angle and square still work', () => {
    expect(snapDrawPoint({ kind: 'Armed', tool: 'Line' }, nearDot, [], true, NO_GRID)).toEqual(nearDot);
    expect(snapDrawPoint({ kind: 'Armed', tool: 'Line' }, nearAnchor, [line], true, NO_GRID)).toEqual(P(100, 100));
    expect(snapDrawPoint({ kind: 'Armed', tool: 'Line' }, nearDot, [])).toEqual(nearDot); // grid argument omitted = off
    const phase: DrawPhase = { kind: 'Preview', tool: 'Line', a: P(100, 100) };
    expect(snapDrawPoint(phase, P(400, 105), [], true, NO_GRID).y).toBeCloseTo(100, 0);
    expect(snapDrawPoint({ kind: 'Preview', tool: 'Rect', a: P(100, 100) }, P(300, 295), [], true, NO_GRID)).toEqual(P(300, 300));
  });

  it('Free, ErasePen, EraseShape and Curve never snap, armed or previewing, even beside an anchor and a dot', () => {
    for (const tool of ['Free', 'ErasePen', 'EraseShape', 'Curve'] as const) {
      const phases: readonly DrawPhase[] = [{ kind: 'Armed', tool }, { kind: 'Preview', tool, a: P(100, 100) }];
      for (const phase of phases) {
        for (const p of [nearDot, nearAnchor]) {
          expect(snapDrawPoint(phase, p, [line, rect], true, GRID_ON), `${tool} ${phase.kind}`).toEqual(p);
          expect(stepDrawSnap(phase, p, [line, rect], true, GRID_ON), `${tool} ${phase.kind}`).toEqual({ from: p, target: null });
        }
      }
    }
  });

  it('Move never snaps', () => {
    expect(snapDrawPoint({ kind: 'Move' }, nearDot, [line], true, GRID_ON)).toEqual(nearDot);
  });

  it('Circle, Square and stamp previews (the radius point) are never snapped, near an anchor or a dot', () => {
    const centreAnchor = op('Rect', P(300, 240), P(500, 360));
    for (const tool of ['Circle', 'Square', 'Star', 'Ellipse', 'Heart'] as const) {
      const phase: DrawPhase = { kind: 'Preview', tool, a: P(380, 300) };
      for (const p of [P(402, 303), nearDot, P(D.x + 1, D.y)]) {
        expect(snapDrawPoint(phase, p, [centreAnchor], true, GRID_ON), tool).toEqual(p);
        expect(stepDrawSnap(phase, p, [centreAnchor], true, GRID_ON).target, tool).toBeNull();
      }
    }
  });

  it('the Line and Rect previews do snap their second point to anchors and dots', () => {
    expect(snapDrawPoint({ kind: 'Preview', tool: 'Line', a: P(50, 50) }, nearDot, [], true, GRID_ON)).toEqual(D);
    expect(snapDrawPoint({ kind: 'Preview', tool: 'Rect', a: P(50, 50) }, nearAnchor, [line], true, GRID_ON)).toEqual(P(100, 100));
  });
});

describe('stepDrawSnap: retained state is carried by the phase (V7-3.hysteresis)', () => {
  const GRID_ON = { enabled: true, width: 800, height: 600 } as const;

  it('Armed Line holds a grid dot until 13 px, then releases; the same state feeds snapDrawPoint', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    const armed: DrawPhase = { kind: 'Armed', tool: 'Line', snap: held };
    expect(stepDrawSnap(armed, P(D.x + 9.1, D.y + 9.1), [], true, GRID_ON).target).toEqual({ kind: 'grid', point: D });
    expect(snapDrawPoint(armed, P(D.x + 9.1, D.y + 9.1), [], true, GRID_ON)).toEqual(D);
    expect(stepDrawSnap(armed, P(D.x + 9.27, D.y + 9.27), [], true, GRID_ON).target).toBeNull();
    expect(snapDrawPoint(armed, P(D.x + 9.27, D.y + 9.27), [], true, GRID_ON)).toEqual(P(D.x + 9.27, D.y + 9.27));
  });

  it('Preview Line holds a retained anchor within 18 px; a deleted owner releases it', () => {
    const owner = op('Line', P(100, 400), P(100, 100));
    const a = anchor(owner, 1, P(100, 100));
    const held: SnapState = { from: P(100, 100), target: { kind: 'anchor', anchor: a, point: a.point } };
    const phase: DrawPhase = { kind: 'Preview', tool: 'Line', a: P(400, 400), snap: held };
    const nearer = op('Line', P(120, 300), P(120, 100));
    expect(stepDrawSnap(phase, P(117.9, 100), [owner, nearer], true, NO_GRID).target).toMatchObject({ anchor: a });
    expect(stepDrawSnap(phase, P(117.9, 100), [nearer], true, NO_GRID).target).toMatchObject({ point: P(120, 100) });
    expect(stepDrawSnap(phase, P(105, 100), [], true, NO_GRID).target).toBeNull();
  });

  it('turning Shape Assist off drops the retained target', () => {
    const held: SnapState = { from: D, target: { kind: 'grid', point: D } };
    expect(stepDrawSnap({ kind: 'Armed', tool: 'Line', snap: held }, P(D.x + 1, D.y), [], false, GRID_ON)).toEqual({ from: P(D.x + 1, D.y), target: null });
  });

  it('is deterministic and does not mutate a frozen phase, operations or grid options', () => {
    const ops = deepFreeze<readonly DrawOperation[]>([op('Rect', P(300, 240), P(500, 360))]);
    const phase = deepFreeze<DrawPhase>({ kind: 'Armed', tool: 'Circle', snap: { from: D, target: { kind: 'grid', point: D } } });
    const grid = deepFreeze({ ...GRID_ON });
    const before = JSON.stringify([ops, phase, grid]);
    const first = stepDrawSnap(phase, P(D.x + 2, D.y), ops, true, grid);
    expect(stepDrawSnap(phase, P(D.x + 2, D.y), ops, true, grid)).toEqual(first);
    expect(JSON.stringify([ops, phase, grid])).toBe(before);
  });
});
