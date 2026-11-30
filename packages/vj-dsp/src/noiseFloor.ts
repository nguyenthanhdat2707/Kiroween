import { CONSTANTS } from './constants.ts';
import type { GateParams, RawFrame } from './types.ts';

const { SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const {
  NOISE_WINDOW_MS, NOISE_UPDATE_MS, NOISE_MIN_SAMPLES, NOISE_RING_HOPS, FLOOR_SEED_PERCENTILE,
  SFM_BASE_MIN, SFM_BASE_MAD_MAX, SFM_BASE_MIN_SAMPLES, SFM_COVERAGE_MIN,
} = CONSTANTS.gate;
const windowSamples = NOISE_WINDOW_MS * SAMPLE_RATE_HZ / 1000;
const updateSamples = NOISE_UPDATE_MS * SAMPLE_RATE_HZ / 1000;

export function percentileNearestRank(values: readonly number[], p: number): number {
  const sorted = values.slice().sort((a, b) => a - b);
  const i = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1));
  return sorted[i] ?? NaN;
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const ordered = values.slice().sort((a, b) => a - b);
  return (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2;
}

function validFlatness(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0 && value <= 1;
}

export type NoiseHop = Pick<RawFrame, 'startSample' | 'energyDb' | 'voicing' | 'voicingHold' | 'flatness'>;

export function isNoiseHop(frame: NoiseHop, gate: GateParams): boolean {
  const score = frame.voicingHold ?? frame.voicing;
  return score !== null && Number.isFinite(score) && score < gate.yinHold && Number.isFinite(frame.energyDb);
}

export function seedRoomFloor(silence: readonly NoiseHop[], gate: GateParams): number {
  const idle = silence.filter((frame) => isNoiseHop(frame, gate));
  return idle.length < NOISE_MIN_SAMPLES
    ? NaN
    : percentileNearestRank(idle.map(({ energyDb }) => energyDb), FLOOR_SEED_PERCENTILE);
}

export interface SfmBaseline {
  readonly median: number | null;
  readonly mad: number | null;
  readonly count: number;
  readonly qualified: boolean;
}

/** Rolling room samples. The caller supplies idle eligibility according to the segmenter state. */
export function createRoomNoiseFloor(seedDb: number, gate: GateParams) {
  const ring: NoiseHop[] = [];
  let floorDb = seedDb;
  let lastUpdate: number | null = null;

  function expire(atSample: number): void {
    while (ring.length > 0 && ring[0].startSample <= atSample - windowSamples) ring.shift();
  }

  return {
    get floorDb() { return floorDb; },
    update(frame: NoiseHop, idle: boolean): void {
      const at = frame.startSample;
      expire(at);
      if (idle && isNoiseHop(frame, gate)) {
        ring.push({ startSample: at, energyDb: frame.energyDb, voicing: frame.voicing, flatness: frame.flatness });
        if (ring.length > NOISE_RING_HOPS) ring.shift();
      }
      lastUpdate ??= at;
      if (at - lastUpdate < updateSamples) return;
      lastUpdate = at;
      if (ring.length < NOISE_MIN_SAMPLES) return;
      const target = percentileNearestRank(ring.map(({ energyDb }) => energyDb), FLOOR_SEED_PERCENTILE);
      // Credit: Tokk (MIT) core/segment.ts. Downward tracking is immediate, upward tracking uses an EMA.
      floorDb = !Number.isFinite(floorDb) || target <= floorDb
        ? target
        : floorDb - Math.expm1(-NOISE_UPDATE_MS / gate.floorRiseMs) * (target - floorDb);
    },
    sfmBaseline(atSample: number): SfmBaseline {
      expire(atSample);
      const values = ring.map(({ flatness }) => flatness).filter(validFlatness);
      const center = median(values);
      const mad = center === null ? null : median(values.map((value) => Math.abs(value - center)));
      return {
        median: center,
        mad,
        count: values.length,
        qualified: values.length >= SFM_BASE_MIN_SAMPLES && center !== null && center >= SFM_BASE_MIN
          && mad !== null && mad <= SFM_BASE_MAD_MAX,
      };
    },
    reset(nextSeedDb = seedDb): void {
      ring.length = 0;
      floorDb = nextSeedDb;
      lastUpdate = null;
    },
  };
}

export type RelativeSfmResult = Readonly<{
  state: 'sfm-skipped' | 'sfm-checked' | 'flat-spectrum-relative';
  baseline: number | null;
  median: number | null;
  coverage: number;
}>;

export function checkRelativeSfm(
  heldFlatness: readonly (number | null)[],
  baseline: SfmBaseline,
  margin: number,
): RelativeSfmResult {
  const values = heldFlatness.filter(validFlatness);
  const center = median(values);
  const coverage = heldFlatness.length === 0 ? 0 : values.length / heldFlatness.length;
  const base = baseline.median;
  if (!baseline.qualified || base === null || center === null || coverage < SFM_COVERAGE_MIN) {
    return { state: 'sfm-skipped', baseline: base, median: center, coverage };
  }
  return {
    state: center >= base - margin ? 'flat-spectrum-relative' : 'sfm-checked',
    baseline: base,
    median: center,
    coverage,
  };
}
