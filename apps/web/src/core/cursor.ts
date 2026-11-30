// Cursor from the Head_Pointer aim (task 6.2, R7.2, R13.5). Pure, no DOM.
import type { Bounds, Point, TargetId } from '@vj/contracts';
import type { LayoutSnapshot } from '../model/index.ts';
import { hitTest, magnetSnap } from '../layout/index.ts';

export type Cursor = Readonly<{ raw: Point; position: Point; hovered: TargetId | null }>;

/** Clamp a point to the stage rectangle. */
export function clampToStage(p: Point, stage: Bounds): Point {
  return {
    x: Math.min(Math.max(p.x, 0), Math.max(stage.width, 0)),
    y: Math.min(Math.max(p.y, 0), Math.max(stage.height, 0)),
  };
}

/**
 * Next cursor from a Head_Pointer aim: clamp to the stage, hit-test the unsnapped aim, then magnet-snap
 * (R7.2, R13.5). A missing aim keeps the previous cursor unchanged.
 */
export function stepCursor(
  previous: Cursor | null, aim: Point | null, layout: LayoutSnapshot, magnetPx: number,
): Cursor | null {
  if (aim === null) return previous;
  const raw = clampToStage(aim, layout.bounds);
  const hovered = hitTest(raw, layout);
  const position = magnetSnap(raw, layout.targets, layout.previewSnap, magnetPx);
  if (previous !== null && previous.hovered === hovered
    && previous.raw.x === raw.x && previous.raw.y === raw.y
    && previous.position.x === position.x && previous.position.y === position.y) return previous;
  return { raw, position, hovered };
}
