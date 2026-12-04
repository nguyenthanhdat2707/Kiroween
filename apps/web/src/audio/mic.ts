// Task 6.4 — microphone adapter (R3.1, R3.8, R12.2–R12.6). Browser globals are read only inside start().
// One getUserMedia call for audio, AEC/NS/AGC off, AudioContext at 16 kHz (else error, nothing starts), a muted
// capture-only worklet, a bracketed clock observation per block, and a stall watchdog of STALL_TIMEOUT_MS.
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AudioBlock, DeviceError } from '../model/index.ts';
import { isStalled } from './stall.ts';
import type { AudioSource, AudioStartOptions, DeviceErrorListener } from './types.ts';

const CAPTURE_WORKLET_URL = '/worklets/capture-worklet.js';

const { SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { STALL_TIMEOUT_MS } = CONSTANTS.burst;
const { WORKLET_BATCH_SAMPLES } = CONSTANTS.fusion;
const PROCESSOR = 'vj-capture';

export interface MicDeps {
  readonly getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  readonly createAudioContext?: (options: AudioContextOptions) => AudioContext;
  readonly createWorkletNode?: (ctx: AudioContext, name: string, options: AudioWorkletNodeOptions) => AudioWorkletNode;
  readonly now?: () => number;
  readonly workletUrl?: string | URL;
}

export const MIC_CONSTRAINTS: MediaStreamConstraints = Object.freeze({
  audio: Object.freeze({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }),
  video: false,
});

export function mediaErrorReason(error: unknown): DeviceError['reason'] {
  const name = typeof error === 'object' && error !== null && 'name' in error ? String((error as { name: unknown }).name) : '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'NotReadableError' || name === 'DevicesNotFoundError') {
    return 'unavailable';
  }
  return 'failed';
}

const messageOf = (error: unknown): string => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

export function createMicFrameSource(deps: MicDeps = {}): AudioSource {
  let generation = 0;
  let active = false;
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  let node: AudioWorkletNode | null = null;
  let mute: GainNode | null = null;
  let watchdog: ReturnType<typeof setTimeout> | null = null;

  const release = (): void => {
    if (watchdog !== null) { clearTimeout(watchdog); watchdog = null; }
    if (node !== null) { node.port.onmessage = null; try { node.disconnect(); } catch { /* already gone */ } }
    if (mute !== null) { try { mute.disconnect(); } catch { /* already gone */ } }
    if (stream !== null) for (const t of stream.getTracks()) t.stop();
    if (ctx !== null && ctx.state !== 'closed') void ctx.close().catch(() => undefined);
    node = null; mute = null; stream = null; ctx = null;
  };

  return {
    async start(onBlock: (b: AudioBlock) => void, onError: DeviceErrorListener, options: AudioStartOptions = {}) {
      if (active) return; // one stream and one context per source (R12.4)
      active = true;
      generation += 1;
      const g = generation;
      const stamp = options.generation ?? g;
      const onClock = options.onClock;
      const { resumeTimeoutMs, onAudioSuspended } = options;
      const now = deps.now ?? (() => performance.now());
      const fail = (reason: DeviceError['reason'], detail: string): void => {
        if (g !== generation) return;
        release();
        active = false;
        onError({ device: 'microphone', reason }, detail);
      };
      let s: MediaStream;
      try {
        const gum = deps.getUserMedia ?? ((c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c));
        s = await gum(MIC_CONSTRAINTS);
      } catch (e) {
        fail(mediaErrorReason(e), messageOf(e));
        return;
      }
      if (g !== generation) { for (const t of s.getTracks()) t.stop(); return; }
      stream = s;
      try {
        const make = deps.createAudioContext ?? ((o: AudioContextOptions) => new AudioContext(o));
        const c = make({ sampleRate: SAMPLE_RATE_HZ });
        ctx = c;
        if (c.sampleRate !== SAMPLE_RATE_HZ) { fail('failed', 'unsupported-sample-rate'); return; }
        if (resumeTimeoutMs !== undefined) {
          await Promise.race([
            c.resume().catch(() => undefined),
            new Promise<void>((resolve) => setTimeout(resolve, resumeTimeoutMs)),
          ]);
        } else {
          await c.resume();
        }
        if (g !== generation) return;
        const suspendedAtStart = resumeTimeoutMs !== undefined && c.state !== 'running';
        // Served from public/ so the production build always ships it (Vite did not emit the new URL() asset).
        await c.audioWorklet.addModule(deps.workletUrl ?? CAPTURE_WORKLET_URL);
        if (g !== generation) return;
        const options: AudioWorkletNodeOptions = {
          numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1],
          processorOptions: { batch: WORKLET_BATCH_SAMPLES },
        };
        const n = deps.createWorkletNode ? deps.createWorkletNode(c, PROCESSOR, options) : new AudioWorkletNode(c, PROCESSOR, options);
        node = n;
        const src = c.createMediaStreamSource(s);
        const m = c.createGain();
        m.gain.value = 0;
        mute = m;
        let lastBlockMs: number | null = null;
        const arm = (): void => {
          if (watchdog !== null) clearTimeout(watchdog);
          watchdog = setTimeout(() => {
            watchdog = null;
            if (g === generation && isStalled(lastBlockMs, now(), STALL_TIMEOUT_MS)) {
              onError({ device: 'microphone', reason: 'stalled' }, 'no audio block');
            }
          }, STALL_TIMEOUT_MS + 1);
        };
        n.port.onmessage = (ev: MessageEvent<unknown>) => {
          if (g !== generation) return;
          const d = ev.data;
          if (typeof d !== 'object' || d === null) return;
          const { firstSample, pcm } = d as { firstSample?: unknown; pcm?: unknown };
          if (typeof firstSample !== 'number' || !(pcm instanceof Float32Array)) return;
          if (onClock !== undefined) {
            const aMs = now();
            const currentTimeS = c.currentTime;
            const bMs = now();
            onClock({ aMs, bMs, currentTimeS });
          }
          const receivedMs = now();
          lastBlockMs = receivedMs;
          arm();
          onBlock({ generation: stamp, firstSample, pcm, receivedMs: receivedMs as MonoMs });
        };
        src.connect(n);
        n.connect(m);
        m.connect(c.destination);
        if (suspendedAtStart) {
          let resumedOnce = false;
          const tryResume = async (): Promise<boolean> => {
            if (g !== generation || ctx !== c) return false;
            try { await c.resume(); } catch { return false; }
            if (c.state === 'running') {
              if (!resumedOnce) { resumedOnce = true; lastBlockMs = now(); arm(); }
              return true;
            }
            return false;
          };
          const onState = (): void => {
            if (g !== generation || ctx !== c) return;
            if (c.state === 'running' && !resumedOnce) {
              resumedOnce = true;
              lastBlockMs = now();
              arm();
              c.removeEventListener('statechange', onState);
            }
          };
          c.addEventListener('statechange', onState);
          onAudioSuspended?.(tryResume);
        }
      } catch (e) {
        fail('failed', messageOf(e));
      }
    },

    stop() {
      generation += 1;
      active = false;
      release();
    },
  };
}
