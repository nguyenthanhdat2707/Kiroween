import type { ConfirmationDetector, JawParams } from './types.ts';
import { NotImplementedError } from './types.ts';

export function createJawGestureDetector(comfortableJawOpen: number, params: JawParams): ConfirmationDetector {
  throw new NotImplementedError('createJawGestureDetector');
}
