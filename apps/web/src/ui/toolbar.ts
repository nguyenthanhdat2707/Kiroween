// Task 10.4 — toolbar (Lock/Release, Menu, Undo, Redo, History, Export, Pause, Stop), R8.5–R8.8, R?-clutch,
// R?-command-table, R?-undo-history. Undo, Export, Pause and Stop are head-pointer targets of `layout/`; Lock,
// Menu, Redo and History are native buttons (mouse and keyboard; no camera needed) placed in the free toolbar run
// between the last layout target and Stop's guard gap, each at least MIN_TARGET_PX and never nearer than
// MIN_TARGET_PX to Stop (R8.8). A button that does not fit is left out rather than overlapping a target.
import type { TargetId } from '@vj/contracts';
import type { VoiceLanguage } from '../model/voiceIntent.ts';
import type { AppMode, Rect, TargetRect, UiAction } from '../model/index.ts';

export const EXTRA = Object.freeze({
  lock: 'control:lock',
  menu: 'control:menu',
  redo: 'control:redo',
  history: 'control:history',
} as const satisfies Record<string, TargetId>);

export type ExtraId = (typeof EXTRA)[keyof typeof EXTRA];
export const EXTRA_ORDER: readonly ExtraId[] = [EXTRA.lock, EXTRA.menu, EXTRA.redo, EXTRA.history];
const STOP: TargetId = 'control:stop-camera-mic';

/**
 * Rectangles for the native toolbar buttons. They share the toolbar row (top and height of the layout's controls),
 * start one gap after the last non-Stop control, and end at least `minTargetPx` before Stop.
 */
export function placeExtras(targets: readonly TargetRect[], ids: readonly ExtraId[], minTargetPx: number): readonly TargetRect[] {
  const row = targets.filter((t) => t.id !== 'canvas');
  const stop = row.find((t) => t.id === STOP);
  const others = row.filter((t) => t.id !== STOP);
  if (stop === undefined || others.length === 0) return [];
  const gap = Math.max(4, Math.floor(minTargetPx / 7));
  const top = stop.rect.y;
  const height = stop.rect.height;
  let x = Math.max(...others.map((t) => t.rect.x + t.rect.width)) + gap;
  const limit = stop.rect.x - minTargetPx;
  // Share the free run evenly, up to the layout's own button width and never under the minimum target.
  const share = Math.floor((limit - x - (ids.length - 1) * gap) / Math.max(1, ids.length));
  const width = Math.max(minTargetPx, Math.min(share, ...others.map((t) => t.rect.width)));
  const out: TargetRect[] = [];
  for (const id of ids) {
    const w = width;
    if (x + w > limit) break;
    const rect: Rect = { x, y: top, width: w, height };
    out.push({ id, rect });
    x += w + gap;
  }
  return out;
}

export type ExtraFace = Readonly<{
  label: string; hint: string; icon: 'lock' | 'menu' | 'redo' | 'history'; pressed?: boolean; disabled: boolean;
}>;

/** Faces derived from the mode; `redoCount` comes from the history model when the shell provides it. */
export function extraFaces(m: AppMode, redoCount: number, words = false, lang: VoiceLanguage = 'en'): ReadonlyMap<ExtraId, ExtraFace> {
  const live = m.screen === 'Voice Studio' && m.availability !== 'stopped' && m.availability !== 'starting';
  const held = m.pointer.kind === 'Held' || m.pointer.kind === 'Reanchor';
  const canLock = live && (held || m.pointer.kind === 'Tracking') && m.overlay.kind === 'None';
  return new Map<ExtraId, ExtraFace>([
    [EXTRA.lock, { label: held ? 'Release' : 'Lock', hint: words ? (held ? (lang === 'vi' ? '“thả” / F9' : '“release” / F9') : (lang === 'vi' ? '“giữ” / F9' : '“hold” / F9')) : '“ee” / F9', icon: 'lock', pressed: held, disabled: !canLock }],
    [EXTRA.menu, { label: 'Menu', hint: 'tools', icon: 'menu', pressed: m.overlay.kind === 'Menu', disabled: !live }],
    [EXTRA.redo, { label: redoCount > 0 ? `Redo (${redoCount})` : 'Redo', hint: words ? (lang === 'vi' ? '“làm lại”' : '“redo”') : 'button', icon: 'redo', disabled: redoCount === 0 }],
    [EXTRA.history, { label: 'History', hint: 'back to mark', icon: 'history', pressed: m.overlay.kind === 'History', disabled: m.screen !== 'Voice Studio' }],
  ]);
}

/** The shared operation behind each native button (R8.5: same effect as the matching command). */
export function extraAction(id: ExtraId, m: AppMode, menuAnchor: Readonly<{ x: number; y: number }>): UiAction {
  switch (id) {
    case EXTRA.lock: return { kind: 'clutch' };
    case EXTRA.menu: return m.overlay.kind === 'Menu' ? { kind: 'cancel' } : { kind: 'menu', position: menuAnchor };
    case EXTRA.redo: return { kind: 'redo' };
    case EXTRA.history: return m.overlay.kind === 'History' ? { kind: 'cancel' } : { kind: 'history' };
  }
}

/** F9 toggles the lock (ga §1); returns the action for a key or null. */
export function keyAction(key: string): UiAction | null {
  return key === 'F9' ? { kind: 'clutch' } : null;
}
