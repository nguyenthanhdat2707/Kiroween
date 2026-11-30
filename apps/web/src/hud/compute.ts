// Task 13.1 — voice-load HUD (R15.1, R15.2, Property 35). Pure; no DOM or clock globals.
import { CONSTANTS } from '@vj/dsp';

const { HUD_COMMANDS_PER_MIN, HUD_OPEN_FRACTION } = CONSTANTS.hud;
/** Each sample is one audio hop (10 ms). */
const HOP_MS = (CONSTANTS.dsp.HOP_LENGTH / CONSTANTS.dsp.SAMPLE_RATE_HZ) * 1000;

export type HudSample = Readonly<{ tMs: number; gateOpen: boolean; commandFired: boolean }>;
export type HudReport = Readonly<{ secondsOpenPerMin: number; commandsPerMin: number; warn: boolean }>;

/**
 * Voice load over the trailing `windowMs`. The shell passes only Active_Time samples (Voice_Studio, not paused,
 * not in Rest_State), one per hop, so the covered Active_Time is the in-window sample count × hop and pauses never
 * count. A sample is in the window iff `nowMs − windowMs < tMs ≤ nowMs`. Rates are per active minute, so a short
 * session is judged on its own Active_Time. `warn` is true iff commands/min > `HUD_COMMANDS_PER_MIN` or the open
 * fraction > `HUD_OPEN_FRACTION` (strict: exactly 10 per minute or exactly 10 % does not warn).
 */
export function computeHud(s: readonly HudSample[], nowMs: number, windowMs: number): HudReport {
  let n = 0;
  let open = 0;
  let commands = 0;
  for (const x of s) {
    if (!(x.tMs > nowMs - windowMs && x.tMs <= nowMs)) continue;
    n += 1;
    if (x.gateOpen) open += 1;
    if (x.commandFired) commands += 1;
  }
  if (n === 0) return { secondsOpenPerMin: 0, commandsPerMin: 0, warn: false };
  const activeMin = (n * HOP_MS) / 60000;
  const openFraction = open / n;
  const commandsPerMin = commands / activeMin;
  return {
    secondsOpenPerMin: openFraction * 60,
    commandsPerMin,
    warn: commandsPerMin > HUD_COMMANDS_PER_MIN || openFraction > HUD_OPEN_FRACTION,
  };
}
