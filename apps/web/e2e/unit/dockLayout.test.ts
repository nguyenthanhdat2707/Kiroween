// v5-T2 [test] - layout: the two docked rows of head targets (top toolbar + Stop, bottom colours + widths) and the canvas.
// Validates: debate v5 (docs/spec-debate/v5/DECISION.md) §1 (two docked rows, hit areas extend to the stage edge,
//            hover-exit hysteresis 12 px), R7.3 (every target >= Min_Target_Px; hovered iff inside), R8.8 (Stop keeps
//            a free gap of >= Min_Target_Px; the canvas is a target too, one Min_Target_Px below the top row).
// Interface source: apps/web/src/layout/index.ts (layoutTargets, hitTest, stickyHit, hitRect, parseDockTarget,
//            colourTarget, widthTarget, STUDIO_TOOLBAR, CONTROL). Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, Point, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { Rect, TargetRect } from '../../src/model/index.ts';
import {
  CONTROL, STUDIO_TOOLBAR, colourTarget, hitRect, hitTest, layoutTargets, parseDockTarget, stickyHit, widthTarget,
} from '../../src/layout/index.ts';
import { PALETTE } from '../../src/core/session.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const MIN = CONSTANTS.ui.MIN_TARGET_PX;
const STAGE: Bounds = { width: 1366, height: 768 };
const stageArb = fc.record({ width: fc.integer({ min: 1366, max: 3200 }), height: fc.integer({ min: 768, max: 2000 }) });

const studio = (stage: Bounds, palette = true): readonly TargetRect[] =>
  layoutTargets('Voice Studio', stage, MIN, palette ? PALETTE : undefined);

const TOP_IDS: readonly TargetId[] = [...STUDIO_TOOLBAR, CONTROL.stop];
// v6 (owner 2026-12-01, docs/INTERACTION-FROZEN.md "Colour / width / erasers"): the bottom row ends with the two erasers.
// v8 (docs/spec-debate/v8/PROPOSAL-fill-tool.md): Tô màu (control:tool:Fill) sits between the widths and the erasers.
// Owner request 2026-12-04: the Edit tool (control:tool:Edit) is inserted right after Fill, before the erasers.
const BOTTOM_IDS: readonly TargetId[] = [
  ...PALETTE.colours.map(colourTarget), ...PALETTE.widths.map(widthTarget), CONTROL.fill, CONTROL.edit, CONTROL.eraseShape, CONTROL.erasePen,
];
const byX = (ts: readonly TargetRect[]): TargetRect[] => [...ts].sort((a, b) => a.rect.x - b.rect.x);
const pick = (ts: readonly TargetRect[], ids: readonly TargetId[]): TargetRect[] => ts.filter((t) => ids.includes(t.id));
const get = (ts: readonly TargetRect[], id: TargetId): TargetRect => {
  const t = ts.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return t;
};
const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
/** Free space between two rectangles (0 when they touch or overlap): the larger of the axis gaps. */
const gap = (a: Rect, b: Rect): number => Math.max(
  0, b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height),
);
const bottomOf = (r: Rect): number => r.y + r.height;

