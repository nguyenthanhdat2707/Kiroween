import type { EvaluationReport, ThresholdsRecord } from './types.ts';
import { NotImplementedError } from './types.ts';

export function ownerAcceptanceVerdict(
  heldOut: readonly EvaluationReport[],
  speech: EvaluationReport | null,
  record: ThresholdsRecord | null,
): { verdict: 'PENDING' | 'PASS' | 'FAIL'; reasons: readonly string[] } {
  throw new NotImplementedError('ownerAcceptanceVerdict');
}
