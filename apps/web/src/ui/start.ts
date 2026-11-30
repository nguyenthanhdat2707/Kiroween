// Task 6.7 — the one start gesture (R12.2). Nothing calls getUserMedia at load: devices start only from a trusted
// pointer or keyboard activation of a start control. A native <button> turns Enter/Space into `click`, so one
// listener covers both. Re-entry while a start is in flight is ignored.

export type StartHandler = () => void | Promise<void>;

/** True for a real user activation (a synthetic `el.click()` from script is not a gesture). */
export function isUserGesture(e: Event): boolean {
  return e.isTrusted;
}

/** Bind `onStart` to the button; returns an unbind function. `allowSynthetic` exists for scripted tests only. */
export function bindStartGesture(button: HTMLElement, onStart: StartHandler, allowSynthetic = false): () => void {
  let busy = false;
  const handler = (e: Event): void => {
    if (busy || (!allowSynthetic && !isUserGesture(e))) return;
    busy = true;
    Promise.resolve()
      .then(onStart)
      .catch(() => undefined)
      .finally(() => { busy = false; });
  };
  button.addEventListener('click', handler);
  return () => button.removeEventListener('click', handler);
}
