export function frameEnergyDb(raw: Float32Array): number {
  let squared = 0;
  for (const sample of raw) squared += sample * sample;
  // Keep digital silence finite using the H4 numerical offset.
  return 10 * Math.log10(squared / (raw.length || 1) + 1e-12);
}
