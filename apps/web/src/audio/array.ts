// Task 6.4 — array audio source: replays PCM through the same AudioSource port (design "createArrayFrameSource").
// It first reports AUDIO_ANCHOR_OBSERVATIONS exact, advancing clock observations so the pipeline anchors at
// `startMs`, then emits contiguous blocks synchronously. Deterministic; no browser globals.
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AudioBlock } from '../model/index.ts';
import type { AudioSource, AudioStartOptions, DeviceErrorListener } from './types.ts';

const { SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { AUDIO_ANCHOR_OBSERVATIONS, WORKLET_BATCH_SAMPLES } = CONSTANTS.fusion;

export interface ArrayAudioOptions {
  readonly startMs?: number;
  readonly firstSample?: number;
}

/** `generation` is stamped on every block unless `start` passes one. */

export function createArrayFrameSource(
  samples: Float32Array,
  block: number = WORKLET_BATCH_SAMPLES,
  fixedGeneration?: number,
  config: ArrayAudioOptions = {},
): AudioSource {
  let generation = 0;
  let running = false;
  const startMs = config.startMs ?? 0;
  const origin = config.firstSample ?? 0;
  const size = Math.max(1, Math.floor(block));
  const msAt = (k: number): number => startMs + (1000 * k) / SAMPLE_RATE_HZ;
  return {
    async start(onBlock: (b: AudioBlock) => void, _onError: DeviceErrorListener, options: AudioStartOptions = {}) {
      generation += 1;
      const g = generation;
      const stamp = options.generation ?? fixedGeneration ?? g;
      running = true;
      for (let j = 0; j < AUDIO_ANCHOR_OBSERVATIONS; j += 1) {
        const k = origin + j;
        options.onClock?.({ aMs: msAt(k), bMs: msAt(k), currentTimeS: k / SAMPLE_RATE_HZ });
      }
      for (let i = 0; i < samples.length && running && g === generation; i += size) {
        const pcm = samples.slice(i, Math.min(samples.length, i + size));
        const first = origin + i;
        onBlock({ generation: stamp, firstSample: first, pcm, receivedMs: msAt(first + pcm.length) as MonoMs });
      }
    },
    stop() {
      running = false;
      generation += 1;
    },
  };
}