describe('top row', () => {
  // Validates: debate v5 §1 (top row order), R7.3
  it('is STUDIO_TOOLBAR left to right, then Stop, on one line (1366x768)', () => {
    const top = byX(pick(studio(STAGE), TOP_IDS));
    expect(top.map((t) => t.id)).toEqual(TOP_IDS);
    expect(new Set(top.map((t) => t.rect.y)).size).toBe(1);
  });

  it('keeps the order for every stage >= 1366x768 (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      expect(byX(pick(studio(stage), TOP_IDS)).map((t) => t.id)).toEqual(TOP_IDS);
    }), FC);
  });

  // Validates: R7.3 (every target >= Min_Target_Px)
  it('every target, canvas included, is at least Min_Target_Px wide and tall (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      for (const t of studio(stage)) {
        expect(t.rect.width, t.id).toBeGreaterThanOrEqual(MIN);
        expect(t.rect.height, t.id).toBeGreaterThanOrEqual(MIN);
      }
    }), FC);
  });

  it('target ids are unique and every rect lies inside the stage (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const ts = studio(stage);
      expect(new Set(ts.map((t) => t.id)).size).toBe(ts.length);
      for (const t of ts) {
        expect(t.rect.x, t.id).toBeGreaterThanOrEqual(0);
        expect(t.rect.y, t.id).toBeGreaterThanOrEqual(0);
        expect(t.rect.x + t.rect.width, t.id).toBeLessThanOrEqual(stage.width);
        expect(bottomOf(t.rect), t.id).toBeLessThanOrEqual(stage.height);
      }
    }), FC);
  });

  // Validates: R8.8 (Stop guard gap)
  it('Stop is at least Min_Target_Px from every other target\'s drawn rect (property)', () => {
    fc.assert(fc.property(stageArb, fc.boolean(), (stage, withPalette) => {
      const ts = studio(stage, withPalette);
      const stop = get(ts, CONTROL.stop);
      for (const t of ts) {
        if (t.id === CONTROL.stop) continue;
        expect(gap(stop.rect, t.rect), `Stop vs ${t.id}`).toBeGreaterThanOrEqual(MIN);
      }
    }), FC);
  });

  // Validates: debate v5 §1 (hit areas extend to the stage edge; Stop must not be reached by overshoot)
  it('hit areas of the top row reach y = 0 and cover their rect; Stop\'s hit area equals its rect', () => {
    for (const t of pick(studio(STAGE), STUDIO_TOOLBAR)) {
      const h = hitRect(t);
      expect(h.y, t.id).toBe(0);
      expect(bottomOf(h), t.id).toBeGreaterThanOrEqual(bottomOf(t.rect));
      expect(h.x, t.id).toBeLessThanOrEqual(t.rect.x);
      expect(h.x + h.width, t.id).toBeGreaterThanOrEqual(t.rect.x + t.rect.width);
    }
    const stop = get(studio(STAGE), CONTROL.stop);
    expect(hitRect(stop)).toEqual(stop.rect);
  });

  it('the first top-row cell\'s hit area reaches x = 0', () => {
    expect(hitRect(get(studio(STAGE), CONTROL.recentre)).x).toBe(0);
  });
});

