// A short pop-up for the result of an action that has no dialog of its own (for example Send to Telegram by voice).
// It is read by screen readers (role=status) and goes away by itself; it never takes focus or blocks input.

export type ToastTone = 'ok' | 'bad';

export interface Toast {
  readonly el: HTMLElement;
  show(text: string, tone: ToastTone, ms?: number): void;
  destroy(): void;
}

export const TOAST_CSS = `
#gb-toast{position:fixed;z-index:80;left:50%;top:18px;transform:translateX(-50%);max-width:min(560px,calc(100vw - 24px));
padding:14px 22px;border-radius:var(--r);background:var(--vj-state-open);color:#FFFFFF;font-size:20px;font-weight:700;
text-align:center;box-shadow:var(--vj-shadow);pointer-events:none}
#gb-toast[data-tone="bad"]{background:var(--vj-state-error)}
#gb-toast[hidden]{display:none}
`;

export function mountToast(doc: Document, setTimer: (fn: () => void, ms: number) => unknown = (fn, ms) => setTimeout(fn, ms),
  clearTimer: (h: unknown) => void = (h) => clearTimeout(h as ReturnType<typeof setTimeout>)): Toast {
  const el = doc.createElement('div');
  el.id = 'gb-toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.hidden = true;
  let handle: unknown = null;
  return {
    el,
    show(text, tone, ms = 3500) {
      if (handle !== null) clearTimer(handle);
      el.textContent = text;
      el.dataset.tone = tone;
      el.hidden = false;
      handle = setTimer(() => { el.hidden = true; handle = null; }, ms);
    },
    destroy() {
      if (handle !== null) clearTimer(handle);
      el.remove();
    },
  };
}
