// Fill engine (owner 2026-12-02: Tô màu with no leaking). PURE: no DOM, no clock. Worker A implements the bodies;
// the signatures below are the contract Worker B (integration) codes against. Do not change a signature without
// telling the coordinator.
import type { Point } from '@vj/contracts';

export interface FillOptions {
  /** Gaps up to ~2*gapPx wide in the line art are treated as closed. Default 3. */
  readonly gapPx: number;
  /** A region larger than this fraction of the canvas, on a canvas that has ink, is a probable leak. Default 0.5. */
  readonly leakFraction: number;
  /** When true the leak check is skipped (user confirmed "tô nền"). Default false. */
  readonly allowLarge: boolean;
}
export const DEFAULT_FILL_OPTIONS: FillOptions = Object.freeze({ gapPx: 3, leakFraction: 0.5, allowLarge: false });

/** Horizontal runs of filled pixels, flat triples [y, x0, x1] with x1 inclusive, sorted by y then x0. */
export type FillSpans = readonly number[];

export type FillOutcome =
  | Readonly<{ ok: true; spans: FillSpans; area: number }>
  | Readonly<{ ok: false; reason: 'on-line' | 'leak' | 'out-of-bounds' }>;

const NUDGE_OFFSETS: readonly Readonly<{ dx: number; dy: number }>[] = (() => {
  const list: Array<{ dx: number; dy: number; d2: number }> = [];
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 <= 9) list.push({ dx, dy, d2 });
    }
  }
  list.sort((a, b) => a.d2 - b.d2 || Math.abs(a.dy) - Math.abs(b.dy) || a.dx - b.dx);
  return list.map(({ dx, dy }) => ({ dx, dy }));
})();

/**
 * Compute exact 2D squared Euclidean distance transform in O(w * h) using
 * Felzenszwalb & Huttenlocher (2012) lower-envelope parabola intersection.
 * Returns a Float64Array of length w * h with squared distance to the nearest
 * non-zero pixel in `mask`.
 */
function squaredDistanceTransform(mask: Uint8Array, w: number, h: number): Float64Array {
  const n = w * h;
  const inf = w * w + h * h + 1;
  const distSq = new Float64Array(n);

  // Pass 1: 1D exact squared distance along each row (forward + backward sweep).
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let d = w + h;
    for (let x = 0; x < w; x++) {
      if (mask[row + x] !== 0) d = 0;
      else d++;
      distSq[row + x] = d * d;
    }
    d = w + h;
    for (let x = w - 1; x >= 0; x--) {
      if (mask[row + x] !== 0) d = 0;
      else d++;
      const d2 = d * d;
      if (d2 < distSq[row + x]!) distSq[row + x] = d2;
    }
  }

  // Pass 2: 1D parabola lower-envelope transform along each column.
  const f = new Float64Array(h);
  const v = new Int32Array(h);
  const z = new Float64Array(h + 1);

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      const val = distSq[y * w + x]!;
      f[y] = val < inf ? val : inf;
    }
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < h; q++) {
      const fq = f[q]! + q * q;
      let vk = v[k]!;
      let s = (fq - (f[vk]! + vk * vk)) / (2 * (q - vk));
      while (s <= z[k]!) {
        k--;
        vk = v[k]!;
        s = (fq - (f[vk]! + vk * vk)) / (2 * (q - vk));
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < h; q++) {
      while (z[k + 1]! < q) k++;
      const dy = q - v[k]!;
      distSq[q * w + x] = dy * dy + f[v[k]!]!;
    }
  }

  return distSq;
}

/**
 * Find the nearest pixel with `dilated[idx] === 0` reachable from `(sx, sy)`
 * through pixels with `barrier[idx] === 0` within `maxSteps` 4-connected steps.
 */
function findDilatedFreeSeed(
  barrier: Uint8Array,
  dilated: Uint8Array,
  w: number,
  h: number,
  sx: number,
  sy: number,
  maxSteps: number,
): Point | null {
  const startIdx = sy * w + sx;
  if (dilated[startIdx] === 0) return { x: sx, y: sy };

  const side = maxSteps * 2 + 1;
  const localVisited = new Uint8Array(side * side);
  const qx: number[] = [sx];
  const qy: number[] = [sy];
  const qd: number[] = [0];
  localVisited[maxSteps * side + maxSteps] = 1;

  for (let head = 0; head < qx.length; head++) {
    const cx = qx[head]!;
    const cy = qy[head]!;
    const cd = qd[head]!;
    if (cd >= maxSteps) continue;

    const nd = cd + 1;
    const dirs: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const lx = nx - sx + maxSteps;
      const ly = ny - sy + maxSteps;
      const lIdx = ly * side + lx;
      if (localVisited[lIdx] !== 0) continue;
      localVisited[lIdx] = 1;
      const idx = ny * w + nx;
      if (barrier[idx] !== 0) continue;
      if (dilated[idx] === 0) return { x: nx, y: ny };
      qx.push(nx);
      qy.push(ny);
      qd.push(nd);
    }
  }
  return null;
}

