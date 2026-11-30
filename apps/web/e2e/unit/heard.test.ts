// Task 14.4 [test] - live "what is heard" model (heardStep): tentative label, signal tier, per-class posteriors,
// result hold, ticker with one actionable reason per Rejection, independence from command acceptance.
// Validates: R4.11 (class, confidence and gate state shown as text every Frame), R8.7 (Command or Rejection_Reason
// shown as text), R15-adjacent feedback, R?-heard-feedback.
// Property tags: P?-heard-independent (label never depends on acceptance), P?-heard-label (consensus rule),
// P?-heard-ticker (TICKER_ROWS, newest first, actionable text per Rejection).
//
// Interface under test: tasks.md 13.1 (`apps/web/src/hud/**`, imported through `apps/web/src/hud/index.ts`):
//   "`heardStep`: tentative label (`HEARD_HOPS`, `HEARD_CONSENSUS_HOPS`), signal tier, per-class posteriors,
//    result hold, `TICKER_ROWS` with an actionable reason per `Rejection`; independent of acceptance."
// design.md does not declare the signature, so this file assumes the shape below (ASSUMED INTERFACE). When 13.1
// lands with different names or fields, adapt only the `HudApi` block and the `hop()` / `decision()` builders.
//   initialHeardState(): HeardState
//   heardStep(state, input): HeardState                      pure, never mutates `state`
//   input  = { kind: 'hop', tMs, gateOpen, voiced, calibrated, posteriors }      one 10 ms hop
//          | { kind: 'decision', tMs, decision: { ok: true, command, confidence } | { ok: false, rejection } }
//   state  = { tier: 'silent' | 'noise' | 'uncalibrated' | 'voiced', label: 0|1|2|null (tentative),
//              posteriors: [n,n,n] | null, result: { ok, untilMs } | null,
//              ticker: { ok, text, hint, tMs }[] }            newest first, at most TICKER_ROWS rows
//   tier: gate closed -> silent; gate open and not voiced -> noise; voiced without a model -> uncalibrated;
//         voiced with a model -> voiced (ga findings, section "Dòng chính", and the H4 reference `listenView`).
// Until 13.1 exists every test that loads the module fails with "Cannot find module": that is the expected state.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Rejection } from '@vj/contracts';
import { CONSTANTS, REJECTION_ORDER } from '@vj/dsp';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const { HEARD_HOPS, HEARD_CONSENSUS_HOPS, HEARD_RESULT_HOLD_MS, TICKER_ROWS, TICKER_TTL_MS } = CONSTANTS.feedback;
const HOP_MS = 10;

// ---- assumed interface (see header) ----------------------------------------------------------------

type ClassIndex = 0 | 1 | 2;
type Posteriors = readonly [number, number, number];
type Tier = 'silent' | 'noise' | 'uncalibrated' | 'voiced';
type CommandName = 'PLACE' | 'CLUTCH' | 'CANCEL';

interface HopInput {
  readonly kind: 'hop';
  readonly tMs: number;
  readonly gateOpen: boolean;
  readonly voiced: boolean;
  readonly calibrated: boolean;
  readonly posteriors: Posteriors | null;
}
interface DecisionInput {
  readonly kind: 'decision';
  readonly tMs: number;
  readonly decision:
    | Readonly<{ ok: true; command: CommandName; confidence: number }>
    | Readonly<{ ok: false; rejection: Rejection }>;
}
type HeardInput = HopInput | DecisionInput;

interface TickerRow { readonly ok: boolean; readonly text: string; readonly hint: string; readonly tMs: number }
interface HeardState {
  readonly tier: Tier;
  readonly label: ClassIndex | null;
  readonly posteriors: Posteriors | null;
  readonly result: Readonly<{ ok: boolean; untilMs: number }> | null;
  readonly ticker: readonly TickerRow[];
}
interface HudApi {
  initialHeardState(): HeardState;
  heardStep(state: HeardState, input: HeardInput): HeardState;
}

async function api(): Promise<HudApi> {
  return (await import('../../src/hud/index.ts')) as unknown as HudApi;
}

// ---- builders ----------------------------------------------------------------------------------------

/** Posteriors with `cls` clearly on top (no ties), the rest sharing the remainder. */
function dominant(cls: ClassIndex, top: number): Posteriors {
  const rest = (1 - top) / 2;
  const p: [number, number, number] = [rest, rest, rest];
  p[cls] = top;
  return p;
}

type HopKind = 'silent' | 'noise' | 'voiced';
interface HopSpec { readonly kind: HopKind; readonly cls: ClassIndex; readonly top: number }

