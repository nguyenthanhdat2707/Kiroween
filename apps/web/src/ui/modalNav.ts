import type { Point } from '@vj/contracts';

export const HEAD_FOCUS_CLASS = 'gb-head-focus';

export interface ModalNavOptions {
  readonly getItems: () => readonly HTMLButtonElement[];
  readonly isRangeItem?: (b: HTMLButtonElement) => boolean;
  readonly onStepRange?: (b: HTMLButtonElement, delta: number) => void;
  readonly onFocusChange?: (b: HTMLButtonElement | null) => void;
}

export interface ModalNav {
  sync(): HTMLButtonElement | null;
  reset(scrollContainer?: HTMLElement): HTMLButtonElement | null;
  clear(): void;
  setFocused(b: HTMLButtonElement | null): void;
  move(dx: -1 | 0 | 1, dy: -1 | 0 | 1): boolean;
  activateFocused(): boolean;
  focusedElement(): HTMLButtonElement | null;
  focusedCenter(): Point | null;
}

function scrollIntoContainer(container: HTMLElement, target: HTMLElement): void {
  if (typeof target.scrollIntoView === 'function') {
    try { target.scrollIntoView({ block: 'nearest' }); } catch { /* ignore in minimal DOM */ }
  }
  const cTop = container.scrollTop;
  const cH = container.clientHeight;
  if (cH <= 0) return;
  const top = target.offsetTop - container.offsetTop;
  const bottom = top + target.offsetHeight;
  if (top < cTop) container.scrollTop = Math.max(0, top - 4);
  else if (bottom > cTop + cH) container.scrollTop = bottom - cH + 4;
}

function groupRows(items: readonly HTMLButtonElement[]): HTMLButtonElement[][] {
  const entries = items.map((el) => {
    const r = el.getBoundingClientRect();
    return { el, top: r.top, cx: r.left + r.width / 2, w: r.width };
  });
  if (!entries.some((e) => e.w > 0)) return items.map((el) => [el]);
  const rows: { top: number; cells: typeof entries }[] = [];
  for (const e of entries) {
    const row = rows.find((r) => Math.abs(r.top - e.top) < 16);
    if (row) row.cells.push(e);
    else rows.push({ top: e.top, cells: [e] });
  }
  rows.sort((a, b) => a.top - b.top);
  for (const r of rows) r.cells.sort((a, b) => a.cx - b.cx);
  return rows.map((r) => r.cells.map((c) => c.el));
}

export function createModalNav(container: HTMLElement, opts: ModalNavOptions): ModalNav {
  let focused: HTMLButtonElement | null = null;

  const applyClass = (next: HTMLButtonElement | null): void => {
    if (focused && focused !== next) focused.classList.remove(HEAD_FOCUS_CLASS);
    focused = next;
    for (const b of opts.getItems()) b.classList.toggle(HEAD_FOCUS_CLASS, b === focused);
    opts.onFocusChange?.(focused);
  };

  const sync = (): HTMLButtonElement | null => {
    const items = opts.getItems();
    if (items.length === 0) {
      applyClass(null);
      return null;
    }
    if (focused && items.includes(focused)) {
      applyClass(focused);
      return focused;
    }
    applyClass(items[0]!);
    return focused;
  };

  const reset = (scrollContainer?: HTMLElement): HTMLButtonElement | null => {
    if (scrollContainer) scrollContainer.scrollTop = 0;
    const items = opts.getItems();
    const first = items[0] ?? null;
    applyClass(first);
    return first;
  };

  const clear = (): void => {
    if (focused) focused.classList.remove(HEAD_FOCUS_CLASS);
    for (const b of opts.getItems()) b.classList.remove(HEAD_FOCUS_CLASS);
    focused = null;
    opts.onFocusChange?.(null);
  };

  const setFocused = (b: HTMLButtonElement | null): void => {
    const items = opts.getItems();
    const next = b && items.includes(b) ? b : null;
    applyClass(next);
  };

  const move = (dx: -1 | 0 | 1, dy: -1 | 0 | 1): boolean => {
    const items = opts.getItems();
    if (items.length === 0) return false;
    const prev = focused;
    const current = sync();
    if (current === null) return false;
    if (prev === null || !items.includes(prev)) {
      scrollIntoContainer(container, current);
      current.focus({ preventScroll: true });
      return true;
    }
    if (dx !== 0 && dy === 0 && opts.isRangeItem?.(current)) {
      opts.onStepRange?.(current, dx > 0 ? 0.05 : -0.05);
      return true;
    }
    const rows = groupRows(items);
    const flat = rows.flat();
    let next: HTMLButtonElement | undefined;
    if (dy !== 0) {
      const rIdx = rows.findIndex((r) => r.includes(current));
      const targetRow = rows[(rIdx + dy + rows.length) % rows.length]!;
      const curRect = current.getBoundingClientRect();
      if (curRect.width > 0 && targetRow.length > 1) {
        const curCx = curRect.left + curRect.width / 2;
        next = [...targetRow].sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return Math.abs(ra.left + ra.width / 2 - curCx) - Math.abs(rb.left + rb.width / 2 - curCx);
        })[0];
      } else {
        const col = Math.max(0, rows[rIdx]!.indexOf(current));
        next = targetRow[Math.min(col, targetRow.length - 1)];
      }
    } else {
      const idx = flat.indexOf(current);
      next = flat[(idx + dx + flat.length) % flat.length];
    }
    if (!next) return false;
    applyClass(next);
    scrollIntoContainer(container, next);
    next.focus({ preventScroll: true });
    return true;
  };

  const activateFocused = (): boolean => {
    const cur = sync();
    if (cur === null || cur.disabled || cur.hidden) return false;
    cur.click();
    return true;
  };

  const focusedCenter = (): Point | null => {
    const cur = sync();
    if (cur !== null) {
      const r = cur.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    const cr = container.getBoundingClientRect();
    return cr.width > 0 && cr.height > 0 ? { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2 } : null;
  };

  return { sync, reset, clear, setFocused, move, activateFocused, focusedElement: sync, focusedCenter };
}
