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
  /**
   * Hand-drawn look (owner 2026-12-04): wobble amplitude in unit-box units. Lines shake a little and every stroke runs
   * slightly past its ends, like a quick sketch. Render and hit-testing both use `stampPaths`.
   */
  readonly sketch?: number;
  /** Sub-paths that stay clean under `sketch`: parts a user would place with a preset shape or the Line tool. */
  readonly cleanPaths?: readonly number[];
  /** Pre-coloured parts: `path` is the index of a closed sub-path of `outline`, painted under the line art. */
  readonly paint?: readonly Readonly<{ path: number; colour: string }>[];
  /** A caption drawn in the box (unit-box centre x, baseline y, height), e.g. the Kiroween title. */
  readonly caption?: Readonly<{ text: string; x: number; y: number; size: number; colour: string }>;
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

/** `outline` scaled into the box (x, y, w, h) of a bigger unit box, to compose a scene from other stamps. */
const placed = (outline: readonly OutlineSegment[], x: number, y: number, w: number, h: number): OutlineSegment[] => {
  const t = (q: Point): Point => p(x + q.x * w, y + q.y * h);
  return outline.map((s): OutlineSegment => s.kind === 'cubic' ? { kind: 'cubic', c1: t(s.c1), c2: t(s.c2), to: t(s.to) }
    : s.kind === 'quadratic' ? { kind: 'quadratic', control: t(s.control), to: t(s.to) } : { kind: s.kind, to: t(s.to) });
};
/** A four-point sparkle, a little uneven on purpose. */
const sparkle = (x: number, y: number, r: number): readonly OutlineSegment[] => [
  m(x, y - r), c(x + r * .12, y - r * .2, x + r * .2, y - r * .1, x + r * .95, y + r * .04),
  c(x + r * .2, y + r * .14, x + r * .1, y + r * .25, x + r * .03, y + r * 1.05),
  c(x - r * .1, y + r * .22, x - r * .2, y + r * .12, x - r * .9, y - r * .02),
  c(x - r * .2, y - r * .12, x - r * .12, y - r * .22, x, y - r)];