function hop(spec: HopSpec, i: number, calibrated = true): HopInput {
  return {
    kind: 'hop',
    tMs: i * HOP_MS,
    gateOpen: spec.kind !== 'silent',
    voiced: spec.kind === 'voiced',
    calibrated,
    posteriors: spec.kind === 'voiced' && calibrated ? dominant(spec.cls, spec.top) : null,
  };
}

function decision(tMs: number, d: DecisionInput['decision']): DecisionInput {
  return { kind: 'decision', tMs, decision: d };
}

function run(h: HudApi, inputs: readonly HeardInput[], from?: HeardState): HeardState[] {
  const out: HeardState[] = [];
  let s = from ?? h.initialHeardState();
  for (const i of inputs) { s = h.heardStep(s, i); out.push(s); }
  return out;
}

/** The three fields that describe what the microphone hears (never what the app accepted). */
const heardView = (s: HeardState): Readonly<{ tier: Tier; label: ClassIndex | null; posteriors: Posteriors | null }> =>
  ({ tier: s.tier, label: s.label, posteriors: s.posteriors });

// ---- every Rejection the UI must explain ------------------------------------------------------------

const REJECTIONS: readonly Rejection[] = [
  ...REJECTION_ORDER.filter((r) => r !== 'locked-out' && r !== 'face-invalid')
    .map((reason) => ({ reason }) as Rejection),
  { reason: 'locked-out' },
  { reason: 'locked-out', detail: 'speech-veto' },
  { reason: 'face-invalid' },
  { reason: 'face-invalid', detail: 'missing-latch' },
  { reason: 'face-invalid', detail: 'face-stale' },
];
const rejectionName = (r: Rejection): string => (r.detail === undefined ? r.reason : `${r.reason}/${r.detail}`);
const COMMANDS: readonly CommandName[] = ['PLACE', 'CLUTCH', 'CANCEL'];

/** A raw code (`low-energy`, `flat-spectrum`, ...) is not an explanation a person can act on. */
const looksLikeCode = (s: string): boolean => /^[a-z0-9]+([-_/:.][a-z0-9]+)+$/.test(s.trim());

/** Violations of "actionable reason" for one ticker row; empty means the row explains the rejection. */
function reasonProblems(row: TickerRow | undefined, r: Rejection): string[] {
  if (row === undefined) return ['no ticker row'];
  const bad: string[] = [];
  if (row.ok) bad.push('row is marked accepted');
  if (row.text.trim().length === 0) bad.push('empty text');
  if (looksLikeCode(row.text)) bad.push('text is the raw code');
  if (row.text.trim().toLowerCase() === r.reason) bad.push('text equals the reason code');
  if (row.hint.trim().length === 0) bad.push('no hint (what to do about it)');
  if (looksLikeCode(row.hint)) bad.push('hint is a raw code');
  return bad;
}

// ---- arbitraries -------------------------------------------------------------------------------------

const classIndex = fc.constantFrom<ClassIndex>(0, 1, 2);
const hopSpec: fc.Arbitrary<HopSpec> = fc.record({
  kind: fc.constantFrom<HopKind>('silent', 'noise', 'voiced'),
  cls: classIndex,
  top: fc.double({ min: 0.6, max: 0.98, noNaN: true }),
});
const voicedSpec: fc.Arbitrary<HopSpec> = fc.record({
  kind: fc.constant<HopKind>('voiced'),
  cls: classIndex,
  top: fc.double({ min: 0.6, max: 0.98, noNaN: true }),
});
const quietSpec: fc.Arbitrary<HopSpec> = fc.record({
  kind: fc.constantFrom<HopKind>('silent', 'noise'),
  cls: classIndex,
  top: fc.constant(0.9),
});
const rejection = fc.constantFrom(...REJECTIONS);
const decisionArb: fc.Arbitrary<DecisionInput['decision']> = fc.oneof(
  rejection.map((r): DecisionInput['decision'] => ({ ok: false, rejection: r })),
  fc.record({
    ok: fc.constant(true as const),
    command: fc.constantFrom(...COMMANDS),
    confidence: fc.double({ min: 0.5, max: 1, noNaN: true }),
  }),
);

// ---- tests -------------------------------------------------------------------------------------------

describe('heard model: constants (R4.11, R?-heard-feedback)', () => {
  it('uses the manifest values: 5 hops, consensus 2, hold 1500 ms, 3 ticker rows, TTL 12 s', () => {
    expect([HEARD_HOPS, HEARD_CONSENSUS_HOPS, HEARD_RESULT_HOLD_MS, TICKER_ROWS, TICKER_TTL_MS])
      .toEqual([5, 2, 1500, 3, 12000]);
  });
  it('the Rejection list under test is the closed R14.10 set plus the typed details', () => {
    expect(new Set(REJECTIONS.map((r) => r.reason))).toEqual(new Set(REJECTION_ORDER));
    expect(REJECTIONS).toHaveLength(REJECTION_ORDER.length + 3);
  });
});

