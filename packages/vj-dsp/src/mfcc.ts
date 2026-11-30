import type { Mfcc12 } from './types.ts';
import { CONSTANTS } from './constants.ts';
import { powerFlatness } from './voicing.ts';

const { FRAME_LENGTH, FFT_SIZE, MEL_FILTER_COUNT, CEPSTRUM_COUNT, SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const powerBins = FFT_SIZE / 2 + 1;
const hamming = Float64Array.from({ length: FRAME_LENGTH }, (_, i) =>
  0.54 - 0.46 * Math.cos(2 * Math.PI * i / (FRAME_LENGTH - 1)),
);
const reversed = Uint16Array.from({ length: FFT_SIZE }, (_, i) => {
  let reversedBits = 0;
  for (let bit = 1; bit < FFT_SIZE; bit *= 2) {
    reversedBits = (reversedBits << 1) | Number((i & bit) !== 0);
  }
  return reversedBits;
});
const rotations = Array.from({ length: FFT_SIZE / 2 }, (_, i) => ({
  real: Math.cos(-2 * Math.PI * i / FFT_SIZE),
  imaginary: Math.sin(-2 * Math.PI * i / FFT_SIZE),
}));

// The spike uses the HTK mel scale and integer bin edges, including NFFT + 1.
const topMel = 2595 * Math.log10(1 + SAMPLE_RATE_HZ / (2 * 700));
const edges = Array.from({ length: MEL_FILTER_COUNT + 2 }, (_, i) => {
  const mel = topMel * i / (MEL_FILTER_COUNT + 1);
  const hz = 700 * (10 ** (mel / 2595) - 1);
  return Math.floor((FFT_SIZE + 1) * hz / SAMPLE_RATE_HZ);
});
const filters = Array.from({ length: MEL_FILTER_COUNT }, (_, i) => {
  const [left, peak, right] = [edges[i], edges[i + 1], edges[i + 2]];
  const weights = Float64Array.from({ length: right - left }, (_, offset) => {
    const bin = left + offset;
    return bin < peak ? (bin - left) / (peak - left) : (right - bin) / (right - peak);
  });
  return { left, weights };
});
const cosines = Array.from({ length: CEPSTRUM_COUNT }, (_, i) =>
  Float64Array.from({ length: MEL_FILTER_COUNT }, (_, j) =>
    Math.cos(Math.PI * (i + 1) * (2 * j + 1) / (2 * MEL_FILTER_COUNT)),
  ),
);

const real = new Float64Array(FFT_SIZE);
const imaginary = new Float64Array(FFT_SIZE);
const power = new Float64Array(powerBins);
const logMel = new Float64Array(MEL_FILTER_COUNT);

function transform(frame: Float32Array): void {
  if (frame.length !== FRAME_LENGTH) throw new RangeError(`Expected ${FRAME_LENGTH} samples`);
  real.fill(0);
  imaginary.fill(0);
  for (let i = 0; i < FRAME_LENGTH; i++) real[reversed[i]] = frame[i] * hamming[i];
  for (let width = 2; width <= FFT_SIZE; width *= 2) {
    const half = width / 2;
    const stride = FFT_SIZE / width;
    for (let offset = 0; offset < half; offset++) {
      const rotation = rotations[offset * stride];
      for (let left = offset; left < FFT_SIZE; left += width) {
        const right = left + half;
        const r = real[right] * rotation.real - imaginary[right] * rotation.imaginary;
        const i = real[right] * rotation.imaginary + imaginary[right] * rotation.real;
        real[right] = real[left] - r;
        imaginary[right] = imaginary[left] - i;
        real[left] += r;
        imaginary[left] += i;
      }
    }
  }
  for (let i = 0; i < powerBins; i++) power[i] = real[i] ** 2 + imaginary[i] ** 2;
}

/** Takes a pre-emphasized frame, using the same FFT for both features. */
export function computeSpectrumFeatures(frame: Float32Array): { mfcc: Mfcc12; flatness: number | null } {
  transform(frame);
  for (const [index, { left, weights }] of filters.entries()) {
    let energy = 0;
    for (let i = 0; i < weights.length; i++) energy += weights[i] * power[left + i];
    logMel[index] = Math.log(energy + 1e-10); // Spike oracle's log-energy offset.
  }
  const mfcc = cosines.map((row) => {
    let sum = 0;
    for (let i = 0; i < row.length; i++) sum += row[i] * logMel[i];
    return sum;
  }) as unknown as Mfcc12;
  return { mfcc, flatness: powerFlatness(power) };
}

/** Takes pre-emphasized PCM, as the spike's MFCC oracle does. */
export function computeMfcc(frame: Float32Array): Mfcc12 {
  return computeSpectrumFeatures(frame).mfcc;
}
