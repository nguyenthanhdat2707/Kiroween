// Unit-box outlines shared by ink, previews and panel thumbnails. No canvas transforms: only points scale.
import type { Point } from '@vj/contracts';
import type { Rect, StampTool } from '../../model/index.ts';

export type OutlineSegment =
  | Readonly<{ kind: 'move'; to: Point }>
  | Readonly<{ kind: 'line'; to: Point }>
  | Readonly<{ kind: 'quadratic'; control: Point; to: Point }>
  | Readonly<{ kind: 'cubic'; c1: Point; c2: Point; to: Point }>;
export interface Stamp {
  readonly id: StampTool;
  readonly name: string;
  readonly aspect: 'free' | 'keep';
  /** Width / height of the natural box. */
  readonly ratio: number;
  readonly outline: readonly OutlineSegment[];
}
const p = (x: number, y: number): Point => ({ x, y });
const m = (x: number, y: number): OutlineSegment => ({ kind: 'move', to: p(x, y) });
const l = (x: number, y: number): OutlineSegment => ({ kind: 'line', to: p(x, y) });
const c = (x1: number, y1: number, x2: number, y2: number, x: number, y: number): OutlineSegment =>
  ({ kind: 'cubic', c1: p(x1, y1), c2: p(x2, y2), to: p(x, y) });
const polygon = (pts: readonly Point[]): readonly OutlineSegment[] =>
  [m(pts[0]!.x, pts[0]!.y), ...[...pts.slice(1), pts[0]!].map((q) => l(q.x, q.y))];
const oval = (x: number, y: number, rx: number, ry: number): readonly OutlineSegment[] => {
  const k = 0.5522847498;
  return [m(x + rx, y), c(x + rx, y + k * ry, x + k * rx, y + ry, x, y + ry),
    c(x - k * rx, y + ry, x - rx, y + k * ry, x - rx, y),
    c(x - rx, y - k * ry, x - k * rx, y - ry, x, y - ry),
    c(x + k * rx, y - ry, x + rx, y - k * ry, x + rx, y)];
};
const leaf = [m(.5, .22), c(.51, .04, .76, .02, .83, .04), c(.81, .22, .61, .25, .5, .22)];

