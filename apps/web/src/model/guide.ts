import type { AppMode, DrawPhase } from './index.ts';

export type GuideRowId = 'point' | 'click' | 'back' | 'hold' | 'geometry' | 'shapes' | 'pencil'
  | 'fill' | 'edit' | 'erase-shape' | 'erase-pen' | 'style' | 'rest' | 'dwell' | 'centre' | 'redo' | 'export' | 'guide' | 'stop';

export interface GuideContext {
  readonly hovered: string | null;
  readonly phase: DrawPhase;
  readonly pointer: AppMode['pointer']['kind'];
  readonly rest: boolean;
  readonly shapesOpen: boolean;
  readonly dwelling: boolean;
}

const CONTROL_ROWS: Readonly<Record<string, GuideRowId>> = {
  'control:start': 'click', 'control:recentre': 'centre', 'control:tool:Move': 'point',
  'control:line': 'geometry', 'control:tool:Circle': 'geometry', 'control:tool:Rect': 'geometry',
  'control:tool:Free': 'pencil', 'control:tool:Fill': 'fill', 'control:tool:Edit': 'edit', 'control:tool:EraseShape': 'erase-shape', 'control:tool:ErasePen': 'erase-pen',
  'control:shapes': 'shapes', 'control:undo': 'back', 'control:redo': 'redo', 'control:clutch': 'hold',
  'control:export': 'export', 'control:pause': 'rest', 'control:help': 'guide', 'control:stop-camera-mic': 'stop',
};

/** Pure state → focused row and visible rows. Hiding the other rows makes focus visible without scrolling. */
export function selectGuideRows(state: GuideContext): Readonly<{ focusedRowId: GuideRowId; visibleRows: readonly GuideRowId[] }> {
  let focusedRowId: GuideRowId;
  if (state.rest) focusedRowId = 'rest';
  else if (state.pointer === 'Held' || state.pointer === 'Reanchor') focusedRowId = 'hold';
  else if (state.shapesOpen) focusedRowId = 'shapes';
  else {
    const id = state.hovered;
    const control = id === null ? undefined : CONTROL_ROWS[id];
    if (control) focusedRowId = control;
    else if (id?.startsWith('control:colour:') || id?.startsWith('control:width:')) focusedRowId = 'style';
    else if (state.phase.kind !== 'Move') {
      const tool = state.phase.tool;
      focusedRowId = tool === 'Free' ? 'pencil' : tool === 'Fill' ? 'fill' : tool === 'Edit' ? 'edit' : tool === 'EraseShape' ? 'erase-shape' : tool === 'ErasePen' ? 'erase-pen'
        : tool === 'Line' || tool === 'Circle' || tool === 'Rect' || tool === 'Square' ? 'geometry' : 'shapes';
    } else focusedRowId = state.dwelling ? 'dwell' : 'point';
  }
  return { focusedRowId, visibleRows: [focusedRowId] };
}
