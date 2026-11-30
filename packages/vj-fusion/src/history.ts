import type { ContextId, MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { Latch, LatchConfig, PointerSample } from './types.ts';

export function latestAt<T>(
  history: readonly T[],
  tMs: number,
  timestamp: (sample: T) => MonoMs,
): T | undefined {
  let latest: T | undefined;
  let latestMs = -Infinity;
  for (const sample of history) {
    const ms = timestamp(sample);
    if (ms <= tMs && ms >= latestMs) {
      latest = sample;
      latestMs = ms;
    }
  }
  return latest;
}

export function latchAt(
  history: readonly PointerSample[],
  onset: MonoMs,
  context: ContextId,
  layoutRevision: number,
  config: LatchConfig,
): Latch | null {
  const lookupMs = onset - config.latchLeadMs;
  const sample = latestAt(history, lookupMs, (pointer) => pointer.tMs);
  if (!sample || lookupMs - sample.tMs > config.pointerFreshMs
    || sample.context !== context || sample.layoutRevision !== layoutRevision
    || !sample.eligible || sample.aim === null || sample.position === null) {
    return null;
  }
  return {
    context,
    layoutRevision,
    sampleMs: sample.tMs,
    aim: { ...sample.aim },
    position: { ...sample.position },
    targetId: sample.targetId,
  };
}

export function createHistory<T>(capacity: number, timestamp: (sample: T) => MonoMs) {
  let buffer: T[] = [];
  let start = 0;
  let size = 0;

  return {
    push(sample: T): void {
      const tMs = timestamp(sample);
      const last = (start + size - 1) % capacity;
      if (size > 0 && tMs <= timestamp(buffer[last])) return;
      while (size > 0 && (size === capacity || tMs - timestamp(buffer[start]) > CONSTANTS.fusion.POSITION_HISTORY_MS)) {
        start = (start + 1) % capacity;
        size -= 1;
      }
      buffer[(start + size) % capacity] = sample;
      size += 1;
    },
    values(): readonly T[] {
      return Array.from({ length: size }, (_, offset) => buffer[(start + offset) % capacity]);
    },
    clear(): void {
      buffer = [];
      start = 0;
      size = 0;
    },
  };
}
