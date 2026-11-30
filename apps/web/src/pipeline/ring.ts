// Task 6.3 — time-evicting bounded rings (ARCHITECTURE-v2 §2 Scheduling constants: time-evict first, then capacity).
export interface TimedRing<T> {
  push(item: T): void;
  items(): readonly T[];
  newest(): T | null;
  clear(): void;
}

export function createTimedRing<T>(timeOf: (item: T) => number, horizonMs: number, capacity: number): TimedRing<T> {
  let buf: T[] = [];
  return {
    push(item) {
      buf.push(item);
      const newest = timeOf(item);
      let drop = 0;
      while (drop < buf.length && newest - timeOf(buf[drop] as T) > horizonMs) drop += 1;
      if (buf.length - drop > capacity) drop = buf.length - capacity;
      if (drop > 0) buf = buf.slice(drop);
    },
    items: () => buf.slice(),
    newest: () => (buf.length === 0 ? null : (buf[buf.length - 1] as T)),
    clear: () => { buf = []; },
  };
}