export const STAMPS: readonly Stamp[] = [
  { id: 'Triangle', name: 'Tam giác', aspect: 'keep', ratio: 1.1547,
    outline: polygon([p(.5, 0), p(1, 1), p(0, 1)]) },
  { id: 'Ellipse', name: 'Elip', aspect: 'free', ratio: 1, outline: oval(.5, .5, .5, .5) },
  { id: 'Star', name: 'Ngôi sao', aspect: 'keep', ratio: 1,
    outline: polygon(Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 === 0 ? .5 : .21;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      return p(.5 + r * Math.cos(a), .5 + r * Math.sin(a));
    })) },
  { id: 'Heart', name: 'Trái tim', aspect: 'keep', ratio: 1,
    outline: [m(.5, 1), c(.4, .83, 0, .55, 0, .28), c(0, 0, .36, -.08, .5, .2),
      c(.64, -.08, 1, 0, 1, .28), c(1, .55, .6, .83, .5, 1)] },
  { id: 'Diamond', name: 'Hình thoi', aspect: 'keep', ratio: .75,
    outline: polygon([p(.5, 0), p(1, .5), p(.5, 1), p(0, .5)]) },
  { id: 'Hexagon', name: 'Lục giác', aspect: 'keep', ratio: 1.1547,
    outline: polygon([p(.25, 0), p(.75, 0), p(1, .5), p(.75, 1), p(.25, 1), p(0, .5)]) },
  { id: 'Arrow', name: 'Mũi tên', aspect: 'keep', ratio: 1.5,
    outline: polygon([p(0, .3), p(.55, .3), p(.55, 0), p(1, .5), p(.55, 1), p(.55, .7), p(0, .7)]) },
  { id: 'Crescent', name: 'Mặt trăng', aspect: 'keep', ratio: .8,
    outline: [m(.8, 0), c(-.25, 0, -.25, 1, .8, 1), c(.15, .78, .15, .22, .8, 0)] },
  { id: 'Cloud', name: 'Đám mây', aspect: 'keep', ratio: 1.6,
    outline: [m(.2, 1), c(.01, 1, 0, .4, .19, .4), c(.12, .03, .43, -.15, .57, .17),
      c(.76, -.03, .93, .18, .87, .46), c(1, .47, 1, 1, .8, 1), l(.2, 1)] },
  { id: 'Pumpkin', name: 'Bí ngô', aspect: 'keep', ratio: 1.15,
    outline: [m(.43, .22), l(.46, .02), l(.59, 0), l(.56, .22),
      m(.5, .23), c(.1, -.02, -.16, .53, .13, .87), c(.31, 1, .41, 1, .5, .96),
      c(.65, 1, .91, .98, .99, .63), c(1, .29, .82, .03, .5, .23),
      m(.5, .23), c(.23, .37, .23, .83, .5, .96), m(.5, .23), c(.77, .37, .77, .83, .5, .96)] },
  { id: 'Ghost', name: 'Con ma', aspect: 'keep', ratio: .8,
    outline: [m(0, 1), l(0, .4), c(0, -.13, 1, -.13, 1, .4), l(1, 1), l(.75, .87), l(.5, 1), l(.25, .87), l(0, 1),
      ...oval(.33, .4, .055, .08), ...oval(.67, .4, .055, .08)] },
  { id: 'Apple', name: 'Quả táo', aspect: 'keep', ratio: .95,
    outline: [m(.5, .26), c(.11, .06, -.15, .41, .1, .8), c(.24, 1.04, .37, 1.02, .5, .95),
      c(.63, 1.02, .76, 1.04, .9, .8), c(1.15, .41, .89, .06, .5, .26),
      m(.5, .26), c(.46, .16, .48, .06, .55, 0), ...leaf] },
  { id: 'Orange', name: 'Quả cam', aspect: 'keep', ratio: 1,
    outline: [...oval(.5, .6, .4, .4), ...leaf] },
];

export function stampOf(tool: string): Stamp | undefined {
  return STAMPS.find((s) => s.id === tool);
}

/** A is the centre; B controls half height, or independent radii for the ellipse. */
export function stampBounds(tool: StampTool, a: Point, b: Point, minRadius = 0): Rect {
  const s = stampOf(tool)!;
  const dx = Math.abs(b.x - a.x); const dy = Math.abs(b.y - a.y);
  const ry = s.aspect === 'free' ? Math.max(minRadius, dy) : Math.max(dx, dy);
  const rx = s.aspect === 'free' ? Math.max(minRadius, dx) : ry * s.ratio;
  return { x: a.x - rx, y: a.y - ry, width: 2 * rx, height: 2 * ry };
}

/** Deterministic sampling of unit-box paths, using only moveTo/lineTo in the canvas renderer. */
export function outlinePaths(outline: readonly OutlineSegment[]): readonly (readonly Point[])[] {
  const paths: Point[][] = [];
  let at = p(0, 0);
  for (const segment of outline) {
    if (segment.kind === 'move') paths.push([segment.to]);
    else {
      const path = paths[paths.length - 1]!;
      if (segment.kind === 'line') path.push(segment.to);
      else {
        const start = at;
        for (let i = 1; i <= 48; i++) {
          const t = i / 48; const u = 1 - t; const end = segment.to;
          path.push(segment.kind === 'quadratic'
            ? p(u * u * start.x + 2 * u * t * segment.control.x + t * t * end.x,
              u * u * start.y + 2 * u * t * segment.control.y + t * t * end.y)
            : p(u ** 3 * start.x + 3 * u * u * t * segment.c1.x + 3 * u * t * t * segment.c2.x + t ** 3 * end.x,
              u ** 3 * start.y + 3 * u * u * t * segment.c1.y + 3 * u * t * t * segment.c2.y + t ** 3 * end.y));
        }
      }
    }
    at = segment.to;
  }
  return paths;
}
