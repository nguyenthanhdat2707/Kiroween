// Task 10.4 — status dock, bottom-left: history strip and voice-load HUD (R?-undo-history, R15.1, R15.2).
// Strip: Undo (N) and Redo (M), the latest HISTORY_THUMBS shapes as chips (#k, tool, colour), "+N older", the
// next-to-undo chip marked, the undo-chain countdown text, and "back to mark" with exactly one confirmation.
// Pointing at Undo or a chip previews the shapes that would go (the overlay draws them dashed); nothing changes on
// the ink until the user confirms. HUD: open seconds and commands per minute; a warning offers Voice-Rest and
// switches only on the user's click (R15.2).
import { CONSTANTS } from '@vj/dsp';
import type { DrawOperation, InputMode, UiAction } from '../model/index.ts';

const { HISTORY_THUMBS } = CONSTANTS.feedback;

export interface DockView {
  readonly visible: boolean;
  readonly operations: readonly DrawOperation[];
  readonly redoCount: number;
  /** Remaining undo-chain time (ms) after a voice undo; null when no chain runs. */
  readonly chainRemainingMs: number | null;
  readonly inputMode: InputMode;
  readonly hud: Readonly<{ secondsOpenPerMin: number; commandsPerMin: number; warn: boolean }> | null;
  /** Native actions can be dispatched (the shell wired them). */
  readonly actionsEnabled: boolean;
}

export interface DockCallbacks {
  onAction(a: UiAction): void;
  /** Shapes from index `from` (0-based) to the end would be removed; null clears the preview. */
  onPreview(from: number | null): void;
}

export interface StatusDock {
  readonly el: HTMLElement;
  render(v: DockView): void;
  destroy(): void;
}

export const DOCK_CSS = `
#gb-dock{left:12px;bottom:12px;width:308px;padding:10px 12px;display:grid;gap:8px;font-size:13px}
#gb-dock .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#gb-dock button{min-height:34px;padding:4px 10px;font-size:12.5px;font-weight:500;border-radius:var(--r-xs)}
.gb-hchip{min-height:28px!important;padding:2px 9px!important;font-size:12px!important;font-weight:600;border-radius:999px!important;
font-variant-numeric:tabular-nums;background:var(--vj-bg)}
.gb-hchip i{width:10px;height:10px;border-radius:50%;display:inline-block;border:1px solid rgb(24 24 28 / .28)}
.gb-hchip.next{border-color:var(--vj-state-error);border-width:1.5px;background:var(--vj-state-error-soft)}
.gb-hchip[aria-pressed="true"]{outline:2px dashed var(--vj-state-error);outline-offset:1px}
.gb-older{font-size:12px;color:var(--vj-text-muted)}
.gb-chain{font-size:12px;font-weight:600;color:var(--vj-state-warn)}
.gb-confirm{display:flex;gap:6px;align-items:center;flex-wrap:wrap;border:1px solid #FECACA;border-left:4px solid var(--vj-state-error);
padding:6px 8px;background:var(--vj-state-error-soft);border-radius:var(--r-sm);font-size:12.5px}
.gb-hud{font-size:12px;color:var(--vj-text-muted);font-variant-numeric:tabular-nums;display:flex;gap:6px;align-items:center;flex-wrap:wrap;
padding-top:6px;border-top:1px solid var(--vj-surface-raised)}
.gb-hud.warn{color:var(--vj-state-warn);font-weight:700}
.gb-hud.warn::before{content:"";width:9px;height:9px;border-radius:2px;background:var(--vj-state-warn);display:inline-block}
`;

/** Text of the confirmation for going back to mark `k` (1-based) out of `n` shapes. */
export function backToMarkText(k: number, n: number): string {
  const removed = n - k;
  return removed === 1 ? `Back to #${k}: remove 1 shape (#${n})?` : `Back to #${k}: remove ${removed} shapes (#${k + 1}–#${n})?`;
}

