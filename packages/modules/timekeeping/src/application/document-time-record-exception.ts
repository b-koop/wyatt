import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { DocumentTimeRecordExceptionInput, TimeRecordExceptionNote } from '../contracts.js';
import type { TimeRecordExceptionDocumenter } from './ports.js';

export async function documentTimeRecordException(
  context: ExecutionContext,
  value: unknown,
  documenter: TimeRecordExceptionDocumenter,
): Promise<Result<TimeRecordExceptionNote>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (
    context.principal.kind !== 'user'
    || !context.principal.permissions.includes('timekeeping.exception.document')
  ) {
    return err({ code: 'forbidden' });
  }

  const outcome = await documenter.create(
    context.organizationId,
    context.principal.id,
    value,
    new Date(context.now),
  );
  if (outcome.kind === 'not_found') return err({ code: 'not_found' });
  return ok(outcome.note);
}

function isInput(value: unknown): value is DocumentTimeRecordExceptionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  if (
    typeof input.description !== 'string'
    || input.description.trim().length === 0
    || /[\u0000-\u001f\u007f]/.test(input.description)
    || (input.nextAction !== 'correction' && input.nextAction !== 'review')
  ) return false;

  if (input.issue === 'missing_clock_out' || input.issue === 'missing_time_record') {
    return typeof input.scheduleShiftId === 'string' && isUuid(input.scheduleShiftId);
  }
  if (input.issue === 'late_submitted_hours') {
    return typeof input.workedShiftId === 'string' && isUuid(input.workedShiftId);
  }
  if (input.issue === 'shift_differs_from_schedule') {
    return typeof input.workedShiftId === 'string'
      && isUuid(input.workedShiftId)
      && typeof input.scheduleShiftId === 'string'
      && isUuid(input.scheduleShiftId);
  }
  if (input.issue === 'duplicate_punch') {
    const workedShiftIds = input.workedShiftIds;
    return Array.isArray(workedShiftIds)
      && workedShiftIds.length === 2
      && typeof workedShiftIds[0] === 'string'
      && typeof workedShiftIds[1] === 'string'
      && isUuid(workedShiftIds[0])
      && isUuid(workedShiftIds[1])
      && workedShiftIds[0] !== workedShiftIds[1];
  }
  return false;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