export const STAMPS: readonly Stamp[] = [
  { id: 'Triangle', name: 'Triangle', aspect: 'keep', ratio: 1.1547,
    outline: polygon([p(.5, 0), p(1, 1), p(0, 1)]) },
  { id: 'Ellipse', name: 'Ellipse', aspect: 'free', ratio: 1, outline: oval(.5, .5, .5, .5) },
  { id: 'Star', name: 'Star', aspect: 'keep', ratio: 1,
    outline: polygon(Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 === 0 ? .5 : .21;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      return p(.5 + r * Math.cos(a), .5 + r * Math.sin(a));
    })) },
  { id: 'Heart', name: 'Heart', aspect: 'keep', ratio: 1,
    outline: [m(.5, 1), c(.4, .83, 0, .55, 0, .28), c(0, 0, .36, -.08, .5, .2),
      c(.64, -.08, 1, 0, 1, .28), c(1, .55, .6, .83, .5, 1)] },
  { id: 'Diamond', name: 'Diamond', aspect: 'keep', ratio: .75,
    outline: polygon([p(.5, 0), p(1, .5), p(.5, 1), p(0, .5)]) },
  { id: 'Hexagon', name: 'Hexagon', aspect: 'keep', ratio: 1.1547,
    outline: polygon([p(.25, 0), p(.75, 0), p(1, .5), p(.75, 1), p(.25, 1), p(0, .5)]) },
  { id: 'Arrow', name: 'Arrow', aspect: 'keep', ratio: 1.5,
    outline: polygon([p(0, .3), p(.55, .3), p(.55, 0), p(1, .5), p(.55, 1), p(.55, .7), p(0, .7)]) },
  { id: 'Crescent', name: 'Crescent', aspect: 'keep', ratio: .8,
    outline: [m(.8, 0), c(-.25, 0, -.25, 1, .8, 1), c(.15, .78, .15, .22, .8, 0)] },
  { id: 'Cloud', name: 'Cloud', aspect: 'keep', ratio: 1.6,
    outline: [m(.2, 1), c(.01, 1, 0, .4, .19, .4), c(.12, .03, .43, -.15, .57, .17),
      c(.76, -.03, .93, .18, .87, .46), c(1, .47, 1, 1, .8, 1), l(.2, 1)] },
  { id: 'Pumpkin', name: 'Pumpkin', aspect: 'keep', ratio: 1.1,
    // Jack-o'-lantern from the owner's reference sticker (2026-12-04), drawn a little loose on purpose. Body, stem,
    // curl, eyes and mouth are separate closed contours so each one can be filled on its own.
    outline: [m(.5, .21), c(.74, .1, .98, .24, .97, .55), c(.98, .84, .76, .99, .52, .95),
      c(.27, .99, .02, .86, .03, .56), c(.03, .26, .25, .11, .5, .21),
      m(.45, .2), c(.46, .13, .46, .07, .49, .03), c(.53, .01, .57, .03, .56, .07),
      c(.54, .11, .55, .16, .57, .2), c(.53, .23, .48, .23, .45, .2),
      m(.56, .11), c(.62, .03, .75, .04, .73, .13), c(.69, .11, .63, .12, .58, .15), l(.56, .11),
      m(.27, .52), c(.3, .46, .33, .41, .36, .37), c(.39, .42, .42, .47, .44, .54), c(.38, .55, .32, .55, .27, .52),
      m(.56, .53), c(.59, .47, .62, .42, .65, .38), c(.68, .43, .71, .48, .73, .53), c(.67, .55, .61, .55, .56, .53),
      m(.29, .66), l(.37, .71), l(.43, .65), l(.5, .72), l(.57, .65), l(.63, .71), l(.71, .66),
      c(.67, .85, .34, .86, .29, .66)] },
  { id: 'Ghost', name: 'Ghost', aspect: 'keep', ratio: .82,
    // Ghost in a witch hat from the owner's reference sticker (2026-12-04), a little loose on purpose. Hat cone, band,
    // brim, star, body, arm and eyes are separate closed contours for filling.
    outline: [
      // body: the top hides under the brim, a wavy hem
      m(.23, .49), c(.15, .6, .1, .78, .1, .92), c(.19, .99, .27, .88, .36, .95), c(.44, 1.01, .52, .9, .6, .96),
      c(.68, 1.0, .78, .9, .88, .93), c(.89, .76, .85, .58, .77, .47), c(.6, .45, .4, .46, .23, .49),
      // little arm on the left
      m(.15, .63), c(.07, .63, .04, .7, .08, .75), c(.11, .74, .13, .72, .13, .7), l(.15, .63),
      // hat cone, leaning right with a bent tip
      m(.25, .38), c(.31, .22, .41, .13, .52, .09), c(.58, .05, .65, .01, .73, .04),
      c(.67, .09, .65, .18, .7, .35), l(.25, .38),
      // hat band
      m(.27, .32), c(.41, .28, .55, .27, .68, .29), l(.7, .35), c(.55, .33, .4, .34, .25, .38), l(.27, .32),
      // brim
      m(.06, .43), c(.2, .34, .8, .32, .95, .4), c(.97, .46, .9, .5, .8, .48), c(.6, .45, .35, .47, .14, .5),
      c(.06, .5, .03, .46, .06, .43),
      // a slightly wonky star on the hat
      ...polygon([p(.43, .12), p(.455, .18), p(.52, .185), p(.47, .225), p(.49, .29), p(.43, .255),
        p(.375, .29), p(.39, .225), p(.34, .185), p(.405, .18)]),
      // eyes
      ...oval(.41, .61, .035, .055), ...oval(.59, .6, .033, .053)] },
  { id: 'Apple', name: 'Apple', aspect: 'keep', ratio: .95,
    outline: [m(.5, .26), c(.11, .06, -.15, .41, .1, .8), c(.24, 1.04, .37, 1.02, .5, .95),
      c(.63, 1.02, .76, 1.04, .9, .8), c(1.15, .41, .89, .06, .5, .26),
      m(.5, .26), c(.46, .16, .48, .06, .55, 0), ...leaf] },
  { id: 'Orange', name: 'Orange', aspect: 'keep', ratio: 1,
    outline: [...oval(.5, .6, .4, .4), ...leaf] },
];