describe('bottom row (with PALETTE)', () => {
  // Validates: debate v5 §1 (bottom row: 8 colours + 4 widths) as extended by v6 (INTERACTION-FROZEN.md: + Tẩy hình, Tẩy nét)
  // and v8 (PROPOSAL-fill-tool.md: + Tô màu before Tẩy hình) and the owner request 2026-12-04 (+ Edit after Fill)
  it('is 8 colours, 4 widths, Fill, Edit, Erase shape, Eraser pen left to right on one line below the canvas (1366x768)', () => {
    const ts = studio(STAGE);
    const bottom = byX(pick(ts, BOTTOM_IDS));
    expect(PALETTE.colours).toHaveLength(8);
    expect(PALETTE.widths).toEqual([3, 8, 16, 32]);
    expect(bottom.map((t) => t.id)).toEqual(BOTTOM_IDS);
    expect(bottom.slice(-4).map((t) => t.id)).toEqual([
      'control:tool:Fill', 'control:tool:Edit', 'control:tool:EraseShape', 'control:tool:ErasePen',
    ]);
    expect(new Set(bottom.map((t) => t.rect.y)).size).toBe(1);
    const canvas = get(ts, 'canvas').rect;
    for (const t of bottom) expect(t.rect.y, t.id).toBeGreaterThanOrEqual(bottomOf(canvas));
    // Every target of the studio is in exactly one of: top row, bottom row, canvas.
    expect(ts).toHaveLength(TOP_IDS.length + BOTTOM_IDS.length + 1);
    expect(ts).toHaveLength(31);
  });

  // Validates: R7.3 (every target >= Min_Target_Px) with the 16-cell bottom row at the smallest supported stage
  it('has 16 cells, each at least Min_Target_Px wide and tall, all inside the stage at 1366 px', () => {
    const bottom = byX(pick(studio(STAGE), BOTTOM_IDS));
    expect(BOTTOM_IDS).toHaveLength(16);
    expect(bottom).toHaveLength(16);
    for (const t of bottom) {
      expect(t.rect.width, t.id).toBeGreaterThanOrEqual(MIN);
      expect(t.rect.height, t.id).toBeGreaterThanOrEqual(MIN);
    }
    expect(bottom.at(-1)!.rect.x + bottom.at(-1)!.rect.width).toBeLessThanOrEqual(STAGE.width);
    expect(hitRect(bottom.at(-1)!).x + hitRect(bottom.at(-1)!).width).toBe(STAGE.width + 1);
  });

  it('holds for every stage >= 1366x768 (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const ts = studio(stage);
      const bottom = byX(pick(ts, BOTTOM_IDS));
      expect(bottom.map((t) => t.id)).toEqual(BOTTOM_IDS);
      const canvas = get(ts, 'canvas').rect;
      for (const t of bottom) {
        expect(t.rect.y, t.id).toBeGreaterThanOrEqual(bottomOf(canvas));
        expect(bottomOf(t.rect), t.id).toBeLessThanOrEqual(stage.height);
      }
      for (let i = 1; i < bottom.length; i++) {
        expect(overlaps(bottom[i - 1]!.rect, bottom[i]!.rect)).toBe(false);
      }
    }), FC);
  });

  // Validates: debate v5 §1 (hit areas reach the stage edge vertically); review v5 Codex #12: the head pointer clamps
  // to exactly y = stage.height, and containment is half-open, so the hit area ends at stage.height + 1.
  it('hit areas of the bottom row reach stage.height + 1 (the clamped edge point is inside) and cover their rect (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      for (const t of pick(studio(stage), BOTTOM_IDS)) {
        const h = hitRect(t);
        expect(bottomOf(h), t.id).toBe(stage.height + 1);
        expect(h.y, t.id).toBeLessThanOrEqual(t.rect.y);
        expect(h.x, t.id).toBeLessThanOrEqual(t.rect.x);
        expect(h.x + h.width, t.id).toBeGreaterThanOrEqual(t.rect.x + t.rect.width);
      }
    }), FC);
  });

  // Validates: review v5 Codex #12 (the clamped x = stage.width must be inside the last cell)
  it('the last cell\'s hit area reaches stage.width + 1 (the clamped right edge point is inside) (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const last = byX(pick(studio(stage), BOTTOM_IDS)).at(-1)!;
      expect(hitRect(last).x + hitRect(last).width).toBe(stage.width + 1);
    }), FC);
  });

  // Validates: review v5 Codex #12 (trigger: aim below the bottom row, the cursor clamps to y = height)
  it('hitTest at the clamped edge (y = stage.height, x = stage.width) hits the bottom cells (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const ts = studio(stage);
      const cells = byX(pick(ts, BOTTOM_IDS));
      for (const t of cells) {
        expect(hitTest({ x: t.rect.x + 1, y: stage.height }, ts), t.id).toBe(t.id);
      }
      expect(hitTest({ x: stage.width, y: stage.height }, ts)).toBe(cells.at(-1)!.id);
      expect(hitTest({ x: 0, y: stage.height }, ts)).toBe(cells[0]!.id);
    }), FC);
  });
});

describe('canvas', () => {
  // Validates: R8.8 (canvas one Min_Target_Px below the top row)
  it('starts one Min_Target_Px below the top row (property)', () => {
    fc.assert(fc.property(stageArb, fc.boolean(), (stage, withPalette) => {
      const ts = studio(stage, withPalette);
      const canvas = get(ts, 'canvas').rect;
      const topBottom = Math.max(...pick(ts, TOP_IDS).map((t) => bottomOf(t.rect)));
      expect(canvas.y - topBottom).toBe(MIN);
    }), FC);
  });

  it('does not overlap either row, neither the drawn rects nor the hit areas (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const ts = studio(stage);
      const canvas = get(ts, 'canvas').rect;
      for (const t of ts) {
        if (t.id === 'canvas') continue;
        expect(overlaps(canvas, t.rect), `${t.id} rect`).toBe(false);
        expect(overlaps(canvas, hitRect(t)), `${t.id} hit`).toBe(false);
      }
    }), FC);
  });

  // Validates: R7.3 (canvas is a target of at least Min_Target_Px)
  it('keeps a usable size on the smallest stage', () => {
    const c = get(studio(STAGE), 'canvas').rect;
    expect(c.width).toBeGreaterThan(MIN);
    expect(c.height).toBeGreaterThan(MIN);
  });
});

