import type { FramerOptions, RawFrame, StreamingFramer } from './types.ts';
import { CONSTANTS } from './constants.ts';
import { frameEnergyDb } from './energy.ts';
import { computeSpectrumFeatures } from './mfcc.ts';
import { createYinVoicingAnalyzer } from './voicing.ts';

const { FRAME_LENGTH, HOP_LENGTH, PRE_EMPHASIS, VOICING_WINDOW_SAMPLES } = CONSTANTS.dsp;

export function createStreamingFramer(onFrame: (frame: RawFrame) => void, options?: FramerOptions): StreamingFramer {
  const origin = options?.originSample ?? 0;
  const rawHistory = new Float32Array(VOICING_WINDOW_SAMPLES);
  const rawWindow = new Float32Array(VOICING_WINDOW_SAMPLES);
  const rawFrame = rawWindow.subarray(VOICING_WINDOW_SAMPLES - FRAME_LENGTH);
  const emphasized = new Float32Array(FRAME_LENGTH);
  const analyzeVoicing = createYinVoicingAnalyzer();
  let samples = 0;
  let previous = 0;
  let fill = 0;
  let index = 0;

  return {
    push(pcm, queueMs = 0) {
      for (const sample of pcm) {
        rawHistory[samples % VOICING_WINDOW_SAMPLES] = sample;
        samples++;
        emphasized[fill++] = sample - PRE_EMPHASIS * previous;
        previous = sample;
        if (fill !== FRAME_LENGTH) continue;

        const historyLength = Math.min(samples, VOICING_WINDOW_SAMPLES);
        const offset = samples - historyLength;
        const pad = VOICING_WINDOW_SAMPLES - historyLength;
        for (let i = 0; i < historyLength; i++) {
          rawWindow[pad + i] = rawHistory[(offset + i) % VOICING_WINDOW_SAMPLES];
        }
        const features = computeSpectrumFeatures(emphasized);
        const voicing = pad === 0 ? analyzeVoicing(rawWindow, options?.yinThresholds?.()) : null;
        const frame: RawFrame = {
          index: index++,
          startSample: origin + samples - FRAME_LENGTH,
          endSampleExclusive: origin + samples,
          energyDb: frameEnergyDb(rawFrame),
          voicing: voicing?.open ?? null,
          voicingHold: voicing?.hold ?? null,
          queueMs,
          ...features,
        };
        emphasized.copyWithin(0, HOP_LENGTH);
        fill = FRAME_LENGTH - HOP_LENGTH;
        onFrame(frame);
      }
    },
  };
}

export function frameWholeSignal(pcm: Float32Array, options?: FramerOptions): readonly RawFrame[] {
  const frames: RawFrame[] = [];
  createStreamingFramer((frame) => frames.push(frame), options).push(pcm);
  return frames;
}

export function expectedFrameCount(n: number): number {
  return Math.max(0, Math.floor((n - FRAME_LENGTH) / HOP_LENGTH) + 1);
}