/**
 * "Kiroween" written with the pencil (owner 2026-12-04): open polylines per letter, in letter units (x 0..advance,
 * y 0 = cap top, 1 = baseline), sketched like every pencil part. Centred at (cx, baseline) with letter height `h`.
 */
const ARC = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as [number, number];
  });
const LETTERS: Readonly<Record<string, Readonly<{ adv: number; strokes: readonly (readonly [number, number][])[] }>>> = {
  K: { adv: .8, strokes: [[[.05, 0], [.03, 1]], [[.72, .04], [.06, .56]], [[.28, .4], [.78, 1]]] },
  i: { adv: .32, strokes: [[[.16, .5], [.17, 1]], ARC(.17, .12, .05, .05, 0, Math.PI * 2, 8)] },
  r: { adv: .62, strokes: [[[.1, .42], [.1, 1]], [[.1, .64], [.24, .47], [.42, .41], [.6, .45]]] },
  o: { adv: .8, strokes: [ARC(.4, .71, .34, .29, -Math.PI / 2, Math.PI * 1.55, 20)] },
  w: { adv: 1.1, strokes: [[[0, .42], [.24, 1], [.52, .56], [.8, 1], [1.06, .42]]] },
  e: { adv: .78, strokes: [[[.06, .72], [.7, .7], ...ARC(.38, .71, .33, .29, 0, -Math.PI * 1.65, 18)]] },
  n: { adv: .78, strokes: [[[.08, .42], [.08, 1]], [[.08, .62], [.24, .45], [.5, .42], [.68, .52], [.7, 1]]] },
};
function pencilWord(cx: number, baseline: number, h: number, ratio: number, text = 'Kiroween'): OutlineSegment[][] {
  const gap = .16;
  const unitX = h / ratio; // one letter unit in box-width fractions, so letters keep their shape
  const total = [...text].reduce((sum, ch) => sum + (LETTERS[ch]?.adv ?? .5) + gap, -gap);
  let x = cx - total * unitX / 2;
  const out: OutlineSegment[][] = [];
  for (const ch of text) {
    const g = LETTERS[ch];
    if (g) {
      for (const st of g.strokes) {
        out.push(st.map(([u, v], i) => (i === 0 ? m : l)(x + u * unitX, baseline - h + v * h)));
      }
    }
    x += ((g?.adv ?? .5) + gap) * unitX;
  }
  return out;
}