describe('hit areas and hitTest', () => {
  // Validates: debate v5 §1 (neighbours' hit areas do not share a point)
  it('no two hit areas overlap, across both rows and Stop (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const ts = studio(stage).filter((t) => t.id !== 'canvas');
      for (let i = 0; i < ts.length; i++) {
        for (let j = i + 1; j < ts.length; j++) {
          expect(overlaps(hitRect(ts[i]!), hitRect(ts[j]!)), `${ts[i]!.id} vs ${ts[j]!.id}`).toBe(false);
        }
      }
    }), FC);
  });

  // Validates: R7.3 (hovered iff inside), debate v5 §1 (tremor overshoot lands on the cell)
  it('any point in a row cell\'s hit area hits that cell (property)', () => {
    fc.assert(fc.property(stageArb, fc.nat(), fc.nat(), fc.nat(), (stage, which, ox, oy) => {
      const ts = studio(stage);
      const cells = ts.filter((t) => t.id !== 'canvas');
      const t = cells[which % cells.length]!;
      const h = hitRect(t);
      const p: Point = { x: h.x + (ox % Math.ceil(h.width)), y: h.y + (oy % Math.ceil(h.height)) };
      expect(hitTest(p, ts)).toBe(t.id);
    }), FC);
  });

  it('a tremor overshoot above the top row or below the bottom row still hits the cell', () => {
    const ts = studio(STAGE);
    const free = get(ts, CONTROL.free);
    expect(hitTest({ x: free.rect.x + 5, y: 0 }, ts)).toBe(CONTROL.free);
    const widest = get(ts, widthTarget(32));
    expect(hitTest({ x: widest.rect.x + 5, y: STAGE.height - 1 }, ts)).toBe(widthTarget(32));
  });

  it('any point inside the canvas rect hits "canvas" (property)', () => {
    fc.assert(fc.property(stageArb, fc.nat(), fc.nat(), (stage, ox, oy) => {
      const ts = studio(stage);
      const c = get(ts, 'canvas').rect;
      const p: Point = { x: c.x + (ox % Math.ceil(c.width)), y: c.y + (oy % Math.ceil(c.height)) };
      expect(hitTest(p, ts)).toBe('canvas');
    }), FC);
  });

  it('the free band between the top row and the canvas hits nothing', () => {
    const ts = studio(STAGE);
    const canvas = get(ts, 'canvas').rect;
    expect(hitTest({ x: 400, y: canvas.y - 10 }, ts)).toBeNull();
    expect(hitTest({ x: -5, y: 300 }, ts)).toBeNull();
  });

  it('the Stop cell is hit only inside its drawn rect (no overshoot reach)', () => {
    const ts = studio(STAGE);
    const stop = get(ts, CONTROL.stop).rect;
    expect(hitTest({ x: stop.x + 1, y: stop.y + 1 }, ts)).toBe(CONTROL.stop);
    expect(hitTest({ x: stop.x + 1, y: 0 }, ts)).toBeNull();
    expect(hitTest({ x: stop.x + stop.width + 3, y: stop.y + 1 }, ts)).toBeNull();
    expect(hitTest({ x: stop.x + 1, y: bottomOf(stop) + 3 }, ts)).toBeNull();
  });
});

describe('without a palette', () => {
  // Validates: debate v5 §1 ("Without one (tests, Calibrate) there is no bottom row")
  it('the Voice Studio has no colour or width cell and the canvas grows down to the bottom pad', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const bare = studio(stage, false);
      expect(bare.map((t) => t.id)).toEqual([...TOP_IDS, 'canvas']);
      expect(bare.some((t) => parseDockTarget(t.id) !== null)).toBe(false);
      const withRow = get(studio(stage), 'canvas').rect;
      expect(get(bare, 'canvas').rect.height).toBeGreaterThan(withRow.height);
    }), FC);
  });

  it('Calibrate has Start and Stop only, identical with and without a palette', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const a = layoutTargets('Calibrate & Check', stage, MIN);
      const b = layoutTargets('Calibrate & Check', stage, MIN, PALETTE);
      expect(b).toEqual(a);
      expect(a.map((t) => t.id)).toEqual([CONTROL.start, CONTROL.stop]);
    }), FC);
  });
});

