// v8 endpoint closing ("làm nốt điểm") for a freehand stroke at pen-up, through the draw model.
// Validates: docs/spec-debate/v8/PROPOSAL-fill-tool.md leak prevention 2 (a stroke whose end is within closePx of its own
//            start is snapped closed at pen-up, under the "Tự chỉnh hình" switch, default ON) and the undo contract
//            (first Hoàn tác restores the RAW open stroke, second removes it).
// Path under test: operations.ts placeOnCanvas (Free pen-up) -> assist.ts closeFreehandEndpoints -> fillEngine.ts closeEndpoints,
// with rawStroke kept on the committed operation for undo. The session is not used: the model functions are the unit.
// closePx = max(14, min(24, 14 + widthPx / 2)); the default widthPx is 3 (state.ts INK_WIDTHS_PX), so closePx = 14.
// A closed loop may be recognised as a shape (Square/Rect/Triangle/Circle/Ellipse) by recognizeStroke. A recognised shape
// is still a closed outline and keeps rawStroke, so the closure check accepts both forms.

import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import { placeOnCanvas, undo } from '../../src/draw/model/operations.ts';
import { initialVoiceDrawState } from '../../src/draw/model/state.ts';
import type { Operation, Phase } from '../../src/draw/model/state.ts';

type Path = readonly (readonly [number, number])[];

// Stroke that returns to within 3.6 px of its start (202, 203) vs (200, 200): inside the 14 px snap radius.
const NEARLY_CLOSED: Path = [[200, 200], [300, 200], [300, 300], [200, 300], [202, 203]];
// Stroke that ends 30 px away from its start: outside the snap radius.
const OPEN: Path = [[200, 200], [300, 200], [300, 300], [200, 300], [200, 230]];
// Short scribble, total length 13 px < 14 px snap radius.
const SHORT: Path = [[200, 200], [204, 200], [204, 205], [200, 205]];

const toPoints = (path: Path): Point[] => path.map(([x, y]) => ({ x, y }));

/** A pen-down at the first sample, the recorded samples as the Preview path, and a lift at the last sample. */
function penUp(path: Path, shapeAssist = true) {
  const pts = toPoints(path);
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const phase: Phase = { kind: 'Preview', tool: 'Free', a: first, points: pts.slice(0, -1) } as Phase;
  const ink = { ...initialVoiceDrawState(), shapeAssist };
  return placeOnCanvas(ink, phase, last, 0);
}

/** True when the committed operation is a closed outline: a closed path, or a recognised closed shape. */
function isClosed(op: Operation): boolean {
  if (op.tool === 'Line') return false;
  const pts = op.points ?? op.vertices;
  if (pts && pts.length >= 2) {
    const f = pts[0]!;
    const l = pts[pts.length - 1]!;
    return f.x === l.x && f.y === l.y;
  }
  return op.tool === 'Circle' || op.tool === 'Ellipse';
}

describe('endpoint closing at pen-up (PROPOSAL-fill-tool.md leak prevention 2)', () => {
  // Validates: PROPOSAL-fill-tool.md leak prevention 2 ("a stroke whose end is within 14 px of its own start is snapped closed")
  it('a stroke ending near its own start is committed closed', () => {
    const { state } = penUp(NEARLY_CLOSED);
    expect(state.operations).toHaveLength(1);
    expect(isClosed(state.operations[0]!)).toBe(true);
  });

  // Validates: PROPOSAL-fill-tool.md Acceptance ("Fill then Hoàn tác restores" applies to the same history): the first
  // Hoàn tác restores the RAW open stroke, the second removes it.
  it('the first undo restores the RAW open stroke and the second removes it', () => {
    const { state } = penUp(NEARLY_CLOSED);
    expect(isClosed(state.operations[0]!)).toBe(true);
    const afterFirst = undo(state);
    expect(afterFirst.operations).toHaveLength(1);
    const raw = afterFirst.operations[0]!;
    expect(isClosed(raw)).toBe(false);
    expect(raw.tool).toBe('Free');
    expect(raw.points?.at(-1)).toEqual({ x: 202, y: 203 });
    const afterSecond = undo(afterFirst);
    expect(afterSecond.operations).toHaveLength(0);
  });

  // Validates: PROPOSAL-fill-tool.md leak prevention 2 (the snap applies only inside the radius)
  it('a stroke whose end is outside the snap radius is not closed', () => {
    const { state } = penUp(OPEN);
    expect(state.operations).toHaveLength(1);
    const op = state.operations[0]!;
    expect(isClosed(op)).toBe(false);
    expect(op.points?.at(-1)).toEqual({ x: 200, y: 230 });
  });

  // Validates: PROPOSAL-fill-tool.md leak prevention 2 (a stroke shorter than the snap radius is not closed)
  it('a stroke shorter than the snap radius is never closed', () => {
    const { state } = penUp(SHORT);
    for (const op of state.operations) expect(isClosed(op)).toBe(false);
  });

  // Validates: PROPOSAL-fill-tool.md leak prevention 2 ("under the existing Tự chỉnh hình switch")
  it('with Tự chỉnh hình OFF the stroke keeps the geometry as drawn', () => {
    const { state } = penUp(NEARLY_CLOSED, false);
    expect(state.operations).toHaveLength(1);
    const op = state.operations[0]!;
    expect(isClosed(op)).toBe(false);
    expect(op.points?.at(-1)).toEqual({ x: 202, y: 203 });
  });
});