// Owner 2026-12-04: the whole reference card as one stamp (ghost in a witch hat, jack-o'-lantern, two sparkles, a few
// rays and the Kiroween title), loose and pre-coloured, so a hands-free user places the picture in one go.
{
  const ratio = 1.45;
  const ghost = STAMPS.find((x) => x.id === 'Ghost')!;
  const pumpkin = STAMPS.find((x) => x.id === 'Pumpkin')!;
  const starStamp = STAMPS.find((x) => x.id === 'Star')!;
  const triangle = STAMPS.find((x) => x.id === 'Triangle')!;
  /** Split an outline into its sub-paths (each starts with a move). */
  const parts = (o: readonly OutlineSegment[]): OutlineSegment[][] => {
    const out: OutlineSegment[][] = [];
    for (const seg of o) { if (seg.kind === 'move') out.push([seg]); else out[out.length - 1]!.push(seg); }
    return out;
  };
  const gh = .74; const gw = ghost.ratio * gh / ratio; const gx = .1; const gy = .04;
  const ph = .44; const pw = pumpkin.ratio * ph / ratio; const px = .55; const py = .36;
  const g = parts(placed(ghost.outline, gx, gy, gw, gh));
  const k = parts(placed(pumpkin.outline, px, py, pw, ph));
  // Preset shapes, as a user would place them: the Star stamp on the hat, Triangle stamps for the pumpkin's eyes,
  // ellipses for the ghost's eyes (already ovals), the Line tool for the rays. Pencil parts stay sketchy.
  const starW = .17 * gw; const starH = starW * ratio / starStamp.ratio;
  const star = placed(starStamp.outline, gx + .345 * gw, gy + .19 * gh - starH / 2, starW, starH);
  const eyeL = placed(triangle.outline, px + .25 * pw, py + .34 * ph, .17 * pw, .17 * pw * ratio / triangle.ratio);
  const eyeR = placed(triangle.outline, px + .58 * pw, py + .34 * ph, .17 * pw, .17 * pw * ratio / triangle.ratio);
  const subpaths: OutlineSegment[][] = [
    g[0]!, g[1]!, g[2]!, g[3]!, g[4]!, star, g[6]!, g[7]!, // ghost body, arm, cone, band, brim, star, eyes
    k[0]!, k[1]!, k[2]!, eyeL, eyeR, k[5]!, // pumpkin body, stem, curl, eyes, mouth
    [...sparkle(.78, .15, .055)], [...sparkle(.9, .31, .04)],
    [m(.04, .24), l(.085, .28)], [m(.03, .36), l(.08, .37)], [m(.045, .49), l(.088, .46)],
    ...pencilWord(.5, .975, .12, ratio),
  ];
  const PURPLE = '#5B3FA0'; const ORANGE = '#F28C28'; const YELLOW = '#F7C531'; const DARK = '#2B2130';
  const GREEN = '#4E8B3A'; const GHOST = '#FFFFFF';
  (STAMPS as Stamp[]).push({ id: 'Halloween', name: 'Halloween', aspect: 'keep', ratio, outline: subpaths.flat(),
    sketch: .006, cleanPaths: [5, 6, 7, 11, 12, 16, 17, 18],
    paint: [
      { path: 0, colour: GHOST }, { path: 1, colour: GHOST }, { path: 2, colour: PURPLE }, { path: 3, colour: ORANGE },
      { path: 4, colour: PURPLE }, { path: 5, colour: YELLOW }, { path: 6, colour: DARK }, { path: 7, colour: DARK },
      { path: 8, colour: ORANGE }, { path: 9, colour: GREEN }, { path: 10, colour: GREEN }, { path: 11, colour: DARK },
      { path: 12, colour: DARK }, { path: 13, colour: DARK }, { path: 14, colour: YELLOW }, { path: 15, colour: YELLOW },
    ],
  });
}

/** Deterministic "noise": a few sines of the distance along the path, different per sub-path. */
const wobble = (t: number, k: number): number =>
  Math.sin(t * 23 + k * 1.7) * .55 + Math.sin(t * 61 + k * 2.9) * .3 + Math.sin(t * 7 + k) * .15;

/**
 * The paths a stamp is drawn and hit-tested with. For a sketchy stamp each sub-path shakes a little and runs past both
 * ends (closed ones overlap their start), so joins look hand drawn. Plain stamps get `outlinePaths` unchanged.
 */
const sketchCache = new Map<string, readonly (readonly Point[])[]>();
export function stampPaths(stamp: Stamp): readonly (readonly Point[])[] {
  const base = outlinePaths(stamp.outline);
  const amp = stamp.sketch ?? 0;
  if (amp <= 0) return base;
  const hit = sketchCache.get(stamp.id);
  if (hit) return hit;
  const clean = new Set(stamp.cleanPaths ?? []);
  const out = base.map((path, k) => {
    if (path.length < 2 || clean.has(k)) return path;
    let len = 0;
    const shaken = path.map((q, i) => {
      if (i > 0) len += Math.hypot(q.x - path[i - 1]!.x, q.y - path[i - 1]!.y);
      return p(q.x + amp * wobble(len, k), q.y + amp * wobble(len + 3.1, k + 5));
    });
    const over = amp * 3;
    const ext = (from: Point, to: Point): Point => {
      const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      return p(to.x + (to.x - from.x) / d * over, to.y + (to.y - from.y) / d * over);
    };
    const n = shaken.length;
    const head = ext(shaken[Math.min(2, n - 1)]!, shaken[0]!);
    const tail = ext(shaken[Math.max(0, n - 3)]!, shaken[n - 1]!);
    return [head, ...shaken, tail];
  });
  sketchCache.set(stamp.id, out);
  return out;
}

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
