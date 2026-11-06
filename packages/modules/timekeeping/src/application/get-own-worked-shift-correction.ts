import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { GetOwnWorkedShiftCorrectionInput, OwnWorkedShiftCorrection } from '../contracts.js';
import type { WorkedShiftCorrectionReader } from './ports.js';

export async function getOwnWorkedShiftCorrection(
  context: ExecutionContext,
  value: unknown,
  repository: WorkedShiftCorrectionReader,
): Promise<Result<OwnWorkedShiftCorrection>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.correction.read.own')) {
    return err({ code: 'forbidden' });
  }

  const correction = await repository.findOwnCorrection(
    context.organizationId,
    context.principal.id,
    value.correctionRequestId,
  );
  return correction ? ok(correction) : err({ code: 'not_found' });
}

function isInput(value: unknown): value is GetOwnWorkedShiftCorrectionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.correctionRequestId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.correctionRequestId);
}
