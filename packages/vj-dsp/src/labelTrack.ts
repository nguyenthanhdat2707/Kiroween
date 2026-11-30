import type { LabelTrack } from './types.ts';
import { NotImplementedError } from './types.ts';

export function parseLabelTrack(json: string): { ok: true; track: LabelTrack } | { ok: false; error: string; segmentIndex: number | null } {
  throw new NotImplementedError('parseLabelTrack');
}

export function serializeLabelTrack(track: LabelTrack): string {
  throw new NotImplementedError('serializeLabelTrack');
}