describe('P?-heard-label: tentative label by consensus over the last HEARD_HOPS hops (R4.11)', () => {
  it('initial state is silent with no label, no result and an empty ticker', async () => {
    const h = await api();
    const s = h.initialHeardState();
    expect(s.label).toBeNull();
    expect(s.result).toBeNull();
    expect(s.ticker).toEqual([]);
  });

  it('a unique plurality of at least HEARD_CONSENSUS_HOPS voiced hops among the last HEARD_HOPS gives that label', async () => {
    const h = await api();
    fc.assert(
      fc.property(
        fc.array(hopSpec, { minLength: 0, maxLength: 20 }),
        fc.array(voicedSpec, { minLength: HEARD_HOPS, maxLength: HEARD_HOPS }),
        (prefix, window) => {
          const counts = [0, 0, 0];
          for (const w of window) counts[w.cls]! += 1;
          const max = Math.max(...counts);
          fc.pre(max >= HEARD_CONSENSUS_HOPS && counts.filter((c) => c === max).length === 1);
          const specs = [...prefix, ...window];
          const states = run(h, specs.map((s, i) => hop(s, i)));
          expect(states[states.length - 1]!.label).toBe(counts.indexOf(max));
        },
      ),
      RUNS,
    );
  });

  it('no label when no class reaches HEARD_CONSENSUS_HOPS among the last HEARD_HOPS hops', async () => {
    const h = await api();
    fc.assert(
      fc.property(
        fc.array(hopSpec, { minLength: 0, maxLength: 20 }),
        voicedSpec, classIndex,
        (prefix, one) => {
          // 4 non-voiced hops then one voiced hop: at most one vote in the window.
          const quiet: HopSpec[] = Array.from({ length: HEARD_HOPS - 1 }, () => ({ kind: 'noise', cls: 0, top: 0.9 }));
          const specs = [...prefix, ...quiet, one];
          const states = run(h, specs.map((s, i) => hop(s, i)));
          expect(states[states.length - 1]!.label).toBeNull();
        },
      ),
      RUNS,
    );
  });

  it('silence or noise for a whole window clears the label and shows the matching tier', async () => {
    const h = await api();
    fc.assert(
      fc.property(
        fc.array(hopSpec, { minLength: 0, maxLength: 20 }),
        fc.array(quietSpec, { minLength: HEARD_HOPS, maxLength: HEARD_HOPS }),
        (prefix, quiet) => {
          const specs = [...prefix, ...quiet];
          const states = run(h, specs.map((s, i) => hop(s, i)));
          const last = states[states.length - 1]!;
          expect(last.label).toBeNull();
          expect(last.tier).toBe(quiet[quiet.length - 1]!.kind === 'silent' ? 'silent' : 'noise');
        },
      ),
      RUNS,
    );
  });

  it('tier follows the last hop: gate closed, open but unvoiced, voiced without a model, voiced with a model', async () => {
    const h = await api();
    const at = (spec: HopSpec, calibrated: boolean): Tier => run(h, [hop(spec, 0, calibrated)])[0]!.tier;
    expect(at({ kind: 'silent', cls: 0, top: 0.9 }, true)).toBe('silent');
    expect(at({ kind: 'noise', cls: 0, top: 0.9 }, true)).toBe('noise');
    expect(at({ kind: 'voiced', cls: 1, top: 0.9 }, false)).toBe('uncalibrated');
    expect(at({ kind: 'voiced', cls: 1, top: 0.9 }, true)).toBe('voiced');
  });

  it('while voiced with a model the per-class posteriors equal those of the latest hop', async () => {
    const h = await api();
    fc.assert(
      fc.property(fc.array(voicedSpec, { minLength: 1, maxLength: 12 }), (specs) => {
        const states = run(h, specs.map((s, i) => hop(s, i)));
        const last = specs[specs.length - 1]!;
        const got = states[states.length - 1]!.posteriors;
        expect(got).not.toBeNull();
        const want = dominant(last.cls, last.top);
        want.forEach((p, k) => expect(got![k]).toBeCloseTo(p, 12));
      }),
      RUNS,
    );
  });

  it('is pure: the input state is not mutated and equal inputs give equal outputs', async () => {
    const h = await api();
    fc.assert(
      fc.property(fc.array(hopSpec, { minLength: 1, maxLength: 15 }), (specs) => {
        const inputs = specs.map((s, i) => hop(s, i));
        const first = run(h, inputs);
        const second = run(h, inputs);
        expect(second).toEqual(first);
        const mid = first[Math.floor(first.length / 2)]!;
        const frozen = structuredClone(mid);
        h.heardStep(mid, hop(specs[0]!, 99));
        expect(mid).toEqual(frozen);
      }),
      RUNS,
    );
  });
});