function pushScanlineSeeds(
  y: number,
  x0: number,
  x1: number,
  w: number,
  mask: Uint8Array,
  visited: Uint8Array,
  stackX: number[],
  stackY: number[],
): void {
  const rowOffset = y * w;
  let inSpan = false;
  for (let x = x0; x <= x1; x++) {
    const ok = mask[rowOffset + x] === 0 && visited[rowOffset + x] === 0;
    if (ok && !inSpan) {
      stackX.push(x);
      stackY.push(y);
      inSpan = true;
    } else if (!ok) {
      inSpan = false;
    }
  }
}

/**
 * Flood fill from `seed` over a barrier mask (1 = ink, 0 = free), width*height bytes, row-major.
 * Steps: (1) if the seed pixel is ink, move it to the nearest free pixel within 3 px, else 'on-line';
 * (2) dilate the barrier by gapPx to close small gaps; (3) scanline flood over pixels free in the DILATED mask;
 * (4) grow the region back by gapPx into pixels that are free in the ORIGINAL mask (so it reaches the line, and also
 * 1 px under it is handled by the renderer drawing fills beneath ink); (5) leak check; (6) return spans.
 */
export function floodFill(
  barrier: Uint8Array, width: number, height: number, seed: Point, options: Partial<FillOptions> = {},
): FillOutcome {
  if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(seed.x) || !Number.isFinite(seed.y)) {
    return { ok: false, reason: 'out-of-bounds' };
  }
  const w = Math.floor(width);
  const h = Math.floor(height);
  if (w <= 0 || h <= 0 || barrier.length < w * h) {
    return { ok: false, reason: 'out-of-bounds' };
  }

  let sx = Math.floor(seed.x);
  let sy = Math.floor(seed.y);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
    return { ok: false, reason: 'out-of-bounds' };
  }

  const gapPx = Math.max(0, Math.round(options.gapPx ?? DEFAULT_FILL_OPTIONS.gapPx));
  const leakFraction = options.leakFraction ?? DEFAULT_FILL_OPTIONS.leakFraction;
  const allowLarge = options.allowLarge ?? DEFAULT_FILL_OPTIONS.allowLarge;

  // Step (1): if seed is on ink, nudge to nearest free pixel within 3 px.
  if (barrier[sy * w + sx] !== 0) {
    let found = false;
    for (const { dx, dy } of NUDGE_OFFSETS) {
      const nx = sx + dx;
      const ny = sy + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && barrier[ny * w + nx] === 0) {
        sx = nx;
        sy = ny;
        found = true;
        break;
      }
    }
    if (!found) return { ok: false, reason: 'on-line' };
  }

  const total = w * h;
  let hasInk = false;
  for (let i = 0; i < total; i++) {
    if (barrier[i] !== 0) {
      hasInk = true;
      break;
    }
  }

  // Fast path: empty canvas has no ink, so the entire canvas is filled (allowed by leak rule).
  if (!hasInk) {
    const spans: number[] = [];
    for (let y = 0; y < h; y++) {
      spans.push(y, 0, w - 1);
    }
    return { ok: true, spans, area: total };
  }

  // Step (2) & (3): dilate barrier by disc of radius g (starting at gapPx, retrying g-1..0 if region vanishes)
  // and run iterative scanline flood over pixels free in the dilated mask.
  let distSq: Float64Array | null = null;
  let dilatedBuf: Uint8Array | null = null;
  const visited = new Uint8Array(total);
  let usedGapPx = 0;
  let floodedAny = false;

  for (let g = gapPx; g >= 0; g--) {
    let dilated: Uint8Array;
    if (g === 0) {
      dilated = barrier;
    } else {
      if (distSq === null) distSq = squaredDistanceTransform(barrier, w, h);
      if (dilatedBuf === null) dilatedBuf = new Uint8Array(total);
      const r2 = g * g;
      for (let i = 0; i < total; i++) {
        dilatedBuf[i] = distSq[i]! <= r2 ? 1 : 0;
      }
      dilated = dilatedBuf;
    }

    const start = g > 0 ? findDilatedFreeSeed(barrier, dilated, w, h, sx, sy, g * 2 + 2) : { x: sx, y: sy };
    if (start === null) continue;

    const stackX: number[] = [start.x];
    const stackY: number[] = [start.y];

    while (stackX.length > 0) {
      const x = stackX.pop()!;
      const y = stackY.pop()!;
      const rowOffset = y * w;
      if (visited[rowOffset + x] !== 0 || dilated[rowOffset + x] !== 0) continue;

      let x0 = x;
      while (x0 > 0 && dilated[rowOffset + x0 - 1] === 0 && visited[rowOffset + x0 - 1] === 0) {
        x0--;
      }
      let x1 = x;
      while (x1 + 1 < w && dilated[rowOffset + x1 + 1] === 0 && visited[rowOffset + x1 + 1] === 0) {
        x1++;
      }

      for (let xi = x0; xi <= x1; xi++) {
        visited[rowOffset + xi] = 1;
      }
      floodedAny = true;

      if (y > 0) pushScanlineSeeds(y - 1, x0, x1, w, dilated, visited, stackX, stackY);
      if (y + 1 < h) pushScanlineSeeds(y + 1, x0, x1, w, dilated, visited, stackX, stackY);
    }

    if (floodedAny) {
      usedGapPx = g;
      break;
    }
    visited.fill(0);
  }

  if (!floodedAny) {
    return { ok: false, reason: 'on-line' };
  }

  // Step (4): grow the region back by usedGapPx into pixels free in the ORIGINAL mask.
  let filled: Uint8Array;
  if (usedGapPx > 0) {
    const r2 = usedGapPx * usedGapPx;
    const regionDistSq = squaredDistanceTransform(visited, w, h);
    filled = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      if (barrier[i] === 0 && regionDistSq[i]! <= r2) {
        filled[i] = 1;
      }
    }
  } else {
    filled = visited;
  }

  // Step (5): leak check (and never return ok with area 0).
  let area = 0;
  for (let i = 0; i < total; i++) {
    if (filled[i] !== 0) area++;
  }
  if (area === 0) {
    return { ok: false, reason: 'on-line' };
  }
  if (!allowLarge && hasInk && area > leakFraction * total) {
    return { ok: false, reason: 'leak' };
  }

  // Step (6): encode sorted, non-overlapping spans [y, x0, x1] (x1 inclusive).
  const spans: number[] = [];
  for (let y = 0; y < h; y++) {
    const rowOffset = y * w;
    let x = 0;
    while (x < w) {
      if (filled[rowOffset + x] === 0) {
        x++;
        continue;
      }
      const x0 = x;
      while (x + 1 < w && filled[rowOffset + x + 1] !== 0) {
        x++;
      }
      spans.push(y, x0, x);
      x++;
    }
  }

  return { ok: true, spans, area };
}

