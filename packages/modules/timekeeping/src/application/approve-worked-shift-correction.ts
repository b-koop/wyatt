import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ApproveWorkedShiftCorrectionInput, OwnWorkedShiftCorrection } from '../contracts.js';
import type { WorkedShiftCorrectionApprover } from './ports.js';

export async function approveWorkedShiftCorrection(
  context: ExecutionContext,
  value: unknown,
  repository: WorkedShiftCorrectionApprover,
): Promise<Result<OwnWorkedShiftCorrection>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (
    context.principal.kind !== 'user'
    || !context.principal.permissions.includes('timekeeping.shift.correction.approve')
  ) {
    return err({ code: 'forbidden' });
  }

  const outcome = await repository.approveCorrection(
    context.organizationId,
    context.principal.id,
    value.correctionRequestId,
    new Date(context.now),
  );
  if (outcome.kind === 'not_found') return err({ code: 'not_found' });
  if (outcome.kind === 'forbidden') return err({ code: 'forbidden' });
  if (outcome.kind === 'conflict') return err({ code: 'conflict' });
  return ok(outcome.correction);
}

function isInput(value: unknown): value is ApproveWorkedShiftCorrectionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.correctionRequestId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.correctionRequestId);
}