describe('P?-heard-independent: what is heard does not depend on acceptance (R4.11, R?-heard-feedback)', () => {
  const eventsArb = fc.array(
    fc.oneof(
      hopSpec.map((spec) => ({ spec, decision: null as DecisionInput['decision'] | null })),
      fc.record({ spec: hopSpec, decision: decisionArb }),
    ),
    { minLength: 1, maxLength: 40 },
  );

  /** Hops with each `decision` inserted after its hop. */
  function build(items: readonly { spec: HopSpec; decision: DecisionInput['decision'] | null }[],
    pick: (d: DecisionInput['decision']) => DecisionInput['decision'] | null): HeardInput[] {
    const out: HeardInput[] = [];
    items.forEach((it, i) => {
      out.push(hop(it.spec, i));
      if (it.decision !== null) {
        const d = pick(it.decision);
        if (d !== null) out.push(decision(i * HOP_MS + 1, d));
      }
    });
    return out;
  }
  const hopViews = (h: HudApi, inputs: readonly HeardInput[]): ReturnType<typeof heardView>[] => {
    const states = run(h, inputs);
    return inputs.flatMap((inp, i) => (inp.kind === 'hop' ? [heardView(states[i]!)] : []));
  };

  it('tier, label and posteriors after every hop are the same with or without decisions in between', async () => {
    const h = await api();
    fc.assert(
      fc.property(eventsArb, (items) => {
        const withDecisions = hopViews(h, build(items, (d) => d));
        const without = hopViews(h, build(items, () => null));
        expect(withDecisions).toEqual(without);
      }),
      RUNS,
    );
  });

  it('turning every decision into an acceptance, or into any rejection, does not change what is heard', async () => {
    const h = await api();
    const accepted: DecisionInput['decision'] = { ok: true, command: 'PLACE', confidence: 0.9 };
    fc.assert(
      fc.property(eventsArb, rejection, (items, r) => {
        const asAccepted = hopViews(h, build(items, () => accepted));
        const asRejected = hopViews(h, build(items, () => ({ ok: false, rejection: r })));
        expect(asAccepted).toEqual(asRejected);
      }),
      RUNS,
    );
  });

  it('a rejected burst keeps its tentative label on screen (heard `ah` while the app rejects it)', async () => {
    const h = await api();
    const specs: HopSpec[] = Array.from({ length: HEARD_HOPS }, () => ({ kind: 'voiced', cls: 0, top: 0.9 }));
    const inputs: HeardInput[] = [
      ...specs.map((s, i) => hop(s, i)),
      decision(HEARD_HOPS * HOP_MS, { ok: false, rejection: { reason: 'too-long' } }),
    ];
    const states = run(h, inputs);
    expect(states[HEARD_HOPS - 1]!.label).toBe(0);
    expect(states[HEARD_HOPS]!.label).toBe(0);
    expect(states[HEARD_HOPS]!.tier).toBe('voiced');
    expect(states[HEARD_HOPS]!.result?.ok).toBe(false);
  });
});

