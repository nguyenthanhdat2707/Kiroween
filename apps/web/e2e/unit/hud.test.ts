// Task 14.4 [test] - Voice-load HUD (computeHud).
// Validates: R15.1 (seconds of open Voice_Gate per minute and voice Commands per minute over the latest 120 s of
// Active_Time), R15.2 (warn iff commands/min > 10 or open fraction > 10%).
// Property: P35 Voice-load HUD (design.md): "For any samples `computeHud` covers exactly the trailing window of
// Active_Time and `warn` is true iff commands/min > 10 or open fraction > 0.10."
//
// Interface under test (design.md): computeHud(s: readonly {tMs, gateOpen, commandFired}[], nowMs, windowMs)
//   -> { secondsOpenPerMin, commandsPerMin, warn }. Module: apps/web/src/hud/index.ts (task 13.1).
// Reading used here (ASSUMPTION, stated because design.md gives no formula): the caller passes only Active_Time
// samples (Voice_Studio, not paused, not Rest_State), one per 10 ms hop. A sample is in the window iff
// nowMs - windowMs < tMs <= nowMs. Active seconds = in-window samples x hop. Rates are per active minute:
//   secondsOpenPerMin = openSamples x hop / activeSeconds x 60,  commandsPerMin = commands / activeSeconds x 60,
//   warn = commandsPerMin > HUD_COMMANDS_PER_MIN || openFraction > HUD_OPEN_FRACTION (strict, so exactly 10 and
//   exactly 10% do not warn). Rest/pause gaps are not modelled here: the 120 s window is checked on gap-free grids.
// Until 13.1 exists the tests that load the module fail with "Cannot find module": that is the expected state.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@vj/dsp';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const { HUD_WINDOW_MS, HUD_COMMANDS_PER_MIN, HUD_OPEN_FRACTION } = CONSTANTS.hud;
const HOP_MS = 10;

interface Sample { readonly tMs: number; readonly gateOpen: boolean; readonly commandFired: boolean }
interface Hud { readonly secondsOpenPerMin: number; readonly commandsPerMin: number; readonly warn: boolean }
interface HudApi { computeHud(s: readonly Sample[], nowMs: number, windowMs: number): Hud }

async function api(): Promise<HudApi> {
  return (await import('../../src/hud/index.ts')) as unknown as HudApi;
}

// ---- oracle -------------------------------------------------------------------------------------------

interface Variant { readonly strict: boolean; readonly windowOpenLeft: boolean }
const REAL: Variant = { strict: true, windowOpenLeft: true };

function oracle(s: readonly Sample[], nowMs: number, windowMs: number, v: Variant = REAL): Hud & { inWindow: number } {
  const inWin = s.filter((x) => (v.windowOpenLeft ? x.tMs > nowMs - windowMs : x.tMs >= nowMs - windowMs) && x.tMs <= nowMs);
  const activeSec = (inWin.length * HOP_MS) / 1000;
  if (inWin.length === 0) return { secondsOpenPerMin: 0, commandsPerMin: 0, warn: false, inWindow: 0 };
  const open = inWin.filter((x) => x.gateOpen).length;
  const cmds = inWin.filter((x) => x.commandFired).length;
  const commandsPerMin = (cmds / activeSec) * 60;
  const fraction = open / inWin.length;
  const warn = v.strict
    ? commandsPerMin > HUD_COMMANDS_PER_MIN || fraction > HUD_OPEN_FRACTION
    : commandsPerMin >= HUD_COMMANDS_PER_MIN || fraction >= HUD_OPEN_FRACTION;
  return { secondsOpenPerMin: fraction * 60, commandsPerMin, warn, inWindow: inWin.length };
}

/** Gap-free 10 ms grid ending at `endMs`, `n` samples; `open(i)` and `cmd(i)` choose the flags. */
function grid(n: number, endMs: number, open: (i: number) => boolean, cmd: (i: number) => boolean): Sample[] {
  return Array.from({ length: n }, (_, i) => ({ tMs: endMs - (n - 1 - i) * HOP_MS, gateOpen: open(i), commandFired: cmd(i) }));
}

