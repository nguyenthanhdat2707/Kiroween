// Task 6.4 — capture port types (ARCHITECTURE-v2 §4 "Capture"). ClockProbe is structurally pipeline/ClockObservation.
import type { AudioBlock, DeviceError } from '../model/index.ts';
import type { ClockProbe } from './clock.ts';

export type { ClockProbe } from './clock.ts';

/** `detail` names the cause for the UI (R12.6), e.g. 'unsupported-sample-rate' (R3.1). */
export type DeviceErrorListener = (error: DeviceError, detail: string) => void;

export interface AudioStartOptions {
  /** Session generation stamped on every block (defaults to the source's own start counter). */
  readonly generation?: number;
  readonly onClock?: (probe: ClockProbe) => void;
  /** Optional bound on `ctx.resume()` when started without a gesture (hosted mode); default awaits unbounded. */
  readonly resumeTimeoutMs?: number;
  /** Called if AudioContext stays suspended past `resumeTimeoutMs`; passes a resume callback for a later gesture. */
  readonly onAudioSuspended?: (resume: () => Promise<boolean>) => void;
}

export interface AudioSource {
  start(
    onBlock: (block: AudioBlock) => void,
    onError: DeviceErrorListener,
    options?: AudioStartOptions,
  ): Promise<void>;
  /** Idempotent: stops every track, disconnects the worklet and closes the context (R12.5). */
  stop(): void;
}