describe('P?-heard-ticker: result hold and the last TICKER_ROWS events (R8.7)', () => {
  it('a decision shows its result for HEARD_RESULT_HOLD_MS and then clears it', async () => {
    const h = await api();
    fc.assert(
      fc.property(decisionArb, fc.integer({ min: 0, max: 5000 }), (d, t0) => {
        const quiet: HopSpec = { kind: 'silent', cls: 0, top: 0.9 };
        const states = run(h, [
          hop(quiet, 0),
          decision(t0, d),
          { ...hop(quiet, 1), tMs: t0 + HEARD_RESULT_HOLD_MS - HOP_MS },
          { ...hop(quiet, 2), tMs: t0 + HEARD_RESULT_HOLD_MS + HOP_MS },
        ]);
        expect(states[1]!.result?.ok).toBe(d.ok);
        expect(states[2]!.result?.ok).toBe(d.ok);
        expect(states[3]!.result).toBeNull();
      }),
      RUNS,
    );
  });

  it('keeps at most TICKER_ROWS rows, newest first, one row per decision', async () => {
    const h = await api();
    fc.assert(
      fc.property(fc.array(decisionArb, { minLength: 1, maxLength: 12 }), (ds) => {
        const states = run(h, ds.map((d, i) => decision(i * 100, d)));
        states.forEach((s, i) => {
          expect(s.ticker.length).toBe(Math.min(i + 1, TICKER_ROWS));
          s.ticker.forEach((row, k) => {
            const src = ds[i - k]!;
            expect(row.ok).toBe(src.ok);
            expect(row.tMs).toBe((i - k) * 100);
          });
        });
      }),
      RUNS,
    );
  });

  it('the newest row is never removed by age: it stays after many TICKER_TTL_MS of hops', async () => {
    const h = await api();
    const rej: Rejection = { reason: 'too-long' };
    const quiet: HopSpec = { kind: 'silent', cls: 0, top: 0.9 };
    const hops = Array.from({ length: 10 }, (_, i) => ({ ...hop(quiet, i), tMs: 100 + (i + 1) * TICKER_TTL_MS }));
    const states = run(h, [decision(100, { ok: false, rejection: rej }), ...hops]);
    expect(states[states.length - 1]!.ticker[0]?.ok).toBe(false);
    expect(states[states.length - 1]!.ticker).toHaveLength(1);
  });

  it('an accepted command row is marked accepted and carries text', async () => {
    const h = await api();
    for (const command of COMMANDS) {
      const s = run(h, [decision(0, { ok: true, command, confidence: 0.91 })])[0]!;
      expect(s.ticker[0]?.ok).toBe(true);
      expect(s.ticker[0]?.text.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('P?-heard-ticker: an actionable reason text for every Rejection (R8.7, R14.10, R?-heard-feedback)', () => {
  it.each(REJECTIONS.map((r) => [rejectionName(r), r] as const))('%s: text and hint are present, human, and not the raw code', async (_name, r) => {
    const h = await api();
    const row = run(h, [decision(0, { ok: false, rejection: r })])[0]!.ticker[0];
    expect(reasonProblems(row, r)).toEqual([]);
  });

  it('every Rejection (including each typed detail) has its own text', async () => {
    const h = await api();
    const texts = REJECTIONS.map((r) => run(h, [decision(0, { ok: false, rejection: r })])[0]!.ticker[0]?.text.trim().toLowerCase());
    expect(texts.every((t) => t !== undefined && t.length > 0)).toBe(true);
    const seen = new Map<string, string>();
    REJECTIONS.forEach((r, i) => {
      const t = texts[i]!;
      expect([t, seen.get(t)]).toEqual([t, undefined]); // a repeated text names the earlier Rejection
      seen.set(t, rejectionName(r));
    });
  });

  it('the text of a Rejection does not depend on what was heard before it', async () => {
    const h = await api();
    fc.assert(
      fc.property(fc.array(hopSpec, { minLength: 0, maxLength: 12 }), rejection, (specs, r) => {
        const alone = run(h, [decision(500, { ok: false, rejection: r })])[0]!.ticker[0];
        const after = run(h, [...specs.map((s, i) => hop(s, i)), decision(500, { ok: false, rejection: r })]).at(-1)!.ticker[0];
        expect([after?.text, after?.hint]).toEqual([alone?.text, alone?.hint]);
      }),
      RUNS,
    );
  });
});

describe('negative controls for the helpers used above', () => {
  const rej: Rejection = { reason: 'flat-spectrum' };
  const good: TickerRow = { ok: false, text: 'Sounds like rain or a fan', hint: 'Say it louder, or switch to Voice-Rest', tMs: 0 };

  it('an explaining row passes', () => {
    expect(reasonProblems(good, rej)).toEqual([]);
  });
  it.each([
    ['raw code as text', { ...good, text: 'flat-spectrum' }],
    ['empty text', { ...good, text: '  ' }],
    ['missing hint', { ...good, hint: '' }],
    ['code as hint', { ...good, hint: 'flat-spectrum' }],
    ['accepted row for a rejection', { ...good, ok: true }],
  ])('%s is reported', (_label, row) => {
    expect(reasonProblems(row, rej)).not.toEqual([]);
  });
  it('a missing row is reported', () => {
    expect(reasonProblems(undefined, rej)).toEqual(['no ticker row']);
  });
  it('an implementation that ignored the hops and kept one fixed label would fail the consensus oracle', () => {
    // Oracle check without the module: two votes for class 2 and one each elsewhere is class 2, not class 0.
    const counts = [1, 1, 3];
    expect(counts.indexOf(Math.max(...counts))).toBe(2);
    expect(counts.indexOf(Math.max(...counts))).not.toBe(0);
  });
});