describe('dock ids', () => {
  it('colourTarget / widthTarget round-trip through parseDockTarget', () => {
    for (const c of PALETTE.colours) expect(parseDockTarget(colourTarget(c))).toEqual({ colour: c });
    for (const w of PALETTE.widths) expect(parseDockTarget(widthTarget(w))).toEqual({ widthPx: w });
    fc.assert(fc.property(fc.integer({ min: 0, max: 5000 }), (w) => {
      expect(parseDockTarget(widthTarget(w))).toEqual({ widthPx: w });
    }), FC);
  });

  it('anything that is not a dock cell parses to null', () => {
    for (const id of [null, 'canvas', CONTROL.undo, 'control:colour:', 'control:width:', 'control:width:abc', 'control:width:-3']) {
      expect(parseDockTarget(id), String(id)).toBeNull();
    }
  });
});

describe('stickyHit (hover hysteresis)', () => {
  const EXIT = 12;
  const ts = studio(STAGE);

  // Validates: debate v5 §1 (hover-exit hysteresis 12 px)
  it('keeps the previous control until the point is more than exitPx outside its hit area (below the top row)', () => {
    for (const id of TOP_IDS) {
      const h = hitRect(get(ts, id));
      const x = h.x + h.width / 2;
      for (const d of [0, 1, 5, EXIT - 1]) {
        expect(stickyHit({ x, y: bottomOf(h) + d }, ts, id, EXIT), `${id} d=${d}`).toBe(id);
      }
      // More than exitPx outside, the plain hit test decides: the band under the top row is empty. (The pixel at
      // exactly exitPx is a boundary the spec leaves open, so it is not asserted.)
      expect(stickyHit({ x, y: bottomOf(h) + EXIT + 1 }, ts, id, EXIT), `${id} d=${EXIT + 1}`).toBeNull();
      expect(stickyHit({ x, y: bottomOf(h) + EXIT + 20 }, ts, id, EXIT)).toBeNull();
    }
  });

  it('a neighbour\'s hit area within exitPx still counts as the previous control; beyond it the neighbour wins', () => {
    const a = get(ts, CONTROL.line);
    const b = get(ts, CONTROL.circle);
    const ha = hitRect(a);
    const y = a.rect.y + 5;
    const edge = ha.x + ha.width; // first x inside the neighbour
    expect(hitTest({ x: edge, y }, ts)).toBe(b.id);
    expect(stickyHit({ x: edge, y }, ts, a.id, EXIT)).toBe(a.id);
    expect(stickyHit({ x: edge + EXIT - 1, y }, ts, a.id, EXIT)).toBe(a.id);
    expect(stickyHit({ x: edge + EXIT + 1, y }, ts, a.id, EXIT)).toBe(b.id);
  });

  it('works on the bottom row too (above its hit area)', () => {
    const cell = get(ts, colourTarget(PALETTE.colours[3]!));
    const h = hitRect(cell);
    const x = h.x + h.width / 2;
    expect(stickyHit({ x, y: h.y - (EXIT - 1) }, ts, cell.id, EXIT)).toBe(cell.id);
    expect(stickyHit({ x, y: h.y - EXIT - 1 }, ts, cell.id, EXIT)).toBeNull();
  });

  it('prev = null, prev = "canvas" or an id that is not in the layout falls back to hitTest', () => {
    const c = get(ts, 'canvas').rect;
    const inside: Point = { x: c.x + 50, y: c.y + 50 };
    expect(stickyHit(inside, ts, null, EXIT)).toBe('canvas');
    expect(stickyHit(inside, ts, 'canvas', EXIT)).toBe('canvas');
    expect(stickyHit(inside, ts, 'control:nope', EXIT)).toBe('canvas');
    // "canvas" is never sticky: just outside it, the plain hit test wins.
    expect(stickyHit({ x: c.x + 50, y: c.y - 3 }, ts, 'canvas', EXIT)).toBeNull();
  });

  it('is never worse than hitTest: the result is the previous control or hitTest\'s answer (property)', () => {
    const ids: readonly (TargetId | null)[] = [null, 'canvas', ...TOP_IDS, ...BOTTOM_IDS];
    fc.assert(fc.property(
      fc.integer({ min: 0, max: STAGE.width }), fc.integer({ min: 0, max: STAGE.height }),
      fc.nat(), fc.integer({ min: 0, max: 30 }),
      (x, y, which, exitPx) => {
        const prev = ids[which % ids.length]!;
        const p: Point = { x, y };
        const r = stickyHit(p, ts, prev, exitPx);
        expect(r === prev || r === hitTest(p, ts)).toBe(true);
        // Inside the previous control's own hit area it always stays.
        if (prev !== null && prev !== 'canvas') {
          const h = hitRect(get(ts, prev));
          if (x >= h.x && x < h.x + h.width && y >= h.y && y < h.y + h.height) expect(r).toBe(prev);
        }
      },
    ), FC);
  });
});

