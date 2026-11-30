import { CONSTANTS, DEFAULT_GATE_PARAMS } from './constants.ts';
import type { YinThresholds } from './types.ts';

const { YIN_LAG_MIN, YIN_LAG_MAX, YIN_CMND_SUM_EPSILON, VOICING_WINDOW_SAMPLES, SFM_MIN_HZ, SFM_MAX_HZ, FFT_SIZE,
  SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { YIN_OPEN } = CONSTANTS.gate;
const lastComparisonLag = YIN_LAG_MAX + 1;
const compareLength = VOICING_WINDOW_SAMPLES - lastComparisonLag;
const firstBin = Math.ceil(SFM_MIN_HZ * FFT_SIZE / SAMPLE_RATE_HZ);
const lastBin = Math.floor(SFM_MAX_HZ * FFT_SIZE / SAMPLE_RATE_HZ);

// credit: Tokk (MIT) core/continuous/pitch.ts, re-implemented, credited
export function yinVoicing(window640: Float32Array, minimumScore: number = YIN_OPEN): number {
  if (window640.length !== VOICING_WINDOW_SAMPLES) return 0;
  const cmnd = new Float64Array(lastComparisonLag + 1);
  computeCmnd(window640, cmnd);
  return scoreFirstDip(cmnd, minimumScore);
}

export function createYinVoicingAnalyzer() {
  const cmnd = new Float64Array(lastComparisonLag + 1);
  return (window640: Float32Array, thresholds: YinThresholds = DEFAULT_GATE_PARAMS) => {
    if (window640.length !== VOICING_WINDOW_SAMPLES) return { open: 0, hold: 0 };
    computeCmnd(window640, cmnd);
    return { open: scoreFirstDip(cmnd, thresholds.yinOpen), hold: scoreFirstDip(cmnd, thresholds.yinHold) };
  };
}

function computeCmnd(window640: Float32Array, cmnd: Float64Array): void {
  let totalDifference = 0;
  for (let lag = 1; lag <= lastComparisonLag; lag++) {
    let difference = 0;
    for (let i = 0; i < compareLength; i++) {
      const delta = window640[i] - window640[i + lag];
      difference += delta * delta;
    }
    totalDifference += difference;
    cmnd[lag] = totalDifference > YIN_CMND_SUM_EPSILON ? difference * lag / totalDifference : 1;
  }
}

function scoreFirstDip(cmnd: Float64Array, minimumScore: number): number {
  const cmndCeiling = 1 - minimumScore;
  for (let lag = YIN_LAG_MIN; lag <= YIN_LAG_MAX; lag++) {
    if (!(cmnd[lag] < cmndCeiling)) continue;
    // Compare one extra lag to reject dips whose minima lie outside the pitch range.
    while (lag <= YIN_LAG_MAX && cmnd[lag + 1] < cmnd[lag]) lag++;
    return lag <= YIN_LAG_MAX ? 1 - cmnd[lag] : 0;
  }
  return 0;
}

// credit: Meyda (MIT) spectralFlatness, re-implemented, credited
export function spectralFlatness(power512: Float32Array): number {
  return powerFlatness(power512) ?? 0;
}

// credit: Meyda (MIT) spectralFlatness, re-implemented over band-limited power
export function powerFlatness(power: Float32Array | Float64Array): number | null {
  if (power.length <= lastBin) return null;
  let sum = 0;
  let logSum = 0;
  for (let bin = firstBin; bin <= lastBin; bin++) {
    sum += power[bin];
    logSum += Math.log(power[bin]);
  }
  const bins = lastBin - firstBin + 1;
  return sum > 0 ? Math.min(1, Math.exp(logSum / bins) / (sum / bins)) : null;
}