const WINDOW_SAMPLES = HUD_WINDOW_MS / HOP_MS; // 12000

// ---- arbitraries --------------------------------------------------------------------------------------

const flags = (n: number): fc.Arbitrary<{ open: boolean[]; cmd: boolean[] }> =>
  fc.record({
    open: fc.array(fc.boolean(), { minLength: n, maxLength: n }),
    cmd: fc.array(fc.integer({ min: 0, max: 49 }).map((x) => x === 0), { minLength: n, maxLength: n }),
  });

// ---- tests --------------------------------------------------------------------------------------------

describe('P35 constants (R15.1, R15.2)', () => {
  it('window 120 s, 10 commands per minute, open fraction 10 %', () => {
    expect([HUD_WINDOW_MS, HUD_COMMANDS_PER_MIN, HUD_OPEN_FRACTION]).toEqual([120000, 10, 0.10]);
  });
});

describe('P35 computeHud covers exactly the trailing window (R15.1)', () => {
  it('matches the oracle for any samples and now, including samples older than the window', async () => {
    const { computeHud } = await api();
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 2 * WINDOW_SAMPLES }),
        fc.integer({ min: 0, max: 100000 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.integer({ min: 0, max: 1000000 }),
        (n, endMs, p, salt) => {
          const rnd = (i: number): number => ((Math.imul(i + salt, 2654435761) >>> 0) % 1000) / 1000;
          const s = grid(n, endMs, (i) => rnd(i) < p, (i) => rnd(i + 7919) < 0.002);
          const got = computeHud(s, endMs, HUD_WINDOW_MS);
          const want = oracle(s, endMs, HUD_WINDOW_MS);
          expect(got.secondsOpenPerMin).toBeCloseTo(want.secondsOpenPerMin, 9);
          expect(got.commandsPerMin).toBeCloseTo(want.commandsPerMin, 9);
          expect(got.warn).toBe(want.warn);
        },
      ),
      RUNS,
    );
  });

  it('samples older than the window never change the result', async () => {
    const { computeHud } = await api();
    fc.assert(
      fc.property(flags(WINDOW_SAMPLES), flags(500), (recent, old) => {
        const endMs = 500000;
        const base = grid(WINDOW_SAMPLES, endMs, (i) => recent.open[i]!, (i) => recent.cmd[i]!);
        const older: Sample[] = old.open.map((o, i) => ({
          tMs: endMs - HUD_WINDOW_MS - (500 - i) * HOP_MS, gateOpen: o, commandFired: old.cmd[i]!,
        }));
        const alone = computeHud(base, endMs, HUD_WINDOW_MS);
        const withOld = computeHud([...older, ...base], endMs, HUD_WINDOW_MS);
        expect(withOld).toEqual(alone);
      }),
      RUNS,
    );
  });

  it('a window of all-closed gate and no commands reads 0 and 0 and does not warn', async () => {
    const { computeHud } = await api();
    const s = grid(WINDOW_SAMPLES, 200000, () => false, () => false);
    expect(computeHud(s, 200000, HUD_WINDOW_MS)).toEqual({ secondsOpenPerMin: 0, commandsPerMin: 0, warn: false });
  });

  it('no samples: no rates, no warning', async () => {
    const { computeHud } = await api();
    expect(computeHud([], 1000, HUD_WINDOW_MS)).toEqual({ secondsOpenPerMin: 0, commandsPerMin: 0, warn: false });
  });

  it('a gate open for 6 s of a full 120 s window reads 3 s open per minute', async () => {
    const { computeHud } = await api();
    const s = grid(WINDOW_SAMPLES, 300000, (i) => i < 600, () => false); // 600 hops = 6 s
    expect(computeHud(s, 300000, HUD_WINDOW_MS).secondsOpenPerMin).toBeCloseTo(3, 9);
  });

  it('10 commands in a full 120 s window read 5 per minute', async () => {
    const { computeHud } = await api();
    const s = grid(WINDOW_SAMPLES, 300000, () => false, (i) => i % 1200 === 0);
    expect(computeHud(s, 300000, HUD_WINDOW_MS).commandsPerMin).toBeCloseTo(5, 9);
  });
});

