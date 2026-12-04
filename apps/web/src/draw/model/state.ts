// Drawing state for the Voice Studio (task 6.1, R9.1, R9.9).
// credit: preset inks and widths follow the H4 bench (docs/experiments/h4/app.js COLORS / WIDTHS).
import type {
  DrawOperation, DrawPhase, DrawState, DrawTool, VoiceDrawState,
} from '../../model/index.ts';

export type Tool = DrawTool;
export type Phase = DrawPhase;
export type Operation = DrawOperation;

export type InkColour = Readonly<{ name: string; value: string }>;

/** Eight preset colours, no free entry (R9.9; interaction v3 adds Red, Blue, Yellow, Pink for spoken colours). */
export const INK_COLOURS: readonly InkColour[] = Object.freeze([
  Object.freeze({ name: 'Pumpkin', value: '#EA580C' }),
  Object.freeze({ name: 'Violet', value: '#7C3AED' }),
  Object.freeze({ name: 'Green', value: '#16A34A' }),
  Object.freeze({ name: 'Ink', value: '#1B1B1F' }),
  Object.freeze({ name: 'Red', value: '#DC2626' }),
  Object.freeze({ name: 'Blue', value: '#2563EB' }),
  Object.freeze({ name: 'Yellow', value: '#CA8A04' }),
  Object.freeze({ name: 'Pink', value: '#DB2777' }),
]);

/** Four preset widths in CSS px, no free entry (R9.9; debate v5: Mảnh / Vừa / Đậm / Rất đậm). */
export const INK_WIDTHS_PX: readonly number[] = Object.freeze([3, 8, 16, 32]);
/** Vietnamese name of each preset width (same index as INK_WIDTHS_PX). */
export const INK_WIDTH_NAMES: readonly string[] = Object.freeze(['Thin', 'Medium', 'Thick', 'Extra thick']);

export const MOVE_PHASE: Phase = Object.freeze({ kind: 'Move' });

export function isPresetColour(colour: string): boolean {
  return INK_COLOURS.some((c) => c.value === colour);
}

export function isPresetWidth(widthPx: number): boolean {
  return INK_WIDTHS_PX.includes(widthPx);
}

/** Text name of a preset colour, for the R9.9 status text. */
export function colourName(colour: string): string | null {
  return INK_COLOURS.find((c) => c.value === colour)?.name ?? null;
}

export function initialVoiceDrawState(): VoiceDrawState {
  return { operations: [], colour: INK_COLOURS[0]!.value, widthPx: INK_WIDTHS_PX[0]! };
}

/** Voice Studio opens with Tool Move, Phase Move and a blank canvas (R9.1). */
export function initialDrawState(): DrawState {
  return { ink: initialVoiceDrawState(), phase: MOVE_PHASE };
}

/** Tool shown as text (R9.2): the Phase's tool, or Move. */
export function currentTool(phase: Phase): Tool | 'Move' {
  return phase.kind === 'Move' ? 'Move' : phase.tool;
}
