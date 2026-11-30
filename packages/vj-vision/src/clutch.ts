import type { ClutchInput, ClutchParams, Pointer } from './types.ts';
import { NotImplementedError } from './types.ts';

export function stepClutch(state: Pointer, input: ClutchInput, params: ClutchParams): Pointer {
  throw new NotImplementedError('stepClutch');
}