/**
 * "Làm nốt điểm": when a stroke ends within `closePx` of its own start or of any anchor (endpoints of other strokes),
 * snap the last point onto it (a self-closing stroke gets its first point appended) so outlines close. Returns the
 * input array untouched (same reference) when nothing is close. Never moves any point except the final one.
 */
export function closeEndpoints(points: readonly Point[], anchors: readonly Point[], closePx: number): readonly Point[] {
  if (points.length < 2 || !Number.isFinite(closePx) || closePx <= 0) {
    return points;
  }

  const start = points[0]!;
  const end = points[points.length - 1]!;
  const maxDistSq = closePx * closePx;

  let selfDistSq = Infinity;
  let pathLen = 0;
  for (let i = 1; i < points.length; i += 1) pathLen += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  // A loop needs a stroke clearly longer than the snap radius; a tiny scribble is not "closed".
  if (points.length >= 3 && pathLen >= 2 * closePx) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= maxDistSq) selfDistSq = d2;
  }

  let bestAnchor: Point | null = null;
  let bestAnchorDistSq = Infinity;
  for (const anchor of anchors) {
    const dx = end.x - anchor.x;
    const dy = end.y - anchor.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= maxDistSq && d2 < bestAnchorDistSq) {
      bestAnchorDistSq = d2;
      bestAnchor = anchor;
    }
  }

  if (selfDistSq === Infinity && bestAnchor === null) {
    return points;
  }

  if (selfDistSq <= bestAnchorDistSq) {
    if (end.x === start.x && end.y === start.y) return points;
    return [...points, { x: start.x, y: start.y }];
  }

  if (bestAnchor !== null) {
    if (end.x === bestAnchor.x && end.y === bestAnchor.y) return points;
    return [...points.slice(0, -1), { x: bestAnchor.x, y: bestAnchor.y }];
  }

  return points;
}