describe('P35 warn iff commands/min > 10 or open fraction > 10 % (R15.2)', () => {
  const full = (open: (i: number) => boolean, cmd: (i: number) => boolean): Sample[] => grid(WINDOW_SAMPLES, 400000, open, cmd);
  const warnOf = async (s: readonly Sample[]): Promise<boolean> => (await api()).computeHud(s, 400000, HUD_WINDOW_MS).warn;

  it('exactly 10 commands per minute (20 in 120 s) does not warn; 21 does', async () => {
    expect(await warnOf(full(() => false, (i) => i % 600 === 0 && i / 600 < 20))).toBe(false);
    expect(await warnOf(full(() => false, (i) => i % 500 === 0 && i / 500 < 21))).toBe(true);
  });

  it('exactly 10 % open (1200 of 12000 hops) does not warn; one more hop does', async () => {
    expect(await warnOf(full((i) => i < 1200, () => false))).toBe(false);
    expect(await warnOf(full((i) => i < 1201, () => false))).toBe(true);
  });

  it('either condition alone is enough', async () => {
    expect(await warnOf(full((i) => i < 2400, () => false))).toBe(true);
    expect(await warnOf(full(() => false, (i) => i % 400 === 0))).toBe(true);
  });

  it('for any flags the verdict equals the strict rule on the same counts', async () => {
    const { computeHud } = await api();
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3000 }), fc.integer({ min: 0, max: 40 }), (openHops, commands) => {
        const s = full((i) => i < openHops, (i) => i < commands * 50 && i % 50 === 0);
        const got = computeHud(s, 400000, HUD_WINDOW_MS).warn;
        const perMin = commands / 2;
        const fraction = openHops / WINDOW_SAMPLES;
        expect(got).toBe(perMin > HUD_COMMANDS_PER_MIN || fraction > HUD_OPEN_FRACTION);
      }),
      RUNS,
    );
  });

  it('a short session is judged on its own Active_Time, not on a padded 120 s', async () => {
    const { computeHud } = await api();
    // 30 s of active time with 6 commands = 12 per minute; padded to 120 s it would read 3 per minute.
    const s = grid(3000, 50000, () => false, (i) => i % 500 === 0);
    const got = computeHud(s, 50000, HUD_WINDOW_MS);
    expect(got.commandsPerMin).toBeCloseTo(12, 9);
    expect(got.warn).toBe(true);
  });
});

describe('negative controls: the oracle distinguishes the near-miss rules', () => {
  const edgeOpen = grid(WINDOW_SAMPLES, 400000, (i) => i < 1200, () => false);
  const edgeCmd = grid(WINDOW_SAMPLES, 400000, () => false, (i) => i % 600 === 0 && i / 600 < 20);
  const wide = grid(WINDOW_SAMPLES + 1, 400000, () => false, () => false);

  it('a non-strict comparison would warn at exactly 10 % open and at exactly 10 commands per minute', () => {
    const loose: Variant = { strict: false, windowOpenLeft: true };
    expect(oracle(edgeOpen, 400000, HUD_WINDOW_MS, REAL).warn).toBe(false);
    expect(oracle(edgeOpen, 400000, HUD_WINDOW_MS, loose).warn).toBe(true);
    expect(oracle(edgeCmd, 400000, HUD_WINDOW_MS, REAL).warn).toBe(false);
    expect(oracle(edgeCmd, 400000, HUD_WINDOW_MS, loose).warn).toBe(true);
  });

  it('a window that included its left edge would count 12001 hops instead of 12000', () => {
    expect(oracle(wide, 400000, HUD_WINDOW_MS, REAL).inWindow).toBe(WINDOW_SAMPLES);
    expect(oracle(wide, 400000, HUD_WINDOW_MS, { strict: true, windowOpenLeft: false }).inWindow).toBe(WINDOW_SAMPLES + 1);
  });
});
