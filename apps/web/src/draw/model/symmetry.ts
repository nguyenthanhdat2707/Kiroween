// Pure vertical-axis mirror symmetry for Voice Studio operations and previews. No DOM, no clock.
import type { Point } from '@vj/contracts';
import type { DrawOperation } from '../../model/index.ts';
import { stampOf } from './stamps.ts';

export type MirrorableShape = Omit<DrawOperation, 'colour' | 'widthPx'>;

/** Mirror a canvas-local point horizontally across `x = axisX`. */
export function mirrorPoint(p: Point, axisX: number): Point {
  return { x: 2 * axisX - p.x, y: p.y };
}

function mirrorBase(shape: MirrorableShape, axisX: number): MirrorableShape {
  const isStamp = stampOf(shape.tool) !== undefined && !shape.vertices?.length;
  const flipX = isStamp ? (shape.flipX ? undefined : true) : shape.flipX;
  return {
    tool: shape.tool,
    a: mirrorPoint(shape.a, axisX),
    b: mirrorPoint(shape.b, axisX),
    ...(shape.control ? { control: mirrorPoint(shape.control, axisX) } : {}),
    ...(shape.points ? { points: shape.points.map((p) => mirrorPoint(p, axisX)) } : {}),
    ...(shape.vertices ? { vertices: shape.vertices.map((p) => mirrorPoint(p, axisX)) } : {}),
    ...(shape.rawStroke ? { rawStroke: mirrorOperation(shape.rawStroke, axisX) } : {}),
    ...(shape.assistName !== undefined ? { assistName: shape.assistName } : {}),
    ...(flipX ? { flipX } : {}),
    ...(shape.pairId !== undefined ? { pairId: shape.pairId } : {}),
  };
}

/** Mirror a committed operation across `x = axisX`, preserving colour, width, and paired undo metadata. */
export function mirrorOperation(op: DrawOperation, axisX: number): DrawOperation {
  return {
    ...mirrorBase(op, axisX),
    colour: op.colour,
    widthPx: op.widthPx,
  };
}

/** Mirror a live preview shape across `x = axisX`. */
export function mirrorPreview(shape: MirrorableShape, axisX: number): MirrorableShape {
  return mirrorBase(shape, axisX);
}

/** Next monotonic symmetry group id for a canvas operation list. */
export function nextPairId(operations: readonly DrawOperation[]): number {
  let max = 0;
  for (const op of operations) {
    if (op.pairId !== undefined && op.pairId > max) max = op.pairId;
  }
  return max + 1;
}

/** Attach `pairId` to an operation and its `rawStroke` (if assisted) so both undo steps stay paired. */
export function withPairId(op: DrawOperation, pairId: number): DrawOperation {
  return {
    ...op,
    pairId,
    ...(op.rawStroke ? { rawStroke: withPairId(op.rawStroke, pairId) } : {}),
  };
}

/**
 * Commit `op` onto `operations`: when `enabled` and `axisX` is finite, appends `[primary, mirroredTwin]`
 * sharing a `pairId`; otherwise appends `[op]`.
 */
export function commitWithSymmetry(
  operations: readonly DrawOperation[],
  op: DrawOperation,
  enabled: boolean,
  axisX?: number,
): readonly DrawOperation[] {
  if (!enabled || axisX === undefined || !Number.isFinite(axisX)) return [...operations, op];
  const pairId = nextPairId(operations);
  const primary = withPairId(op, pairId);
  return [...operations, primary, mirrorOperation(primary, axisX)];
}
