import type { Mouth, Pose } from '@vj/contracts';

export function matrixToYawPitch(matrix: Float32Array | readonly number[]): Pose {
  if (matrix.length !== 16 || !Array.from(matrix).every(Number.isFinite)) {
    return { yawDeg: NaN, pitchDeg: NaN };
  }

  // The homogeneous row identifies the layout when translation is present.
  // Rotation-only replays use column-major order.
  const columnMajor = matrix[3] === 0 && matrix[7] === 0 && matrix[11] === 0;
  const x = matrix[columnMajor ? 8 : 2];
  const y = matrix[columnMajor ? 9 : 6];
  const z = matrix[10];
  if (x === 0 && y === 0 && z === 0) return { yawDeg: NaN, pitchDeg: NaN };

  const degreesPerRadian = 180 / Math.PI;
  return {
    yawDeg: Math.atan2(x, z) * degreesPerRadian,
    pitchDeg: Math.atan2(y, Math.hypot(x, z)) * degreesPerRadian,
  };
}

export function blendshapesToMouth(scores: ReadonlyMap<string, number>): Mouth {
  const score = (name: string): number => {
    const value = scores.get(name) ?? 0;
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  };
  return {
    jawOpen: score('jawOpen'),
    mouthStretch: (score('mouthStretchLeft') + score('mouthStretchRight')) / 2,
    mouthPucker: score('mouthPucker'),
  };
}

/** Eye closure scores (MediaPipe names are from the subject's point of view). */
export function blendshapesToEyes(scores: ReadonlyMap<string, number>): Readonly<{ left: number; right: number; smile: number }> {
  const score = (name: string): number => {
    const value = scores.get(name) ?? 0;
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  };
  return {
    left: score('eyeBlinkLeft'), right: score('eyeBlinkRight'),
    // Smiling squints the eyes; used only to ignore eye gestures while laughing.
    smile: Math.max(score('mouthSmileLeft'), score('mouthSmileRight')),
  };
}

export function faceFoundFromIod(iodPx: number, minIodPx: number): boolean {
  return Number.isFinite(iodPx) && iodPx >= minIodPx;
}