export function mountStatusDock(doc: Document, cb: DockCallbacks): StatusDock {
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const el = mk('section', 'gb-fl');
  el.id = 'gb-dock';
  el.setAttribute('aria-label', 'History and voice load');
  const top = mk('div', 'row');
  const undo = mk('button', '', 'Undo');
  const redo = mk('button', '', 'Redo');
  top.append(undo, redo);
  const chain = mk('div', 'gb-chain');
  const strip = mk('div', 'row');
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', 'Recent shapes');
  const confirm = mk('div', 'gb-confirm');
  const confirmText = mk('span');
  const yes = mk('button', 'pri', 'Remove');
  const no = mk('button', '', 'Keep');
  confirm.append(confirmText, yes, no);
  const hud = mk('div', 'gb-hud');
  const hudText = mk('span');
  const toRest = mk('button', '', 'Switch to Voice-Rest');
  hud.append(hudText, toRest);
  el.append(top, chain, strip, confirm, hud);

  let view: DockView | null = null;
  let selected: number | null = null; // 1-based mark awaiting confirmation
  let key = '';

  undo.addEventListener('click', () => { if (view?.actionsEnabled) cb.onAction({ kind: 'undo' }); });
  redo.addEventListener('click', () => { if (view?.actionsEnabled) cb.onAction({ kind: 'redo' }); });
  const previewLast = (): void => {
    const ops = view?.operations;
    const n = ops?.length ?? 0;
    const pair = n >= 2 && ops![n - 1]!.pairId !== undefined && ops![n - 2]!.pairId === ops![n - 1]!.pairId;
    cb.onPreview(n > 0 ? n - (pair ? 2 : 1) : null);
  };
  undo.addEventListener('pointerenter', previewLast);
  undo.addEventListener('focus', previewLast);
  undo.addEventListener('pointerleave', () => cb.onPreview(selected === null ? null : selected));
  undo.addEventListener('blur', () => cb.onPreview(selected === null ? null : selected));
  yes.addEventListener('click', () => {
    if (selected === null || !view?.actionsEnabled) return;
    cb.onAction({ kind: 'back-to-mark', index: selected });
    selected = null;
    cb.onPreview(null);
    key = '';
    if (view) render(view);
  });
  no.addEventListener('click', () => { selected = null; cb.onPreview(null); key = ''; if (view) render(view); });
  toRest.addEventListener('click', () => { if (view?.actionsEnabled) cb.onAction({ kind: 'set-input-mode', mode: 'Voice_Rest' }); });

  function render(v: DockView): void {
    view = v;
    el.hidden = !v.visible;
    if (!v.visible) return;
    const n = v.operations.length;
    if (selected !== null && selected >= n) { selected = null; cb.onPreview(null); }
    const chainS = v.chainRemainingMs === null ? '' : (Math.max(0, v.chainRemainingMs) / 1000).toFixed(1);
    const hudS = v.hud === null ? '' : `${v.hud.secondsOpenPerMin.toFixed(1)}|${v.hud.commandsPerMin.toFixed(1)}|${v.hud.warn}`;
    const k = [n, v.operations[n - 1]?.colour ?? '', v.redoCount, chainS, selected ?? '', v.inputMode, hudS, v.actionsEnabled].join('|');
    if (k === key) return;
    key = k;
    undo.textContent = `Undo (${n})`;
    undo.disabled = n === 0 || !v.actionsEnabled;
    redo.textContent = `Redo (${v.redoCount})`;
    redo.disabled = v.redoCount === 0 || !v.actionsEnabled;
    chain.hidden = v.chainRemainingMs === null || n === 0;
    chain.textContent = v.chainRemainingMs === null ? '' : `Say “oo” again within ${chainS} s to remove #${n}`;
    const first = Math.max(0, n - HISTORY_THUMBS);
    const chips: HTMLElement[] = [];
    if (first > 0) chips.push(mk('span', 'gb-older', `+${first} older`));
    for (let i = first; i < n; i++) {
      const op = v.operations[i];
      if (op === undefined) continue;
      const b = mk('button', `gb-hchip${i === n - 1 ? ' next' : ''}`);
      const dot = mk('i');
      dot.style.background = op.colour;
      b.append(doc.createTextNode(`#${i + 1} ${op.tool === 'Line' ? '／' : op.tool === 'ErasePen' ? '⌫' : '○'} `), dot);
      b.setAttribute('aria-label', `Shape ${i + 1}, ${op.tool}${i === n - 1 ? ', next to undo' : ''}. Choose to go back to this mark.`);
      b.setAttribute('aria-pressed', String(selected === i + 1));
      const mark = i + 1;
      // Choosing the newest chip is a no-op mark (nothing after it); keep it focusable for orientation only.
      b.disabled = mark === n || !v.actionsEnabled;
      b.addEventListener('pointerenter', () => cb.onPreview(mark < n ? mark : null));
      b.addEventListener('focus', () => cb.onPreview(mark < n ? mark : null));
      b.addEventListener('click', () => { selected = mark; cb.onPreview(mark); key = ''; render(v); });
      chips.push(b);
    }
    strip.replaceChildren(...chips);
    strip.hidden = n === 0;
    confirm.hidden = selected === null;
    if (selected !== null) confirmText.textContent = backToMarkText(selected, n);
    hud.hidden = v.hud === null || v.inputMode !== 'Voice';
    if (v.hud !== null) {
      hudText.textContent = `Voice load: ${v.hud.secondsOpenPerMin.toFixed(1)} s open/min · ${v.hud.commandsPerMin.toFixed(1)} commands/min${v.hud.warn ? ' · high' : ''}`;
      hud.className = `gb-hud${v.hud.warn ? ' warn' : ''}`;
      toRest.hidden = !v.hud.warn;
      toRest.disabled = !v.actionsEnabled;
    }
  }

  return { el, render, destroy: () => el.remove() };
}