// ---- v5-T5: on-screen guide control (owner 2026-12-01) ---------------------------------------------------------

describe('Help cell (guide switch)', () => {
  // Validates: owner request 2026-12-01 (Help is the last STUDIO_TOOLBAR cell, after Pause), R7.3, R8.8
  it('is the last STUDIO_TOOLBAR id and comes right after Pause', () => {
    expect(STUDIO_TOOLBAR.at(-1)).toBe(CONTROL.help);
    expect(STUDIO_TOOLBAR.at(-2)).toBe(CONTROL.pause);
    expect(CONTROL.help).toBe('control:help');
  });

  it('is the right-most top-row cell before Stop, on the same line (1366x768)', () => {
    const top = byX(pick(studio(STAGE), TOP_IDS));
    expect(top.at(-1)!.id).toBe(CONTROL.stop);
    expect(top.at(-2)!.id).toBe(CONTROL.help);
    expect(get(studio(STAGE), CONTROL.help).rect.y).toBe(get(studio(STAGE), CONTROL.stop).rect.y);
  });

  it('keeps the order ... Pause, Help, Stop for every stage >= 1366x768 (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const top = byX(pick(studio(stage), TOP_IDS)).map((t) => t.id);
      expect(top.slice(-3)).toEqual([CONTROL.pause, CONTROL.help, CONTROL.stop]);
    }), FC);
  });

  // Validates: R8.8 (free gap of at least Min_Target_Px before Stop)
  it('the free gap between Help\'s hit area and Stop is at least Min_Target_Px (property)', () => {
    fc.assert(fc.property(stageArb, fc.boolean(), (stage, withPalette) => {
      const ts = studio(stage, withPalette);
      const help = get(ts, CONTROL.help);
      const stop = get(ts, CONTROL.stop);
      expect(gap(help.rect, stop.rect), 'drawn rects').toBeGreaterThanOrEqual(MIN);
      expect(stop.rect.x - (hitRect(help).x + hitRect(help).width), 'hit area to Stop').toBeGreaterThanOrEqual(MIN);
    }), FC);
  });

  it('a point inside the guard gap hits nothing; a point just inside Help\'s hit area hits Help', () => {
    const ts = studio(STAGE);
    const h = hitRect(get(ts, CONTROL.help));
    const stop = get(ts, CONTROL.stop).rect;
    expect(hitTest({ x: h.x + h.width + 5, y: 10 }, ts)).toBeNull();
    expect(hitTest({ x: (h.x + h.width + stop.x) / 2, y: 10 }, ts)).toBeNull();
    expect(hitTest({ x: h.x + h.width - 1, y: 10 }, ts)).toBe(CONTROL.help);
    expect(hitTest({ x: h.x + 1, y: 0 }, ts)).toBe(CONTROL.help);
  });

  // Validates: R7.3 (every target >= Min_Target_Px)
  it('is at least Min_Target_Px wide and tall, and reaches y = 0 like the other toolbar cells (property)', () => {
    fc.assert(fc.property(stageArb, (stage) => {
      const help = get(studio(stage), CONTROL.help);
      expect(help.rect.width).toBeGreaterThanOrEqual(MIN);
      expect(help.rect.height).toBeGreaterThanOrEqual(MIN);
      expect(hitRect(help).y).toBe(0);
    }), FC);
  });

  it('is not part of the Calibrate & Check screen (only Start)', () => {
    const ts = layoutTargets('Calibrate & Check', STAGE, MIN);
    expect(ts.some((t) => t.id === CONTROL.help)).toBe(false);
  });
});
