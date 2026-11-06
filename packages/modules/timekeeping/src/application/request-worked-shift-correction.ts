import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { OwnWorkedShiftCorrection, RequestWorkedShiftCorrectionInput } from '../contracts.js';
import type { WorkedShiftCorrectionRequester } from './ports.js';
import { isValidWorkedShiftValues } from './validate-worked-shift.ts';

export async function requestWorkedShiftCorrection(
  context: ExecutionContext,
  value: unknown,
  repository: WorkedShiftCorrectionRequester,
): Promise<Result<OwnWorkedShiftCorrection>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.correction.request.own')) {
    return err({ code: 'forbidden' });
  }

  const outcome = await repository.createRequest(
    context.organizationId,
    context.principal.id,
    value.workedShiftId,
    {
      startedAt: value.startedAt,
      endedAt: value.endedAt,
      unpaidBreakMinutes: value.unpaidBreakMinutes,
    },
    value.reason.trim(),
    new Date(context.now),
  );
  if (outcome.kind === 'not_found') return err({ code: 'not_found' });
  if (outcome.kind === 'conflict') return err({ code: 'conflict' });
  return ok(outcome.correction);
}

function isInput(value: unknown): value is RequestWorkedShiftCorrectionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.workedShiftId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.workedShiftId)
    && isValidWorkedShiftValues(record.startedAt, record.endedAt, record.unpaidBreakMinutes)
    && typeof record.reason === 'string'
    && record.reason.trim().length > 0
    && !/[\u0000-\u001f\u007f]/.test(record.reason);
}
