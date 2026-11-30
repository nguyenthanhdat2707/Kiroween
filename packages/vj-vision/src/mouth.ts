import type { MouthClass, MouthClassifier, MouthFeatures, MouthTrainingFrame } from './types.ts';
import { NotImplementedError } from './types.ts';

export function trainMouthClassifier(frames: readonly MouthTrainingFrame[]): MouthClassifier {
  throw new NotImplementedError('trainMouthClassifier');
}

export function classifyMouth(model: MouthClassifier, features: MouthFeatures, rejectFactor: number): MouthClass | null {
  throw new NotImplementedError('classifyMouth');
}
