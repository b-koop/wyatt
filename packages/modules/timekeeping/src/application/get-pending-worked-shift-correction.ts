import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { GetPendingWorkedShiftCorrectionInput, OwnWorkedShiftCorrection } from '../contracts.js';
import type { PendingWorkedShiftCorrectionReader } from './ports.js';

export async function getPendingWorkedShiftCorrection(
  context: ExecutionContext,
  value: unknown,
  reader: PendingWorkedShiftCorrectionReader,
): Promise<Result<OwnWorkedShiftCorrection>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.correction.review')) {
    return err({ code: 'forbidden' });
  }

  const correction = await reader.findPendingCorrection(context.organizationId, value.correctionRequestId);
  return correction ? ok(correction) : err({ code: 'not_found' });
}

function isInput(value: unknown): value is GetPendingWorkedShiftCorrectionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.correctionRequestId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.correctionRequestId);
}
